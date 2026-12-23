require("dotenv").config();
const express = require("express");
const cors = require("cors");
const crypto = require("node:crypto");
const os = require("node:os");
const { sql, poolPromise } = require("./db.cjs");
const { json } = require("node:stream/consumers");

const app = express();
const adminSessions = new Map();
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
let lastAcademicApiSyncAt = null;
let recentAcademicApiError = null;
function markAcademicApiSuccess() {
  lastAcademicApiSyncAt = new Date().toISOString();
}
function markAcademicApiError(message) {
  recentAcademicApiError = {
    message: String(message || "Lỗi API đào tạo"),
    happenedAt: new Date().toISOString(),
  };
}
const DLU_STUDENT_API_URL =
  "https://quan-ly-dao-tao-api.nguyentronghieu.io.vn/api/v1/LayDanhSachSinhVienTheoLop";
const DLU_GRADE_API_URL =
  "https://quan-ly-dao-tao-api.nguyentronghieu.io.vn/api/v1/LayBangDiemSinhVienTheoLop";
const DLU_STUDENT_TRANSCRIPT_API_URL =
  "https://quan-ly-dao-tao-api.nguyentronghieu.io.vn/api/v1/LayBangDiemSinhVien";
const DLU_PROGRAM_COURSES_API_URL =
  "https://quan-ly-dao-tao-api.nguyentronghieu.io.vn/api/v1/LayDanhSachHocPhanTheoCTDT";
const DLU_STUDENT_API_KEY = process.env.DLU_STUDENT_API_KEY || "";
if (!DLU_STUDENT_API_KEY) {
  console.warn(
    "⚠️ Chưa cấu hình DLU_STUDENT_API_KEY; các API đào tạo cần khóa sẽ không hoạt động.",
  );
}

function parseVietnameseDate(value) {
  const input = String(value ?? "").trim();
  if (!input) return null;

  let year;
  let month;
  let day;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  const vietnamese = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input);
  if (iso) {
    [, year, month, day] = iso;
  } else if (vietnamese) {
    [, day, month, year] = vietnamese;
  } else {
    return null;
  }

  const parsed = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day)),
  );
  if (
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() !== Number(month) - 1 ||
    parsed.getUTCDate() !== Number(day)
  ) {
    return null;
  }
  return parsed;
}

app.use(cors());
app.use(express.json());

const ACTIVITY_TYPES = new Set([
  "Diem",
  "SinhVien",
  "CanhBao",
  "LichHoc",
  "LichThi",
  "HeThong",
]);

async function recordAdminActivity(executor, activity) {
  if (!ACTIVITY_TYPES.has(activity.type)) {
    throw new Error(`Loại hoạt động không hợp lệ: ${activity.type}`);
  }

  await executor
    .request()
    .input("MaAdmin", sql.Int, activity.adminId ?? null)
    .input("MSSV", sql.Char(10), activity.studentId ?? null)
    .input("LoaiHoatDong", sql.VarChar(30), activity.type)
    .input("TieuDe", sql.NVarChar(200), activity.title)
    .input("NoiDung", sql.NVarChar(1000), activity.content ?? null).query(`
      INSERT INTO NHATKYHOATDONG (MaAdmin, MSSV, LoaiHoatDong, TieuDe, NoiDung)
      VALUES (@MaAdmin, @MSSV, @LoaiHoatDong, @TieuDe, @NoiDung)
    `);
}

// ============================================================
// 1. API KIỂM TRA SERVER
// ============================================================

app.get("/api/test", (req, res) => {
  res.json({
    message: "Server Node.js đang chạy tốt!",
  });
});

app.post("/api/academia/sinhvien-theo-lop", async (req, res) => {
  const classId = String(req.body?.Id ?? "").trim();
  const validClassIds = new Set([
    "ITK46A",
    "ITK46B",
    "ITK47A",
    "ITK47B",
    "ITK47C",
    "ITK48A",
    "ITK48B",
    "ITK49A",
    "ITK49B",
    "ITK49C",
  ]);
  if (!validClassIds.has(classId)) {
    return res.status(400).json({ message: "Mã lớp không hợp lệ." });
  }

  try {
    const upstream = await fetch(DLU_STUDENT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": DLU_STUDENT_API_KEY,
      },
      body: JSON.stringify({ Id: classId }),
      signal: AbortSignal.timeout(15000),
    });
    const responseBody = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      console.error("API đào tạo trả lỗi:", upstream.status, responseBody);
      return res.status(upstream.status).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          `API đào tạo trả mã lỗi ${upstream.status}.`,
      });
    }
    if (
      !responseBody ||
      responseBody.ok === false ||
      Number(responseBody.status) >= 400
    ) {
      markAcademicApiError(
        responseBody?.message ||
          responseBody?.Message ||
          "API danh sách sinh viên trả dữ liệu không hợp lệ.",
      );
      return res.status(502).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          "API đào tạo trả dữ liệu không hợp lệ.",
      });
    }
    markAcademicApiSuccess();
    res.set("Cache-Control", "no-store");
    res.json(responseBody);
  } catch (error) {
    markAcademicApiError(
      error?.message || "Không kết nối được API danh sách sinh viên.",
    );
    console.error("Lỗi gọi API danh sách sinh viên theo lớp:", error);
    res.status(502).json({
      message:
        error?.name === "TimeoutError"
          ? "API đào tạo phản hồi quá thời gian chờ."
          : "Backend không kết nối được API đào tạo.",
    });
  }
});

const ACADEMIC_CLASS_IDS = [
  "ITK46A",
  "ITK46B",
  "ITK47A",
  "ITK47B",
  "ITK47C",
  "ITK48A",
  "ITK48B",
  "ITK49A",
  "ITK49B",
  "ITK49C",
];
const academicStudentContextCache = new Map();

async function findAcademicStudentContext(studentId) {
  const cacheKey = String(studentId).trim();
  const cached = academicStudentContextCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const idCohort = /^(?:\d{2})(46|47|48|49)/.exec(cacheKey)?.[1];
  const candidates = idCohort
    ? ACADEMIC_CLASS_IDS.filter((classId) =>
        classId.startsWith(`ITK${idCohort}`),
      )
    : ACADEMIC_CLASS_IDS;
  const outcomes = await Promise.allSettled(
    candidates.map(async (classId) => {
      const response = await fetch(DLU_STUDENT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": DLU_STUDENT_API_KEY,
        },
        body: JSON.stringify({ Id: classId }),
        signal: AbortSignal.timeout(15000),
      });
      const payload = await response.json().catch(() => null);
      if (
        !response.ok ||
        !payload ||
        payload.ok === false ||
        Number(payload.status) >= 400
      ) {
        throw new Error(
          payload?.message ||
            payload?.Message ||
            `Không tải được danh sách ${classId} từ API đào tạo.`,
        );
      }
      const rows = Array.isArray(payload.body)
        ? payload.body
        : Array.isArray(payload.data)
          ? payload.data
          : [];
      const student = rows.find(
        (row) =>
          String(row.StudentID ?? row.StudentId ?? row.MSSV ?? "").trim() ===
          cacheKey,
      );
      return student ? { classId, student } : null;
    }),
  );
  const match =
    outcomes.find((outcome) => outcome.status === "fulfilled" && outcome.value)
      ?.value ?? null;
  if (match) {
    academicStudentContextCache.set(cacheKey, {
      value: match,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    markAcademicApiSuccess();
    return match;
  }
  const failures = outcomes.filter((outcome) => outcome.status === "rejected");
  if (failures.length === outcomes.length) {
    const firstError = failures[0]?.reason;
    throw new Error(
      firstError instanceof Error
        ? firstError.message
        : "Không kết nối được API danh sách sinh viên.",
    );
  }
  return null;
}

app.get("/api/academia/student-context/:mssv", async (req, res) => {
  const studentId = String(req.params.mssv ?? "").trim();
  if (!/^[A-Za-z0-9]{5,12}$/.test(studentId))
    return res
      .status(400)
      .json({ success: false, message: "Mã sinh viên không hợp lệ." });
  try {
    const context = await findAcademicStudentContext(studentId);
    if (!context)
      return res.status(404).json({
        success: false,
        message:
          "Không tìm thấy sinh viên trong danh sách lớp của API đào tạo.",
      });
    const cohort = Number(/ITK(\d{2})/.exec(context.classId)?.[1] ?? 0);
    const programId = String(
      context.student.StudyProgramID ??
        context.student.StudyProgramId ??
        (cohort ? `CQ${cohort - 24}CT` : ""),
    ).trim();
    if (!programId)
      return res.status(502).json({
        success: false,
        message: "API chưa xác định được chương trình đào tạo của sinh viên.",
      });
    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      studentId,
      classCode: context.classId,
      programId,
      student: context.student,
    });
  } catch (error) {
    markAcademicApiError(
      error?.message || "Không tải được thông tin sinh viên từ API đào tạo.",
    );
    return res.status(502).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Không tải được thông tin sinh viên từ API đào tạo.",
    });
  }
});

app.post("/api/academia/diem-theo-lop", async (req, res) => {
  const classId = String(req.body?.Id ?? "").trim();
  const yearStudy = String(req.body?.YearStudy ?? "").trim();
  const termId = String(req.body?.TermId ?? "").trim();
  const validClassIds = new Set([
    "ITK46A",
    "ITK46B",
    "ITK47A",
    "ITK47B",
    "ITK47C",
    "ITK48A",
    "ITK48B",
    "ITK49A",
    "ITK49B",
    "ITK49C",
  ]);
  if (
    !validClassIds.has(classId) ||
    !/^\d{4}-\d{4}$/.test(yearStudy) ||
    !/^HK\d{2}$/i.test(termId)
  ) {
    return res
      .status(400)
      .json({ message: "Năm học, học kỳ hoặc mã lớp không hợp lệ." });
  }

  try {
    const upstream = await fetch(DLU_GRADE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": DLU_STUDENT_API_KEY,
      },
      body: JSON.stringify({
        YearStudy: yearStudy,
        TermId: termId,
        Id: classId,
      }),
      signal: AbortSignal.timeout(20000),
    });
    const responseBody = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      console.error("API điểm đào tạo trả lỗi:", upstream.status, responseBody);
      return res.status(upstream.status).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          `API điểm đào tạo trả mã lỗi ${upstream.status}.`,
      });
    }
    if (
      !responseBody ||
      responseBody.ok === false ||
      Number(responseBody.status) >= 400
    ) {
      markAcademicApiError(
        responseBody?.message ||
          responseBody?.Message ||
          "API điểm trả dữ liệu không hợp lệ.",
      );
      return res.status(502).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          "API điểm đào tạo trả dữ liệu không hợp lệ.",
      });
    }
    markAcademicApiSuccess();
    res.set("Cache-Control", "no-store");
    res.json(responseBody);
  } catch (error) {
    markAcademicApiError(error?.message || "Không kết nối được API điểm.");
    console.error("Lỗi gọi API điểm học tập theo lớp:", error);
    res.status(502).json({
      message:
        error?.name === "TimeoutError"
          ? "API điểm đào tạo phản hồi quá thời gian chờ."
          : "Backend không kết nối được API điểm đào tạo.",
    });
  }
});

app.post("/api/academia/bang-diem-sinh-vien", async (req, res) => {
  const studentId = String(req.body?.p1 ?? "").trim();
  const programId = String(req.body?.p2 ?? "").trim();
  const validProgramIds = new Set([
    "CQ25CT",
    "CQ24CT",
    "CQ23CT",
    "CQ23CT-PM",
    "CQ23CT-MMT",
    "CQ22CT",
    "CQ22CT-PM",
    "CQ22CT-MMT",
  ]);
  if (
    !/^[A-Za-z0-9]{5,12}$/.test(studentId) ||
    !validProgramIds.has(programId)
  ) {
    return res.status(400).json({
      message: "Mã sinh viên hoặc chương trình đào tạo không hợp lệ.",
    });
  }

  try {
    const upstream = await fetch(DLU_STUDENT_TRANSCRIPT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": DLU_STUDENT_API_KEY,
      },
      body: JSON.stringify({
        p1: studentId,
        p2: programId,
        p3: "ALL",
        p4: "ALL",
      }),
      signal: AbortSignal.timeout(20000),
    });
    const responseBody = await upstream.json().catch(() => null);
    if (
      !upstream.ok ||
      !responseBody ||
      responseBody.ok === false ||
      Number(responseBody.status) >= 400
    ) {
      markAcademicApiError(
        responseBody?.message ||
          responseBody?.Message ||
          `API bảng điểm trả mã lỗi ${upstream.status}.`,
      );
      return res.status(upstream.ok ? 502 : upstream.status).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          `API bảng điểm trả mã lỗi ${upstream.status}.`,
      });
    }
    markAcademicApiSuccess();
    res.set("Cache-Control", "no-store");
    res.json(responseBody);
  } catch (error) {
    markAcademicApiError(error?.message || "Không kết nối được API bảng điểm.");
    console.error("Lỗi gọi API bảng điểm chi tiết sinh viên:", error);
    res.status(502).json({
      message:
        error?.name === "TimeoutError"
          ? "API bảng điểm phản hồi quá thời gian chờ."
          : "Backend không kết nối được API bảng điểm.",
    });
  }
});

app.post("/api/academia/hoc-phan-theo-chuong-trinh", async (req, res) => {
  const programId = String(req.body?.p1 ?? "").trim();
  const validProgramIds = new Set([
    "CQ25CT",
    "CQ24CT",
    "CQ23CT",
    "CQ23CT-PM",
    "CQ23CT-MMT",
    "CQ22CT",
    "CQ22CT-PM",
    "CQ22CT-MMT",
  ]);
  if (!validProgramIds.has(programId)) {
    return res
      .status(400)
      .json({ message: "Mã chương trình đào tạo không hợp lệ." });
  }

  try {
    const upstream = await fetch(DLU_PROGRAM_COURSES_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": DLU_STUDENT_API_KEY,
      },
      body: JSON.stringify({ p1: programId }),
      signal: AbortSignal.timeout(20000),
    });
    const responseBody = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      console.error(
        "API chương trình đào tạo trả lỗi:",
        upstream.status,
        responseBody,
      );
      return res.status(upstream.status).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          `API chương trình đào tạo trả mã lỗi ${upstream.status}.`,
      });
    }
    if (
      !responseBody ||
      responseBody.ok === false ||
      Number(responseBody.status) >= 400
    ) {
      markAcademicApiError(
        responseBody?.message ||
          responseBody?.Message ||
          "API chương trình đào tạo trả dữ liệu không hợp lệ.",
      );
      return res.status(502).json({
        message:
          responseBody?.message ||
          responseBody?.Message ||
          "API chương trình đào tạo trả dữ liệu không hợp lệ.",
      });
    }
    markAcademicApiSuccess();
    res.set("Cache-Control", "no-store");
    res.json(responseBody);
  } catch (error) {
    markAcademicApiError(
      error?.message || "Không kết nối được API chương trình đào tạo.",
    );
    console.error("Lỗi gọi API học phần theo chương trình:", error);
    res.status(502).json({
      message:
        error?.name === "TimeoutError"
          ? "API chương trình đào tạo phản hồi quá thời gian chờ."
          : "Backend không kết nối được API chương trình đào tạo.",
    });
  }
});

app.get(
  "/api/admin/tongquan/hoat-dong",
  requireAdminSession(),
  async (_req, res) => {
    try {
      const pool = await poolPromise;
      const result = await pool.request().query(`
        SELECT TOP (20)
          nk.MaNhatKy AS id,
          nk.LoaiHoatDong AS type,
          nk.TieuDe AS title,
          nk.NoiDung AS text,
          COALESCE(NULLIF(LTRIM(RTRIM(qtv.HoTen)), N''), N'Quản trị viên') AS adminName,
          nk.NgayTao AS happenedAt
        FROM NHATKYHOATDONG nk
        LEFT JOIN QUANTRIVIEN qtv ON qtv.MaAdmin = nk.MaAdmin
        ORDER BY nk.NgayTao DESC, nk.MaNhatKy DESC
      `);
      res.set("Cache-Control", "no-store");
      res.json(
        result.recordset.map((row) => ({
          id: Number(row.id),
          type: String(row.type).trim(),
          title: String(row.title).trim(),
          text: String(row.text || "").trim(),
          adminName: String(row.adminName).trim(),
          happenedAt: row.happenedAt,
        })),
      );
    } catch (error) {
      console.error("Lỗi GET /api/admin/tongquan/hoat-dong:", error);
      res.status(500).json({
        success: false,
        message: "Không thể tải hoạt động gần đây.",
      });
    }
  },
);

app.get(
  "/api/admin/tongquan/system-health",
  requireAdminSession(true),
  (_req, res) => {
    const now = Date.now();
    const onlineAdmins = Array.from(adminSessions.values()).filter(
      (session) => session.expiresAt > now,
    ).length;
    res.set("Cache-Control", "no-store");
    res.json({
      onlineAdmins,
      lastSyncAt: lastAcademicApiSyncAt,
      recentError: recentAcademicApiError,
    });
  },
);

app.post("/api/sinhvien/login", async (req, res) => {
  const identifier = String(req.body?.identifier ?? "").trim();
  const password = String(req.body?.password ?? "");
  if (
    !identifier ||
    !password ||
    identifier.length > 100 ||
    password.length > 255
  ) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng nhập MSSV/email và mật khẩu.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("Identifier", sql.VarChar(100), identifier)
      .input("Password", sql.VarChar(255), password).query(`
        SELECT TOP (1)
          RTRIM(MSSV) AS MSSV,
          Ho, TenLot, Ten, HoTen, GioiTinh, Email,
          CONVERT(varchar(10), NgaySinh, 23) AS NgaySinh,
          TrangThai, NgayTao
        FROM SINHVIEN
        WHERE (RTRIM(MSSV) = @Identifier OR Email = @Identifier)
          AND MatKhau = @Password;
      `);
    const row = result.recordset[0];
    if (!row) {
      return res.status(401).json({
        success: false,
        message: "MSSV/email hoặc mật khẩu không đúng.",
      });
    }
    const status = String(row.TrangThai ?? "").trim();
    if (["Tạm khóa", "Đình chỉ", "Thôi học"].includes(status)) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản hiện không được phép đăng nhập.",
      });
    }
    const statusMap = {
      "Hoạt động": "active",
      "Cảnh báo": "warning",
      "Bảo lưu": "reserved",
      "Tốt nghiệp": "graduated",
    };
    const dob = String(row.NgaySinh ?? "").trim();
    return res.json({
      success: true,
      student: {
        id: String(row.MSSV).trim(),
        name: String(row.HoTen ?? "").trim(),
        gender: String(row.GioiTinh ?? "Nam").trim() || "Nam",
        dateOfBirth: dob
          ? `${dob.slice(8, 10)}/${dob.slice(5, 7)}/${dob.slice(0, 4)}`
          : "",
        email: String(row.Email ?? "").trim(),
        password: "",
        class: "",
        classCode: "",
        major: "",
        faculty: "",
        year: 1,
        status: statusMap[status] ?? "active",
        gpa: 0,
        attendance: 0,
        credits: 0,
        failedCourses: 0,
        debtCredits: 0,
        dGrades: 0,
        warningLevel: 0,
        hasGradedCourses: false,
        createdAt: row.NgayTao
          ? new Date(row.NgayTao).toLocaleDateString("vi-VN")
          : "",
      },
    });
  } catch (error) {
    console.error("Lỗi POST /api/sinhvien/login:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể xác thực tài khoản sinh viên.",
    });
  }
});

app.get("/api/sinhvien/:mssv/muc-tieu-hoc-tap", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10)
    return res
      .status(400)
      .json({ success: false, message: "Mã sinh viên không hợp lệ." });
  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MSSV", sql.Char(10), mssv)
      .query(`
      SET NOCOUNT ON;
      SELECT TOP (10) MaKichBan, GpaMucTieu, TinChiMucTieu, NgayTao, NgayCapNhat
      FROM dbo.KICHBANHOCTAP WHERE RTRIM(MSSV) = @MSSV
      ORDER BY NgayCapNhat DESC, MaKichBan DESC;
    `);
    const history = result.recordset.map((row) => ({
      id: Number(row.MaKichBan),
      gpa: row.GpaMucTieu == null ? "" : String(row.GpaMucTieu),
      credits: row.TinChiMucTieu == null ? "" : String(row.TinChiMucTieu),
      createdAt: row.NgayTao,
      updatedAt: row.NgayCapNhat,
    }));
    const row = history[0] ?? null;
    return res.json({ success: true, goal: row, history });
  } catch (error) {
    console.error("Lỗi GET mục tiêu học tập:", error);
    return res.status(500).json({
      success: false,
      message:
        "Không thể tải mục tiêu học tập. Kiểm tra bảng KICHBANHOCTAP trong DB.",
    });
  }
});

app.put("/api/sinhvien/:mssv/muc-tieu-hoc-tap", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  const rawGpa = req.body?.gpa;
  const rawCredits = req.body?.credits;
  const gpa = rawGpa === "" || rawGpa == null ? null : Number(rawGpa);
  const credits =
    rawCredits === "" || rawCredits == null ? null : Number(rawCredits);
  if (!mssv || mssv.length > 10)
    return res
      .status(400)
      .json({ success: false, message: "Mã sinh viên không hợp lệ." });
  if (gpa != null && (!Number.isFinite(gpa) || gpa < 0 || gpa > 4))
    return res
      .status(400)
      .json({ success: false, message: "GPA mục tiêu phải từ 0 đến 4." });
  if (
    credits != null &&
    (!Number.isInteger(credits) || credits < 1 || credits > 300)
  )
    return res
      .status(400)
      .json({ success: false, message: "Tín chỉ mục tiêu phải từ 1 đến 300." });
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("GpaMucTieu", sql.Decimal(3, 2), gpa)
      .input("TinChiMucTieu", sql.Int, credits).query(`
        SET NOCOUNT ON;
        DECLARE @MaKichBan bigint;
        SELECT TOP (1) @MaKichBan = MaKichBan FROM dbo.KICHBANHOCTAP
        WHERE RTRIM(MSSV) = @MSSV ORDER BY NgayCapNhat DESC, MaKichBan DESC;
        IF @MaKichBan IS NULL OR NOT EXISTS (
          SELECT 1 FROM dbo.KICHBANHOCTAP WHERE MaKichBan = @MaKichBan
            AND ((GpaMucTieu = @GpaMucTieu) OR (GpaMucTieu IS NULL AND @GpaMucTieu IS NULL))
        )
          INSERT INTO dbo.KICHBANHOCTAP (MSSV, TenKichBan, GpaMucTieu, TinChiMucTieu)
          VALUES (@MSSV, N'Mục tiêu học tập', @GpaMucTieu, @TinChiMucTieu);
        ELSE
          UPDATE dbo.KICHBANHOCTAP SET TinChiMucTieu = @TinChiMucTieu,
            NgayCapNhat = SYSDATETIME() WHERE MaKichBan = @MaKichBan;
        SELECT TOP (10) MaKichBan, GpaMucTieu, TinChiMucTieu, NgayTao, NgayCapNhat
        FROM dbo.KICHBANHOCTAP WHERE RTRIM(MSSV) = @MSSV
        ORDER BY NgayCapNhat DESC, MaKichBan DESC;
      `);
    const history = result.recordset.map((row) => ({
      id: Number(row.MaKichBan),
      gpa: row.GpaMucTieu == null ? "" : String(row.GpaMucTieu),
      credits: row.TinChiMucTieu == null ? "" : String(row.TinChiMucTieu),
      createdAt: row.NgayTao,
      updatedAt: row.NgayCapNhat,
    }));
    return res.json({ success: true, goal: history[0] ?? null, history });
  } catch (error) {
    console.error("Lỗi PUT mục tiêu học tập:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể lưu mục tiêu. Kiểm tra bảng KICHBANHOCTAP trong DB.",
    });
  }
});

app.get("/api/sinhvien/:mssv/ho-so", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT
          RTRIM(sv.MSSV) AS MSSV,
          COALESCE(NULLIF(LTRIM(RTRIM(sv.HoTen)), N''), LTRIM(RTRIM(CONCAT(sv.Ho, N' ', sv.TenLot, N' ', sv.Ten)))) AS HoTen,
          sv.Email,
          CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
          LTRIM(RTRIM(sv.GioiTinh)) AS GioiTinh,
          LTRIM(RTRIM(sv.TrangThai)) AS TrangThai,
          CAST(1 AS int) AS NamHoc,
          CAST('' AS varchar(20)) AS KhoaHoc,
          CAST('' AS char(10)) AS MaLop,
          CAST('' AS nvarchar(50)) AS TenLop,
          CAST('' AS nvarchar(100)) AS TenNganh,
          CAST('' AS nvarchar(100)) AS TenKhoa,
          CAST(0 AS decimal(4,2)) AS GPA,
          CAST(0 AS int) AS TinChiDat,
          CAST(0 AS int) AS TongTinChiCoDiem,
          CAST(NULL AS decimal(5,2)) AS DiemDanh
        FROM SINHVIEN sv
        WHERE RTRIM(sv.MSSV) = @MSSV
      `);

    const row = result.recordset[0];
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên.",
      });
    }

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      profile: {
        id: String(row.MSSV).trim(),
        name: String(row.HoTen ?? "").trim(),
        email: String(row.Email ?? "").trim(),
        dateOfBirth: String(row.NgaySinh ?? "").trim(),
        gender: String(row.GioiTinh ?? "").trim(),
        status: String(row.TrangThai ?? "").trim(),
        year: Number(row.NamHoc ?? 1),
        cohort: String(row.KhoaHoc ?? "").trim(),
        classCode: String(row.MaLop ?? "").trim(),
        className: String(row.TenLop ?? "").trim(),
        major: String(row.TenNganh ?? "").trim(),
        faculty: String(row.TenKhoa ?? "").trim(),
        academic: {
          gpa: Number(row.GPA ?? 0),
          earnedCredits: Number(row.TinChiDat ?? 0),
          gradedCredits: Number(row.TongTinChiCoDiem ?? 0),
          attendance: row.DiemDanh == null ? null : Number(row.DiemDanh),
        },
      },
    });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/ho-so:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải hồ sơ sinh viên.",
    });
  }
});

app.put("/api/sinhvien/:mssv/ho-so", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  const currentPassword = req.body?.MatKhauHienTai;
  const gender = String(req.body?.GioiTinh ?? "").trim();
  const dateOfBirthInput = String(req.body?.NgaySinh ?? "").trim();

  if (
    !mssv ||
    mssv.length > 10 ||
    typeof currentPassword !== "string" ||
    !currentPassword
  ) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên và mật khẩu hiện tại là bắt buộc.",
    });
  }
  if (gender && !["Nam", "Nữ", "Khác"].includes(gender)) {
    return res.status(400).json({
      success: false,
      message: "Giới tính không hợp lệ.",
    });
  }
  const dateOfBirth = dateOfBirthInput
    ? parseVietnameseDate(dateOfBirthInput)
    : null;
  if (dateOfBirthInput && !dateOfBirth) {
    return res.status(400).json({
      success: false,
      message: "Ngày sinh không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const request = pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MatKhauHienTai", sql.VarChar(255), currentPassword)
      .input("GioiTinh", sql.NVarChar(10), gender || null)
      .input("NgaySinh", sql.Date, dateOfBirth);

    const result = await request.query(`
      UPDATE SINHVIEN
      SET GioiTinh = @GioiTinh,
        NgaySinh = @NgaySinh
      WHERE RTRIM(MSSV) = @MSSV
        AND MatKhau = @MatKhauHienTai
    `);
    if (!result.rowsAffected[0]) {
      const student = await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .query(
          "SELECT 1 AS ExistsFlag FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV",
        );
      return res.status(student.recordset.length ? 401 : 404).json({
        success: false,
        message: student.recordset.length
          ? "Mật khẩu hiện tại không đúng."
          : "Không tìm thấy sinh viên.",
      });
    }

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      message: "Cập nhật hồ sơ thành công.",
    });
  } catch (error) {
    console.error("Lỗi PUT /api/sinhvien/:mssv/ho-so:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật hồ sơ sinh viên.",
    });
  }
});

app.put("/api/sinhvien/:mssv/matkhau", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  const currentPassword = req.body?.MatKhauHienTai;
  const newPassword = req.body?.MatKhauMoi;
  if (
    !mssv ||
    mssv.length > 10 ||
    typeof currentPassword !== "string" ||
    !currentPassword ||
    typeof newPassword !== "string" ||
    newPassword.length < 6 ||
    newPassword.length > 255
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Thông tin không hợp lệ; mật khẩu mới phải có từ 6 đến 255 ký tự.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MatKhauHienTai", sql.VarChar(255), currentPassword)
      .input("MatKhauMoi", sql.VarChar(255), newPassword).query(`
        UPDATE SINHVIEN
        SET MatKhau = @MatKhauMoi
        WHERE RTRIM(MSSV) = @MSSV
          AND MatKhau = @MatKhauHienTai
      `);

    if (!result.rowsAffected[0]) {
      const student = await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .query(
          "SELECT 1 AS ExistsFlag FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV",
        );
      return res.status(student.recordset.length ? 401 : 404).json({
        success: false,
        message: student.recordset.length
          ? "Mật khẩu hiện tại không đúng."
          : "Không tìm thấy sinh viên.",
      });
    }

    res.set("Cache-Control", "no-store");
    return res.json({ success: true, message: "Đổi mật khẩu thành công." });
  } catch (error) {
    console.error("Lỗi PUT /api/sinhvien/:mssv/matkhau:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể đổi mật khẩu sinh viên.",
    });
  }
});

// ============================================================
// 3. API ĐĂNG NHẬP QUẢN TRỊ VIÊN
// ============================================================

app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    // --------------------------------------------------------
    // Kiểm tra dữ liệu gửi lên
    // --------------------------------------------------------

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập tên đăng nhập và mật khẩu.",
      });
    }

    console.log("🔐 Đang kiểm tra tài khoản admin:", username);

    // --------------------------------------------------------
    // Kết nối SQL Server
    // --------------------------------------------------------

    const pool = await poolPromise;

    // --------------------------------------------------------
    // Truy vấn tài khoản
    // --------------------------------------------------------

    const result = await pool
      .request()

      .input("username", sql.VarChar(50), username.trim())

      .input("password", sql.VarChar(255), password).query(`
        SELECT
          MaAdmin,
          HoTen,
          TenTaiKhoan,
          VaiTro
        FROM QUANTRIVIEN
        WHERE TenTaiKhoan = @username
          AND MatKhau = @password
      `);

    // --------------------------------------------------------
    // Không tìm thấy tài khoản
    // --------------------------------------------------------

    if (result.recordset.length === 0) {
      console.log("❌ Đăng nhập thất bại:", username);

      return res.status(401).json({
        success: false,
        message: "Tên đăng nhập hoặc mật khẩu không đúng.",
      });
    }

    // --------------------------------------------------------
    // Đăng nhập thành công
    // --------------------------------------------------------

    const admin = result.recordset[0];
    await recordAdminActivity(pool, {
      adminId: Number(admin.MaAdmin),
      type: "HeThong",
      title: "Đăng nhập hệ thống",
      content: `${String(admin.HoTen || admin.TenTaiKhoan).trim()} đã đăng nhập.`,
    });
    const sessionToken = crypto.randomBytes(32).toString("hex");
    adminSessions.set(sessionToken, {
      adminId: Number(admin.MaAdmin),
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    });

    console.log(
      "✅ Admin đăng nhập thành công:",
      admin.TenTaiKhoan,
      "| Vai trò:",
      admin.VaiTro,
    );

    return res.json({
      success: true,

      message: "Đăng nhập thành công!",

      admin: admin,
      sessionToken,
    });
  } catch (err) {
    console.error("❌ Lỗi đăng nhập admin:", err);

    return res.status(500).json({
      success: false,

      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

function mapAdminRow(row) {
  return {
    id: String(row.MaAdmin),
    name: String(row.HoTen || "").trim(),
    username: String(row.TenTaiKhoan || "").trim(),
    password: String(row.MatKhauHienThi ?? ""),
    createdAt: row.NgayTao
      ? new Date(row.NgayTao).toLocaleDateString("vi-VN")
      : "",
    role:
      String(row.VaiTro || "").trim() === "System Master" ? "master" : "staff",
  };
}

function requireAdminSession(masterOnly = false) {
  return async (req, res, next) => {
    try {
      const authorization = String(req.headers.authorization || "");
      const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || "";
      const session = adminSessions.get(token);
      if (!session || session.expiresAt <= Date.now()) {
        adminSessions.delete(token);
        return res.status(401).json({
          success: false,
          message: "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.",
        });
      }

      const pool = await poolPromise;
      const result = await pool
        .request()
        .input("MaAdmin", sql.Int, session.adminId)
        .query(
          `SELECT MaAdmin, VaiTro FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`,
        );
      const admin = result.recordset[0];
      if (!admin) {
        adminSessions.delete(token);
        return res.status(401).json({
          success: false,
          message: "Tài khoản quản trị viên không còn tồn tại.",
        });
      }
      const isMaster = String(admin.VaiTro).trim() === "System Master";
      if (masterOnly && !isMaster) {
        return res.status(403).json({
          success: false,
          message: "Chỉ System Master mới có quyền này.",
        });
      }
      req.adminSession = { id: Number(admin.MaAdmin), isMaster, token };
      next();
    } catch (error) {
      console.error("Lỗi xác thực phiên quản trị:", error);
      res.status(500).json({
        success: false,
        message: "Không thể xác thực phiên quản trị.",
      });
    }
  };
}

app.post("/api/admin/logout", requireAdminSession(), async (req, res) => {
  try {
    await recordAdminActivity(await poolPromise, {
      adminId: req.adminSession.id,
      type: "HeThong",
      title: "Đăng xuất hệ thống",
      content: "Quản trị viên đã đăng xuất.",
    });
  } catch (error) {
    console.error("Lỗi ghi nhật ký đăng xuất:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể ghi nhận hoạt động đăng xuất.",
    });
  }
  adminSessions.delete(req.adminSession.token);
  res.json({ success: true, message: "Đã đăng xuất." });
});

app.get("/api/admin/session", requireAdminSession(), async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaAdmin", sql.Int, req.adminSession.id).query(`
        SELECT MaAdmin, HoTen, TenTaiKhoan, VaiTro, NgayTao,
          CAST(NULL AS VARCHAR(255)) AS MatKhauHienThi
        FROM QUANTRIVIEN
        WHERE MaAdmin = @MaAdmin
      `);
    const admin = result.recordset[0];
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản quản trị viên.",
      });
    }
    res.set("Cache-Control", "no-store");
    res.json({ success: true, admin: mapAdminRow(admin) });
  } catch (error) {
    console.error("Lỗi GET /api/admin/session:", error);
    res.status(500).json({
      success: false,
      message: "Không thể khôi phục phiên quản trị.",
    });
  }
});

app.get("/api/admins", requireAdminSession(true), async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaAdmin", sql.Int, req.adminSession.id).query(`
      SELECT MaAdmin, HoTen, TenTaiKhoan, VaiTro, NgayTao,
        CASE WHEN MaAdmin = @MaAdmin THEN MatKhau ELSE NULL END AS MatKhauHienThi
      FROM QUANTRIVIEN
      ORDER BY CASE WHEN VaiTro = 'System Master' THEN 0 ELSE 1 END, MaAdmin
    `);
    res.json(result.recordset.map(mapAdminRow));
  } catch (error) {
    console.error("Lỗi GET /api/admins:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải danh sách quản trị viên.",
    });
  }
});

app.post("/api/admins", requireAdminSession(true), async (req, res) => {
  try {
    const pool = await poolPromise;
    const name = String(req.body?.HoTen ?? "").trim();
    const username = String(req.body?.TenTaiKhoan ?? "").trim();
    const password = String(req.body?.MatKhau ?? "");
    if (
      !name ||
      name.length > 100 ||
      !username ||
      username.length > 50 ||
      password.length < 6 ||
      password.length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "Họ tên, tài khoản và mật khẩu tối thiểu 6 ký tự là bắt buộc.",
      });
    }
    const result = await pool
      .request()
      .input("HoTen", sql.NVarChar(100), name)
      .input("TenTaiKhoan", sql.VarChar(50), username)
      .input("MatKhau", sql.VarChar(255), password)
      .input("VaiTro", sql.VarChar(20), "Staff Admin").query(`
        INSERT INTO QUANTRIVIEN (HoTen, TenTaiKhoan, MatKhau, VaiTro)
        OUTPUT INSERTED.MaAdmin, INSERTED.HoTen, INSERTED.TenTaiKhoan, INSERTED.VaiTro, INSERTED.NgayTao
        VALUES (@HoTen, @TenTaiKhoan, @MatKhau, @VaiTro)
      `);
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "HeThong",
      title: "Thêm tài khoản quản trị",
      content: `Đã tạo tài khoản quản trị viên ${name} (${username}).`,
    });
    res.status(201).json({
      success: true,
      admin: mapAdminRow(result.recordset[0]),
      message: "Đã thêm quản trị viên.",
    });
  } catch (error) {
    console.error("Lỗi POST /api/admins:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res
        .status(409)
        .json({ success: false, message: "Tên tài khoản đã tồn tại." });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể thêm quản trị viên." });
  }
});

app.put("/api/admins/:id", requireAdminSession(true), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1)
    return res
      .status(400)
      .json({ success: false, message: "Mã quản trị viên không hợp lệ." });
  try {
    const pool = await poolPromise;
    const name = String(req.body?.HoTen ?? "").trim();
    const username = String(req.body?.TenTaiKhoan ?? "").trim();
    const newPassword =
      req.body?.MatKhauMoi == null ? "" : String(req.body.MatKhauMoi);
    if (
      !name ||
      name.length > 100 ||
      !username ||
      username.length > 50 ||
      (newPassword.length > 0 &&
        (newPassword.length < 6 || newPassword.length > 255))
    ) {
      return res.status(400).json({
        success: false,
        message: "Họ tên hoặc tài khoản không hợp lệ.",
      });
    }
    const target = await pool
      .request()
      .input("MaAdmin", sql.Int, id)
      .query(`SELECT VaiTro FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`);
    if (!target.recordset.length)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy quản trị viên." });
    if (target.recordset[0].VaiTro === "System Master") {
      return res.status(403).json({
        success: false,
        message: "Không thể sửa tài khoản System Master mặc định.",
      });
    }
    const updated = await pool
      .request()
      .input("MaAdmin", sql.Int, id)
      .input("HoTen", sql.NVarChar(100), name)
      .input("TenTaiKhoan", sql.VarChar(50), username)
      .input("MatKhauMoi", sql.VarChar(255), newPassword || null).query(`
        UPDATE QUANTRIVIEN
        SET HoTen = @HoTen,
            TenTaiKhoan = @TenTaiKhoan,
            MatKhau = COALESCE(@MatKhauMoi, MatKhau)
        OUTPUT INSERTED.MaAdmin, INSERTED.HoTen, INSERTED.TenTaiKhoan, INSERTED.VaiTro, INSERTED.NgayTao
        WHERE MaAdmin = @MaAdmin
      `);
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "HeThong",
      title: "Cập nhật tài khoản quản trị",
      content: `Đã cập nhật tài khoản quản trị viên ${name} (${username}).`,
    });
    res.json({
      success: true,
      admin: mapAdminRow(updated.recordset[0]),
      message: newPassword
        ? "Đã cập nhật thông tin và mật khẩu quản trị viên."
        : "Đã cập nhật quản trị viên.",
    });
  } catch (error) {
    console.error("Lỗi PUT /api/admins/:id:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res
        .status(409)
        .json({ success: false, message: "Tên tài khoản đã tồn tại." });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể cập nhật quản trị viên." });
  }
});

app.delete("/api/admins/:id", requireAdminSession(true), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1)
    return res
      .status(400)
      .json({ success: false, message: "Mã quản trị viên không hợp lệ." });
  try {
    const pool = await poolPromise;
    const target = await pool
      .request()
      .input("MaAdmin", sql.Int, id)
      .query(
        `SELECT HoTen, TenTaiKhoan, VaiTro FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`,
      );
    if (!target.recordset.length)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy quản trị viên." });
    if (target.recordset[0].VaiTro === "System Master") {
      return res.status(403).json({
        success: false,
        message: "Không thể xóa tài khoản System Master.",
      });
    }
    await pool
      .request()
      .input("MaAdmin", sql.Int, id)
      .query(`DELETE FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`);
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "HeThong",
      title: "Xóa tài khoản quản trị",
      content: `Đã xóa tài khoản quản trị viên ${String(target.recordset[0].HoTen).trim()} (${String(target.recordset[0].TenTaiKhoan).trim()}).`,
    });
    res.json({ success: true, message: "Đã xóa quản trị viên." });
  } catch (error) {
    console.error("Lỗi DELETE /api/admins/:id:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể xóa quản trị viên." });
  }
});

app.post(
  "/api/admin/change-password",
  requireAdminSession(),
  async (req, res) => {
    const id = req.adminSession.id;
    const currentPassword = req.body?.MatKhauHienTai;
    const newPassword = req.body?.MatKhauMoi;
    if (
      typeof currentPassword !== "string" ||
      currentPassword.length === 0 ||
      currentPassword.length > 255 ||
      typeof newPassword !== "string" ||
      newPassword.length < 6 ||
      newPassword.length > 255
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Mật khẩu hiện tại là bắt buộc; mật khẩu mới phải có từ 6 đến 255 ký tự.",
      });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      });
    }
    try {
      const pool = await poolPromise;
      const result = await pool
        .request()
        .input("MaAdmin", sql.Int, id)
        .input("MatKhauHienTai", sql.VarChar(255), currentPassword)
        .input("MatKhauMoi", sql.VarChar(255), newPassword).query(`
        UPDATE QUANTRIVIEN
        SET MatKhau = @MatKhauMoi
        OUTPUT INSERTED.MaAdmin
        WHERE MaAdmin = @MaAdmin
          AND MatKhau = @MatKhauHienTai;
      `);
      if (!result.recordset.length) {
        return res.status(401).json({
          success: false,
          message:
            "Mật khẩu hiện tại không đúng hoặc tài khoản không còn tồn tại.",
        });
      }
      await recordAdminActivity(pool, {
        adminId: id,
        type: "HeThong",
        title: "Đổi mật khẩu quản trị",
        content: "Quản trị viên đã đổi mật khẩu tài khoản.",
      });
      res.json({ success: true, message: "Đã đổi mật khẩu." });
    } catch (error) {
      console.error("Lỗi POST /api/admin/change-password:", error);
      res
        .status(500)
        .json({ success: false, message: "Không thể đổi mật khẩu." });
    }
  },
);
// ============================================================
// 4. API THÊM SINH VIÊN
// ============================================================

app.post("/api/sinhvien", requireAdminSession(), async (req, res) => {
  try {
    const { MSSV, HoTen, GioiTinh, Email, NgaySinh, MatKhau, TrangThai } =
      req.body;

    // Kiểm tra dữ liệu bắt buộc
    if (!MSSV || !HoTen || !Email || !MatKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ MSSV, họ tên, email và mật khẩu.",
      });
    }

    // Tách Họ / Tên lót / Tên từ HoTen
    // Ví dụ: Nguyễn Văn Minh Anh -> Nguyễn | Văn Minh | Anh
    const hoTen = String(HoTen).trim().replace(/\s+/g, " ");
    const parts = hoTen ? hoTen.split(" ") : [];
    const ho = parts[0] || "";
    const ten = parts.length > 1 ? parts[parts.length - 1] : "";
    const tenLot = parts.length > 2 ? parts.slice(1, -1).join(" ") : "";
    const gioiTinhRaw = String(GioiTinh || "Nam").trim();
    const gioiTinh = ["Nam", "Nữ", "Khác"].includes(gioiTinhRaw)
      ? gioiTinhRaw
      : "Nam";

    const pool = await poolPromise;

    await pool
      .request()
      .input("MSSV", sql.Char(10), MSSV.trim())
      .input("Ho", sql.NVarChar(50), ho)
      .input("TenLot", sql.NVarChar(50), tenLot)
      .input("Ten", sql.NVarChar(50), ten)
      .input("HoTen", sql.NVarChar(100), hoTen)
      .input("GioiTinh", sql.NVarChar(10), gioiTinh)
      .input("Email", sql.VarChar(100), Email.trim())
      .input("NgaySinh", sql.Date, parseVietnameseDate(NgaySinh))
      .input("MatKhau", sql.VarChar(255), MatKhau)
      .input("TrangThai", sql.NVarChar(20), TrangThai || "Hoạt động").query(`
        INSERT INTO SINHVIEN
        (
          MSSV,
          Ho,
          TenLot,
          Ten,
          HoTen,
          GioiTinh,
          Email,
          NgaySinh,
          MatKhau,
          TrangThai
        )
        VALUES
        (
          @MSSV,
          @Ho,
          @TenLot,
          @Ten,
          @HoTen,
          @GioiTinh,
          @Email,
          @NgaySinh,
          @MatKhau,
          @TrangThai
        )
      `);

    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      studentId: MSSV.trim(),
      type: "SinhVien",
      title: "Thêm sinh viên",
      content: `Đã thêm sinh viên ${hoTen} (${MSSV.trim()}) vào hệ thống.`,
    });

    console.log("✅ Đã thêm sinh viên:", MSSV);

    res.status(201).json({
      success: true,
      message: "Thêm sinh viên thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi thêm sinh viên:", err);

    // MSSV hoặc Email bị trùng
    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "MSSV hoặc Email đã tồn tại.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

// ============================================================
// 5. API CẬP NHẬT SINH VIÊN
// ============================================================

app.put("/api/sinhvien/:mssv", requireAdminSession(), async (req, res) => {
  try {
    const mssv = req.params.mssv;

    const { HoTen, GioiTinh, Email, NgaySinh, MatKhau, TrangThai } = req.body;

    if (!HoTen || !Email) {
      return res.status(400).json({
        success: false,
        message: "Họ tên và email không được để trống.",
      });
    }

    // Tách họ tên để cập nhật đồng bộ 4 cột Ho, TenLot, Ten, HoTen
    const hoTen = String(HoTen).trim().replace(/\s+/g, " ");
    const parts = hoTen ? hoTen.split(" ") : [];
    const ho = parts[0] || "";
    const ten = parts.length > 1 ? parts[parts.length - 1] : "";
    const tenLot = parts.length > 2 ? parts.slice(1, -1).join(" ") : "";

    const pool = await poolPromise;

    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv.trim())
      .input("Ho", sql.NVarChar(50), ho)
      .input("TenLot", sql.NVarChar(50), tenLot)
      .input("Ten", sql.NVarChar(50), ten)
      .input("HoTen", sql.NVarChar(100), hoTen)
      .input(
        "GioiTinh",
        sql.NVarChar(10),
        ["Nam", "Nữ", "Khác"].includes(String(GioiTinh || "").trim())
          ? String(GioiTinh).trim()
          : "Nam",
      )
      .input("Email", sql.VarChar(100), Email.trim())
      .input("NgaySinh", sql.Date, parseVietnameseDate(NgaySinh))
      .input("MatKhau", sql.VarChar(255), MatKhau || null)
      .input("TrangThai", sql.NVarChar(20), TrangThai || "Hoạt động").query(`
        UPDATE SINHVIEN
        SET
          Ho = @Ho,
          TenLot = @TenLot,
          Ten = @Ten,
          HoTen = @HoTen,
          GioiTinh = @GioiTinh,
          Email = @Email,
          NgaySinh = @NgaySinh,
          TrangThai = @TrangThai,
          MatKhau =
            CASE
              WHEN @MatKhau IS NULL OR @MatKhau = ''
              THEN MatKhau
              ELSE @MatKhau
            END
        WHERE RTRIM(MSSV) = @MSSV
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên.",
      });
    }

    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      studentId: mssv.trim(),
      type: "SinhVien",
      title: "Cập nhật thông tin sinh viên",
      content: `Đã cập nhật thông tin sinh viên ${hoTen} (${mssv.trim()}).`,
    });

    console.log("✅ Đã cập nhật sinh viên:", mssv);

    res.json({
      success: true,
      message: "Cập nhật sinh viên thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi cập nhật sinh viên:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Email đã tồn tại.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

// ============================================================
// 6. API XÓA SINH VIÊN
// ============================================================

app.delete("/api/sinhvien/:mssv", requireAdminSession(), async (req, res) => {
  try {
    const mssv = req.params.mssv;

    const pool = await poolPromise;

    const result = await pool.request().input("MSSV", sql.Char(10), mssv.trim())
      .query(`
        DELETE FROM SINHVIEN
        WHERE RTRIM(MSSV) = @MSSV
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên.",
      });
    }

    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "SinhVien",
      title: "Xóa sinh viên",
      content: `Đã xóa sinh viên có mã ${mssv.trim()} khỏi hệ thống.`,
    });

    console.log("🗑️ Đã xóa sinh viên:", mssv);

    res.json({
      success: true,
      message: "Xóa sinh viên thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi xóa sinh viên:", err);

    res.status(500).json({
      success: false,
      message:
        "Không thể xóa sinh viên. Có thể sinh viên đang có dữ liệu liên quan.",
    });
  }
});
app.get("/api/nganh", async (req, res) => {
  try {
    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const result = await pool.request().query(`
      SELECT
        RTRIM(n.MaNganh) AS MaNganh,
        LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
        RTRIM(n.MaKhoa) AS MaKhoa,
        LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
        n.SoTinChiTotNghiep,
        n.ThoiGianDaoTao,
        n.GhiChu
      FROM NGANH n
      LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(n.MaKhoa)
      ORDER BY n.TenNganh ASC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error("Lỗi lấy danh sách ngành:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi kết nối CSDL khi lấy danh sách ngành.",
    });
  }
});

app.post("/api/nganh", async (req, res) => {
  try {
    const code = String(req.body.MaNganh ?? req.body.code ?? "")
      .trim()
      .toUpperCase();
    const name = String(req.body.TenNganh ?? req.body.name ?? "").trim();
    const facultyCode = String(req.body.MaKhoa ?? req.body.facultyId ?? "")
      .trim()
      .toUpperCase();
    const credits = Number(req.body.SoTinChiTotNghiep ?? req.body.credits ?? 0);
    const duration = Number(req.body.ThoiGianDaoTao ?? req.body.duration ?? 0);
    const note = String(req.body.GhiChu ?? req.body.note ?? "").trim();

    if (
      !code ||
      !name ||
      !facultyCode ||
      !Number.isInteger(credits) ||
      credits < 0 ||
      !Number.isInteger(duration) ||
      duration < 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng nhập đầy đủ mã ngành, tên ngành, khoa và thời lượng đào tạo hợp lệ.",
      });
    }
    if (code.length > 10 || name.length > 100 || note.length > 500) {
      return res.status(400).json({
        success: false,
        message:
          "Mã ngành tối đa 10 ký tự, tên ngành 100 ký tự và ghi chú 500 ký tự.",
      });
    }

    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const faculty = await pool
      .request()
      .input("MaKhoa", sql.Char(10), facultyCode)
      .query(
        `SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa FROM KHOA WHERE RTRIM(MaKhoa) = @MaKhoa`,
      );
    if (!faculty.recordset.length) {
      return res.status(400).json({
        success: false,
        message: "Khoa được chọn không tồn tại.",
      });
    }

    await pool
      .request()
      .input("MaNganh", sql.Char(10), code)
      .input("TenNganh", sql.NVarChar(100), name)
      .input("MaKhoa", sql.Char(10), faculty.recordset[0].MaKhoa)
      .input("SoTinChiTotNghiep", sql.Int, credits)
      .input("ThoiGianDaoTao", sql.Int, duration)
      .input("GhiChu", sql.NVarChar(500), note || null).query(`
        INSERT INTO NGANH
          (MaNganh, TenNganh, MaKhoa, SoTinChiTotNghiep, ThoiGianDaoTao, GhiChu)
        VALUES
          (@MaNganh, @TenNganh, @MaKhoa, @SoTinChiTotNghiep, @ThoiGianDaoTao, @GhiChu)
      `);

    res.status(201).json({ success: true, message: "Thêm ngành thành công." });
  } catch (error) {
    console.error("Lỗi thêm ngành:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã ngành đã tồn tại trong hệ thống.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Lỗi máy chủ khi thêm ngành." });
  }
});

app.put("/api/nganh/:manganh", async (req, res) => {
  try {
    const code = String(req.params.manganh ?? "")
      .trim()
      .toUpperCase();
    const name = String(req.body.TenNganh ?? req.body.name ?? "").trim();
    const facultyCode = String(req.body.MaKhoa ?? req.body.facultyId ?? "")
      .trim()
      .toUpperCase();
    const credits = Number(req.body.SoTinChiTotNghiep ?? req.body.credits ?? 0);
    const duration = Number(req.body.ThoiGianDaoTao ?? req.body.duration ?? 0);
    const note = String(req.body.GhiChu ?? req.body.note ?? "").trim();

    if (
      !code ||
      !name ||
      !facultyCode ||
      !Number.isInteger(credits) ||
      credits < 0 ||
      !Number.isInteger(duration) ||
      duration < 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng nhập đầy đủ mã ngành, tên ngành, khoa và thời lượng đào tạo hợp lệ.",
      });
    }
    if (code.length > 10 || name.length > 100 || note.length > 500) {
      return res.status(400).json({
        success: false,
        message:
          "Mã ngành tối đa 10 ký tự, tên ngành 100 ký tự và ghi chú 500 ký tự.",
      });
    }

    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const faculty = await pool
      .request()
      .input("MaKhoa", sql.Char(10), facultyCode)
      .query(
        `SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa FROM KHOA WHERE RTRIM(MaKhoa) = @MaKhoa`,
      );
    if (!faculty.recordset.length) {
      return res.status(400).json({
        success: false,
        message: "Khoa được chọn không tồn tại.",
      });
    }

    const result = await pool
      .request()
      .input("MaNganh", sql.Char(10), code)
      .input("TenNganh", sql.NVarChar(100), name)
      .input("MaKhoa", sql.Char(10), faculty.recordset[0].MaKhoa)
      .input("SoTinChiTotNghiep", sql.Int, credits)
      .input("ThoiGianDaoTao", sql.Int, duration)
      .input("GhiChu", sql.NVarChar(500), note || null).query(`
        UPDATE NGANH
        SET TenNganh = @TenNganh,
            MaKhoa = @MaKhoa,
            SoTinChiTotNghiep = @SoTinChiTotNghiep,
            ThoiGianDaoTao = @ThoiGianDaoTao,
            GhiChu = @GhiChu
        WHERE RTRIM(MaNganh) = @MaNganh
      `);

    if (!result.rowsAffected[0]) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy ngành." });
    }
    res.json({ success: true, message: "Cập nhật ngành thành công." });
  } catch (error) {
    console.error("Lỗi cập nhật ngành:", error);
    res
      .status(500)
      .json({ success: false, message: "Lỗi máy chủ khi cập nhật ngành." });
  }
});

app.delete("/api/nganh/:manganh", async (req, res) => {
  try {
    const code = String(req.params.manganh ?? "")
      .trim()
      .toUpperCase();
    if (!code) {
      return res
        .status(400)
        .json({ success: false, message: "Mã ngành không hợp lệ." });
    }

    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const classCount = await pool
      .request()
      .input("MaNganh", sql.Char(10), code)
      .query(
        `SELECT COUNT(*) AS Total FROM LOP WHERE RTRIM(MaNganh) = @MaNganh`,
      );
    if (Number(classCount.recordset[0]?.Total ?? 0) > 0) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa ngành đang có lớp trực thuộc.",
      });
    }

    const result = await pool
      .request()
      .input("MaNganh", sql.Char(10), code)
      .query(`DELETE FROM NGANH WHERE RTRIM(MaNganh) = @MaNganh`);
    if (!result.rowsAffected[0]) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy ngành." });
    }
    res.json({ success: true, message: "Xóa ngành thành công." });
  } catch (error) {
    console.error("Lỗi xóa ngành:", error);
    res
      .status(500)
      .json({ success: false, message: "Lỗi máy chủ khi xóa ngành." });
  }
});

// ============================================================
// 7. API QUẢN LÝ KHOA & CHỨC VỤ KHOA
// ============================================================

// 1) Lấy danh sách khoa kèm chức vụ (Trưởng khoa, Phó khoa)
app.get("/api/khoa", async (req, res) => {
  try {
    const pool = await poolPromise;

    // Lấy danh sách tất cả các khoa
    const facResult = await pool.request().query(`
      SELECT
        RTRIM(MaKhoa) AS MaKhoa,
        TenKhoa,
        MoTa,
        NgayThanhLap
      FROM KHOA
      ORDER BY TenKhoa ASC
    `);

    // Lấy chức vụ khoa đang có hiệu lực
    const roleResult = await pool.request().query(`
      SELECT
        cvk.MaChucVu,
        RTRIM(cvk.MaKhoa) AS MaKhoa,
        RTRIM(cvk.MaGV) AS MaGV,
        LTRIM(RTRIM(gv.HoTen)) AS TenGV,
        cvk.ChucVu,
        cvk.NgayBatDau,
        cvk.NgayKetThuc
      FROM CHUCVUKHOA cvk
      INNER JOIN GIANGVIEN gv ON RTRIM(cvk.MaGV) = RTRIM(gv.MaGV)
      WHERE (cvk.NgayKetThuc IS NULL OR cvk.NgayKetThuc >= CAST(GETDATE() AS DATE))
      ORDER BY cvk.MaChucVu ASC
    `);

    const roleRows = roleResult.recordset;

    const faculties = facResult.recordset.map((fac) => {
      const roles = roleRows
        .filter((r) => r.MaKhoa === fac.MaKhoa)
        .map((r) => ({
          teacherId: r.MaGV,
          teacherName: r.TenGV,
          position: r.ChucVu === "Trưởng khoa" ? "dean" : "vice_dean",
        }));

      return {
        MaKhoa: fac.MaKhoa,
        TenKhoa: fac.TenKhoa ? fac.TenKhoa.trim() : "",
        MoTa: fac.MoTa ? fac.MoTa.trim() : "",
        NgayThanhLap: fac.NgayThanhLap,
        roles: roles,
      };
    });

    res.json(faculties);
  } catch (err) {
    console.error("❌ Lỗi lấy danh sách khoa:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi kết nối CSDL khi lấy danh sách khoa.",
    });
  }
});

// 2) Thêm khoa mới
app.post("/api/khoa", async (req, res) => {
  try {
    const cleanMaKhoa = String(req.body.MaKhoa || req.body.code || "")
      .trim()
      .toUpperCase();
    const cleanTenKhoa = String(req.body.TenKhoa || req.body.name || "").trim();
    const cleanMoTa = String(
      req.body.MoTa ?? req.body.description ?? "",
    ).trim();
    const rawNgay = req.body.NgayThanhLap || req.body.createdAt || null;
    const cleanNgay = parseVietnameseDate(rawNgay);

    if (!cleanMaKhoa || !cleanTenKhoa) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ mã khoa và tên khoa.",
      });
    }

    if (cleanMaKhoa.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Mã khoa không được vượt quá 10 ký tự.",
      });
    }

    const pool = await poolPromise;
    const request = pool.request();

    request
      .input("MaKhoa", sql.Char(10), cleanMaKhoa)
      .input("TenKhoa", sql.NVarChar(100), cleanTenKhoa)
      .input("MoTa", sql.NVarChar(sql.MAX), cleanMoTa || null)
      .input("NgayThanhLap", sql.Date, cleanNgay || null);

    await request.query(`
      INSERT INTO KHOA (MaKhoa, TenKhoa, MoTa, NgayThanhLap)
      VALUES (@MaKhoa, @TenKhoa, @MoTa, @NgayThanhLap);
    `);

    console.log("✅ Đã thêm khoa mới:", cleanMaKhoa, cleanTenKhoa);

    res.status(201).json({
      success: true,
      message: "Thêm khoa mới thành công!",
      data: {
        MaKhoa: cleanMaKhoa,
        TenKhoa: cleanTenKhoa,
        MoTa: cleanMoTa,
        NgayThanhLap: cleanNgay,
      },
    });
  } catch (err) {
    console.error("❌ Lỗi thêm khoa:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã khoa đã tồn tại trong hệ thống.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi thêm khoa.",
    });
  }
});

// 3) Cập nhật thông tin khoa & phân công chức vụ khoa
app.put("/api/khoa/:makhoa", async (req, res) => {
  try {
    const maKhoa = String(req.params.makhoa || "")
      .trim()
      .toUpperCase();

    const cleanTenKhoa =
      req.body.TenKhoa !== undefined
        ? String(req.body.TenKhoa).trim()
        : req.body.name !== undefined
          ? String(req.body.name).trim()
          : null;

    const cleanMoTa =
      req.body.MoTa !== undefined
        ? String(req.body.MoTa).trim()
        : req.body.description !== undefined
          ? String(req.body.description).trim()
          : null;

    const rawNgay = req.body.NgayThanhLap || req.body.createdAt || null;
    const cleanNgay = rawNgay ? parseVietnameseDate(rawNgay) : null;
    const roles = req.body.roles;

    const pool = await poolPromise;

    // Kiểm tra khoa tồn tại
    const checkFac = await pool.request().input("MaKhoa", sql.Char(10), maKhoa)
      .query(`
        SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa, TenKhoa
        FROM KHOA
        WHERE RTRIM(MaKhoa) = @MaKhoa;
      `);

    if (checkFac.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy khoa với mã ${maKhoa}.`,
      });
    }

    // Cập nhật thông tin bảng KHOA nếu có truyền tên hoặc mô tả
    if (cleanTenKhoa !== null || cleanMoTa !== null || cleanNgay !== null) {
      const updateReq = pool.request().input("MaKhoa", sql.Char(10), maKhoa);

      let updateQuery = "UPDATE KHOA SET ";
      const sets = [];

      if (cleanTenKhoa !== null) {
        updateReq.input("TenKhoa", sql.NVarChar(100), cleanTenKhoa);
        sets.push("TenKhoa = @TenKhoa");
      }
      if (cleanMoTa !== null) {
        updateReq.input("MoTa", sql.NVarChar(sql.MAX), cleanMoTa);
        sets.push("MoTa = @MoTa");
      }
      if (cleanNgay !== null) {
        updateReq.input("NgayThanhLap", sql.Date, cleanNgay);
        sets.push("NgayThanhLap = @NgayThanhLap");
      }

      if (sets.length > 0) {
        updateQuery += sets.join(", ") + " WHERE RTRIM(MaKhoa) = @MaKhoa;";
        await updateReq.query(updateQuery);
      }
    }

    // Cập nhật chức vụ khoa (CHUCVUKHOA) nếu có truyền roles
    if (Array.isArray(roles)) {
      // Xóa các chức vụ hiện tại của khoa này
      await pool
        .request()
        .input("MaKhoa", sql.Char(10), maKhoa)
        .query(`DELETE FROM CHUCVUKHOA WHERE RTRIM(MaKhoa) = @MaKhoa;`);

      // Thêm các chức vụ mới
      for (const r of roles) {
        const teacherId = String(r.teacherId || "").trim();
        if (!teacherId) continue;

        const posText =
          r.position === "dean" || r.position === "Trưởng khoa"
            ? "Trưởng khoa"
            : "Phó khoa";

        await pool
          .request()
          .input("MaKhoa", sql.Char(10), maKhoa)
          .input("MaGV", sql.Char(10), teacherId)
          .input("ChucVu", sql.NVarChar(30), posText).query(`
            INSERT INTO CHUCVUKHOA (MaKhoa, MaGV, ChucVu, NgayBatDau)
            VALUES (@MaKhoa, @MaGV, @ChucVu, CAST(GETDATE() AS DATE));
          `);
      }
      console.log(
        `✅ Đã cập nhật chức vụ cho khoa ${maKhoa}:`,
        roles.length,
        "chức vụ.",
      );
    }

    console.log("✅ Cập nhật thành công khoa:", maKhoa);

    res.json({
      success: true,
      message: "Cập nhật thông tin khoa thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi cập nhật khoa:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi cập nhật thông tin khoa.",
    });
  }
});

// 4) Xóa khoa
app.delete("/api/khoa/:makhoa", async (req, res) => {
  try {
    const maKhoa = String(req.params.makhoa || "")
      .trim()
      .toUpperCase();

    if (!maKhoa) {
      return res.status(400).json({
        success: false,
        message: "Mã khoa không hợp lệ.",
      });
    }

    const pool = await poolPromise;

    // Kiểm tra xem khoa có ngành học nào trực thuộc không
    const checkMajors = await pool
      .request()
      .input("MaKhoa", sql.Char(10), maKhoa).query(`
        SELECT COUNT(*) AS MajorCount
        FROM NGANH
        WHERE RTRIM(MaKhoa) = @MaKhoa;
      `);

    const majorCount = checkMajors.recordset[0]?.MajorCount || 0;
    if (majorCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa khoa vì vẫn còn ${majorCount} ngành học trực thuộc. Vui lòng chuyển hoặc xóa các ngành trước khi xóa khoa.`,
      });
    }

    // Xóa các chức vụ khoa trong CHUCVUKHOA (phòng ngừa trường hợp khóa ngoại không cascade)
    await pool
      .request()
      .input("MaKhoa", sql.Char(10), maKhoa)
      .query(`DELETE FROM CHUCVUKHOA WHERE RTRIM(MaKhoa) = @MaKhoa;`);

    // Thực hiện xóa khoa
    const delResult = await pool
      .request()
      .input("MaKhoa", sql.Char(10), maKhoa)
      .query(`DELETE FROM KHOA WHERE RTRIM(MaKhoa) = @MaKhoa;`);

    if (delResult.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khoa cần xóa.",
      });
    }

    console.log("🗑️ Đã xóa khoa:", maKhoa);

    res.json({
      success: true,
      message: "Đã xóa khoa thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi xóa khoa:", err);

    if (err.number === 547) {
      return res.status(409).json({
        success: false,
        message:
          "Không thể xóa khoa do có dữ liệu liên quan (ngành học, môn học hoặc giảng viên). Vui lòng gỡ liên kết trước khi xóa.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi xóa khoa.",
    });
  }
});

// ============================================================
// 8. API ĐĂNG NHẬP GIẢNG VIÊN
// ============================================================

app.get("/api/phonghoc", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        RTRIM(MaPhong) AS MaPhong,
        LTRIM(RTRIM(TenPhong)) AS TenPhong,
        LTRIM(RTRIM(ToaNha)) AS ToaNha,
        SucChua,
        LTRIM(RTRIM(LoaiPhong)) AS LoaiPhong,
        LTRIM(RTRIM(TrangThai)) AS TrangThai
      FROM PHONGHOC
      ORDER BY MaPhong ASC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error("Lỗi GET /api/phonghoc:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải danh mục phòng học." });
  }
});

app.post("/api/phonghoc", async (req, res) => {
  try {
    const code = String(req.body?.MaPhong ?? "")
      .trim()
      .toUpperCase();
    const name = String(req.body?.TenPhong ?? "").trim();
    const building = String(req.body?.ToaNha ?? "").trim();
    const capacity = Number(req.body?.SucChua);
    const type = String(req.body?.LoaiPhong ?? "").trim();
    const status = String(req.body?.TrangThai ?? "Hoạt động").trim();
    const allowedTypes = ["Lý thuyết", "Thực hành"];
    const allowedStatuses = ["Hoạt động", "Bảo trì", "Ngừng sử dụng"];

    if (!code || !name || !Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Mã phòng, tên phòng và sức chứa hợp lệ là bắt buộc.",
      });
    }
    if (code.length > 20 || name.length > 100 || building.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Mã phòng tối đa 20, tên phòng 100 và tòa nhà 50 ký tự.",
      });
    }
    if (!allowedTypes.includes(type) || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Loại phòng hoặc trạng thái không hợp lệ.",
      });
    }

    const pool = await poolPromise;
    await pool
      .request()
      .input("MaPhong", sql.VarChar(20), code)
      .input("TenPhong", sql.NVarChar(100), name)
      .input("ToaNha", sql.NVarChar(50), building || null)
      .input("SucChua", sql.Int, capacity)
      .input("LoaiPhong", sql.NVarChar(30), type)
      .input("TrangThai", sql.NVarChar(20), status).query(`
        INSERT INTO PHONGHOC (MaPhong, TenPhong, ToaNha, SucChua, LoaiPhong, TrangThai)
        VALUES (@MaPhong, @TenPhong, @ToaNha, @SucChua, @LoaiPhong, @TrangThai)
      `);

    res
      .status(201)
      .json({ success: true, message: `Đã thêm phòng "${name}" thành công.` });
  } catch (error) {
    console.error("Lỗi POST /api/phonghoc:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res
        .status(409)
        .json({ success: false, message: "Mã phòng đã tồn tại." });
    }
    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Sức chứa, loại phòng hoặc trạng thái không hợp lệ.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể thêm phòng học." });
  }
});

app.put("/api/phonghoc/:maphong", async (req, res) => {
  try {
    const code = String(req.params.maphong ?? "")
      .trim()
      .toUpperCase();
    const name = String(req.body?.TenPhong ?? "").trim();
    const building = String(req.body?.ToaNha ?? "").trim();
    const capacity = Number(req.body?.SucChua);
    const type = String(req.body?.LoaiPhong ?? "").trim();
    const status = String(req.body?.TrangThai ?? "Hoạt động").trim();
    const allowedTypes = [
      "Lý thuyết",
      "Thực hành",
      "Phòng máy",
      "Phòng thí nghiệm",
    ];
    const allowedStatuses = ["Hoạt động", "Bảo trì", "Ngừng sử dụng"];

    if (!code || !name || !Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({
        success: false,
        message: "Tên phòng và sức chứa hợp lệ là bắt buộc.",
      });
    }
    if (code.length > 20 || name.length > 100 || building.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Mã phòng tối đa 20, tên phòng 100 và tòa nhà 50 ký tự.",
      });
    }
    if (!allowedTypes.includes(type) || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Loại phòng hoặc trạng thái không hợp lệ.",
      });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaPhong", sql.VarChar(20), code)
      .input("TenPhong", sql.NVarChar(100), name)
      .input("ToaNha", sql.NVarChar(50), building || null)
      .input("SucChua", sql.Int, capacity)
      .input("LoaiPhong", sql.NVarChar(30), type)
      .input("TrangThai", sql.NVarChar(20), status).query(`
        UPDATE PHONGHOC
        SET TenPhong = @TenPhong,
            ToaNha = @ToaNha,
            SucChua = @SucChua,
            LoaiPhong = @LoaiPhong,
            TrangThai = @TrangThai
        WHERE RTRIM(MaPhong) = @MaPhong
      `);
    if (!result.rowsAffected[0]) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy phòng học." });
    }
    res.json({
      success: true,
      message: `Đã cập nhật phòng "${name}" thành công.`,
    });
  } catch (error) {
    console.error("Lỗi PUT /api/phonghoc:", error);
    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Sức chứa, loại phòng hoặc trạng thái không hợp lệ.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể cập nhật phòng học." });
  }
});

app.delete("/api/phonghoc/:maphong", async (req, res) => {
  try {
    const code = String(req.params.maphong ?? "")
      .trim()
      .toUpperCase();
    if (!code || code.length > 20) {
      return res
        .status(400)
        .json({ success: false, message: "Mã phòng không hợp lệ." });
    }

    const pool = await poolPromise;
    const usage = await pool.request().input("MaPhong", sql.VarChar(20), code)
      .query(`
        SELECT
          (SELECT COUNT(*) FROM LICHHOC WHERE RTRIM(MaPhong) = @MaPhong) AS SoLichHoc,
          (SELECT COUNT(*) FROM LICHTHI WHERE RTRIM(MaPhong) = @MaPhong) AS SoLichThi
      `);
    const classSchedules = Number(usage.recordset[0]?.SoLichHoc ?? 0);
    const exams = Number(usage.recordset[0]?.SoLichThi ?? 0);
    if (classSchedules || exams) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa phòng đang được sử dụng (${classSchedules} lịch học, ${exams} lịch thi).`,
      });
    }

    const result = await pool
      .request()
      .input("MaPhong", sql.VarChar(20), code)
      .query(`DELETE FROM PHONGHOC WHERE RTRIM(MaPhong) = @MaPhong`);
    if (!result.rowsAffected[0]) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy phòng học." });
    }
    res.json({ success: true, message: "Xóa phòng học thành công." });
  } catch (error) {
    console.error("Lỗi DELETE /api/phonghoc:", error);
    if (error.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa phòng đang có lịch liên kết.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể xóa phòng học." });
  }
});

function gradeLetter(score) {
  if (score >= 8.5) return "A";
  if (score >= 8) return "B+";
  if (score >= 7) return "B";
  if (score >= 6.5) return "C+";
  if (score >= 5.5) return "C";
  if (score >= 5) return "D+";
  if (score >= 4) return "D";
  return "F";
}

app.get("/api/diem", requireAdminSession(), async (_req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        dk.MaDK,
        RTRIM(sv.MSSV) AS MSSV,
        LTRIM(RTRIM(CONCAT(sv.Ho, N' ', sv.TenLot, N' ', sv.Ten))) AS HoTen,
        RTRIM(mh.MaMon) AS MaMon,
        LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
        lhp.MaLHP,
        RTRIM(lhp.MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
        ISNULL(mh.SoTinChi, 0) AS SoTinChi,
        ISNULL(d.DiemGiuaKy, 0) AS DiemGiuaKy,
        ISNULL(d.DiemCuoiKy, 0) AS DiemCuoiKy,
        COALESCE(
          d.DiemTongKet,
          CASE
            WHEN d.DiemGiuaKy IS NOT NULL AND d.DiemCuoiKy IS NOT NULL
              THEN ROUND(d.DiemGiuaKy * 0.4 + d.DiemCuoiKy * 0.6, 1)
          END
        ) AS DiemTongKet
      FROM DANGKYHOC dk
      INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
      INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
      INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
      LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
      ORDER BY HoTen, mh.TenMonHoc, hk.TenHocKy
    `);
    res.json(
      result.recordset.map((row) => ({
        id: String(row.MaDK),
        studentId: String(row.MSSV || "").trim(),
        studentName: String(row.HoTen || "").trim(),
        courseCode: String(row.MaMon || "").trim(),
        courseName: String(row.TenMonHoc || "").trim(),
        sectionId: String(row.MaLHP),
        midterm: Number(row.DiemGiuaKy || 0),
        final: Number(row.DiemCuoiKy || 0),
        total: row.DiemTongKet == null ? null : Number(row.DiemTongKet),
        semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
        credits: Number(row.SoTinChi || 0),
      })),
    );
  } catch (error) {
    console.error("Lỗi GET /api/diem:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải danh sách điểm." });
  }
});

app.get("/api/sinhvien/:mssv/ketqua-hoc-tap", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!/^[A-Za-z0-9]{5,12}$/.test(mssv))
    return res
      .status(400)
      .json({ success: false, message: "Mã sinh viên không hợp lệ." });
  try {
    const context = await findAcademicStudentContext(mssv);
    if (!context)
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên trong dữ liệu API đào tạo.",
      });
    const cohort = Number(/ITK(\d{2})/.exec(context.classId)?.[1] ?? 0);
    const programId = String(
      context.student.StudyProgramID ??
        context.student.StudyProgramId ??
        (cohort ? `CQ${cohort - 24}CT` : ""),
    ).trim();
    const validProgramIds = new Set([
      "CQ25CT",
      "CQ24CT",
      "CQ23CT",
      "CQ23CT-PM",
      "CQ23CT-MMT",
      "CQ22CT",
      "CQ22CT-PM",
      "CQ22CT-MMT",
    ]);
    if (!validProgramIds.has(programId))
      return res.status(502).json({
        success: false,
        message:
          "Không xác định được chương trình đào tạo hợp lệ cho sinh viên.",
      });

    const upstream = await fetch(DLU_STUDENT_TRANSCRIPT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": DLU_STUDENT_API_KEY,
      },
      body: JSON.stringify({ p1: mssv, p2: programId, p3: "ALL", p4: "ALL" }),
      signal: AbortSignal.timeout(20000),
    });
    const payload = await upstream.json().catch(() => null);
    if (
      !upstream.ok ||
      !payload ||
      payload.ok === false ||
      Number(payload.status) >= 400
    ) {
      const message =
        payload?.message ||
        payload?.Message ||
        `API bảng điểm trả mã lỗi ${upstream.status}.`;
      markAcademicApiError(message);
      return res
        .status(upstream.ok ? 502 : upstream.status)
        .json({ success: false, message });
    }
    const years = Array.isArray(payload.body)
      ? payload.body
      : Array.isArray(payload.data)
        ? payload.data
        : [];
    const gradePoint = (score) => {
      if (score >= 8.5) return 4;
      if (score >= 8) return 3.5;
      if (score >= 7) return 3;
      if (score >= 6.5) return 2.5;
      if (score >= 5.5) return 2;
      if (score >= 5) return 1.5;
      if (score >= 4) return 1;
      return 0;
    };
    const bySemester = new Map();
    years.forEach((year, yearIndex) => {
      (Array.isArray(year.DanhSachDiem) ? year.DanhSachDiem : []).forEach(
        (term, termIndex) => {
          const termId = String(
            term.TermID ??
              term.TermId ??
              term.HocKy ??
              term.MaHocKy ??
              `HK${termIndex + 1}`,
          ).trim();
          const yearName = String(year.NamHoc ?? year.YearStudy ?? "").trim();
          const code = `${yearName || `Y${yearIndex + 1}`}-${termId}`;
          const semesterName = `${yearName ? `${yearName} · ` : ""}${term.HocKy ?? termId}`;
          if (!bySemester.has(code))
            bySemester.set(code, {
              code,
              name: semesterName,
              startDate: "",
              endDate: "",
              courses: [],
              credits: 0,
              gradedCredits: 0,
              earnedCredits: 0,
              weightedGradePoints: 0,
            });
          const semester = bySemester.get(code);
          (Array.isArray(term.DanhSachDiemHK)
            ? term.DanhSachDiemHK
            : []
          ).forEach((row, rowIndex) => {
            const rawTotal = row.DiemTK_10 ?? row.TB_HK_10;
            const total =
              rawTotal == null || String(rawTotal).trim() === ""
                ? null
                : Number(rawTotal);
            const rawPoint = row.DiemTK_4 ?? row.TB_HK_4;
            const point =
              rawPoint == null || String(rawPoint).trim() === ""
                ? total == null
                  ? null
                  : gradePoint(total)
                : Number(rawPoint);
            const credits =
              Number(row.Credits ?? row.STC ?? row.SoTinChi ?? 0) || 0;
            const passValue = String(row.IsPass ?? "")
              .trim()
              .toLocaleLowerCase("vi-VN");
            const passed = ["x", "1", "true", "yes", "đạt", "dat"].includes(
              passValue,
            )
              ? true
              : ["0", "false", "no", "không đạt", "khong dat"].includes(
                    passValue,
                  )
                ? false
                : total != null && Number.isFinite(total)
                  ? total >= 4
                  : null;
            semester.credits += credits;
            if (total != null && Number.isFinite(total) && credits > 0) {
              semester.gradedCredits += credits;
              semester.weightedGradePoints +=
                (Number.isFinite(point) ? point : gradePoint(total)) * credits;
            }
            if (passed === true && credits > 0)
              semester.earnedCredits += credits;
            semester.courses.push({
              id: `${code}-${row.StudyUnitID ?? row.CurriculumID ?? rowIndex}`,
              sectionId: 0,
              code: String(
                row.CurriculumID ?? row.MaHP ?? row.StudyUnitID ?? "",
              ).trim(),
              name: String(
                row.CurriculumName ??
                  row.CurriculumNamePrint ??
                  row.StudyUnitName ??
                  "",
              ).trim(),
              credits,
              teacher: "",
              attendance: null,
              midterm: null,
              final: null,
              total: Number.isFinite(total) ? total : null,
              passed,
              letter: null,
              gradePoint: Number.isFinite(point) ? point : null,
            });
          });
        },
      );
    });
    const semesters = Array.from(bySemester.values());
    let cumulativePoints = 0;
    let cumulativeCredits = 0;
    semesters.forEach((semester) => {
      semester.gpa = semester.gradedCredits
        ? Math.round(
            (semester.weightedGradePoints / semester.gradedCredits) * 100,
          ) / 100
        : null;
      cumulativePoints += semester.weightedGradePoints;
      cumulativeCredits += semester.gradedCredits;
      semester.cumulativeGpa = cumulativeCredits
        ? Math.round((cumulativePoints / cumulativeCredits) * 100) / 100
        : null;
      delete semester.weightedGradePoints;
    });
    const currentSemester = semesters
      .slice()
      .reverse()
      .find((semester) => semester.courses.length > 0);
    markAcademicApiSuccess();
    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      studentId: mssv,
      currentSemesterCode: currentSemester?.code ?? null,
      cumulativeGpa: currentSemester?.cumulativeGpa ?? null,
      semesters,
    });
  } catch (error) {
    markAcademicApiError(
      error?.message || "Không thể tải kết quả học tập từ API đào tạo.",
    );
    console.error("Lỗi GET kết quả học tập từ API đào tạo:", error);
    return res.status(502).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Không thể tải kết quả học tập từ API đào tạo.",
    });
  }
});

app.put("/api/diem/:maDk", requireAdminSession(), async (req, res) => {
  const maDk = Number(req.params.maDk);
  const midtermInput = req.body?.DiemGiuaKy ?? req.body?.midterm;
  const finalInput = req.body?.DiemCuoiKy ?? req.body?.final;
  const midterm = typeof midtermInput === "number" ? midtermInput : Number.NaN;
  const final = typeof finalInput === "number" ? finalInput : Number.NaN;
  const isValidScore = (score) =>
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 10 &&
    Math.abs(score * 10 - Math.round(score * 10)) < 1e-8;
  if (
    !Number.isInteger(maDk) ||
    maDk < 1 ||
    !isValidScore(midterm) ||
    !isValidScore(final)
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Mã đăng ký không hợp lệ; điểm phải từ 0 đến 10 và tối đa 1 chữ số thập phân.",
    });
  }

  const total = Math.round((midterm * 0.4 + final * 0.6) * 10) / 10;
  const letter = gradeLetter(total);
  let transaction;
  let transactionStarted = false;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    transactionStarted = true;
    const registration = await new sql.Request(transaction).input(
      "MaDK",
      sql.Int,
      maDk,
    ).query(`
        SELECT
          RTRIM(dk.MSSV) AS MSSV,
          LTRIM(RTRIM(CONCAT(sv.Ho, N' ', sv.TenLot, N' ', sv.Ten))) AS HoTen,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc
        FROM DANGKYHOC dk WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE dk.MaDK = @MaDK
      `);
    if (!registration.recordset.length) {
      await transaction.rollback();
      transactionStarted = false;
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy đăng ký học." });
    }

    const request = new sql.Request(transaction)
      .input("MaDK", sql.Int, maDk)
      .input("DiemGiuaKy", sql.Decimal(3, 1), midterm)
      .input("DiemCuoiKy", sql.Decimal(3, 1), final)
      .input("DiemTongKet", sql.Decimal(3, 1), total)
      .input("DiemChu", sql.VarChar(2), letter);
    await request.query(`
      UPDATE DIEM WITH (UPDLOCK, HOLDLOCK)
      SET DiemGiuaKy = @DiemGiuaKy,
        DiemCuoiKy = @DiemCuoiKy,
        DiemTongKet = @DiemTongKet,
        DiemChu = @DiemChu,
        NgayCapNhat = GETDATE()
      WHERE MaDK = @MaDK;

      IF @@ROWCOUNT = 0
        INSERT INTO DIEM (MaDK, DiemGiuaKy, DiemCuoiKy, DiemTongKet, DiemChu)
        VALUES (@MaDK, @DiemGiuaKy, @DiemCuoiKy, @DiemTongKet, @DiemChu);
    `);
    const registrationInfo = registration.recordset[0];
    await recordAdminActivity(transaction, {
      adminId: req.adminSession.id,
      studentId: String(registrationInfo.MSSV).trim(),
      type: "Diem",
      title: "Cập nhật điểm",
      content: `Đã cập nhật điểm môn ${String(registrationInfo.TenMonHoc).trim()} của ${String(registrationInfo.HoTen).trim()}: giữa kỳ ${midterm}, cuối kỳ ${final}, tổng kết ${total}.`,
    });
    await transaction.commit();
    transactionStarted = false;
    res.json({
      success: true,
      id: String(maDk),
      midterm,
      final,
      total,
      letter,
    });
  } catch (error) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Lỗi rollback cập nhật điểm:", rollbackError);
      }
    }
    console.error("Lỗi PUT /api/diem/:maDk:", error);
    if (error.number === 547 || error.number === 2627) {
      return res.status(400).json({
        success: false,
        message: "Không thể lưu điểm cho đăng ký này.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể cập nhật điểm." });
  }
});

// ============================================================
// API THỜI KHÓA BIỂU
// ============================================================
app.get("/api/lichhoc", async (req, res) => {
  const faculty = String(req.query.faculty ?? "").trim();
  const normalizedFaculty = faculty.toLocaleLowerCase("vi-VN");
  if (faculty.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Tên hoặc mã khoa không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const [
      scheduleRows,
      courseRows,
      classRows,
      roomRows,
      shiftRows,
      teacherRows,
    ] = await Promise.all([
      pool.request().query(`
        SELECT
          MaLich,
          MaLHP,
          RTRIM(MaLop) AS MaLop,
          RTRIM(MaPhong) AS MaPhong,
          MaCa,
          CONVERT(varchar(10), NgayCuThe, 23) AS NgayCuThe,
          CONVERT(varchar(5), GioBatDau, 108) AS GioBatDau,
          CONVERT(varchar(5), GioKetThuc, 108) AS GioKetThuc,
          LTRIM(RTRIM(LoaiTiet)) AS LoaiTiet
        FROM LICHHOC
        ORDER BY NgayCuThe, GioBatDau, MaLich
      `),
      pool.request().query(`
        SELECT
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(k.MaKhoa) AS MaKhoa,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
        FROM LOPHOCPHAN lhp
        LEFT JOIN MONHOC mh ON mh.MaMon = lhp.MaMon
        LEFT JOIN KHOA k ON k.MaKhoa = mh.MaKhoa
        LEFT JOIN HOCKY hk ON hk.MaHocKy = lhp.MaHocKy
      `),
      pool.request().query(`
        SELECT RTRIM(MaLop) AS MaLop, LTRIM(RTRIM(TenLop)) AS TenLop
        FROM LOP
      `),
      pool.request().query(`
        SELECT RTRIM(MaPhong) AS MaPhong, LTRIM(RTRIM(TenPhong)) AS TenPhong
        FROM PHONGHOC
      `),
      pool.request().query(`
        SELECT MaCa, LTRIM(RTRIM(TenCa)) AS TenCa
        FROM CAHOC
      `),
      pool.request().query(`
        SELECT lgv.MaLHP,
          STRING_AGG(CAST(LTRIM(RTRIM(gv.HoTen)) AS NVARCHAR(MAX)), N', ') AS TenGV
        FROM LOPHOCPHAN_GIANGVIEN lgv
        INNER JOIN GIANGVIEN gv ON gv.MaGV = lgv.MaGV
        GROUP BY lgv.MaLHP
      `),
    ]);

    const courseBySection = new Map(
      courseRows.recordset.map((row) => [String(row.MaLHP), row]),
    );
    const classNames = new Map(
      classRows.recordset.map((row) => [row.MaLop, row.TenLop]),
    );
    const roomNames = new Map(
      roomRows.recordset.map((row) => [row.MaPhong, row.TenPhong]),
    );
    const shiftNames = new Map(
      shiftRows.recordset.map((row) => [String(row.MaCa), row.TenCa]),
    );
    const teachersBySection = new Map(
      teacherRows.recordset.map((row) => [String(row.MaLHP), row.TenGV]),
    );

    const weekdays = [
      "CN",
      "Thứ 2",
      "Thứ 3",
      "Thứ 4",
      "Thứ 5",
      "Thứ 6",
      "Thứ 7",
    ];
    res.json(
      scheduleRows.recordset.flatMap((row) => {
        const course = courseBySection.get(String(row.MaLHP));
        if (
          faculty &&
          ![course?.MaKhoa, course?.TenKhoa].some(
            (value) =>
              String(value ?? "")
                .trim()
                .toLocaleLowerCase("vi-VN") === normalizedFaculty,
          )
        ) {
          return [];
        }

        const date = String(row.NgayCuThe ?? "").trim();
        const weekday = date
          ? weekdays[new Date(`${date}T00:00:00.000Z`).getUTCDay()]
          : "";
        const maLop = String(row.MaLop ?? "").trim();
        return [
          {
            id: String(row.MaLich),
            courseCode: String(course?.MaMon ?? "").trim(),
            courseName: String(course?.TenMonHoc ?? "").trim(),
            faculty: String(course?.TenKhoa ?? course?.MaKhoa ?? "").trim(),
            facultyCode: String(course?.MaKhoa ?? "").trim(),
            class: String(
              classNames.get(maLop) ||
                maLop ||
                (row.MaLHP ? `LHP ${row.MaLHP}` : ""),
            ).trim(),
            maLop,
            maLhp: row.MaLHP == null ? undefined : Number(row.MaLHP),
            teacher: String(
              teachersBySection.get(String(row.MaLHP)) ?? "",
            ).trim(),
            day: weekday,
            startTime: String(row.GioBatDau ?? "").trim(),
            endTime: String(row.GioKetThuc ?? "").trim(),
            shift: String(shiftNames.get(String(row.MaCa)) ?? "").trim(),
            room: String(
              roomNames.get(String(row.MaPhong)) ?? row.MaPhong ?? "",
            ).trim(),
            type: String(row.LoaiTiet ?? "")
              .toLocaleLowerCase("vi-VN")
              .includes("thực hành")
              ? "TH"
              : String(row.LoaiTiet ?? "")
                    .toLocaleLowerCase("vi-VN")
                    .includes("bài tập")
                ? "BT"
                : "LT",
            semester: String(course?.TenHocKy || course?.MaHocKy || "").trim(),
            date,
          },
        ];
      }),
    );
  } catch (error) {
    console.error("Lỗi GET /api/lichhoc:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải thời khóa biểu." });
  }
});

app.get("/api/lichhoc/lop-da-dang-ky", async (req, res) => {
  const maMon = String(req.query.maMon ?? "")
    .trim()
    .toUpperCase();
  if (!maMon) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng chọn môn học trước.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MaMon", sql.Char(10), maMon)
      .query(`
        SELECT DISTINCT
          lhp.MaLHP,
          RTRIM(lhp.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(l.MaLop) AS MaLop,
          LTRIM(RTRIM(l.TenLop)) AS TenLop,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
        WHERE RTRIM(lhp.MaMon) = RTRIM(@MaMon)
          AND LOWER(LTRIM(RTRIM(lhp.TrangThai))) = N'đang mở'
        ORDER BY TenLop, MaLHP
      `);
    res.set("Cache-Control", "no-store");
    res.json(
      result.recordset.map((row) => ({
        maLhp: Number(row.MaLHP),
        courseCode: String(row.MaMon).trim(),
        courseName: String(row.TenMonHoc).trim(),
        maLop: String(row.MaLop).trim(),
        className: String(row.TenLop).trim(),
        semester: String(row.TenHocKy || row.MaHocKy).trim(),
      })),
    );
  } catch (error) {
    console.error("Lỗi GET /api/lichhoc/lop-da-dang-ky:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải lớp đã đăng ký môn học.",
    });
  }
});

app.post("/api/lichhoc", requireAdminSession(), async (req, res) => {
  const maLhp = Number(req.body?.MaLHP);
  const maLop = String(req.body?.MaLop ?? "").trim();
  const date = String(req.body?.NgayCuThe ?? "").trim();
  const startTime = String(req.body?.GioBatDau ?? "").trim();
  const endTime = String(req.body?.GioKetThuc ?? "").trim();
  const room = String(req.body?.PhongHoc ?? "").trim();
  const requestedType = String(req.body?.LoaiTiet ?? "").trim();
  const type =
    requestedType === "LT" ||
    requestedType === "Lý Thuyết" ||
    requestedType === "Lý thuyết"
      ? "Lý Thuyết"
      : requestedType === "TH" || requestedType === "Thực hành"
        ? "Thực hành"
        : "";

  if (
    !Number.isInteger(maLhp) ||
    maLhp < 1 ||
    !maLop ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{1,2}:\d{2}$/.test(startTime) ||
    !/^\d{1,2}:\d{2}$/.test(endTime) ||
    !room ||
    room.length > 20 ||
    !type
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin lịch học không hợp lệ hoặc còn thiếu.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaLHP", sql.Int, maLhp)
      .input("MaLop", sql.Char(10), maLop)
      .input("NgayCuThe", sql.VarChar(10), date)
      .input("GioBatDau", sql.VarChar(5), startTime)
      .input("GioKetThuc", sql.VarChar(5), endTime)
      .input("MaPhong", sql.VarChar(20), room)
      .input("LoaiTiet", sql.NVarChar(20), type).query(`
        IF TRY_CONVERT(date, @NgayCuThe, 23) IS NULL
          THROW 50001, 'Ngày học không hợp lệ.', 1;
        IF TRY_CONVERT(time, @GioBatDau) IS NULL
          THROW 50002, 'Giờ bắt đầu không hợp lệ.', 1;
        IF TRY_CONVERT(time, @GioKetThuc) IS NULL
          THROW 50003, 'Giờ kết thúc không hợp lệ.', 1;
        IF TRY_CONVERT(time, @GioKetThuc) <= TRY_CONVERT(time, @GioBatDau)
          THROW 50004, 'Giờ kết thúc phải sau giờ bắt đầu.', 1;
        IF NOT EXISTS (
          SELECT 1
          FROM LOPHOCPHAN lhp
          INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
          INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
          WHERE lhp.MaLHP = @MaLHP
            AND RTRIM(sv.MaLop) = RTRIM(@MaLop)
        )
          THROW 50005, 'Lớp chưa đăng ký lớp học phần đã chọn.', 1;
        IF NOT EXISTS (
          SELECT 1
          FROM PHONGHOC
          WHERE RTRIM(MaPhong) = RTRIM(@MaPhong)
            AND TrangThai = N'Hoạt động'
        )
          THROW 50006, 'Phòng học không tồn tại hoặc không hoạt động.', 1;

        INSERT INTO LICHHOC (
          MaLHP, MaLop, MaPhong, MaCa, NgayCuThe, GioBatDau, GioKetThuc, LoaiTiet
        )
        OUTPUT INSERTED.MaLich
        SELECT
          @MaLHP,
          @MaLop,
          @MaPhong,
          (
            SELECT TOP 1 MaCa
            FROM CAHOC
            WHERE CONVERT(time, @GioBatDau) >= GioBatDau
              AND CONVERT(time, @GioKetThuc) <= GioKetThuc
            ORDER BY MaCa
          ),
          CONVERT(date, @NgayCuThe, 23),
          CONVERT(time, @GioBatDau),
          CONVERT(time, @GioKetThuc),
          @LoaiTiet;
      `);

    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "LichHoc",
      title: "Thêm lịch học",
      content: `Đã tạo lịch học cho lớp ${maLop}, lớp học phần ${maLhp} vào ngày ${date} (${startTime}-${endTime}) tại phòng ${room}.`,
    });

    res.status(201).json({
      success: true,
      id: String(result.recordset[0].MaLich),
      message: "Đã tạo lịch học thành công.",
    });
  } catch (error) {
    console.error("Lỗi POST /api/lichhoc:", error);
    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Lớp học phần, lớp sinh viên hoặc phòng học không tồn tại.",
      });
    }
    res.status(500).json({
      success: false,
      message:
        error.number >= 50001 && error.number <= 50006
          ? error.message
          : "Không thể lưu lịch học.",
    });
  }
});

app.delete("/api/lichhoc/:id", requireAdminSession(), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      success: false,
      message: "Mã lịch học không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaLich", sql.Int, id)
      .query("DELETE FROM LICHHOC WHERE MaLich = @MaLich");
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lịch học cần xóa.",
      });
    }
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "LichHoc",
      title: "Xóa lịch học",
      content: `Đã xóa lịch học mã ${id}.`,
    });
    res.json({ success: true, message: "Đã xóa lịch học thành công." });
  } catch (error) {
    console.error("Lỗi DELETE /api/lichhoc/:id:", error);
    res.status(500).json({
      success: false,
      message: "Không thể xóa lịch học.",
    });
  }
});

// ============================================================
// 8B. API MÔN HỌC & PHÂN CÔNG GIẢNG DẠY (GIẢNG VIÊN - BỘ MÔN)
// ============================================================

let examNoteSchemaPromise;
async function ensureExamNoteSchema(pool) {
  if (!examNoteSchemaPromise) {
    examNoteSchemaPromise = pool
      .request()
      .query(
        `
      IF COL_LENGTH(N'dbo.LICHTHI', N'GhiChu') IS NULL
        ALTER TABLE dbo.LICHTHI ADD GhiChu NVARCHAR(500) NULL;
    `,
      )
      .catch((error) => {
        examNoteSchemaPromise = null;
        throw error;
      });
  }
  await examNoteSchemaPromise;
}

let courseSectionStatusSchemaPromise;
async function ensureCourseSectionStatusSchema(pool) {
  if (!courseSectionStatusSchemaPromise) {
    courseSectionStatusSchemaPromise = pool
      .request()
      .query(
        `
      BEGIN TRY
        BEGIN TRANSACTION;

        DECLARE @ConstraintName sysname;
        SELECT TOP (1) @ConstraintName = name
        FROM sys.check_constraints
        WHERE parent_object_id = OBJECT_ID(N'dbo.LOPHOCPHAN')
          AND definition LIKE N'%TrangThai%';

        IF @ConstraintName IS NULL
        BEGIN
          ALTER TABLE dbo.LOPHOCPHAN
          ADD CONSTRAINT CK_LOPHOCPHAN_TrangThai
            CHECK (TrangThai IN (N'Chưa mở', N'Đang mở', N'Đã đóng', N'Đã kết thúc'));
        END
        ELSE IF NOT EXISTS (
          SELECT 1
          FROM sys.check_constraints
          WHERE name = @ConstraintName
            AND definition LIKE N'%Đã đóng%'
        )
        BEGIN
          DECLARE @DropConstraintSql nvarchar(max) =
            N'ALTER TABLE dbo.LOPHOCPHAN DROP CONSTRAINT ' + QUOTENAME(@ConstraintName);
          EXEC sp_executesql @DropConstraintSql;
          ALTER TABLE dbo.LOPHOCPHAN
          ADD CONSTRAINT CK_LOPHOCPHAN_TrangThai
            CHECK (TrangThai IN (N'Chưa mở', N'Đang mở', N'Đã đóng', N'Đã kết thúc'));
        END

        COMMIT TRANSACTION;
      END TRY
      BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
      END CATCH
    `,
      )
      .catch((error) => {
        courseSectionStatusSchemaPromise = null;
        throw error;
      });
  }
  await courseSectionStatusSchemaPromise;
}

const examFormatFromDb = (value) => {
  const format = String(value || "").trim();
  if (format === "Trắc nghiệm") return "trac_nghiem";
  if (format === "Thực hành") return "thuc_hanh";
  return "tu_luan";
};

const examFormatToDb = (value) =>
  ({
    trac_nghiem: "Trắc nghiệm",
    tu_luan: "Tự luận",
    thuc_hanh: "Thực hành",
  })[String(value || "").trim()];

const mapExamRow = (row) => {
  const date = String(row.NgayThi || "").slice(0, 10);
  const weekdays = ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
  const weekday = date
    ? weekdays[new Date(`${date}T00:00:00.000Z`).getUTCDay()]
    : "";
  return {
    id: String(row.MaLichThi),
    maLhp: Number(row.MaLHP),
    courseCode: String(row.MaMon || "").trim(),
    courseName: String(row.TenMonHoc || "").trim(),
    semesterCode: String(row.MaHocKy || "").trim(),
    class: `LHP ${row.MaLHP}`,
    date,
    day: weekday,
    startTime: String(row.GioBatDau || "").slice(0, 5),
    endTime: String(row.GioKetThuc || "").slice(0, 5),
    room: String(row.TenPhong || row.MaPhong || row.PhongThi || "").trim(),
    format: examFormatFromDb(row.HinhThucThi),
    semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
    note: String(row.GhiChu || "").trim(),
  };
};

const mapSemesterRow = (row) => ({
  code: String(row.MaHocKy ?? "").trim(),
  name: String(row.TenHocKy ?? "").trim(),
  startDate: String(row.NgayBatDau ?? "").slice(0, 10),
  endDate: String(row.NgayKetThuc ?? "").slice(0, 10),
});

const validateSemesterInput = (body) => {
  const name = String(body?.name ?? "").trim();
  const startDate = String(body?.startDate ?? "").trim();
  const endDate = String(body?.endDate ?? "").trim();
  const isValidDate = (value) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

  if (!name || name.length > 50) {
    return { error: "Tên học kỳ là bắt buộc và không được vượt quá 50 ký tự." };
  }
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return { error: "Vui lòng nhập ngày bắt đầu và ngày kết thúc hợp lệ." };
  }
  if (startDate > endDate) {
    return { error: "Ngày kết thúc phải bằng hoặc sau ngày bắt đầu." };
  }
  return { name, startDate, endDate };
};

app.get("/api/admin/hoc-ky", requireAdminSession(), async (_req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT RTRIM(MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(TenHocKy)) AS TenHocKy,
        CONVERT(varchar(10), NgayBatDau, 23) AS NgayBatDau,
        CONVERT(varchar(10), NgayKetThuc, 23) AS NgayKetThuc
      FROM HOCKY
      ORDER BY NgayBatDau DESC, MaHocKy DESC
    `);
    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      semesters: result.recordset.map(mapSemesterRow),
    });
  } catch (error) {
    console.error("Lỗi GET /api/admin/hoc-ky:", error);
    return res
      .status(500)
      .json({ success: false, message: "Không thể tải danh sách học kỳ." });
  }
});

app.post("/api/admin/hoc-ky", requireAdminSession(), async (req, res) => {
  const code = String(req.body?.code ?? "")
    .trim()
    .toUpperCase();
  const input = validateSemesterInput(req.body);
  if (!/^[A-Z0-9_]{1,10}$/.test(code) || input.error) {
    return res.status(400).json({
      success: false,
      message:
        input.error ||
        "Mã học kỳ chỉ được gồm chữ in hoa, số, dấu gạch dưới và tối đa 10 ký tự.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaHocKy", sql.Char(10), code)
      .input("TenHocKy", sql.NVarChar(50), input.name)
      .input("NgayBatDau", sql.Date, input.startDate)
      .input("NgayKetThuc", sql.Date, input.endDate).query(`
        INSERT INTO HOCKY (MaHocKy, TenHocKy, NgayBatDau, NgayKetThuc)
        VALUES (@MaHocKy, @TenHocKy, @NgayBatDau, @NgayKetThuc);
        SELECT RTRIM(MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(TenHocKy)) AS TenHocKy,
          CONVERT(varchar(10), NgayBatDau, 23) AS NgayBatDau,
          CONVERT(varchar(10), NgayKetThuc, 23) AS NgayKetThuc
        FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy;
      `);
    return res
      .status(201)
      .json({ success: true, semester: mapSemesterRow(result.recordset[0]) });
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) {
      return res
        .status(409)
        .json({ success: false, message: "Mã học kỳ đã tồn tại." });
    }
    console.error("Lỗi POST /api/admin/hoc-ky:", error);
    return res
      .status(500)
      .json({ success: false, message: "Không thể thêm học kỳ." });
  }
});

app.put("/api/admin/hoc-ky/:code", requireAdminSession(), async (req, res) => {
  const code = String(req.params.code ?? "")
    .trim()
    .toUpperCase();
  const input = validateSemesterInput(req.body);
  if (!/^[A-Z0-9_]{1,10}$/.test(code) || input.error) {
    return res.status(400).json({
      success: false,
      message: input.error || "Mã học kỳ không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaHocKy", sql.Char(10), code)
      .input("TenHocKy", sql.NVarChar(50), input.name)
      .input("NgayBatDau", sql.Date, input.startDate)
      .input("NgayKetThuc", sql.Date, input.endDate).query(`
        UPDATE HOCKY
        SET TenHocKy = @TenHocKy, NgayBatDau = @NgayBatDau, NgayKetThuc = @NgayKetThuc
        WHERE RTRIM(MaHocKy) = @MaHocKy;
        SELECT @@ROWCOUNT AS affected;
      `);
    if (!Number(result.recordset[0]?.affected)) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy học kỳ." });
    }
    return res.json({
      success: true,
      semester: {
        code,
        name: input.name,
        startDate: input.startDate,
        endDate: input.endDate,
      },
    });
  } catch (error) {
    console.error("Lỗi PUT /api/admin/hoc-ky/:code:", error);
    return res
      .status(500)
      .json({ success: false, message: "Không thể cập nhật học kỳ." });
  }
});

app.delete(
  "/api/admin/hoc-ky/:code",
  requireAdminSession(),
  async (req, res) => {
    const code = String(req.params.code ?? "")
      .trim()
      .toUpperCase();
    if (!/^[A-Z0-9_]{1,10}$/.test(code)) {
      return res
        .status(400)
        .json({ success: false, message: "Mã học kỳ không hợp lệ." });
    }

    try {
      const pool = await poolPromise;
      const result = await pool.request().input("MaHocKy", sql.Char(10), code)
        .query(`
        IF EXISTS (
          SELECT 1 FROM LOPHOCPHAN WHERE RTRIM(MaHocKy) = @MaHocKy
        )
          SELECT CAST(1 AS bit) AS inUse;
        ELSE
        BEGIN
          DELETE FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy;
          SELECT CAST(0 AS bit) AS inUse, @@ROWCOUNT AS affected;
        END
      `);
      if (result.recordset[0]?.inUse) {
        return res.status(409).json({
          success: false,
          message: "Không thể xóa học kỳ đang được lớp học phần sử dụng.",
        });
      }
      if (!Number(result.recordset[0]?.affected)) {
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy học kỳ." });
      }
      return res.json({ success: true, message: "Đã xóa học kỳ." });
    } catch (error) {
      console.error("Lỗi DELETE /api/admin/hoc-ky/:code:", error);
      return res
        .status(500)
        .json({ success: false, message: "Không thể xóa học kỳ." });
    }
  },
);

app.get("/api/lichthi", requireAdminSession(), async (_req, res) => {
  try {
    const pool = await poolPromise;
    await ensureExamNoteSchema(pool);
    const result = await pool.request().query(`
      SELECT lt.MaLichThi, lt.MaLHP,
        CONVERT(varchar(10), lt.NgayThi, 23) AS NgayThi,
        CONVERT(varchar(5), lt.GioBatDau, 108) AS GioBatDau,
        CONVERT(varchar(5), lt.GioKetThuc, 108) AS GioKetThuc,
        lt.MaPhong, ph.TenPhong, lt.HinhThucThi, lt.GhiChu,
        RTRIM(mh.MaMon) AS MaMon, LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
        RTRIM(hk.MaHocKy) AS MaHocKy, LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
      FROM LICHTHI lt
      INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lt.MaLHP
      INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
      LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lt.MaPhong)
      ORDER BY lt.NgayThi, lt.GioBatDau, lt.MaLichThi
    `);
    res.json(result.recordset.map(mapExamRow));
  } catch (error) {
    console.error("Lỗi GET /api/lichthi:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải lịch thi." });
  }
});

async function saveExam(req, res, updateId = null) {
  const maLhp = Number(req.body?.MaLHP ?? req.body?.maLhp);
  const date = String(req.body?.NgayThi ?? req.body?.date ?? "").trim();
  const startTime = String(
    req.body?.GioBatDau ?? req.body?.startTime ?? "",
  ).trim();
  const endTime = String(
    req.body?.GioKetThuc ?? req.body?.endTime ?? "",
  ).trim();
  const timeToMinutes = (value) => {
    const match = value.match(/^(\d{1,2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  };
  const room = String(req.body?.PhongThi ?? req.body?.room ?? "").trim();
  const format = examFormatToDb(req.body?.HinhThucThi ?? req.body?.format);
  const note = String(req.body?.GhiChu ?? req.body?.note ?? "").trim();

  if (
    !Number.isInteger(maLhp) ||
    maLhp < 1 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(timeToMinutes(startTime)) ||
    !Number.isFinite(timeToMinutes(endTime)) ||
    timeToMinutes(startTime) >= timeToMinutes(endTime) ||
    !room ||
    !format ||
    note.length > 500
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Vui lòng nhập đầy đủ lớp học phần, ngày, giờ, phòng và hình thức thi hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    await ensureExamNoteSchema(pool);
    const section = await pool
      .request()
      .input("MaLHP", sql.Int, maLhp)
      .query(`SELECT MaLHP FROM LOPHOCPHAN WHERE MaLHP = @MaLHP`);
    if (!section.recordset.length) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lớp học phần." });
    }

    const roomResult = await pool
      .request()
      .input("Room", sql.NVarChar(100), room).query(`
        SELECT TOP 1 RTRIM(MaPhong) AS MaPhong
        FROM PHONGHOC
        WHERE (RTRIM(MaPhong) = @Room OR LTRIM(RTRIM(TenPhong)) = @Room)
          AND LTRIM(RTRIM(TrangThai)) = N'Hoạt động'
      `);
    if (!roomResult.recordset.length) {
      return res.status(400).json({
        success: false,
        message: "Phòng thi không tồn tại hoặc hiện không hoạt động.",
      });
    }
    const maPhong = String(roomResult.recordset[0].MaPhong).trim();

    const request = pool
      .request()
      .input("MaLHP", sql.Int, maLhp)
      .input("NgayThi", sql.Date, date)
      .input("GioBatDau", sql.Time, startTime)
      .input("GioKetThuc", sql.Time, endTime)
      .input("MaPhong", sql.VarChar(20), maPhong)
      .input("HinhThucThi", sql.NVarChar(30), format)
      .input("GhiChu", sql.NVarChar(500), note || null);

    let examId = updateId;
    if (updateId == null) {
      const inserted = await request.query(`
        INSERT INTO LICHTHI (MaLHP, NgayThi, GioBatDau, GioKetThuc, MaPhong, HinhThucThi, GhiChu)
        OUTPUT INSERTED.MaLichThi
        VALUES (@MaLHP, @NgayThi, @GioBatDau, @GioKetThuc, @MaPhong, @HinhThucThi, @GhiChu)
      `);
      examId = Number(inserted.recordset[0].MaLichThi);
    } else {
      const updated = await request.input("MaLichThi", sql.Int, updateId)
        .query(`
          UPDATE LICHTHI
          SET MaLHP = @MaLHP, NgayThi = @NgayThi, GioBatDau = @GioBatDau,
            GioKetThuc = @GioKetThuc, MaPhong = @MaPhong,
            HinhThucThi = @HinhThucThi, GhiChu = @GhiChu
          WHERE MaLichThi = @MaLichThi
        `);
      if (!updated.rowsAffected[0]) {
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy lịch thi." });
      }
    }

    const result = await pool.request().input("MaLichThi", sql.Int, examId)
      .query(`
        SELECT lt.MaLichThi, lt.MaLHP,
          CONVERT(varchar(10), lt.NgayThi, 23) AS NgayThi,
          CONVERT(varchar(5), lt.GioBatDau, 108) AS GioBatDau,
          CONVERT(varchar(5), lt.GioKetThuc, 108) AS GioKetThuc,
          lt.MaPhong, ph.TenPhong, lt.HinhThucThi, lt.GhiChu,
          RTRIM(mh.MaMon) AS MaMon, LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(hk.MaHocKy) AS MaHocKy, LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
        FROM LICHTHI lt
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lt.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lt.MaPhong)
        WHERE lt.MaLichThi = @MaLichThi
      `);
    const savedExam = result.recordset[0];
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "LichThi",
      title: updateId == null ? "Thêm lịch thi" : "Cập nhật lịch thi",
      content: `Đã ${updateId == null ? "tạo" : "cập nhật"} lịch thi môn ${String(savedExam.TenMonHoc).trim()} ngày ${savedExam.NgayThi} (${savedExam.GioBatDau}-${savedExam.GioKetThuc}) tại phòng ${String(savedExam.TenPhong || savedExam.MaPhong).trim()}.`,
    });
    res
      .status(updateId == null ? 201 : 200)
      .json({ success: true, exam: mapExamRow(savedExam) });
  } catch (error) {
    console.error(
      `Lỗi ${updateId == null ? "POST" : "PUT"} /api/lichthi:`,
      error,
    );
    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Lớp học phần hoặc hình thức thi không hợp lệ.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể lưu lịch thi." });
  }
}

app.post("/api/lichthi", requireAdminSession(), (req, res) =>
  saveExam(req, res),
);
app.put("/api/lichthi/:id", requireAdminSession(), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1)
    return res
      .status(400)
      .json({ success: false, message: "Mã lịch thi không hợp lệ." });
  return saveExam(req, res, id);
});

app.delete("/api/lichthi/:id", requireAdminSession(), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1)
    return res
      .status(400)
      .json({ success: false, message: "Mã lịch thi không hợp lệ." });
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaLichThi", sql.Int, id)
      .query(`DELETE FROM LICHTHI WHERE MaLichThi = @MaLichThi`);
    if (!result.rowsAffected[0])
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lịch thi." });
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "LichThi",
      title: "Xóa lịch thi",
      content: `Đã xóa lịch thi mã ${id}.`,
    });
    res.json({ success: true, message: "Đã xóa lịch thi." });
  } catch (error) {
    console.error("Lỗi DELETE /api/lichthi:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể xóa lịch thi." });
  }
});

async function getCurrentFacultyOfficer(executor, maGV) {
  const result = await executor.request().input("MaGV", sql.Char(10), maGV)
    .query(`
      SELECT TOP 1
        RTRIM(cvk.MaKhoa) AS MaKhoa,
        LTRIM(RTRIM(gv.HoTen)) AS HoTen
      FROM CHUCVUKHOA cvk
      INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(cvk.MaGV)
      WHERE RTRIM(cvk.MaGV) = @MaGV
        AND cvk.ChucVu IN (N'Trưởng khoa', N'Phó khoa')
        AND (cvk.NgayBatDau IS NULL OR cvk.NgayBatDau <= CAST(GETDATE() AS DATE))
        AND (cvk.NgayKetThuc IS NULL OR cvk.NgayKetThuc >= CAST(GETDATE() AS DATE))
      ORDER BY cvk.NgayBatDau DESC, cvk.MaChucVu DESC;
    `);
  return result.recordset[0] ?? null;
}

app.get("/api/monhoc", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        mh.MaMon,
        mh.TenMonHoc,
        mh.SoTinChi,
        mh.MaKhoa,
        k.TenKhoa
      FROM MONHOC mh
      LEFT JOIN KHOA k ON mh.MaKhoa = k.MaKhoa
      ORDER BY mh.MaMon ASC
    `);

    const courses = result.recordset.map((r) => ({
      MaMon: r.MaMon ? r.MaMon.trim() : "",
      TenMonHoc: r.TenMonHoc ? r.TenMonHoc.trim() : "",
      SoTinChi: r.SoTinChi || 0,
      MaKhoa: r.MaKhoa ? r.MaKhoa.trim() : "",
      TenKhoa: r.TenKhoa ? r.TenKhoa.trim() : "",
    }));

    res.json(courses);
  } catch (err) {
    console.error("❌ Lỗi lấy danh sách môn học:", err);
    res.status(500).json({ success: false, message: "Lỗi cơ sở dữ liệu." });
  }
});

app.post("/api/monhoc", async (req, res) => {
  try {
    const code = String(req.body?.MaMon ?? "")
      .trim()
      .toUpperCase();
    const name = String(req.body?.TenMonHoc ?? "").trim();
    const credits = Number(req.body?.SoTinChi ?? 3);
    const facultyNameOrCode = String(req.body?.MaKhoa ?? "").trim();

    if (
      !code ||
      !name ||
      !Number.isInteger(credits) ||
      credits < 1 ||
      credits > 6
    ) {
      return res.status(400).json({
        success: false,
        message: "Mã môn, tên môn và số tín chỉ từ 1 đến 6 là bắt buộc.",
      });
    }
    if (code.length > 10 || name.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Mã môn tối đa 10 ký tự và tên môn tối đa 150 ký tự.",
      });
    }

    const pool = await poolPromise;
    let facultyCode = null;
    if (facultyNameOrCode) {
      const faculty = await pool
        .request()
        .input("Faculty", sql.NVarChar(100), facultyNameOrCode).query(`
          SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa
          FROM KHOA
          WHERE RTRIM(MaKhoa) = @Faculty
             OR LTRIM(RTRIM(TenKhoa)) = @Faculty
        `);
      if (!faculty.recordset.length) {
        return res.status(400).json({
          success: false,
          message: "Khoa được chọn không tồn tại.",
        });
      }
      facultyCode = faculty.recordset[0].MaKhoa;
    }

    await pool
      .request()
      .input("MaMon", sql.Char(10), code)
      .input("TenMonHoc", sql.NVarChar(150), name)
      .input("SoTinChi", sql.Int, credits)
      .input("MaKhoa", sql.Char(10), facultyCode).query(`
        INSERT INTO MONHOC (MaMon, TenMonHoc, SoTinChi, MaKhoa)
        VALUES (@MaMon, @TenMonHoc, @SoTinChi, @MaKhoa)
      `);

    res.status(201).json({
      success: true,
      message: `Đã thêm môn học "${name}" thành công.`,
    });
  } catch (error) {
    console.error("Lỗi POST /api/monhoc:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res
        .status(409)
        .json({ success: false, message: "Mã môn học đã tồn tại." });
    }
    if (error.number === 547) {
      return res
        .status(400)
        .json({ success: false, message: "Khoa được chọn không hợp lệ." });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể thêm môn học." });
  }
});

app.put("/api/monhoc/:mamon", async (req, res) => {
  try {
    const code = String(req.params.mamon ?? "")
      .trim()
      .toUpperCase();
    const name = String(req.body?.TenMonHoc ?? "").trim();
    const credits = Number(req.body?.SoTinChi ?? 3);
    const facultyNameOrCode = String(req.body?.MaKhoa ?? "").trim();

    if (
      !code ||
      !name ||
      !Number.isInteger(credits) ||
      credits < 1 ||
      credits > 6
    ) {
      return res.status(400).json({
        success: false,
        message: "Tên môn và số tín chỉ từ 1 đến 6 là bắt buộc.",
      });
    }
    if (code.length > 10 || name.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Mã môn tối đa 10 ký tự và tên môn tối đa 150 ký tự.",
      });
    }

    const pool = await poolPromise;
    let facultyCode = null;
    if (facultyNameOrCode) {
      const faculty = await pool
        .request()
        .input("Faculty", sql.NVarChar(100), facultyNameOrCode).query(`
          SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa
          FROM KHOA
          WHERE RTRIM(MaKhoa) = @Faculty
             OR LTRIM(RTRIM(TenKhoa)) = @Faculty
        `);
      if (!faculty.recordset.length) {
        return res.status(400).json({
          success: false,
          message: "Khoa được chọn không tồn tại.",
        });
      }
      facultyCode = faculty.recordset[0].MaKhoa;
    }

    const result = await pool
      .request()
      .input("MaMon", sql.Char(10), code)
      .input("TenMonHoc", sql.NVarChar(150), name)
      .input("SoTinChi", sql.Int, credits)
      .input("MaKhoa", sql.Char(10), facultyCode).query(`
        UPDATE MONHOC
        SET TenMonHoc = @TenMonHoc,
            SoTinChi = @SoTinChi,
            MaKhoa = @MaKhoa
        WHERE RTRIM(MaMon) = @MaMon
      `);

    if (!result.rowsAffected[0]) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy môn học." });
    }
    res.json({
      success: true,
      message: `Đã cập nhật môn học "${name}" thành công.`,
    });
  } catch (error) {
    console.error("Lỗi PUT /api/monhoc/:mamon:", error);
    if (error.number === 547) {
      return res
        .status(400)
        .json({ success: false, message: "Khoa được chọn không hợp lệ." });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể cập nhật môn học." });
  }
});

app.delete("/api/monhoc/:mamon", async (req, res) => {
  try {
    const code = String(req.params.mamon ?? "")
      .trim()
      .toUpperCase();
    if (!code || code.length > 10) {
      return res
        .status(400)
        .json({ success: false, message: "Mã môn học không hợp lệ." });
    }

    const pool = await poolPromise;
    const sectionCount = await pool.request().input("MaMon", sql.Char(10), code)
      .query(`
        SELECT COUNT(*) AS Total
        FROM LOPHOCPHAN
        WHERE RTRIM(MaMon) = @MaMon
      `);
    const total = Number(sectionCount.recordset[0]?.Total ?? 0);
    if (total > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa môn học vì đang có ${total} lớp học phần.`,
      });
    }

    const result = await pool
      .request()
      .input("MaMon", sql.Char(10), code)
      .query(`DELETE FROM MONHOC WHERE RTRIM(MaMon) = @MaMon`);
    if (!result.rowsAffected[0]) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy môn học." });
    }
    res.json({ success: true, message: "Đã xóa môn học thành công." });
  } catch (error) {
    console.error("Lỗi DELETE /api/monhoc/:mamon:", error);
    if (error.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa môn học vì đang có dữ liệu liên quan.",
      });
    }
    res.status(500).json({ success: false, message: "Không thể xóa môn học." });
  }
});

// ============================================================
// API CRUD LỚP HỌC PHẦN
// ============================================================
const sectionStatusToDb = (status) => {
  if (status === "closed") return "Đã đóng";
  if (status === "completed") return "Đã kết thúc";
  return "Đang mở";
};

const sectionStatusFromDb = (status) => {
  const normalized = String(status || "").trim();
  if (normalized === "Đã đóng") return "closed";
  if (normalized === "Hoàn thành" || normalized === "Đã kết thúc") {
    return "completed";
  }
  return "open";
};

let sectionRoomSchemaReady;
async function ensureSectionRoomColumn(pool) {
  if (!sectionRoomSchemaReady) {
    sectionRoomSchemaReady = pool
      .request()
      .query(
        `
        IF COL_LENGTH(N'dbo.LOPHOCPHAN', N'PhongHoc') IS NULL
        BEGIN
          ALTER TABLE dbo.LOPHOCPHAN ADD PhongHoc NVARCHAR(20) NULL;
        END
      `,
      )
      .catch((error) => {
        sectionRoomSchemaReady = null;
        throw error;
      });
  }
  return sectionRoomSchemaReady;
}

app.get("/api/lophocphan", async (req, res) => {
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    const result = await pool.request().query(`
      SELECT
        lhp.MaLHP,
        RTRIM(lhp.MaMon) AS MaMon,
        LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
        RTRIM(lhp.MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
        lhp.SoSVToiDa,
        lhp.PhongHoc,
        MAX(lhp.GhiChu) AS GhiChu,
        lhp.TrangThai,
        COUNT(DISTINCT dk.MSSV) AS DaDangKy,
        assignments.MaGVs,
        assignments.TenGVs
      FROM LOPHOCPHAN lhp
      INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
      LEFT JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
      OUTER APPLY (
        SELECT
          STRING_AGG(assigned.MaGV, ',') AS MaGVs,
          STRING_AGG(assigned.HoTen, N' | ') AS TenGVs
        FROM (
          SELECT DISTINCT
            RTRIM(gv.MaGV) AS MaGV,
            LTRIM(RTRIM(gv.HoTen)) AS HoTen
          FROM LOPHOCPHAN_GIANGVIEN pc
          INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(pc.MaGV)
          WHERE pc.MaLHP = lhp.MaLHP
        ) assigned
      ) assignments
      GROUP BY lhp.MaLHP, lhp.MaMon, mh.TenMonHoc, lhp.MaHocKy,
        hk.TenHocKy, lhp.SoSVToiDa, lhp.PhongHoc, lhp.TrangThai,
        assignments.MaGVs, assignments.TenGVs
      ORDER BY lhp.MaLHP DESC
    `);

    res.json(
      result.recordset.map((row) => ({
        MaLHP: Number(row.MaLHP),
        MaMon: String(row.MaMon || "").trim(),
        TenMonHoc: String(row.TenMonHoc || "").trim(),
        MaHocKy: String(row.MaHocKy || "").trim(),
        TenHocKy: String(row.TenHocKy || row.MaHocKy || "").trim(),
        SoSVToiDa: Number(row.SoSVToiDa || 0),
        DaDangKy: Number(row.DaDangKy || 0),
        PhongHoc: String(row.PhongHoc || "").trim(),
        GhiChu: String(row.GhiChu || "").trim(),
        TrangThai: sectionStatusFromDb(row.TrangThai),
        MaGVs: row.MaGVs ? String(row.MaGVs).split(",") : [],
        TenGVs: row.TenGVs ? String(row.TenGVs).split(" | ") : [],
      })),
    );
  } catch (error) {
    console.error("Lỗi GET /api/lophocphan:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể tải lớp học phần." });
  }
});

app.post(
  "/api/lophocphan/dong-hang-loat",
  requireAdminSession(),
  async (req, res) => {
    const scope = String(req.body?.scope ?? "");
    const faculty = String(req.body?.faculty ?? "").trim();
    const sectionId = Number(req.body?.sectionId);
    if (
      !["all", "faculty", "section"].includes(scope) ||
      (scope === "faculty" && (!faculty || faculty.length > 100)) ||
      (scope === "section" && (!Number.isInteger(sectionId) || sectionId < 1))
    ) {
      return res.status(400).json({
        success: false,
        message: "Phạm vi đóng lớp học phần không hợp lệ.",
      });
    }

    let transaction;
    let transactionStarted = false;
    try {
      const pool = await poolPromise;
      await ensureCourseSectionStatusSchema(pool);
      transaction = new sql.Transaction(pool);
      await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
      transactionStarted = true;

      if (scope === "faculty") {
        const facultyExists = await new sql.Request(transaction).input(
          "TenKhoa",
          sql.NVarChar(100),
          faculty,
        ).query(`
            SELECT TOP 1 1 AS ExistsFlag
            FROM KHOA
            WHERE LTRIM(RTRIM(TenKhoa)) = @TenKhoa
          `);
        if (!facultyExists.recordset.length) {
          await transaction.rollback();
          transactionStarted = false;
          return res.status(404).json({
            success: false,
            message: "Không tìm thấy khoa cần đóng lớp học phần.",
          });
        }
      }

      const update = new sql.Request(transaction)
        .input("Scope", sql.VarChar(10), scope)
        .input(
          "TenKhoa",
          sql.NVarChar(100),
          scope === "faculty" ? faculty : null,
        )
        .input("MaLHP", sql.Int, scope === "section" ? sectionId : null);
      const result = await update.query(`
        UPDATE lhp
        SET TrangThai = N'Đã đóng'
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(mh.MaKhoa)
        WHERE lhp.TrangThai = N'Đang mở'
          AND (
            @Scope = 'all'
            OR LTRIM(RTRIM(k.TenKhoa)) = @TenKhoa
            OR (@Scope = 'section' AND lhp.MaLHP = @MaLHP)
          )
      `);
      const updatedCount = Number(result.rowsAffected[0] ?? 0);

      if (updatedCount > 0) {
        await recordAdminActivity(transaction, {
          adminId: req.adminSession.id,
          type: "HeThong",
          title:
            scope === "section"
              ? "Đóng lớp học phần"
              : "Đóng lớp học phần hàng loạt",
          content:
            scope === "section"
              ? `Đã đóng lớp học phần mã ${sectionId}.`
              : scope === "all"
                ? `Đã đóng ${updatedCount} lớp học phần đang mở trên toàn hệ thống.`
                : `Đã đóng ${updatedCount} lớp học phần đang mở thuộc ${faculty}.`,
        });
      }

      await transaction.commit();
      transactionStarted = false;
      return res.json({
        success: true,
        updatedCount,
        message:
          scope === "section"
            ? updatedCount
              ? `Đã đóng lớp học phần mã ${sectionId}.`
              : `Lớp học phần mã ${sectionId} không còn ở trạng thái đang mở.`
            : `Đã đóng ${updatedCount} lớp học phần đang mở${
                scope === "faculty" ? ` thuộc ${faculty}` : ""
              }.`,
      });
    } catch (error) {
      if (transactionStarted) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error(
            "Lỗi rollback đóng lớp học phần hàng loạt:",
            rollbackError,
          );
        }
      }
      console.error("Lỗi POST /api/lophocphan/dong-hang-loat:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể đóng các lớp học phần.",
      });
    }
  },
);

app.post("/api/lophocphan", async (req, res) => {
  let transaction;
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    transaction = new sql.Transaction(pool);
    const maMon = String(req.body?.MaMon ?? "")
      .trim()
      .toUpperCase();
    const maHocKy = String(req.body?.MaHocKy ?? "").trim();
    const maxStudents = Number(req.body?.SoSVToiDa ?? 60);
    const room = String(req.body?.PhongHoc ?? "").trim();
    const note = String(req.body?.GhiChu ?? "").trim();
    const teacherIds = Array.isArray(req.body?.MaGVs)
      ? req.body.MaGVs.map((id) => String(id).trim()).filter(Boolean)
      : [];

    if (
      !maMon ||
      !maHocKy ||
      !Number.isInteger(maxStudents) ||
      maxStudents < 1 ||
      note.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Môn học, học kỳ, sĩ số tối đa hợp lệ và ghi chú tối đa 500 ký tự là bắt buộc.",
      });
    }
    await transaction.begin();
    const request = new sql.Request(transaction);
    const course = await request
      .input("MaMon", sql.Char(10), maMon)
      .query(`SELECT TOP 1 MaMon FROM MONHOC WHERE RTRIM(MaMon) = @MaMon`);
    if (!course.recordset.length)
      throw Object.assign(new Error("Môn học không tồn tại."), {
        statusCode: 400,
      });

    const semester = await new sql.Request(transaction)
      .input("MaHocKy", sql.NVarChar(100), maHocKy)
      .query(
        `SELECT TOP 1 MaHocKy FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy OR LTRIM(RTRIM(TenHocKy)) = @MaHocKy`,
      );
    if (!semester.recordset.length)
      throw Object.assign(new Error("Học kỳ không tồn tại."), {
        statusCode: 400,
      });
    const dbMaHocKy = String(semester.recordset[0].MaHocKy).trim();

    const insert = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaHocKy", sql.Char(10), dbMaHocKy)
      .input("SoSVToiDa", sql.Int, maxStudents)
      .input("PhongHoc", sql.NVarChar(20), room || null)
      .input("GhiChu", sql.NVarChar(500), note || null)
      .input("TrangThai", sql.NVarChar(20), "Đang mở").query(`
        INSERT INTO LOPHOCPHAN (MaMon, MaHocKy, SoSVToiDa, PhongHoc, GhiChu, TrangThai)
        OUTPUT INSERTED.MaLHP
        VALUES (@MaMon, @MaHocKy, @SoSVToiDa, @PhongHoc, @GhiChu, @TrangThai)
      `);
    const maLhp = Number(insert.recordset[0].MaLHP);

    for (const maGv of teacherIds) {
      await new sql.Request(transaction)
        .input("MaLHP", sql.Int, maLhp)
        .input("MaGV", sql.Char(10), maGv)
        .query(
          `INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV) VALUES (@MaLHP, @MaGV)`,
        );
    }
    await transaction.commit();
    res.status(201).json({
      success: true,
      MaLHP: maLhp,
      message: "Mở lớp học phần thành công.",
    });
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {}
    console.error("Lỗi POST /api/lophocphan:", error);
    if (error.statusCode === 400 || error.number === 547) {
      return res.status(400).json({
        success: false,
        message: error.message || "Dữ liệu lớp học phần không hợp lệ.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Không thể mở lớp học phần." });
  }
});

app.put("/api/lophocphan/:malhp", async (req, res) => {
  let transaction;
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    transaction = new sql.Transaction(pool);
    const maLhp = Number(req.params.malhp);
    const maMon = String(req.body?.MaMon ?? "")
      .trim()
      .toUpperCase();
    const maHocKy = String(req.body?.MaHocKy ?? "").trim();
    const maxStudents = Number(req.body?.SoSVToiDa ?? 60);
    const room = String(req.body?.PhongHoc ?? "").trim();
    const note = String(req.body?.GhiChu ?? "").trim();
    const requestedStatus = req.body?.TrangThai;
    const status =
      requestedStatus === undefined
        ? null
        : ["open", "closed", "completed"].includes(requestedStatus)
          ? sectionStatusToDb(requestedStatus)
          : undefined;
    const teacherIds = Array.isArray(req.body?.MaGVs)
      ? req.body.MaGVs.map((id) => String(id).trim()).filter(Boolean)
      : [];

    if (
      !Number.isInteger(maLhp) ||
      maLhp < 1 ||
      !maMon ||
      !maHocKy ||
      !Number.isInteger(maxStudents) ||
      maxStudents < 1 ||
      note.length > 500 ||
      status === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Dữ liệu lớp học phần không hợp lệ hoặc ghi chú vượt quá 500 ký tự.",
      });
    }

    await transaction.begin();
    const current = await new sql.Request(transaction).input(
      "MaLHP",
      sql.Int,
      maLhp,
    ).query(`
        SELECT SoSVToiDa,
          (SELECT COUNT(*) FROM DANGKYHOC WHERE MaLHP = @MaLHP) AS DaDangKy
        FROM LOPHOCPHAN WHERE MaLHP = @MaLHP
      `);
    if (!current.recordset.length)
      throw Object.assign(new Error("Không tìm thấy lớp học phần."), {
        statusCode: 404,
      });
    if (maxStudents < Number(current.recordset[0].DaDangKy || 0)) {
      throw Object.assign(
        new Error("Sĩ số tối đa không được nhỏ hơn số sinh viên đã đăng ký."),
        { statusCode: 409 },
      );
    }

    const course = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .query(`SELECT TOP 1 MaMon FROM MONHOC WHERE RTRIM(MaMon) = @MaMon`);
    if (!course.recordset.length)
      throw Object.assign(new Error("Môn học không tồn tại."), {
        statusCode: 400,
      });
    const semester = await new sql.Request(transaction)
      .input("MaHocKy", sql.NVarChar(100), maHocKy)
      .query(
        `SELECT TOP 1 MaHocKy FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy OR LTRIM(RTRIM(TenHocKy)) = @MaHocKy`,
      );
    if (!semester.recordset.length)
      throw Object.assign(new Error("Học kỳ không tồn tại."), {
        statusCode: 400,
      });
    const dbMaHocKy = String(semester.recordset[0].MaHocKy).trim();

    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLhp)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaHocKy", sql.Char(10), dbMaHocKy)
      .input("SoSVToiDa", sql.Int, maxStudents)
      .input("PhongHoc", sql.NVarChar(20), room || null)
      .input("GhiChu", sql.NVarChar(500), note || null)
      .input("TrangThai", sql.NVarChar(20), status).query(`
        UPDATE LOPHOCPHAN
        SET MaMon = @MaMon, MaHocKy = @MaHocKy,
        SoSVToiDa = @SoSVToiDa, PhongHoc = @PhongHoc,
        GhiChu = @GhiChu, TrangThai = COALESCE(@TrangThai, TrangThai)
        WHERE MaLHP = @MaLHP
      `);
    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLhp)
      .query(`DELETE FROM LOPHOCPHAN_GIANGVIEN WHERE MaLHP = @MaLHP`);
    for (const maGv of teacherIds) {
      await new sql.Request(transaction)
        .input("MaLHP", sql.Int, maLhp)
        .input("MaGV", sql.Char(10), maGv)
        .query(
          `INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV) VALUES (@MaLHP, @MaGV)`,
        );
    }
    await transaction.commit();
    res.json({ success: true, message: "Cập nhật lớp học phần thành công." });
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {}
    console.error("Lỗi PUT /api/lophocphan:", error);
    if (error.statusCode)
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    if (error.number === 547)
      return res.status(400).json({
        success: false,
        message: "Giảng viên được chọn không hợp lệ.",
      });
    res
      .status(500)
      .json({ success: false, message: "Không thể cập nhật lớp học phần." });
  }
});

app.delete("/api/lophocphan/:malhp", async (req, res) => {
  try {
    const maLhp = Number(req.params.malhp);
    if (!Number.isInteger(maLhp) || maLhp < 1)
      return res
        .status(400)
        .json({ success: false, message: "Mã lớp học phần không hợp lệ." });
    const pool = await poolPromise;
    const registrations = await pool
      .request()
      .input("MaLHP", sql.Int, maLhp)
      .query(`SELECT COUNT(*) AS Total FROM DANGKYHOC WHERE MaLHP = @MaLHP`);
    if (Number(registrations.recordset[0]?.Total || 0) > 0)
      return res.status(409).json({
        success: false,
        message: "Không thể xóa lớp học phần đã có sinh viên đăng ký.",
      });
    const result = await pool
      .request()
      .input("MaLHP", sql.Int, maLhp)
      .query(`DELETE FROM LOPHOCPHAN WHERE MaLHP = @MaLHP`);
    if (!result.rowsAffected[0])
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy lớp học phần." });
    res.json({ success: true, message: "Xóa lớp học phần thành công." });
  } catch (error) {
    console.error("Lỗi DELETE /api/lophocphan:", error);
    res
      .status(500)
      .json({ success: false, message: "Không thể xóa lớp học phần." });
  }
});

// 2) Lấy danh sách phân công giảng dạy
app.get("/api/lop", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        RTRIM(l.MaLop) AS MaLop,
        LTRIM(RTRIM(l.TenLop)) AS TenLop,
        LTRIM(RTRIM(l.Khoa_Hoc)) AS Khoa_Hoc,
        RTRIM(l.MaNganh) AS MaNganh,
        LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
        RTRIM(n.MaKhoa) AS MaKhoa,
        LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
        RTRIM(l.MaGVCN) AS MaGVCN,
        LTRIM(RTRIM(gv.HoTen)) AS TenGVCN,
        COUNT(sv.MSSV) AS SoSinhVien
      FROM LOP l
      INNER JOIN NGANH n
        ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
      LEFT JOIN KHOA k
        ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
      LEFT JOIN GIANGVIEN gv
        ON RTRIM(l.MaGVCN) = RTRIM(gv.MaGV)
      LEFT JOIN SINHVIEN sv
        ON RTRIM(sv.MaLop) = RTRIM(l.MaLop)
      GROUP BY
        l.MaLop,
        l.TenLop,
        l.Khoa_Hoc,
        l.MaNganh,
        n.TenNganh,
        n.MaKhoa,
        k.TenKhoa,
        l.MaGVCN,
        gv.HoTen
      ORDER BY l.MaLop ASC;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Lỗi GET /api/lop:", err);
    res.status(500).json({
      success: false,
      message: "Không thể tải danh sách lớp.",
    });
  }
});

// GET: chi tiết 1 lớp
app.get("/api/lop/:malop", async (req, res) => {
  try {
    const maLop = String(req.params.malop || "").trim();

    if (!maLop) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp không được để trống.",
      });
    }

    const pool = await poolPromise;

    const result = await pool.request().input("MaLop", sql.VarChar(10), maLop)
      .query(`
        SELECT
          RTRIM(l.MaLop) AS MaLop,
          LTRIM(RTRIM(l.TenLop)) AS TenLop,
          LTRIM(RTRIM(l.Khoa_Hoc)) AS Khoa_Hoc,
          RTRIM(l.MaNganh) AS MaNganh,
          LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
          RTRIM(n.MaKhoa) AS MaKhoa,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
          RTRIM(l.MaGVCN) AS MaGVCN,
          LTRIM(RTRIM(gv.HoTen)) AS TenGVCN,
          COUNT(sv.MSSV) AS SoSinhVien
        FROM LOP l
        INNER JOIN NGANH n
          ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
        LEFT JOIN KHOA k
          ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
        LEFT JOIN GIANGVIEN gv
          ON RTRIM(l.MaGVCN) = RTRIM(gv.MaGV)
        LEFT JOIN SINHVIEN sv
          ON RTRIM(sv.MaLop) = RTRIM(l.MaLop)
        WHERE RTRIM(l.MaLop) = @MaLop
        GROUP BY
          l.MaLop,
          l.TenLop,
          l.Khoa_Hoc,
          l.MaNganh,
          n.TenNganh,
          n.MaKhoa,
          k.TenKhoa,
          l.MaGVCN,
          gv.HoTen;
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy lớp "${maLop}".`,
      });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error("❌ Lỗi GET /api/lop/:malop:", err);
    res.status(500).json({
      success: false,
      message: "Không thể tải thông tin lớp.",
    });
  }
});

// POST: thêm lớp
app.post("/api/lop", async (req, res) => {
  try {
    const maLop = String(req.body?.MaLop ?? "").trim();
    const tenLop = String(req.body?.TenLop ?? "").trim();
    const khoaHoc = String(req.body?.Khoa_Hoc ?? "").trim();
    const maNganh = String(req.body?.MaNganh ?? "").trim();
    const maGVCN = String(req.body?.MaGVCN ?? "").trim();

    if (!maLop || !tenLop || !khoaHoc || !maNganh) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp, tên lớp, khóa học và ngành là bắt buộc.",
      });
    }

    if (maLop.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp tối đa 10 ký tự.",
      });
    }
    if (tenLop.length > 50 || khoaHoc.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Tên lớp tối đa 50 ký tự và khóa học tối đa 20 ký tự.",
      });
    }

    const pool = await poolPromise;

    const major = await pool
      .request()
      .input("MaNganh", sql.VarChar(10), maNganh).query(`
        SELECT TOP 1 MaNganh
        FROM NGANH
        WHERE RTRIM(MaNganh) = @MaNganh;
      `);

    if (major.recordset.length === 0) {
      return res.status(400).json({
        success: false,
        message: `Ngành "${maNganh}" không tồn tại.`,
      });
    }

    if (maGVCN) {
      const teacher = await pool
        .request()
        .input("MaGV", sql.VarChar(10), maGVCN).query(`
          SELECT TOP 1 MaGV
          FROM GIANGVIEN
          WHERE RTRIM(MaGV) = @MaGV;
        `);

      if (teacher.recordset.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Giảng viên "${maGVCN}" không tồn tại.`,
        });
      }
    }

    await pool
      .request()
      .input("MaLop", sql.Char(10), maLop)
      .input("TenLop", sql.NVarChar(50), tenLop)
      .input("Khoa_Hoc", sql.VarChar(20), khoaHoc)
      .input("MaNganh", sql.Char(10), maNganh)
      .input("MaGVCN", sql.Char(10), maGVCN || null).query(`
        INSERT INTO LOP (
          MaLop,
          TenLop,
          Khoa_Hoc,
          MaNganh,
          MaGVCN
        )
        VALUES (
          @MaLop,
          @TenLop,
          @Khoa_Hoc,
          @MaNganh,
          @MaGVCN
        );
      `);

    res.status(201).json({
      success: true,
      message: `Đã thêm lớp "${tenLop}" thành công.`,
    });
  } catch (err) {
    console.error("❌ Lỗi POST /api/lop:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã lớp đã tồn tại.",
      });
    }

    if (err.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Ngành hoặc giảng viên chủ nhiệm không hợp lệ.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể thêm lớp.",
    });
  }
});

// PUT: cập nhật lớp
app.put("/api/lop/:malop", async (req, res) => {
  try {
    const oldMaLop = String(req.params.malop || "").trim();
    const maLop = String(req.body?.MaLop ?? oldMaLop).trim();
    const tenLop = String(req.body?.TenLop ?? "").trim();
    const khoaHoc = String(req.body?.Khoa_Hoc ?? "").trim();
    const maNganh = String(req.body?.MaNganh ?? "").trim();
    const maGVCN = String(req.body?.MaGVCN ?? "").trim();

    if (!oldMaLop || !maLop || !tenLop || !khoaHoc || !maNganh) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp, tên lớp, khóa học và ngành là bắt buộc.",
      });
    }

    if (maLop.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp tối đa 10 ký tự.",
      });
    }

    const pool = await poolPromise;

    const current = await pool
      .request()
      .input("MaLop", sql.VarChar(10), oldMaLop).query(`
        SELECT TOP 1 MaLop
        FROM LOP
        WHERE RTRIM(MaLop) = @MaLop;
      `);

    if (current.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy lớp "${oldMaLop}".`,
      });
    }

    const major = await pool
      .request()
      .input("MaNganh", sql.VarChar(10), maNganh).query(`
        SELECT TOP 1 MaNganh
        FROM NGANH
        WHERE RTRIM(MaNganh) = @MaNganh;
      `);

    if (major.recordset.length === 0) {
      return res.status(400).json({
        success: false,
        message: `Ngành "${maNganh}" không tồn tại.`,
      });
    }

    if (maGVCN) {
      const teacher = await pool
        .request()
        .input("MaGV", sql.VarChar(10), maGVCN).query(`
          SELECT TOP 1 MaGV
          FROM GIANGVIEN
          WHERE RTRIM(MaGV) = @MaGV;
        `);

      if (teacher.recordset.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Giảng viên "${maGVCN}" không tồn tại.`,
        });
      }
    }

    await pool
      .request()
      .input("OldMaLop", sql.Char(10), oldMaLop)
      .input("MaLop", sql.Char(10), maLop)
      .input("TenLop", sql.NVarChar(50), tenLop)
      .input("Khoa_Hoc", sql.VarChar(20), khoaHoc)
      .input("MaNganh", sql.Char(10), maNganh)
      .input("MaGVCN", sql.Char(10), maGVCN || null).query(`
        UPDATE LOP
        SET
          MaLop = @MaLop,
          TenLop = @TenLop,
          Khoa_Hoc = @Khoa_Hoc,
          MaNganh = @MaNganh,
          MaGVCN = @MaGVCN
        WHERE RTRIM(MaLop) = @OldMaLop;
      `);

    res.json({
      success: true,
      message: `Đã cập nhật lớp "${tenLop}" thành công.`,
    });
  } catch (err) {
    console.error("❌ Lỗi PUT /api/lop/:malop:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã lớp mới đã tồn tại.",
      });
    }

    if (err.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Dữ liệu ngành hoặc giảng viên chủ nhiệm không hợp lệ.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật lớp.",
    });
  }
});

// DELETE: xóa lớp
app.delete("/api/lop/:malop", async (req, res) => {
  try {
    const maLop = String(req.params.malop || "").trim();

    if (!maLop) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp không được để trống.",
      });
    }
    if (maLop.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp tối đa 10 ký tự.",
      });
    }

    const pool = await poolPromise;

    const check = await pool.request().input("MaLop", sql.VarChar(10), maLop)
      .query(`
        SELECT
          COUNT(DISTINCT sv.MSSV) AS SoSinhVien,
          COUNT(DISTINCT lh.MaLich) AS SoLichHoc
        FROM LOP l
        LEFT JOIN SINHVIEN sv
          ON RTRIM(sv.MaLop) = RTRIM(l.MaLop)
        LEFT JOIN LICHHOC lh
          ON RTRIM(lh.MaLop) = RTRIM(l.MaLop)
        WHERE RTRIM(l.MaLop) = @MaLop
        GROUP BY l.MaLop;
      `);

    if (check.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy lớp "${maLop}".`,
      });
    }

    const soSinhVien = Number(check.recordset[0].SoSinhVien || 0);

    if (soSinhVien > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa lớp "${maLop}" vì đang có ${soSinhVien} sinh viên.`,
      });
    }

    const soLichHoc = Number(check.recordset[0].SoLichHoc || 0);
    if (soLichHoc > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa lớp "${maLop}" vì đang có ${soLichHoc} lịch học liên kết.`,
      });
    }

    await pool.request().input("MaLop", sql.Char(10), maLop).query(`
        DELETE FROM LOP
        WHERE RTRIM(MaLop) = @MaLop;
      `);

    res.json({
      success: true,
      message: `Đã xóa lớp "${maLop}" thành công.`,
    });
  } catch (err) {
    console.error("❌ Lỗi DELETE /api/lop/:malop:", err);

    if (err.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa lớp vì đang có dữ liệu liên quan.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể xóa lớp.",
    });
  }
});

// ============================================================
app.get("/api/sinhvien/:mssv/nhacnho", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT
          MaNhatKy AS id,
          TieuDe AS title,
          NoiDung AS text,
          DaDoc AS isRead,
          NgayTao AS happenedAt
        FROM NHATKYHOATDONG
        WHERE RTRIM(MSSV) = @MSSV
          AND LoaiHoatDong = 'CanhBao'
          AND (
            TieuDe IN (N'Nhắc nhở điểm', N'Nhắc nhở điểm danh')
            OR LEFT(TieuDe, LEN(N'Cảnh báo học vụ - Đợt ')) =
               N'Cảnh báo học vụ - Đợt '
          )
        ORDER BY NgayTao DESC, MaNhatKy DESC;
      `);

    res.set("Cache-Control", "no-store");
    return res.json(
      result.recordset.map((row) => ({
        id: Number(row.id),
        title: String(row.title ?? "").trim(),
        text: String(row.text ?? "").trim(),
        isRead: Boolean(row.isRead),
        happenedAt: row.happenedAt,
      })),
    );
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/nhacnho:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải nhắc nhở sinh viên.",
    });
  }
});

app.get("/api/admin/canhbao-hocvu", requireAdminSession(), async (req, res) => {
  const yearStudy = String(req.query?.namHoc ?? "").trim();
  const termId = String(req.query?.hocKy ?? "").trim();
  const studentId = String(req.query?.mssv ?? "").trim();
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("NamHoc", sql.VarChar(9), yearStudy || null)
      .input("HocKy", sql.VarChar(10), termId || null)
      .input("MSSV", sql.Char(10), studentId || null).query(`
        SELECT TOP (2000)
          c.MaCanhBao, RTRIM(c.MSSV) AS MSSV,
          COALESCE(NULLIF(LTRIM(RTRIM(sv.HoTen)), N''), LTRIM(RTRIM(CONCAT(sv.Ho, N' ', sv.TenLot, N' ', sv.Ten)))) AS HoTen,
          c.NamHoc, c.HocKy, c.MaLopAPI, c.MucDo, c.GPA, c.NguyenNhan, c.Nguon,
          c.TrangThaiXuLy, c.GhiChuXuLy, c.NgayCanhBao, c.NgayCapNhat
        FROM dbo.CANHBAO_HOCVU c
        INNER JOIN dbo.SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(c.MSSV)
        WHERE (@NamHoc IS NULL OR c.NamHoc = @NamHoc)
          AND (@HocKy IS NULL OR c.HocKy = @HocKy)
          AND (@MSSV IS NULL OR RTRIM(c.MSSV) = @MSSV)
        ORDER BY c.NgayCanhBao DESC, c.MaCanhBao DESC;
      `);
    return res.json({ success: true, warnings: result.recordset });
  } catch (error) {
    console.error("Lỗi GET /api/admin/canhbao-hocvu:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách cảnh báo học vụ.",
    });
  }
});

app.post(
  "/api/admin/canhbao-hocvu",
  requireAdminSession(),
  async (req, res) => {
    const studentId = String(req.body?.MSSV ?? "").trim();
    const yearStudy = String(req.body?.NamHoc ?? "").trim();
    const termId = String(req.body?.HocKy ?? "").trim();
    const classId = String(req.body?.MaLopAPI ?? "").trim();
    const level = Number(req.body?.MucDo);
    const gpaRaw = req.body?.GPA;
    const gpa = gpaRaw == null || gpaRaw === "" ? null : Number(gpaRaw);
    const reason = String(req.body?.NguyenNhan ?? "").trim();
    const source = String(req.body?.Nguon ?? "Admin").trim();
    if (
      !studentId ||
      studentId.length > 10 ||
      !/^\d{4}-\d{4}$/.test(yearStudy) ||
      !/^HK0[1-3]$/.test(termId) ||
      ![1, 2, 3].includes(level) ||
      !reason ||
      reason.length > 1000 ||
      !["HeThong", "Admin"].includes(source) ||
      (gpa !== null && (!Number.isFinite(gpa) || gpa < 0 || gpa > 4))
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Thông tin cảnh báo không hợp lệ." });
    }
    let transaction;
    try {
      const pool = await poolPromise;
      transaction = new sql.Transaction(pool);
      await transaction.begin();
      if (level > 1) {
        const previousLevel = await new sql.Request(transaction)
          .input("MSSV", sql.Char(10), studentId)
          .input("RequiredLevel", sql.TinyInt, level - 1).query(`
          SELECT TOP (1) MaCanhBao
          FROM dbo.CANHBAO_HOCVU
          WHERE RTRIM(MSSV) = @MSSV
            AND MucDo = @RequiredLevel
            AND TrangThaiXuLy <> 'improved'
          ORDER BY NgayCanhBao DESC, MaCanhBao DESC;
        `);
        if (!previousLevel.recordset.length) {
          await transaction.rollback();
          return res.status(409).json({
            success: false,
            message: `Chỉ được xác nhận mức ${level} khi sinh viên đang có cảnh báo mức ${level - 1} chưa cải thiện.`,
          });
        }
      }
      const inserted = await new sql.Request(transaction)
        .input("MSSV", sql.Char(10), studentId)
        .input("NamHoc", sql.VarChar(9), yearStudy)
        .input("HocKy", sql.VarChar(10), termId)
        .input("MaLopAPI", sql.VarChar(20), classId || null)
        .input("MucDo", sql.TinyInt, level)
        .input("GPA", sql.Decimal(4, 2), gpa)
        .input("NguyenNhan", sql.NVarChar(1000), reason)
        .input("Nguon", sql.VarChar(20), source).query(`
        INSERT INTO dbo.CANHBAO_HOCVU
          (MSSV, NamHoc, HocKy, MaLopAPI, MucDo, GPA, NguyenNhan, Nguon)
        OUTPUT INSERTED.MaCanhBao, INSERTED.MSSV, INSERTED.NamHoc, INSERTED.HocKy,
          INSERTED.MaLopAPI, INSERTED.MucDo, INSERTED.GPA, INSERTED.NguyenNhan,
          INSERTED.Nguon, INSERTED.TrangThaiXuLy, INSERTED.GhiChuXuLy,
          INSERTED.NgayCanhBao, INSERTED.NgayCapNhat
        VALUES (@MSSV, @NamHoc, @HocKy, @MaLopAPI, @MucDo, @GPA, @NguyenNhan, @Nguon);
      `);
      const warning = inserted.recordset[0];
      if (!warning) throw new Error("Không tạo được bản ghi cảnh báo.");
      if (level === 3) {
        const locked = await new sql.Request(transaction)
          .input("MSSV", sql.Char(10), studentId)
          .query(
            `UPDATE dbo.SINHVIEN SET TrangThai = N'Tạm khóa' WHERE RTRIM(MSSV) = @MSSV; SELECT @@ROWCOUNT AS affected;`,
          );
        if (!locked.recordset[0]?.affected)
          throw new Error("Không khóa được tài khoản sinh viên mức 3.");
      }
      await new sql.Request(transaction)
        .input("MaCanhBao", sql.BigInt, warning.MaCanhBao)
        .input(
          "MaAdmin",
          sql.Int,
          source === "Admin" ? Number(req.adminSession.id) : null,
        )
        .input("TrangThaiXuLy", sql.VarChar(20), "pending")
        .input("GhiChu", sql.NVarChar(2000), reason).query(`
        INSERT INTO dbo.CANHBAO_HOCVU_LICHSU (MaCanhBao, MaAdmin, TrangThaiXuLy, GhiChu)
        VALUES (@MaCanhBao, @MaAdmin, @TrangThaiXuLy, @GhiChu);
      `);

      const noticeTitle = `Cảnh báo học vụ mức ${level}`;
      const notice = await new sql.Request(transaction)
        .input("TieuDe", sql.NVarChar(200), noticeTitle)
        .input("NoiDung", sql.NVarChar(2000), reason)
        .input(
          "MaAdmin",
          sql.Int,
          source === "Admin" ? Number(req.adminSession.id) : null,
        )
        .input(
          "NguoiGuiRole",
          sql.VarChar(20),
          source === "Admin" ? "Admin" : "HeThong",
        ).query(`
        INSERT INTO dbo.THONGBAO (TieuDe, NoiDung, LoaiThongBao, NguoiGuiRole, MaAdminGui)
        OUTPUT INSERTED.MaThongBao AS MaThongBao
        VALUES (@TieuDe, @NoiDung, 'CanhBao', @NguoiGuiRole, @MaAdmin);
      `);
      await new sql.Request(transaction)
        .input("MaThongBao", sql.Int, notice.recordset[0].MaThongBao)
        .input("MSSV", sql.Char(10), studentId)
        .query(
          `INSERT INTO dbo.THONGBAO_NGUOINHAN (MaThongBao, MSSVNhan) VALUES (@MaThongBao, @MSSV);`,
        );
      await transaction.commit();
      return res.status(201).json({ success: true, warning });
    } catch (error) {
      if (transaction) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error("Lỗi rollback tạo cảnh báo:", rollbackError);
        }
      }
      if (error.number === 2627 || error.number === 2601) {
        return res.status(409).json({
          success: false,
          message: "Cảnh báo mức này đã được tạo cho sinh viên trong học kỳ.",
        });
      }
      console.error("Lỗi POST /api/admin/canhbao-hocvu:", error);
      return res
        .status(500)
        .json({ success: false, message: "Không thể lưu cảnh báo học vụ." });
    }
  },
);

app.patch(
  "/api/admin/canhbao-hocvu/:id/xu-ly",
  requireAdminSession(),
  async (req, res) => {
    const warningId = Number(req.params.id);
    const status = String(req.body?.TrangThaiXuLy ?? "").trim();
    const note = String(req.body?.GhiChu ?? "").trim();
    if (
      !Number.isInteger(warningId) ||
      warningId < 1 ||
      !["pending", "contacted", "supporting", "improved"].includes(status) ||
      note.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái hoặc ghi chú xử lý không hợp lệ.",
      });
    }
    let transaction;
    try {
      const pool = await poolPromise;
      transaction = new sql.Transaction(pool);
      await transaction.begin();
      const updated = await new sql.Request(transaction)
        .input("MaCanhBao", sql.BigInt, warningId)
        .input("TrangThaiXuLy", sql.VarChar(20), status)
        .input("GhiChu", sql.NVarChar(2000), note || null)
        .input("MaAdmin", sql.Int, Number(req.adminSession.id)).query(`
        UPDATE dbo.CANHBAO_HOCVU
        SET TrangThaiXuLy = @TrangThaiXuLy, GhiChuXuLy = @GhiChu,
            MaAdminXuLy = @MaAdmin, NgayCapNhat = SYSDATETIME()
        WHERE MaCanhBao = @MaCanhBao;
        SELECT @@ROWCOUNT AS affected;
      `);
      if (!updated.recordset[0]?.affected) {
        await transaction.rollback();
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy cảnh báo." });
      }
      await new sql.Request(transaction)
        .input("MaCanhBao", sql.BigInt, warningId)
        .input("MaAdmin", sql.Int, Number(req.adminSession.id))
        .input("TrangThaiXuLy", sql.VarChar(20), status)
        .input("GhiChu", sql.NVarChar(2000), note || null)
        .query(
          `INSERT INTO dbo.CANHBAO_HOCVU_LICHSU (MaCanhBao, MaAdmin, TrangThaiXuLy, GhiChu) VALUES (@MaCanhBao, @MaAdmin, @TrangThaiXuLy, @GhiChu);`,
        );
      await transaction.commit();
      return res.json({ success: true, updatedAt: new Date().toISOString() });
    } catch (error) {
      if (transaction) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error("Lỗi rollback cập nhật cảnh báo:", rollbackError);
        }
      }
      console.error("Lỗi PATCH /api/admin/canhbao-hocvu/:id/xu-ly:", error);
      return res
        .status(500)
        .json({ success: false, message: "Không thể lưu xử lý cảnh báo." });
    }
  },
);

app.get("/api/sinhvien/:mssv/canhbao-hocvu", async (req, res) => {
  const studentId = String(req.params.mssv ?? "").trim();
  if (!studentId || studentId.length > 10)
    return res
      .status(400)
      .json({ success: false, message: "Mã sinh viên không hợp lệ." });
  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MSSV", sql.Char(10), studentId)
      .query(`
      SELECT MaCanhBao, RTRIM(MSSV) AS MSSV, NamHoc, HocKy, MaLopAPI, MucDo, GPA,
        NguyenNhan, TrangThaiXuLy, GhiChuXuLy, NgayCanhBao, NgayCapNhat
      FROM dbo.CANHBAO_HOCVU
      WHERE RTRIM(MSSV) = @MSSV
      ORDER BY NgayCanhBao DESC, MaCanhBao DESC;
    `);
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, warnings: result.recordset });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/canhbao-hocvu:", error);
    return res
      .status(500)
      .json({ success: false, message: "Không thể tải cảnh báo học vụ." });
  }
});

app.get(
  "/api/admin/thongbao/nguoi-nhan",
  requireAdminSession(),
  async (_req, res) => {
    try {
      const pool = await poolPromise;
      const result = await pool.request().query(`
        SELECT
          RTRIM(MSSV) AS MSSV,
          COALESCE(
            NULLIF(LTRIM(RTRIM(HoTen)), N''),
            LTRIM(RTRIM(CONCAT(Ho, N' ', TenLot, N' ', Ten)))
          ) AS HoTen,
          LTRIM(RTRIM(Email)) AS Email,
          LTRIM(RTRIM(TrangThai)) AS TrangThai
        FROM dbo.SINHVIEN
        ORDER BY HoTen, MSSV;
      `);
      res.set("Cache-Control", "no-store");
      return res.json({ success: true, students: result.recordset });
    } catch (error) {
      console.error("Lỗi GET /api/admin/thongbao/nguoi-nhan:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể tải danh sách sinh viên từ DB.",
      });
    }
  },
);

app.post(
  "/api/admin/thongbao/sinhvien",
  requireAdminSession(),
  async (req, res) => {
    const title = String(req.body?.TieuDe ?? "").trim();
    const content = String(req.body?.NoiDung ?? "").trim();
    const type = String(req.body?.LoaiThongBao ?? "ThongBao").trim();
    const hasRecipientTarget = Object.prototype.hasOwnProperty.call(
      req.body ?? {},
      "MSSV",
    );
    const recipientId =
      req.body?.MSSV == null ? "" : String(req.body.MSSV).trim();
    if (
      !title ||
      title.length > 200 ||
      !content ||
      content.length > 2000 ||
      !["ThongBao", "CanhBao"].includes(type) ||
      recipientId.length > 10 ||
      (hasRecipientTarget && !recipientId)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Tiêu đề, nội dung, người nhận hoặc loại thông báo không hợp lệ.",
      });
    }

    let transaction;
    try {
      const pool = await poolPromise;
      transaction = new sql.Transaction(pool);
      await transaction.begin();
      const inserted = await new sql.Request(transaction)
        .input("TieuDe", sql.NVarChar(200), title)
        .input("NoiDung", sql.NVarChar(2000), content)
        .input("LoaiThongBao", sql.VarChar(30), type)
        .input("MaAdmin", sql.Int, Number(req.adminSession.id)).query(`
        INSERT INTO THONGBAO (TieuDe, NoiDung, LoaiThongBao, NguoiGuiRole, MaAdminGui)
        OUTPUT INSERTED.MaThongBao AS id, INSERTED.NgayTao AS createdAt
        VALUES (@TieuDe, @NoiDung, @LoaiThongBao, 'Admin', @MaAdmin);
      `);
      const notificationId = Number(inserted.recordset[0]?.id);
      if (!Number.isInteger(notificationId) || notificationId <= 0)
        throw new Error("Không tạo được thông báo.");

      const recipients = await new sql.Request(transaction)
        .input("MaThongBao", sql.Int, notificationId)
        .input("MSSV", sql.Char(10), recipientId || null).query(`
        INSERT INTO THONGBAO_NGUOINHAN (MaThongBao, MSSVNhan)
        SELECT @MaThongBao, sv.MSSV
        FROM SINHVIEN sv
        WHERE @MSSV IS NULL OR RTRIM(sv.MSSV) = @MSSV;
        SELECT @@ROWCOUNT AS recipientCount;
      `);
      const recipientCount = Number(
        recipients.recordset[0]?.recipientCount ?? 0,
      );
      if (recipientCount === 0) {
        await transaction.rollback();
        return res.status(409).json({
          success: false,
          message: recipientId
            ? "Sinh viên này chưa có tài khoản trong DB nên chưa thể nhận thông báo."
            : "Chưa có sinh viên nào để nhận thông báo.",
        });
      }
      await transaction.commit();
      return res.status(201).json({
        success: true,
        id: notificationId,
        recipientCount,
        recipientMssv: recipientId || null,
        createdAt: inserted.recordset[0].createdAt,
      });
    } catch (error) {
      if (transaction) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error("Lỗi rollback gửi thông báo:", rollbackError);
        }
      }
      console.error("Lỗi POST /api/admin/thongbao/sinhvien:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể gửi thông báo sinh viên.",
      });
    }
  },
);

app.get("/api/sinhvien/:mssv/thongbao", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const [activityResult, directResult] = await Promise.all([
      pool.request().input("MSSV", sql.Char(10), mssv).query(`
        SELECT TOP (50)
          MaNhatKy AS id,
          LoaiHoatDong AS type,
          TieuDe AS title,
          NoiDung AS message,
          DaDoc AS isRead,
          NgayTao AS createdAt
        FROM NHATKYHOATDONG
        WHERE RTRIM(MSSV) = @MSSV
          AND LoaiHoatDong IN ('Diem', 'CanhBao', 'LichHoc', 'LichThi', 'SinhVien')
        ORDER BY NgayTao DESC, MaNhatKy DESC;
      `),
      pool.request().input("MSSV", sql.Char(10), mssv).query(`
        SELECT TOP (50)
          n.MaNguoiNhan AS id,
          tb.LoaiThongBao AS type,
          tb.TieuDe AS title,
          tb.NoiDung AS message,
          n.DaDoc AS isRead,
          tb.NgayTao AS createdAt
        FROM THONGBAO_NGUOINHAN n
        INNER JOIN THONGBAO tb ON tb.MaThongBao = n.MaThongBao
        WHERE RTRIM(n.MSSVNhan) = @MSSV
        ORDER BY tb.NgayTao DESC, n.MaNguoiNhan DESC;
      `),
    ]);

    const notifications = [
      ...activityResult.recordset.map((row) => ({
        id: Number(row.id),
        source: "activity",
        type: String(row.type ?? "").trim(),
        title: String(row.title ?? "").trim(),
        message: String(row.message ?? "").trim(),
        isRead: Boolean(row.isRead),
        createdAt: row.createdAt,
        target:
          row.type === "Diem"
            ? "grades"
            : row.type === "CanhBao"
              ? "warnings"
              : "study",
      })),
      ...directResult.recordset.map((row) => ({
        id: Number(row.id),
        source: "admin",
        type: String(row.type ?? "ThongBao").trim(),
        title: String(row.title ?? "").trim(),
        message: String(row.message ?? "").trim(),
        isRead: Boolean(row.isRead),
        createdAt: row.createdAt,
        target: String(row.type ?? "") === "CanhBao" ? "warnings" : "study",
      })),
    ]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 50);

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      notifications,
      unreadCount: notifications.filter((row) => !row.isRead).length,
    });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/thongbao:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải thông báo sinh viên.",
    });
  }
});

app.patch("/api/sinhvien/:mssv/thongbao/doc-tat-ca", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MSSV", sql.Char(10), mssv)
      .query(`
        DECLARE @ActivityCount INT = 0;
        DECLARE @DirectCount INT = 0;
        UPDATE NHATKYHOATDONG
        SET DaDoc = 1
        WHERE RTRIM(MSSV) = @MSSV
          AND DaDoc = 0
          AND LoaiHoatDong IN ('Diem', 'CanhBao', 'LichHoc', 'LichThi', 'SinhVien');
        SET @ActivityCount = @@ROWCOUNT;
        UPDATE THONGBAO_NGUOINHAN
        SET DaDoc = 1, NgayDoc = SYSDATETIME()
        WHERE RTRIM(MSSVNhan) = @MSSV AND DaDoc = 0;
        SET @DirectCount = @@ROWCOUNT;
        SELECT @ActivityCount + @DirectCount AS affected;
      `);

    return res.json({
      success: true,
      affected: Number(result.recordset[0]?.affected ?? 0),
    });
  } catch (error) {
    console.error("Lỗi PATCH đánh dấu toàn bộ thông báo đã đọc:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái thông báo.",
    });
  }
});

app.patch("/api/sinhvien/:mssv/thongbao/:id/doc", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  const notificationId = Number(req.params.id);
  if (
    !mssv ||
    mssv.length > 10 ||
    !Number.isInteger(notificationId) ||
    notificationId < 1
  ) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên hoặc mã thông báo không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MaNhatKy", sql.BigInt, notificationId)
      .input("source", sql.VarChar(20), String(req.body?.source ?? "activity"))
      .query(`
        IF @source = 'admin'
        BEGIN
          UPDATE THONGBAO_NGUOINHAN
          SET DaDoc = 1, NgayDoc = SYSDATETIME()
          WHERE MaNguoiNhan = @MaNhatKy AND RTRIM(MSSVNhan) = @MSSV;
        END
        ELSE
        BEGIN
          UPDATE NHATKYHOATDONG
          SET DaDoc = 1
          WHERE MaNhatKy = @MaNhatKy AND RTRIM(MSSV) = @MSSV;
        END
        SELECT @@ROWCOUNT AS affected;
      `);

    if (!result.recordset[0]?.affected) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông báo của sinh viên.",
      });
    }
    return res.json({ success: true, isRead: true });
  } catch (error) {
    console.error("Lỗi PATCH /api/sinhvien/:mssv/thongbao/:id/doc:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái thông báo.",
    });
  }
});

app.patch(
  "/api/sinhvien/:mssv/trangthai",
  requireAdminSession(),
  async (req, res) => {
    try {
      const mssv = req.params.mssv.trim();
      const trangThai = String(req.body?.TrangThai ?? "").trim();
      const allowed = ["Hoạt động", "Cảnh báo"];

      if (!allowed.includes(trangThai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái không hợp lệ.",
        });
      }

      const pool = await poolPromise;
      const result = await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .input("TrangThai", sql.NVarChar(20), trangThai).query(`
        UPDATE SINHVIEN
        SET TrangThai = @TrangThai
        WHERE RTRIM(MSSV) = @MSSV;
        SELECT @@ROWCOUNT AS affected;
      `);

      if (!result.recordset[0]?.affected) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy sinh viên.",
        });
      }

      await recordAdminActivity(pool, {
        adminId: req.adminSession.id,
        studentId: mssv,
        type: "SinhVien",
        title: "Cập nhật trạng thái sinh viên",
        content: `Đã chuyển trạng thái sinh viên ${mssv} thành ${trangThai}.`,
      });

      return res.json({ success: true, MSSV: mssv, TrangThai: trangThai });
    } catch (err) {
      console.error("❌ Lỗi PATCH trạng thái sinh viên:", err);
      return res.status(500).json({
        success: false,
        message: "Không thể cập nhật trạng thái sinh viên.",
      });
    }
  },
);

// app.get("/api/academia/lop", (req, res) => {
//   res.json({
//     success: true,
//     data: ACADEMIC_CLASS_IDS.map((classCode) => ({
//       id: classCode,
//       name: classCode,
//     })),
//   });
// });

// app.get("/api/laysinhvien", async (req, res) => {
//   try {
//     const malop = req.query.id;
//     const response = await fetch(DLU_STUDENT_API_URL, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         "X-API-KEY": DLU_STUDENT_API_KEY,
//       },
//       body: JSON.stringify({ Id: malop }),
//     });

//     const kq = await response.json();

//     if (!response.ok) {
//       return res.status(502).json({ success: false });
//     }

//     res.json({ success: true, data: kq.body });
//   } catch {
//     return res.status(502).json({ success: false });
//   }
// });

// Gửi cảnh báo mới — mức độ tự tăng dần theo lịch sử hiện có (1 -> 2 -> 3)
// 9. KHỞI ĐỘNG SERVER
// ============================================================

app.listen(5000, "0.0.0.0", () => {
  console.log("🚀 Backend API đang chạy tại http://0.0.0.0:5000");
  const lanAddresses = Object.values(os.networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter((address) => address.family === "IPv4" && !address.internal)
    .map((address) => address.address);
  for (const address of new Set(lanAddresses)) {
    console.log(`🌐 Backend LAN: http://${address}:5000`);
  }
});
