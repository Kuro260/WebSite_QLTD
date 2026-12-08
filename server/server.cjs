const express = require("express");
const cors = require("cors");
const crypto = require("node:crypto");
<<<<<<< HEAD
=======
const os = require("node:os");
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
const { sql, poolPromise } = require("./db.cjs");

const app = express();
const adminSessions = new Map();
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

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
    .input("NoiDung", sql.NVarChar(1000), activity.content ?? null)
    .query(`
      INSERT INTO NHATKYHOATDONG (MaAdmin, MSSV, LoaiHoatDong, TieuDe, NoiDung)
      VALUES (@MaAdmin, @MSSV, @LoaiHoatDong, @TieuDe, @NoiDung)
    `);
}

<<<<<<< HEAD
=======
async function notifyFacultyTeachers(executor, notification) {
  const inserted = await executor
    .request()
    .input("TieuDe", sql.NVarChar(200), notification.title)
    .input("NoiDung", sql.NVarChar(2000), notification.content)
    .input("DuongDan", sql.NVarChar(500), notification.link)
    .input("MaGVGui", sql.Char(10), notification.senderTeacherId)
    .input("MaKhoa", sql.Char(10), notification.facultyId)
    .query(`
        INSERT INTO THONGBAO
          (TieuDe, NoiDung, LoaiThongBao, NguoiGuiRole, MaGVGui, DuongDan)
        VALUES (@TieuDe, @NoiDung, 'HeThong', 'GiangVien', @MaGVGui, @DuongDan);

        DECLARE @MaThongBao INT = SCOPE_IDENTITY();

        INSERT INTO THONGBAO_NGUOINHAN (MaThongBao, MaGVNhan)
        SELECT @MaThongBao, gv.MaGV
        FROM GIANGVIEN gv
        WHERE RTRIM(gv.MaKhoa) = @MaKhoa;

        SELECT @MaThongBao AS MaThongBao;
      `);

  const maThongBao = Number(inserted.recordset[0]?.MaThongBao);
  if (!Number.isInteger(maThongBao) || maThongBao <= 0) {
    throw new Error("Không tạo được thông báo cho giảng viên trong khoa.");
  }
  return maThongBao;
}

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
// ============================================================
// 1. API KIỂM TRA SERVER
// ============================================================

app.get("/api/test", (req, res) => {
  res.json({
    message: "Server Node.js đang chạy tốt!",
  });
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
      res.json(result.recordset.map((row) => ({
        id: Number(row.id),
        type: String(row.type).trim(),
        title: String(row.title).trim(),
        text: String(row.text || "").trim(),
        adminName: String(row.adminName).trim(),
        happenedAt: row.happenedAt,
      })));
    } catch (error) {
      console.error("Lỗi GET /api/admin/tongquan/hoat-dong:", error);
      res.status(500).json({
        success: false,
        message: "Không thể tải hoạt động gần đây.",
      });
    }
  },
);

app.get("/api/thongke", requireAdminSession(), async (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        RTRIM(sv.MSSV) AS MSSV,
        LTRIM(RTRIM(sv.TrangThai)) AS TrangThai,
        LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
        RTRIM(hk.MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
        mh.SoTinChi,
        d.DiemTongKet,
        d.DiemChuyenCan
      FROM SINHVIEN sv
      LEFT JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
      LEFT JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(l.MaNganh)
      LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(n.MaKhoa)
      LEFT JOIN DANGKYHOC dk ON RTRIM(dk.MSSV) = RTRIM(sv.MSSV)
      LEFT JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
      LEFT JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
      LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
      ORDER BY hk.NgayBatDau, hk.MaHocKy, sv.MSSV
    `);

    const pointsForScore = (score) => {
      if (score >= 8.5) return 4;
      if (score >= 8) return 3.5;
      if (score >= 7) return 3;
      if (score >= 6.5) return 2.5;
      if (score >= 5.5) return 2;
      if (score >= 5) return 1.5;
      if (score >= 4) return 1;
      return 0;
    };
    const students = new Map();
    const semesters = new Map();

    for (const row of result.recordset) {
      const studentId = String(row.MSSV || "").trim();
      if (!students.has(studentId)) {
        students.set(studentId, {
          id: studentId,
          faculty: String(row.TenKhoa || "Chưa phân khoa").trim(),
          status: String(row.TrangThai || "").trim(),
          weightedPoints: 0,
          credits: 0,
          attendanceTotal: 0,
          attendanceCount: 0,
        });
      }
      const student = students.get(studentId);
      if (row.DiemChuyenCan != null) {
        student.attendanceTotal += Number(row.DiemChuyenCan) * 10;
        student.attendanceCount += 1;
      }

      const semesterKey = String(row.MaHocKy || row.TenHocKy || "").trim();
      if (semesterKey && row.DiemChuyenCan != null) {
        const semester = semesters.get(semesterKey) ?? {
          name: String(row.TenHocKy || row.MaHocKy).trim(),
          weightedPoints: 0,
          credits: 0,
          attendanceTotal: 0,
          attendanceCount: 0,
        };
        semester.attendanceTotal += Number(row.DiemChuyenCan) * 10;
        semester.attendanceCount += 1;
        semesters.set(semesterKey, semester);
      }

      if (row.DiemTongKet == null) continue;

      const score = Number(row.DiemTongKet);
      const credits = Math.max(0, Number(row.SoTinChi || 0));
      student.weightedPoints += pointsForScore(score) * credits;
      student.credits += credits;

      if (semesterKey) {
        const semester = semesters.get(semesterKey) ?? {
          name: String(row.TenHocKy || row.MaHocKy).trim(),
          weightedPoints: 0,
          credits: 0,
          attendanceTotal: 0,
          attendanceCount: 0,
        };
        semester.weightedPoints += pointsForScore(score) * credits;
        semester.credits += credits;
        semesters.set(semesterKey, semester);
      }
    }

    const studentRows = [...students.values()].map((student) => ({
      ...student,
      gpa: student.credits ? student.weightedPoints / student.credits : 0,
      attendance: student.attendanceCount
        ? student.attendanceTotal / student.attendanceCount
        : null,
    }));
    const totalStudents = studentRows.length;
    const gradedStudents = studentRows.filter((student) => student.credits > 0);
    const averageGpa = gradedStudents.length
      ? gradedStudents.reduce((sum, student) => sum + student.gpa, 0) / gradedStudents.length
      : 0;
    const studentsWithAttendance = studentRows.filter((student) => student.attendance != null);
    const averageAttendance = studentsWithAttendance.length
      ? studentsWithAttendance.reduce((sum, student) => sum + student.attendance, 0) / studentsWithAttendance.length
      : 0;
    const warningCount = studentRows.filter((student) =>
      student.status === "Cảnh báo" || (student.credits > 0 && student.gpa < 2.5),
    ).length;
    const goodCount = gradedStudents.filter((student) => student.gpa >= 3.2).length;
    const faculties = new Map();
    for (const student of studentRows) {
      if (student.credits === 0) continue;
      const faculty = faculties.get(student.faculty) ?? { total: 0, count: 0 };
      faculty.total += student.gpa;
      faculty.count += 1;
      faculties.set(student.faculty, faculty);
    }

    res.json({
      summary: {
        totalStudents,
        averageGpa: Number(averageGpa.toFixed(2)),
        averageAttendance: Math.round(averageAttendance),
        warningCount,
        warningPercent: totalStudents ? Math.round((warningCount / totalStudents) * 100) : 0,
        goodCount,
        goodPercent: totalStudents ? Math.round((goodCount / totalStudents) * 100) : 0,
      },
      gpaByFaculty: [...faculties.entries()].map(([name, faculty]) => ({
        name,
        GPA: Number((faculty.total / faculty.count).toFixed(2)),
      })),
      gpaTrend: [...semesters.values()].map((semester) => ({
        sem: semester.name,
        GPA: semester.credits ? Number((semester.weightedPoints / semester.credits).toFixed(2)) : 0,
        "Điểm danh": semester.attendanceCount
          ? Math.round(semester.attendanceTotal / semester.attendanceCount)
          : 0,
      })),
      byGpa: [
        { name: "Xuất sắc ≥3.6", value: gradedStudents.filter((student) => student.gpa >= 3.6).length, color: "#10b981" },
        { name: "Giỏi 3.2–3.6", value: gradedStudents.filter((student) => student.gpa >= 3.2 && student.gpa < 3.6).length, color: "#4f46e5" },
        { name: "Khá 2.5–3.2", value: gradedStudents.filter((student) => student.gpa >= 2.5 && student.gpa < 3.2).length, color: "#f59e0b" },
        { name: "Yếu <2.5", value: gradedStudents.filter((student) => student.gpa < 2.5).length, color: "#ef4444" },
        { name: "Chưa có điểm", value: totalStudents - gradedStudents.length, color: "#94a3b8" },
      ],
      byStatus: [
        { name: "Đang học", value: studentRows.filter((student) => student.status === "Hoạt động").length, color: "#4f46e5" },
        { name: "Cảnh báo", value: studentRows.filter((student) => student.status === "Cảnh báo").length, color: "#f59e0b" },
        { name: "Đình chỉ", value: studentRows.filter((student) => student.status === "Đình chỉ").length, color: "#ef4444" },
        { name: "Khác", value: studentRows.filter((student) => !["Hoạt động", "Cảnh báo", "Đình chỉ"].includes(student.status)).length, color: "#94a3b8" },
      ],
    });
  } catch (error) {
    console.error("Lỗi GET /api/thongke:", error);
    res.status(500).json({ success: false, message: "Không thể tải số liệu thống kê." });
  }
});

// ============================================================
// 2. API LẤY DANH SÁCH SINH VIÊN
// ============================================================
function parseVietnameseDate(dateString) {
  if (!dateString) return null;

  const value = String(dateString).trim();
  let year;
  let month;
  let day;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    [year, month, day] = value.split("-").map(Number);
  } else {
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;
    [, day, month, year] = match.map(Number);
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }

  return `${year.toString().padStart(4, "0")}-${month
    .toString()
    .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

let majorSchemaPromise;
async function ensureMajorSchema(pool) {
  if (!majorSchemaPromise) {
    majorSchemaPromise = pool
      .request()
      .query(`
        IF COL_LENGTH(N'dbo.NGANH', N'GhiChu') IS NULL
          ALTER TABLE dbo.NGANH ADD GhiChu NVARCHAR(500) NULL;
      `)
      .catch((error) => {
        majorSchemaPromise = null;
        throw error;
      });
  }
  await majorSchemaPromise;
}

// ============================================================
// API CẬP NHẬT DỮ LIỆU HỌ - TÊN CHO SINH VIÊN CŨ
// Chỉ cập nhật các bản ghi đang thiếu Ho / TenLot / Ten.
// ============================================================
app.post("/api/sinhvien/migrate-name", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        MSSV,
        Ho,
        TenLot,
        Ten,
        HoTen
      FROM SINHVIEN
      WHERE
        (Ho IS NULL OR LTRIM(RTRIM(Ho)) = '')
        OR
        (TenLot IS NULL OR LTRIM(RTRIM(TenLot)) = '')
        OR
        (Ten IS NULL OR LTRIM(RTRIM(Ten)) = '')
    `);

    let updated = 0;
    let skipped = 0;
    const details = [];

    for (const student of result.recordset) {
      const mssv = String(student.MSSV ?? "").trim();
      const hoTen = String(student.HoTen ?? "")
        .trim()
        .replace(/\s+/g, " ");

      if (!hoTen) {
        skipped++;
        details.push({
          MSSV: mssv,
          HoTen: hoTen,
          status: "skipped",
          message: "Không có họ tên.",
        });
        continue;
      }

      const parts = hoTen.split(" ");

      if (parts.length < 2) {
        skipped++;
        details.push({
          MSSV: mssv,
          HoTen: hoTen,
          status: "skipped",
          message: "Họ tên chỉ có 1 từ, không thể tách tự động.",
        });
        continue;
      }

      const ho = parts[0];
      const ten = parts[parts.length - 1];
      const tenLot =
        parts.length > 2 ? parts.slice(1, parts.length - 1).join(" ") : "";

      await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .input("Ho", sql.NVarChar(50), ho)
        .input("TenLot", sql.NVarChar(50), tenLot)
        .input("Ten", sql.NVarChar(50), ten).query(`
          UPDATE SINHVIEN
          SET
            Ho = @Ho,
            TenLot = @TenLot,
            Ten = @Ten
          WHERE RTRIM(MSSV) = @MSSV
        `);

      updated++;

      details.push({
        MSSV: mssv,
        HoTen: hoTen,
        Ho: ho,
        TenLot: tenLot,
        Ten: ten,
        status: "updated",
      });

      console.log(`✅ ${mssv}: ${hoTen} → ${ho} | ${tenLot} | ${ten}`);
    }

    return res.json({
      success: true,
      message: `Đã cập nhật ${updated} sinh viên.`,
      total: result.recordset.length,
      updated,
      skipped,
      details,
    });
  } catch (err) {
    console.error("❌ Lỗi migrate họ tên sinh viên:", err);

    return res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
      error: err.message,
    });
  }
});

app.get("/api/sinhvien", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        sv.*,
        CONVERT(varchar(10), sv.NgaySinh, 23) AS dateOfBirth,
        l.TenLop,
        LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
        k.TenKhoa,
        ISNULL((
          SELECT MAX(cb.MucDo)
          FROM CANHBAOHOCTV cb
          WHERE RTRIM(cb.MSSV) = RTRIM(sv.MSSV)
        ), 0) AS MucDoCanhBao,
        COALESCE(gpa.GPA, 0) AS GPA,
        COALESCE(gpa.SoMonCoDiem, 0) AS SoMonCoDiem
      FROM SINHVIEN sv
      LEFT JOIN LOP l
        ON RTRIM(sv.MaLop) = RTRIM(l.MaLop)
      LEFT JOIN NGANH n
        ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
      LEFT JOIN KHOA k
        ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
      OUTER APPLY (
        SELECT
          SUM(CASE
            WHEN score.DiemTongKet >= 8.5 THEN 4.0
            WHEN score.DiemTongKet >= 8.0 THEN 3.5
            WHEN score.DiemTongKet >= 7.0 THEN 3.0
            WHEN score.DiemTongKet >= 6.5 THEN 2.5
            WHEN score.DiemTongKet >= 5.5 THEN 2.0
            WHEN score.DiemTongKet >= 5.0 THEN 1.5
            WHEN score.DiemTongKet >= 4.0 THEN 1.0
            ELSE 0.0
          END * mh.SoTinChi) / NULLIF(SUM(mh.SoTinChi), 0) AS GPA,
          COUNT(*) AS SoMonCoDiem
        FROM DANGKYHOC dk
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        INNER JOIN DIEM d ON d.MaDK = dk.MaDK
        CROSS APPLY (
          SELECT COALESCE(
            d.DiemTongKet,
            CASE
              WHEN d.DiemGiuaKy IS NOT NULL AND d.DiemCuoiKy IS NOT NULL
                THEN ROUND(d.DiemGiuaKy * 0.4 + d.DiemCuoiKy * 0.6, 1)
            END
          ) AS DiemTongKet
        ) score
        WHERE RTRIM(dk.MSSV) = RTRIM(sv.MSSV)
          AND score.DiemTongKet IS NOT NULL
          AND mh.SoTinChi > 0
      ) gpa
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Lỗi truy vấn CSDL:", err);

    res.status(500).json({
      success: false,
      error: "Lỗi kết nối CSDL",
    });
  }
});

<<<<<<< HEAD
=======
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
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT
          RTRIM(sv.MSSV) AS MSSV,
          LTRIM(RTRIM(CONCAT(sv.Ho, N' ', sv.TenLot, N' ', sv.Ten))) AS HoTen,
          sv.Email,
          CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
          LTRIM(RTRIM(sv.GioiTinh)) AS GioiTinh,
          LTRIM(RTRIM(sv.TrangThai)) AS TrangThai,
          ISNULL(sv.NamHoc, 1) AS NamHoc,
          LTRIM(RTRIM(sv.KhoaHoc)) AS KhoaHoc,
          RTRIM(sv.MaLop) AS MaLop,
          LTRIM(RTRIM(l.TenLop)) AS TenLop,
          LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
          ISNULL(academic.GPA, 0) AS GPA,
          ISNULL(academic.TinChiDat, 0) AS TinChiDat,
          ISNULL(academic.TongTinChiCoDiem, 0) AS TongTinChiCoDiem,
          academic.DiemDanh
        FROM SINHVIEN sv
        LEFT JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
        LEFT JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(l.MaNganh)
        LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(n.MaKhoa)
        OUTER APPLY (
          SELECT
            SUM(CASE
              WHEN score.DiemTongKet IS NOT NULL AND mh.SoTinChi > 0 THEN
                CASE
                  WHEN score.DiemTongKet >= 8.5 THEN 4.0
                  WHEN score.DiemTongKet >= 8.0 THEN 3.5
                  WHEN score.DiemTongKet >= 7.0 THEN 3.0
                  WHEN score.DiemTongKet >= 6.5 THEN 2.5
                  WHEN score.DiemTongKet >= 5.5 THEN 2.0
                  WHEN score.DiemTongKet >= 5.0 THEN 1.5
                  WHEN score.DiemTongKet >= 4.0 THEN 1.0
                  ELSE 0.0
                END * mh.SoTinChi
              ELSE 0
            END) / NULLIF(SUM(CASE
              WHEN score.DiemTongKet IS NOT NULL AND mh.SoTinChi > 0
                THEN mh.SoTinChi
              ELSE 0
            END), 0) AS GPA,
            SUM(CASE
              WHEN score.DiemTongKet >= 4 AND mh.SoTinChi > 0
                THEN mh.SoTinChi
              ELSE 0
            END) AS TinChiDat,
            SUM(CASE
              WHEN score.DiemTongKet IS NOT NULL AND mh.SoTinChi > 0
                THEN mh.SoTinChi
              ELSE 0
            END) AS TongTinChiCoDiem,
            AVG(CASE WHEN d.DiemChuyenCan IS NOT NULL THEN d.DiemChuyenCan * 10.0 END) AS DiemDanh
          FROM DANGKYHOC dk
          INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
          INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
          LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
          CROSS APPLY (
            SELECT COALESCE(
              d.DiemTongKet,
              CASE
                WHEN d.DiemGiuaKy IS NOT NULL AND d.DiemCuoiKy IS NOT NULL
                  THEN ROUND(d.DiemGiuaKy * 0.4 + d.DiemCuoiKy * 0.6, 1)
              END
            ) AS DiemTongKet
          ) score
          WHERE RTRIM(dk.MSSV) = RTRIM(sv.MSSV)
        ) academic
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
          attendance:
            row.DiemDanh == null ? null : Number(row.DiemDanh),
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
  const fullName = String(req.body?.HoTen ?? "").trim().replace(/\s+/g, " ");
  const email = String(req.body?.Email ?? "").trim();
  const gender = String(req.body?.GioiTinh ?? "").trim();
  const dateOfBirthInput = String(req.body?.NgaySinh ?? "").trim();

  if (!mssv || mssv.length > 10 || typeof currentPassword !== "string" || !currentPassword) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên và mật khẩu hiện tại là bắt buộc.",
    });
  }
  if (!fullName || fullName.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Họ tên không được để trống và tối đa 100 ký tự.",
    });
  }
  if (
    email.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return res.status(400).json({
      success: false,
      message: "Email không hợp lệ.",
    });
  }
  if (!["Nam", "Nữ", "Khác"].includes(gender)) {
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

  const nameParts = fullName.split(" ");
  const ho = nameParts[0] || "";
  const ten = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";
  const tenLot = nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : "";
  if (ho.length > 50 || tenLot.length > 100 || ten.length > 50) {
    return res.status(400).json({
      success: false,
      message: "Một phần họ tên vượt quá độ dài cho phép.",
    });
  }

  try {
    const pool = await poolPromise;
    const request = pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MatKhauHienTai", sql.VarChar(255), currentPassword)
      .input("Ho", sql.NVarChar(50), ho)
      .input("TenLot", sql.NVarChar(100), tenLot)
      .input("Ten", sql.NVarChar(50), ten)
      .input("HoTen", sql.NVarChar(100), fullName)
      .input("Email", sql.VarChar(100), email)
      .input("GioiTinh", sql.NVarChar(10), gender)
      .input("NgaySinh", sql.Date, dateOfBirth);

    const result = await request.query(`
      UPDATE SINHVIEN
      SET Ho = @Ho,
        TenLot = @TenLot,
        Ten = @Ten,
        HoTen = @HoTen,
        Email = @Email,
        GioiTinh = @GioiTinh,
        NgaySinh = @NgaySinh
      WHERE RTRIM(MSSV) = @MSSV
        AND MatKhau = @MatKhauHienTai
    `);
    if (!result.rowsAffected[0]) {
      const student = await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .query("SELECT 1 AS ExistsFlag FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV");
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
    if (error.number === 2601 || error.number === 2627) {
      return res.status(409).json({
        success: false,
        message: "Email này đã được sử dụng.",
      });
    }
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
      message: "Thông tin không hợp lệ; mật khẩu mới phải có từ 6 đến 255 ký tự.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MatKhauHienTai", sql.VarChar(255), currentPassword)
      .input("MatKhauMoi", sql.VarChar(255), newPassword)
      .query(`
        UPDATE SINHVIEN
        SET MatKhau = @MatKhauMoi
        WHERE RTRIM(MSSV) = @MSSV
          AND MatKhau = @MatKhauHienTai
      `);

    if (!result.rowsAffected[0]) {
      const student = await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .query("SELECT 1 AS ExistsFlag FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV");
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

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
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
    createdAt: row.NgayTao ? new Date(row.NgayTao).toLocaleDateString("vi-VN") : "",
    role: String(row.VaiTro || "").trim() === "System Master" ? "master" : "staff",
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
        return res.status(401).json({ success: false, message: "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại." });
      }

      const pool = await poolPromise;
      const result = await pool.request()
        .input("MaAdmin", sql.Int, session.adminId)
        .query(`SELECT MaAdmin, VaiTro FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`);
      const admin = result.recordset[0];
      if (!admin) {
        adminSessions.delete(token);
        return res.status(401).json({ success: false, message: "Tài khoản quản trị viên không còn tồn tại." });
      }
      const isMaster = String(admin.VaiTro).trim() === "System Master";
      if (masterOnly && !isMaster) {
        return res.status(403).json({ success: false, message: "Chỉ System Master mới có quyền này." });
      }
      req.adminSession = { id: Number(admin.MaAdmin), isMaster, token };
      next();
    } catch (error) {
      console.error("Lỗi xác thực phiên quản trị:", error);
      res.status(500).json({ success: false, message: "Không thể xác thực phiên quản trị." });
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
    const result = await pool.request()
      .input("MaAdmin", sql.Int, req.adminSession.id)
      .query(`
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
    const result = await pool.request()
      .input("MaAdmin", sql.Int, req.adminSession.id)
      .query(`
      SELECT MaAdmin, HoTen, TenTaiKhoan, VaiTro, NgayTao,
        CASE WHEN MaAdmin = @MaAdmin THEN MatKhau ELSE NULL END AS MatKhauHienThi
      FROM QUANTRIVIEN
      ORDER BY CASE WHEN VaiTro = 'System Master' THEN 0 ELSE 1 END, MaAdmin
    `);
    res.json(result.recordset.map(mapAdminRow));
  } catch (error) {
    console.error("Lỗi GET /api/admins:", error);
    res.status(500).json({ success: false, message: "Không thể tải danh sách quản trị viên." });
  }
});

app.post("/api/admins", requireAdminSession(true), async (req, res) => {
  try {
    const pool = await poolPromise;
    const name = String(req.body?.HoTen ?? "").trim();
    const username = String(req.body?.TenTaiKhoan ?? "").trim();
    const password = String(req.body?.MatKhau ?? "");
    if (!name || name.length > 100 || !username || username.length > 50 || password.length < 6 || password.length > 255) {
      return res.status(400).json({ success: false, message: "Họ tên, tài khoản và mật khẩu tối thiểu 6 ký tự là bắt buộc." });
    }
    const result = await pool.request()
      .input("HoTen", sql.NVarChar(100), name)
      .input("TenTaiKhoan", sql.VarChar(50), username)
      .input("MatKhau", sql.VarChar(255), password)
      .input("VaiTro", sql.VarChar(20), "Staff Admin")
      .query(`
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
    res.status(201).json({ success: true, admin: mapAdminRow(result.recordset[0]), message: "Đã thêm quản trị viên." });
  } catch (error) {
    console.error("Lỗi POST /api/admins:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ success: false, message: "Tên tài khoản đã tồn tại." });
    }
    res.status(500).json({ success: false, message: "Không thể thêm quản trị viên." });
  }
});

app.put("/api/admins/:id", requireAdminSession(true), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Mã quản trị viên không hợp lệ." });
  try {
    const pool = await poolPromise;
    const name = String(req.body?.HoTen ?? "").trim();
    const username = String(req.body?.TenTaiKhoan ?? "").trim();
    const newPassword = req.body?.MatKhauMoi == null ? "" : String(req.body.MatKhauMoi);
    if (
      !name ||
      name.length > 100 ||
      !username ||
      username.length > 50 ||
      (newPassword.length > 0 && (newPassword.length < 6 || newPassword.length > 255))
    ) {
      return res.status(400).json({ success: false, message: "Họ tên hoặc tài khoản không hợp lệ." });
    }
    const target = await pool.request().input("MaAdmin", sql.Int, id)
      .query(`SELECT VaiTro FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`);
    if (!target.recordset.length) return res.status(404).json({ success: false, message: "Không tìm thấy quản trị viên." });
    if (target.recordset[0].VaiTro === "System Master") {
      return res.status(403).json({ success: false, message: "Không thể sửa tài khoản System Master mặc định." });
    }
    const updated = await pool.request()
      .input("MaAdmin", sql.Int, id)
      .input("HoTen", sql.NVarChar(100), name)
      .input("TenTaiKhoan", sql.VarChar(50), username)
      .input("MatKhauMoi", sql.VarChar(255), newPassword || null)
      .query(`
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
      message: newPassword ? "Đã cập nhật thông tin và mật khẩu quản trị viên." : "Đã cập nhật quản trị viên.",
    });
  } catch (error) {
    console.error("Lỗi PUT /api/admins/:id:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ success: false, message: "Tên tài khoản đã tồn tại." });
    }
    res.status(500).json({ success: false, message: "Không thể cập nhật quản trị viên." });
  }
});

app.delete("/api/admins/:id", requireAdminSession(true), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Mã quản trị viên không hợp lệ." });
  try {
    const pool = await poolPromise;
    const target = await pool.request().input("MaAdmin", sql.Int, id)
      .query(`SELECT HoTen, TenTaiKhoan, VaiTro FROM QUANTRIVIEN WHERE MaAdmin = @MaAdmin`);
    if (!target.recordset.length) return res.status(404).json({ success: false, message: "Không tìm thấy quản trị viên." });
    if (target.recordset[0].VaiTro === "System Master") {
      return res.status(403).json({ success: false, message: "Không thể xóa tài khoản System Master." });
    }
    await pool.request().input("MaAdmin", sql.Int, id)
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
    res.status(500).json({ success: false, message: "Không thể xóa quản trị viên." });
  }
});

app.post("/api/admin/change-password", requireAdminSession(), async (req, res) => {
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
      message: "Mật khẩu hiện tại là bắt buộc; mật khẩu mới phải có từ 6 đến 255 ký tự.",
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
    const result = await pool.request()
      .input("MaAdmin", sql.Int, id)
      .input("MatKhauHienTai", sql.VarChar(255), currentPassword)
      .input("MatKhauMoi", sql.VarChar(255), newPassword)
      .query(`
        UPDATE QUANTRIVIEN
        SET MatKhau = @MatKhauMoi
        OUTPUT INSERTED.MaAdmin
        WHERE MaAdmin = @MaAdmin
          AND MatKhau = @MatKhauHienTai;
      `);
    if (!result.recordset.length) {
      return res.status(401).json({
        success: false,
        message: "Mật khẩu hiện tại không đúng hoặc tài khoản không còn tồn tại.",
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
    res.status(500).json({ success: false, message: "Không thể đổi mật khẩu." });
  }
});
// ============================================================
// 4. API THÊM SINH VIÊN
// ============================================================

app.post("/api/sinhvien", requireAdminSession(), async (req, res) => {
  try {
    const {
      MSSV,
      HoTen,
      GioiTinh,
      Email,
      NgaySinh,
      MatKhau,
      MaLop,
      NamHoc,
      TrangThai,
    } = req.body;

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
      .input("MaLop", sql.Char(10), MaLop ? MaLop.trim() : null)
      .input("NamHoc", sql.Int, NamHoc || null)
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
          MaLop,
          NamHoc,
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
          @MaLop,
          @NamHoc,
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

    const {
      HoTen,
      GioiTinh,
      Email,
      NgaySinh,
      MatKhau,
      MaLop,
      NamHoc,
      TrangThai,
    } = req.body;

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
      .input("NgaySinh", sql.Date, NgaySinh || null)
      .input("MatKhau", sql.VarChar(255), MatKhau || null)
      .input("MaLop", sql.Char(10), MaLop ? MaLop.trim() : null)
      .input("NamHoc", sql.Int, NamHoc || null)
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
          MaLop = @MaLop,
          NamHoc = @NamHoc,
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
/* ============================================================
   API QUẢN LÝ GIẢNG VIÊN - thêm vào server/server.cjs
   Bảng: GIANGVIEN + KHOA
   ============================================================ */

function generateTeacherEmail(rawName) {
  const normalized = String(rawName || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Đ/g, "D")
    .replace(/đ/g, "d")
    .replace(/[^a-zA-Z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const parts = normalized.split(" ").filter(Boolean);
  if (!parts.length) return "";

  const lastName = parts[parts.length - 1];
  const initials = parts.slice(0, -1).map((p) => p.charAt(0)).join("");
  return `${lastName}${initials}@university.edu.vn`;
}

/* =========================
   GET - danh sách giảng viên
   ========================= */
app.get("/api/giangvien", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        gv.MaGV,
        gv.HoTen,
        gv.Email,
        gv.NgaySinh,
        gv.DienThoai,
        gv.MatKhau,
        gv.MaKhoa,
        k.TenKhoa,
        gv.HocHamHocVi,
        gv.TrangThai,
        gv.NgayTao,
        (
          SELECT COUNT(*)
          FROM LOPHOCPHAN_GIANGVIEN lgv
          WHERE RTRIM(lgv.MaGV) = RTRIM(gv.MaGV)
        ) AS ActiveCourses
      FROM GIANGVIEN gv
      LEFT JOIN KHOA k
        ON RTRIM(gv.MaKhoa) = RTRIM(k.MaKhoa)
      ORDER BY gv.MaGV;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Lỗi lấy danh sách giảng viên:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

/* =========================
   GET - một giảng viên
   ========================= */
app.get("/api/giangvien/:magv", async (req, res) => {
  try {
    const maGV = String(req.params.magv || "").trim();

    if (!maGV) {
      return res.status(400).json({
        success: false,
        message: "Mã giảng viên không hợp lệ.",
      });
    }

    const pool = await poolPromise;

    const result = await pool.request().input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          gv.MaGV,
          gv.HoTen,
          gv.Email,
          gv.NgaySinh,
          gv.DienThoai,
          gv.MatKhau,
          gv.MaKhoa,
          k.TenKhoa,
          gv.HocHamHocVi,
          gv.TrangThai,
          gv.NgayTao
        FROM GIANGVIEN gv
        LEFT JOIN KHOA k
          ON RTRIM(gv.MaKhoa) = RTRIM(k.MaKhoa)
        WHERE RTRIM(gv.MaGV) = RTRIM(@MaGV);
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giảng viên.",
      });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error("❌ Lỗi lấy giảng viên:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

/* =========================
   POST - thêm giảng viên
   ========================= */
app.post("/api/giangvien", async (req, res) => {
  try {
    const {
      MaGV,
      HoTen,
      Email,
      NgaySinh,
      DienThoai,
      MatKhau,
      MaKhoa,
      HocHamHocVi,
      TrangThai,
    } = req.body;

    if (!MaGV || !HoTen || !String(MatKhau ?? "").trim()) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ Mã GV, Họ tên và mật khẩu.",
      });
    }

    const cleanMaGV = String(MaGV).trim();
    const cleanHoTen = String(HoTen).trim();
    const cleanEmail = String(Email || generateTeacherEmail(cleanHoTen)).trim().toLowerCase();
    const passwordForSave = String(MatKhau).trim();
    const rawPhone = DienThoai ? String(DienThoai).replace(/\D/g, "") : "";
    const cleanPhone = rawPhone.length > 0 ? rawPhone : null;
    const cleanNgaySinh = parseVietnameseDate(NgaySinh);

    if (cleanPhone && (cleanPhone.length < 9 || cleanPhone.length > 15)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại phải có từ 9 đến 15 chữ số.",
      });
    }

    if (NgaySinh && !cleanNgaySinh) {
      return res.status(400).json({
        success: false,
        message: "Ngày sinh không hợp lệ. Hãy nhập theo dạng dd/mm/yyyy.",
      });
    }

    const cleanMaKhoa = MaKhoa ? String(MaKhoa).trim() : null;
    const cleanStatus =
      String(TrangThai || "Hoạt động").trim() === "Đình chỉ"
        ? "Đình chỉ"
        : "Hoạt động";

    const pool = await poolPromise;
    const request = pool.request();

    request
      .input("MaGV", sql.Char(10), cleanMaGV)
      .input("HoTen", sql.NVarChar(100), cleanHoTen)
      .input("Email", sql.VarChar(100), cleanEmail)
      .input("NgaySinh", sql.Date, cleanNgaySinh)
      .input("DienThoai", sql.VarChar(15), cleanPhone)
      .input("MatKhau", sql.VarChar(255), passwordForSave)
      .input("MaKhoa", sql.Char(10), cleanMaKhoa)
      .input(
        "HocHamHocVi",
        sql.NVarChar(50),
        HocHamHocVi ? String(HocHamHocVi).trim() : null,
      )
      .input("TrangThai", sql.NVarChar(20), cleanStatus);

    await request.query(`
      INSERT INTO GIANGVIEN
      (
        MaGV,
        HoTen,
        Email,
        NgaySinh,
        DienThoai,
        MatKhau,
        MaKhoa,
        HocHamHocVi,
        TrangThai
      )
      VALUES
      (
        @MaGV,
        @HoTen,
        @Email,
        @NgaySinh,
        @DienThoai,
        @MatKhau,
        @MaKhoa,
        @HocHamHocVi,
        @TrangThai
      );
    `);

    console.log("✅ Đã thêm giảng viên:", cleanMaGV);

    res.status(201).json({
      success: true,
      message: "Thêm giảng viên thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi thêm giảng viên:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã giảng viên hoặc Email đã tồn tại.",
      });
    }

    if (err.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Mã khoa không tồn tại trong bảng KHOA.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

/* =========================
   PUT - cập nhật giảng viên
   ========================= */
app.put("/api/giangvien/:magv", async (req, res) => {
  try {
    const maGV = String(req.params.magv || "").trim();

    const {
      HoTen,
      Email,
      NgaySinh,
      DienThoai,
      MatKhau,
      MaKhoa,
      HocHamHocVi,
      TrangThai,
    } = req.body;

    if (!maGV || !HoTen) {
      return res.status(400).json({
        success: false,
        message: "Mã GV và Họ tên là bắt buộc.",
      });
    }

    const cleanEmail = String(Email || generateTeacherEmail(String(HoTen).trim())).trim().toLowerCase();
    const passwordForSave =
      MatKhau !== undefined && MatKhau !== null && String(MatKhau).trim() !== ""
        ? String(MatKhau).trim()
        : null;
    const cleanNgaySinh = parseVietnameseDate(NgaySinh);
    const rawPhone = DienThoai ? String(DienThoai).replace(/\D/g, "") : "";
    const cleanPhone = rawPhone.length > 0 ? rawPhone : null;

    if (cleanPhone && (cleanPhone.length < 9 || cleanPhone.length > 15)) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại phải có từ 9 đến 15 chữ số.",
      });
    }

    if (NgaySinh && !cleanNgaySinh) {
      return res.status(400).json({
        success: false,
        message: "Ngày sinh không hợp lệ. Hãy nhập theo dạng dd/mm/yyyy.",
      });
    }

    const cleanMaKhoa = MaKhoa ? String(MaKhoa).trim() : null;
    const cleanStatus =
      String(TrangThai || "Hoạt động").trim() === "Đình chỉ"
        ? "Đình chỉ"
        : "Hoạt động";

    const pool = await poolPromise;

    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .input("HoTen", sql.NVarChar(100), String(HoTen).trim())
      .input("Email", sql.VarChar(100), cleanEmail)
      .input("NgaySinh", sql.Date, cleanNgaySinh)
      .input("DienThoai", sql.VarChar(15), cleanPhone)
      .input("MatKhau", sql.VarChar(255), passwordForSave)
      .input("MaKhoa", sql.Char(10), MaKhoa ? String(MaKhoa).trim() : null)
      .input(
        "HocHamHocVi",
        sql.NVarChar(50),
        HocHamHocVi ? String(HocHamHocVi).trim() : null,
      )
      .input("TrangThai", sql.NVarChar(20), cleanStatus).query(`
        UPDATE GIANGVIEN
        SET
          HoTen = @HoTen,
          Email = @Email,
          NgaySinh = @NgaySinh,
          DienThoai = @DienThoai,
          MatKhau = COALESCE(@MatKhau, MatKhau),
          MaKhoa = @MaKhoa,
          HocHamHocVi = @HocHamHocVi,
          TrangThai = @TrangThai
        WHERE RTRIM(MaGV) = RTRIM(@MaGV);

        SELECT @@ROWCOUNT AS AffectedRows;
      `);

    if (result.recordset[0]?.AffectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giảng viên để cập nhật.",
      });
    }

    console.log("✅ Đã cập nhật giảng viên:", maGV);

    res.json({
      success: true,
      message: "Cập nhật giảng viên thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi cập nhật giảng viên:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Email đã tồn tại.",
      });
    }

    if (err.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Mã khoa không tồn tại trong bảng KHOA.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

/* =========================
   DELETE - xóa giảng viên
   ========================= */
app.delete("/api/giangvien/:magv", async (req, res) => {
  try {
    const maGV = String(req.params.magv || "").trim();

    if (!maGV) {
      return res.status(400).json({
        success: false,
        message: "Mã giảng viên không hợp lệ.",
      });
    }

    const pool = await poolPromise;

    const result = await pool.request().input("MaGV", sql.Char(10), maGV)
      .query(`
        DELETE FROM GIANGVIEN
        WHERE RTRIM(MaGV) = RTRIM(@MaGV);

        SELECT @@ROWCOUNT AS AffectedRows;
      `);

    if (result.recordset[0]?.AffectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giảng viên để xóa.",
      });
    }

    console.log("🗑️ Đã xóa giảng viên:", maGV);

    res.json({
      success: true,
      message: "Xóa giảng viên thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi xóa giảng viên:", err);

    if (err.number === 547) {
      return res.status(409).json({
        success: false,
        message:
          "Không thể xóa giảng viên vì đang có dữ liệu liên quan (lớp học phần, chủ nhiệm lớp hoặc chức vụ khoa). Vui lòng gỡ các liên kết trước khi xóa.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể xóa giảng viên do lỗi máy chủ hoặc CSDL.",
    });
  }
});

// ============================================================
// API QUẢN LÝ NGÀNH
// ============================================================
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
    const credits = Number(
      req.body.SoTinChiTotNghiep ?? req.body.credits ?? 0,
    );
    const duration = Number(
      req.body.ThoiGianDaoTao ?? req.body.duration ?? 0,
    );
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
        message: "Vui lòng nhập đầy đủ mã ngành, tên ngành, khoa và thời lượng đào tạo hợp lệ.",
      });
    }
    if (code.length > 10 || name.length > 100 || note.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Mã ngành tối đa 10 ký tự, tên ngành 100 ký tự và ghi chú 500 ký tự.",
      });
    }

    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const faculty = await pool
      .request()
      .input("MaKhoa", sql.Char(10), facultyCode)
      .query(`SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa FROM KHOA WHERE RTRIM(MaKhoa) = @MaKhoa`);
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
      .input("GhiChu", sql.NVarChar(500), note || null)
      .query(`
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
    res.status(500).json({ success: false, message: "Lỗi máy chủ khi thêm ngành." });
  }
});

app.put("/api/nganh/:manganh", async (req, res) => {
  try {
    const code = String(req.params.manganh ?? "").trim().toUpperCase();
    const name = String(req.body.TenNganh ?? req.body.name ?? "").trim();
    const facultyCode = String(req.body.MaKhoa ?? req.body.facultyId ?? "")
      .trim()
      .toUpperCase();
    const credits = Number(
      req.body.SoTinChiTotNghiep ?? req.body.credits ?? 0,
    );
    const duration = Number(
      req.body.ThoiGianDaoTao ?? req.body.duration ?? 0,
    );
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
        message: "Vui lòng nhập đầy đủ mã ngành, tên ngành, khoa và thời lượng đào tạo hợp lệ.",
      });
    }
    if (code.length > 10 || name.length > 100 || note.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Mã ngành tối đa 10 ký tự, tên ngành 100 ký tự và ghi chú 500 ký tự.",
      });
    }

    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const faculty = await pool
      .request()
      .input("MaKhoa", sql.Char(10), facultyCode)
      .query(`SELECT TOP 1 RTRIM(MaKhoa) AS MaKhoa FROM KHOA WHERE RTRIM(MaKhoa) = @MaKhoa`);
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
      .input("GhiChu", sql.NVarChar(500), note || null)
      .query(`
        UPDATE NGANH
        SET TenNganh = @TenNganh,
            MaKhoa = @MaKhoa,
            SoTinChiTotNghiep = @SoTinChiTotNghiep,
            ThoiGianDaoTao = @ThoiGianDaoTao,
            GhiChu = @GhiChu
        WHERE RTRIM(MaNganh) = @MaNganh
      `);

    if (!result.rowsAffected[0]) {
      return res.status(404).json({ success: false, message: "Không tìm thấy ngành." });
    }
    res.json({ success: true, message: "Cập nhật ngành thành công." });
  } catch (error) {
    console.error("Lỗi cập nhật ngành:", error);
    res.status(500).json({ success: false, message: "Lỗi máy chủ khi cập nhật ngành." });
  }
});

app.delete("/api/nganh/:manganh", async (req, res) => {
  try {
    const code = String(req.params.manganh ?? "").trim().toUpperCase();
    if (!code) {
      return res.status(400).json({ success: false, message: "Mã ngành không hợp lệ." });
    }

    const pool = await poolPromise;
    await ensureMajorSchema(pool);
    const classCount = await pool
      .request()
      .input("MaNganh", sql.Char(10), code)
      .query(`SELECT COUNT(*) AS Total FROM LOP WHERE RTRIM(MaNganh) = @MaNganh`);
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
      return res.status(404).json({ success: false, message: "Không tìm thấy ngành." });
    }
    res.json({ success: true, message: "Xóa ngành thành công." });
  } catch (error) {
    console.error("Lỗi xóa ngành:", error);
    res.status(500).json({ success: false, message: "Lỗi máy chủ khi xóa ngành." });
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

app.post("/api/giangvien/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập email/mã giảng viên và mật khẩu.",
      });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("identifier", sql.VarChar(100), String(email).trim().toLowerCase())
      .input("password", sql.VarChar(255), String(password)).query(`
        SELECT
          gv.MaGV,
          gv.HoTen,
          gv.Email,
          gv.NgaySinh,
          gv.DienThoai,
          gv.MaKhoa,
          k.TenKhoa,
          gv.HocHamHocVi,
          gv.TrangThai
        FROM GIANGVIEN gv
        LEFT JOIN KHOA k
          ON RTRIM(gv.MaKhoa) = RTRIM(k.MaKhoa)
        WHERE (LOWER(RTRIM(gv.Email)) = @identifier OR LOWER(RTRIM(gv.MaGV)) = @identifier)
          AND gv.MatKhau = @password
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email/mã GV hoặc mật khẩu không chính xác.",
      });
    }

    const teacher = result.recordset[0];
    if (teacher.TrangThai === "Đình chỉ") {
      return res.status(403).json({
        success: false,
        message: "Tài khoản giảng viên đã bị đình chỉ.",
      });
    }

    res.json({
      success: true,
      message: "Đăng nhập thành công!",
      teacher: teacher,
    });
  } catch (err) {
    console.error("❌ Lỗi đăng nhập giảng viên:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});

app.put("/api/giangvien/:magv/hoso", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const hoTen = String(req.body?.HoTen ?? "").trim();
  const email = String(req.body?.Email ?? "").trim().toLowerCase();
  const ngaySinhInput = String(req.body?.NgaySinh ?? "").trim();
  const dienThoaiInput = String(req.body?.DienThoai ?? "").trim();
  const currentPassword =
    typeof req.body?.CurrentPassword === "string"
      ? req.body.CurrentPassword
      : "";
  const ngaySinh = ngaySinhInput ? parseVietnameseDate(ngaySinhInput) : null;
  const dienThoai = dienThoaiInput
    ? dienThoaiInput.replace(/\D/g, "")
    : null;

  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }
  if (!currentPassword) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng nhập mật khẩu hiện tại để xác nhận thay đổi.",
    });
  }
  if (currentPassword.length > 255) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu hiện tại không hợp lệ.",
    });
  }
  if (!hoTen || hoTen.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Họ tên bắt buộc và không được vượt quá 100 ký tự.",
    });
  }
  if (
    email.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return res.status(400).json({
      success: false,
      message: "Địa chỉ email không hợp lệ.",
    });
  }
  if (ngaySinhInput && !ngaySinh) {
    return res.status(400).json({
      success: false,
      message: "Ngày sinh không hợp lệ.",
    });
  }
  if (
    dienThoaiInput &&
    (!dienThoai || dienThoai.length < 9 || dienThoai.length > 15)
  ) {
    return res.status(400).json({
      success: false,
      message: "Số điện thoại phải có từ 9 đến 15 chữ số.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .input("CurrentPassword", sql.VarChar(255), currentPassword)
      .input("HoTen", sql.NVarChar(100), hoTen)
      .input("Email", sql.VarChar(100), email)
      .input("NgaySinh", sql.Date, ngaySinh)
      .input("DienThoai", sql.VarChar(15), dienThoai)
      .query(`
        DECLARE @UpdatedRows INT;

        UPDATE GIANGVIEN
        SET HoTen = @HoTen,
            Email = @Email,
            NgaySinh = @NgaySinh,
            DienThoai = @DienThoai
        WHERE RTRIM(MaGV) = @MaGV
          AND MatKhau = @CurrentPassword;
        SET @UpdatedRows = @@ROWCOUNT;

        IF @UpdatedRows = 0
        BEGIN
          SELECT CAST(0 AS BIT) AS Updated;
        END
        ELSE
        BEGIN
          SELECT
            CAST(1 AS BIT) AS Updated,
            RTRIM(gv.MaGV) AS MaGV,
            LTRIM(RTRIM(gv.HoTen)) AS HoTen,
            LTRIM(RTRIM(gv.Email)) AS Email,
            CONVERT(VARCHAR(10), gv.NgaySinh, 23) AS NgaySinh,
            LTRIM(RTRIM(gv.DienThoai)) AS DienThoai,
            RTRIM(gv.MaKhoa) AS MaKhoa,
            LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
            LTRIM(RTRIM(gv.HocHamHocVi)) AS HocHamHocVi
          FROM GIANGVIEN gv
          LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(gv.MaKhoa)
          WHERE RTRIM(gv.MaGV) = @MaGV;
        END
      `);

    if (!result.recordset[0]?.Updated) {
      return res.status(401).json({
        success: false,
        message: "Không thể xác nhận tài khoản hoặc mật khẩu hiện tại không chính xác.",
      });
    }
    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      message: "Cập nhật thông tin cá nhân thành công.",
      teacher: result.recordset[0],
    });
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Email này đã được sử dụng bởi tài khoản khác.",
      });
    }
    console.error("Lỗi PUT /api/giangvien/:magv/hoso:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật thông tin cá nhân.",
    });
  }
});

app.put("/api/giangvien/:magv/matkhau", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const currentPassword =
    typeof req.body?.CurrentPassword === "string"
      ? req.body.CurrentPassword
      : "";
  const newPassword =
    typeof req.body?.NewPassword === "string" ? req.body.NewPassword : "";
  const confirmPassword =
    typeof req.body?.ConfirmPassword === "string"
      ? req.body.ConfirmPassword
      : "";

  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.",
    });
  }
  if (newPassword.length < 8 || newPassword.length > 255) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu mới phải có từ 8 đến 255 ký tự.",
    });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu mới và xác nhận mật khẩu không khớp.",
    });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .input("CurrentPassword", sql.VarChar(255), currentPassword)
      .input("NewPassword", sql.VarChar(255), newPassword)
      .query(`
        UPDATE GIANGVIEN
        SET MatKhau = @NewPassword
        WHERE RTRIM(MaGV) = @MaGV
          AND MatKhau = @CurrentPassword;
      `);

    if (!result.rowsAffected[0]) {
      return res.status(401).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác.",
      });
    }
    return res.json({
      success: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch (error) {
    console.error("Lỗi PUT /api/giangvien/:magv/matkhau:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể đổi mật khẩu.",
    });
  }
});

// ============================================================
// API DANH MỤC PHÒNG HỌC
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
    res.status(500).json({ success: false, message: "Không thể tải danh mục phòng học." });
  }
});

app.post("/api/phonghoc", async (req, res) => {
  try {
    const code = String(req.body?.MaPhong ?? "").trim().toUpperCase();
    const name = String(req.body?.TenPhong ?? "").trim();
    const building = String(req.body?.ToaNha ?? "").trim();
    const capacity = Number(req.body?.SucChua);
    const type = String(req.body?.LoaiPhong ?? "").trim();
    const status = String(req.body?.TrangThai ?? "Hoạt động").trim();
    const allowedTypes = ["Lý thuyết", "Thực hành"];
    const allowedStatuses = ["Hoạt động", "Bảo trì", "Ngừng sử dụng"];

    if (!code || !name || !Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({ success: false, message: "Mã phòng, tên phòng và sức chứa hợp lệ là bắt buộc." });
    }
    if (code.length > 20 || name.length > 100 || building.length > 50) {
      return res.status(400).json({ success: false, message: "Mã phòng tối đa 20, tên phòng 100 và tòa nhà 50 ký tự." });
    }
    if (!allowedTypes.includes(type) || !allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Loại phòng hoặc trạng thái không hợp lệ." });
    }

    const pool = await poolPromise;
    await pool.request()
      .input("MaPhong", sql.VarChar(20), code)
      .input("TenPhong", sql.NVarChar(100), name)
      .input("ToaNha", sql.NVarChar(50), building || null)
      .input("SucChua", sql.Int, capacity)
      .input("LoaiPhong", sql.NVarChar(30), type)
      .input("TrangThai", sql.NVarChar(20), status)
      .query(`
        INSERT INTO PHONGHOC (MaPhong, TenPhong, ToaNha, SucChua, LoaiPhong, TrangThai)
        VALUES (@MaPhong, @TenPhong, @ToaNha, @SucChua, @LoaiPhong, @TrangThai)
      `);

    res.status(201).json({ success: true, message: `Đã thêm phòng "${name}" thành công.` });
  } catch (error) {
    console.error("Lỗi POST /api/phonghoc:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ success: false, message: "Mã phòng đã tồn tại." });
    }
    if (error.number === 547) {
      return res.status(400).json({ success: false, message: "Sức chứa, loại phòng hoặc trạng thái không hợp lệ." });
    }
    res.status(500).json({ success: false, message: "Không thể thêm phòng học." });
  }
});

app.put("/api/phonghoc/:maphong", async (req, res) => {
  try {
    const code = String(req.params.maphong ?? "").trim().toUpperCase();
    const name = String(req.body?.TenPhong ?? "").trim();
    const building = String(req.body?.ToaNha ?? "").trim();
    const capacity = Number(req.body?.SucChua);
    const type = String(req.body?.LoaiPhong ?? "").trim();
    const status = String(req.body?.TrangThai ?? "Hoạt động").trim();
    const allowedTypes = ["Lý thuyết", "Thực hành", "Phòng máy", "Phòng thí nghiệm"];
    const allowedStatuses = ["Hoạt động", "Bảo trì", "Ngừng sử dụng"];

    if (!code || !name || !Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({ success: false, message: "Tên phòng và sức chứa hợp lệ là bắt buộc." });
    }
    if (code.length > 20 || name.length > 100 || building.length > 50) {
      return res.status(400).json({ success: false, message: "Mã phòng tối đa 20, tên phòng 100 và tòa nhà 50 ký tự." });
    }
    if (!allowedTypes.includes(type) || !allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Loại phòng hoặc trạng thái không hợp lệ." });
    }

    const pool = await poolPromise;
    const result = await pool.request()
      .input("MaPhong", sql.VarChar(20), code)
      .input("TenPhong", sql.NVarChar(100), name)
      .input("ToaNha", sql.NVarChar(50), building || null)
      .input("SucChua", sql.Int, capacity)
      .input("LoaiPhong", sql.NVarChar(30), type)
      .input("TrangThai", sql.NVarChar(20), status)
      .query(`
        UPDATE PHONGHOC
        SET TenPhong = @TenPhong,
            ToaNha = @ToaNha,
            SucChua = @SucChua,
            LoaiPhong = @LoaiPhong,
            TrangThai = @TrangThai
        WHERE RTRIM(MaPhong) = @MaPhong
      `);
    if (!result.rowsAffected[0]) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phòng học." });
    }
    res.json({ success: true, message: `Đã cập nhật phòng "${name}" thành công.` });
  } catch (error) {
    console.error("Lỗi PUT /api/phonghoc:", error);
    if (error.number === 547) {
      return res.status(400).json({ success: false, message: "Sức chứa, loại phòng hoặc trạng thái không hợp lệ." });
    }
    res.status(500).json({ success: false, message: "Không thể cập nhật phòng học." });
  }
});

app.delete("/api/phonghoc/:maphong", async (req, res) => {
  try {
    const code = String(req.params.maphong ?? "").trim().toUpperCase();
    if (!code || code.length > 20) {
      return res.status(400).json({ success: false, message: "Mã phòng không hợp lệ." });
    }

    const pool = await poolPromise;
    const usage = await pool.request()
      .input("MaPhong", sql.VarChar(20), code)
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

    const result = await pool.request()
      .input("MaPhong", sql.VarChar(20), code)
      .query(`DELETE FROM PHONGHOC WHERE RTRIM(MaPhong) = @MaPhong`);
    if (!result.rowsAffected[0]) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phòng học." });
    }
    res.json({ success: true, message: "Xóa phòng học thành công." });
  } catch (error) {
    console.error("Lỗi DELETE /api/phonghoc:", error);
    if (error.number === 547) {
      return res.status(409).json({ success: false, message: "Không thể xóa phòng đang có lịch liên kết." });
    }
    res.status(500).json({ success: false, message: "Không thể xóa phòng học." });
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
    res.json(result.recordset.map((row) => ({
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
    })));
  } catch (error) {
    console.error("Lỗi GET /api/diem:", error);
    res.status(500).json({ success: false, message: "Không thể tải danh sách điểm." });
  }
});

<<<<<<< HEAD
=======
app.get("/api/sinhvien/:mssv/ketqua-hoc-tap", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const student = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query("SELECT 1 AS ExistsFlag FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV");
    if (!student.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên.",
      });
    }

    const [result, semesterResult] = await Promise.all([
      pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT
          dk.MaDK,
          lhp.MaLHP,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
          CONVERT(VARCHAR(10), hk.NgayBatDau, 23) AS NgayBatDau,
          CONVERT(VARCHAR(10), hk.NgayKetThuc, 23) AS NgayKetThuc,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          ISNULL(mh.SoTinChi, 0) AS SoTinChi,
          teachers.TenGV,
          d.DiemChuyenCan,
          d.DiemGiuaKy,
          d.DiemCuoiKy,
          COALESCE(
            d.DiemTongKet,
            CASE
              WHEN d.DiemGiuaKy IS NOT NULL AND d.DiemCuoiKy IS NOT NULL
                THEN ROUND(d.DiemGiuaKy * 0.4 + d.DiemCuoiKy * 0.6, 1)
            END
          ) AS DiemTongKet,
          d.DiemChu
        FROM DANGKYHOC dk
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
        OUTER APPLY (
          SELECT STRING_AGG(
            CAST(LTRIM(RTRIM(gv.HoTen)) AS NVARCHAR(MAX)), N', '
          ) AS TenGV
          FROM LOPHOCPHAN_GIANGVIEN lgv
          INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lgv.MaGV)
          WHERE lgv.MaLHP = lhp.MaLHP
        ) teachers
        WHERE RTRIM(dk.MSSV) = @MSSV
        ORDER BY
          COALESCE(hk.NgayBatDau, CONVERT(DATE, '19000101')),
          RTRIM(lhp.MaHocKy),
          mh.TenMonHoc,
          dk.MaDK
      `),
      pool.request().query(`
        SELECT RTRIM(MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(TenHocKy)) AS TenHocKy,
          CONVERT(VARCHAR(10), NgayBatDau, 23) AS NgayBatDau,
          CONVERT(VARCHAR(10), NgayKetThuc, 23) AS NgayKetThuc
        FROM HOCKY
        ORDER BY NgayBatDau, MaHocKy
      `),
    ]);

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
    const semestersByCode = new Map(
      semesterResult.recordset.map((row) => {
        const code = String(row.MaHocKy ?? "").trim();
        return [
          code,
          {
            code,
            name: String(row.TenHocKy || code).trim(),
            startDate: String(row.NgayBatDau ?? "").trim(),
            endDate: String(row.NgayKetThuc ?? "").trim(),
            courses: [],
            credits: 0,
            gradedCredits: 0,
            earnedCredits: 0,
            weightedGradePoints: 0,
          },
        ];
      }),
    );

    for (const row of result.recordset) {
      const code = String(row.MaHocKy ?? "").trim();
      const name = String(row.TenHocKy || code || "Chưa xác định học kỳ").trim();
      const key = code || name;
      let semester = semestersByCode.get(key);
      if (!semester) {
        semester = {
          code: key,
          name,
          startDate: String(row.NgayBatDau ?? "").trim(),
          endDate: String(row.NgayKetThuc ?? "").trim(),
          courses: [],
          credits: 0,
          gradedCredits: 0,
          earnedCredits: 0,
          weightedGradePoints: 0,
        };
        semestersByCode.set(key, semester);
      }

      const total = row.DiemTongKet == null ? null : Number(row.DiemTongKet);
      const credits = Number(row.SoTinChi ?? 0);
      const letter = total == null ? null : gradeLetter(total);
      semester.credits += credits;
      if (total != null && credits > 0) {
        semester.gradedCredits += credits;
        semester.weightedGradePoints += gradePoint(total) * credits;
        if (total >= 4) semester.earnedCredits += credits;
      }
      semester.courses.push({
        id: Number(row.MaDK),
        sectionId: Number(row.MaLHP),
        code: String(row.MaMon ?? "").trim(),
        name: String(row.TenMonHoc ?? "").trim(),
        credits,
        teacher: String(row.TenGV ?? "").trim(),
        attendance: row.DiemChuyenCan == null ? null : Number(row.DiemChuyenCan),
        midterm: row.DiemGiuaKy == null ? null : Number(row.DiemGiuaKy),
        final: row.DiemCuoiKy == null ? null : Number(row.DiemCuoiKy),
        total,
        letter: letter || (row.DiemChu == null ? null : String(row.DiemChu).trim()),
        gradePoint: total == null ? null : gradePoint(total),
      });
    }

    const semesters = Array.from(semestersByCode.values());
    let cumulativeWeightedPoints = 0;
    let cumulativeGradedCredits = 0;
    for (const semester of semesters) {
      semester.gpa = semester.gradedCredits
        ? Math.round((semester.weightedGradePoints / semester.gradedCredits) * 100) / 100
        : null;
      cumulativeWeightedPoints += semester.weightedGradePoints;
      cumulativeGradedCredits += semester.gradedCredits;
      semester.cumulativeGpa = cumulativeGradedCredits
        ? Math.round((cumulativeWeightedPoints / cumulativeGradedCredits) * 100) / 100
        : null;
      delete semester.weightedGradePoints;
    }

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const currentSemester =
      semesters.find(
        (semester) =>
          semester.startDate &&
          semester.endDate &&
          semester.startDate <= today &&
          today <= semester.endDate,
      ) ??
      semesters
        .slice()
        .reverse()
        .find((semester) => semester.courses.length > 0) ??
      semesters[semesters.length - 1];

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      studentId: mssv,
      currentSemesterCode: currentSemester?.code ?? null,
      cumulativeGpa: currentSemester?.cumulativeGpa ?? null,
      semesters,
    });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/ketqua-hoc-tap:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải kết quả học tập của sinh viên.",
    });
  }
});

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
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
  if (!Number.isInteger(maDk) || maDk < 1 || !isValidScore(midterm) || !isValidScore(final)) {
    return res.status(400).json({
      success: false,
      message: "Mã đăng ký không hợp lệ; điểm phải từ 0 đến 10 và tối đa 1 chữ số thập phân.",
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
    const registration = await new sql.Request(transaction)
      .input("MaDK", sql.Int, maDk)
      .query(`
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
      return res.status(404).json({ success: false, message: "Không tìm thấy đăng ký học." });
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
    res.json({ success: true, id: String(maDk), midterm, final, total, letter });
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
      return res.status(400).json({ success: false, message: "Không thể lưu điểm cho đăng ký này." });
    }
    res.status(500).json({ success: false, message: "Không thể cập nhật điểm." });
  }
});

// ============================================================
// API THỜI KHÓA BIỂU
// ============================================================
app.get("/api/giangvien/:magv/lichday", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          lh.MaLich,
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(lh.MaLop) AS MaLop,
          LTRIM(RTRIM(lop.TenLop)) AS TenLop,
          CONVERT(VARCHAR(10), lh.NgayCuThe, 23) AS NgayHoc,
          CONVERT(VARCHAR(5), lh.GioBatDau, 108) AS GioBatDau,
          CONVERT(VARCHAR(5), lh.GioKetThuc, 108) AS GioKetThuc,
          LTRIM(RTRIM(ph.TenPhong)) AS TenPhong,
          LTRIM(RTRIM(lh.LoaiTiet)) AS LoaiTiet,
          LTRIM(RTRIM(ca.TenCa)) AS TenCa,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
        FROM LOPHOCPHAN_GIANGVIEN lg
        INNER JOIN LICHHOC lh ON lh.MaLHP = lg.MaLHP
        LEFT JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lh.MaLHP
        LEFT JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN LOP lop ON RTRIM(lop.MaLop) = RTRIM(lh.MaLop)
        LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lh.MaPhong)
        LEFT JOIN CAHOC ca ON ca.MaCa = lh.MaCa
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        WHERE RTRIM(lg.MaGV) = @MaGV AND lh.NgayCuThe IS NOT NULL
        ORDER BY lh.NgayCuThe DESC, lh.GioBatDau, lh.MaLich
      `);

    res.json(result.recordset.map((row) => ({
      id: String(row.MaLich),
      courseCode: String(row.MaMon ?? "").trim(),
      courseName: String(row.TenMonHoc ?? "").trim(),
      class: String(row.TenLop || row.MaLop || (row.MaLHP ? `LHP ${row.MaLHP}` : "")).trim(),
      date: String(row.NgayHoc ?? "").trim(),
      startTime: String(row.GioBatDau ?? "").trim(),
      endTime: String(row.GioKetThuc ?? "").trim(),
      room: String(row.TenPhong ?? "").trim(),
      type: String(row.LoaiTiet ?? "").toLowerCase().includes("thực hành") ? "TH" : "LT",
      shift: String(row.TenCa ?? "").trim(),
      semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
    })));
  } catch (error) {
    console.error("Lỗi GET /api/giangvien/:magv/lichday:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải lịch giảng dạy của giảng viên.",
    });
  }
});

<<<<<<< HEAD
=======
app.get("/api/giangvien/:magv/nhac-nhap-diem-cuoi-ky", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
          COUNT(CASE WHEN d.DiemCuoiKy IS NULL THEN 1 END) AS SoSVChuaNhap
        FROM LOPHOCPHAN_GIANGVIEN pc
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = pc.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
        LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
        WHERE RTRIM(pc.MaGV) = @MaGV
          AND LTRIM(RTRIM(lhp.TrangThai)) IN (N'Đã kết thúc', N'Hoàn thành')
        GROUP BY lhp.MaLHP, mh.MaMon, mh.TenMonHoc, hk.TenHocKy
        HAVING COUNT(CASE WHEN d.DiemCuoiKy IS NULL THEN 1 END) > 0
        ORDER BY lhp.MaLHP DESC
      `);

    res.set("Cache-Control", "no-store");
    return res.json(
      result.recordset.map((row) => ({
        MaLHP: Number(row.MaLHP),
        MaMon: String(row.MaMon ?? "").trim(),
        TenMonHoc: String(row.TenMonHoc ?? "").trim(),
        TenHocKy: String(row.TenHocKy ?? "").trim(),
        SoSVChuaNhap: Number(row.SoSVChuaNhap ?? 0),
      })),
    );
  } catch (error) {
    console.error("Lỗi GET nhắc nhập điểm cuối kỳ của giảng viên:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách lớp còn thiếu điểm cuối kỳ.",
    });
  }
});

app.get("/api/giangvien/:magv/canh-bao-diem-danh", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(dk.MSSV) AS MSSV,
          LTRIM(RTRIM(sv.HoTen)) AS HoTen,
          COUNT(DISTINCT b.MaBuoi) AS SoBuoiDaDiemDanh,
          CONVERT(DECIMAL(5, 1),
            SUM(CASE d.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END)
            * 100.0 / COUNT(DISTINCT b.MaBuoi)
          ) AS TyLeDiemDanh
        FROM LOPHOCPHAN_GIANGVIEN pc
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = pc.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN DIEMDANH_BUOI b
          ON b.MaLHP = lhp.MaLHP AND b.NgayHoc <= CONVERT(DATE, GETDATE())
        INNER JOIN DIEMDANH d
          ON d.MaBuoi = b.MaBuoi
          AND RTRIM(d.MSSV) = RTRIM(dk.MSSV)
          AND d.TrangThai IS NOT NULL
        WHERE RTRIM(pc.MaGV) = @MaGV
        GROUP BY lhp.MaLHP, mh.MaMon, mh.TenMonHoc, dk.MSSV, sv.HoTen
        HAVING SUM(
          CASE d.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END
        ) * 1.0 / COUNT(DISTINCT b.MaBuoi) < 0.5
          AND COUNT(DISTINCT b.MaBuoi) >= 3
        ORDER BY lhp.MaLHP DESC, sv.HoTen
      `);

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      reminders: result.recordset.map((row) => ({
        MaLHP: Number(row.MaLHP),
        MaMon: String(row.MaMon ?? "").trim(),
        TenMonHoc: String(row.TenMonHoc ?? "").trim(),
        MSSV: String(row.MSSV ?? "").trim(),
        HoTen: String(row.HoTen ?? "").trim(),
        SoBuoiDaDiemDanh: Number(row.SoBuoiDaDiemDanh ?? 0),
        TyLeDiemDanh: Number(row.TyLeDiemDanh ?? 0),
      })),
    });
  } catch (error) {
    console.error("Lỗi GET cảnh báo điểm danh của giảng viên:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách sinh viên có tỷ lệ điểm danh dưới 50%.",
    });
  }
});

app.get("/api/giangvien/:magv/thong-bao", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT TOP (30)
          tb.MaThongBao,
          tb.TieuDe,
          tb.NoiDung,
          tb.LoaiThongBao,
          tb.DuongDan,
          tb.NgayTao,
          n.DaDoc
        FROM THONGBAO_NGUOINHAN n
        INNER JOIN THONGBAO tb ON tb.MaThongBao = n.MaThongBao
        WHERE RTRIM(n.MaGVNhan) = @MaGV
        ORDER BY tb.NgayTao DESC, tb.MaThongBao DESC
      `);

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      notifications: result.recordset.map((row) => ({
        id: Number(row.MaThongBao),
        title: String(row.TieuDe ?? "").trim(),
        message: String(row.NoiDung ?? "").trim(),
        type: String(row.LoaiThongBao ?? "").trim(),
        link: String(row.DuongDan ?? "").trim(),
        createdAt: row.NgayTao,
        isRead: Boolean(row.DaDoc),
      })),
    });
  } catch (error) {
    console.error("Lỗi GET thông báo của giảng viên:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải thông báo của giảng viên.",
    });
  }
});

app.patch(
  "/api/giangvien/:magv/thong-bao/:mathongbao/doc",
  async (req, res) => {
    const maGV = String(req.params.magv ?? "").trim();
    const maThongBao = Number(req.params.mathongbao);
    if (
      !maGV ||
      maGV.length > 10 ||
      !Number.isInteger(maThongBao) ||
      maThongBao <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Mã giảng viên hoặc mã thông báo không hợp lệ.",
      });
    }

    try {
      const pool = await poolPromise;
      const result = await pool
        .request()
        .input("MaGV", sql.Char(10), maGV)
        .input("MaThongBao", sql.Int, maThongBao)
        .query(`
          UPDATE THONGBAO_NGUOINHAN
          SET DaDoc = 1, NgayDoc = SYSDATETIME()
          WHERE MaThongBao = @MaThongBao
            AND RTRIM(MaGVNhan) = @MaGV;
          SELECT @@ROWCOUNT AS AffectedRows;
        `);
      if (!result.recordset[0]?.AffectedRows) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy thông báo của giảng viên.",
        });
      }
      return res.json({ success: true });
    } catch (error) {
      console.error("Lỗi PATCH đánh dấu thông báo giảng viên đã đọc:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể cập nhật trạng thái đã đọc.",
      });
    }
  },
);

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
app.get("/api/giangvien/:magv/thongke", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
          LTRIM(RTRIM(lhp.TrangThai)) AS TrangThai,
          roster.TotalStudents,
          grades.GradedStudents,
          grades.PassedStudents,
          grades.AvgScore,
          grades.BandA,
          grades.BandB,
          grades.BandC,
          grades.BandD,
          grades.BandF,
          attendance.AttendanceUnits,
          attendance.AttendanceRecords
        FROM LOPHOCPHAN_GIANGVIEN lg
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lg.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        OUTER APPLY (
          SELECT COUNT_BIG(*) AS TotalStudents
          FROM DANGKYHOC dk
          WHERE dk.MaLHP = lhp.MaLHP
        ) roster
        OUTER APPLY (
          SELECT
            COUNT(d.DiemTongKet) AS GradedStudents,
            SUM(CASE WHEN d.DiemTongKet >= 4 THEN 1 ELSE 0 END) AS PassedStudents,
            AVG(CAST(d.DiemTongKet AS DECIMAL(5, 2))) AS AvgScore,
            SUM(CASE WHEN d.DiemTongKet >= 8.5 THEN 1 ELSE 0 END) AS BandA,
            SUM(CASE WHEN d.DiemTongKet >= 7 AND d.DiemTongKet < 8.5 THEN 1 ELSE 0 END) AS BandB,
            SUM(CASE WHEN d.DiemTongKet >= 5.5 AND d.DiemTongKet < 7 THEN 1 ELSE 0 END) AS BandC,
            SUM(CASE WHEN d.DiemTongKet >= 4 AND d.DiemTongKet < 5.5 THEN 1 ELSE 0 END) AS BandD,
            SUM(CASE WHEN d.DiemTongKet < 4 THEN 1 ELSE 0 END) AS BandF
          FROM DANGKYHOC dk
          LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
          WHERE dk.MaLHP = lhp.MaLHP
        ) grades
        OUTER APPLY (
          SELECT
            SUM(CASE d.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END) AS AttendanceUnits,
            COUNT_BIG(*) AS AttendanceRecords
          FROM DIEMDANH_BUOI b
          INNER JOIN DANGKYHOC dk ON dk.MaLHP = b.MaLHP
          LEFT JOIN DIEMDANH d
            ON d.MaBuoi = b.MaBuoi AND RTRIM(d.MSSV) = RTRIM(dk.MSSV)
          WHERE b.MaLHP = lhp.MaLHP
        ) attendance
        WHERE RTRIM(lg.MaGV) = @MaGV
        ORDER BY hk.NgayBatDau DESC, lhp.MaLHP DESC;
      `);

    res.set("Cache-Control", "no-store");
    res.json(result.recordset.map((row) => ({
      maLhp: Number(row.MaLHP),
      maMon: String(row.MaMon ?? "").trim(),
      tenMonHoc: String(row.TenMonHoc ?? "").trim(),
      maHocKy: String(row.MaHocKy ?? "").trim(),
      tenHocKy: String(row.TenHocKy ?? row.MaHocKy ?? "").trim(),
      trangThai: String(row.TrangThai ?? "").trim(),
      totalStudents: Number(row.TotalStudents ?? 0),
      gradedStudents: Number(row.GradedStudents ?? 0),
      passedStudents: Number(row.PassedStudents ?? 0),
      averageScore: row.AvgScore == null ? null : Number(row.AvgScore),
      gradeBands: {
        a: Number(row.BandA ?? 0),
        b: Number(row.BandB ?? 0),
        c: Number(row.BandC ?? 0),
        d: Number(row.BandD ?? 0),
        f: Number(row.BandF ?? 0),
      },
      attendanceUnits: Number(row.AttendanceUnits ?? 0),
      attendanceRecords: Number(row.AttendanceRecords ?? 0),
    })));
  } catch (error) {
    console.error("Lỗi GET /api/giangvien/:magv/thongke:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải thống kê lớp học phần.",
    });
  }
});

app.get("/api/giangvien/:magv/sinhvien-khoa", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const teacherResult = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          RTRIM(gv.MaKhoa) AS MaKhoa,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa
        FROM GIANGVIEN gv
        LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(gv.MaKhoa)
        WHERE RTRIM(gv.MaGV) = @MaGV
      `);
    if (!teacherResult.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy giảng viên.",
      });
    }

    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          RTRIM(k.MaKhoa) AS MaKhoa,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
          RTRIM(l.MaLop) AS MaLop,
          LTRIM(RTRIM(l.TenLop)) AS TenLop,
          LTRIM(RTRIM(l.Khoa_Hoc)) AS KhoaHoc,
          RTRIM(n.MaNganh) AS MaNganh,
          LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
          RTRIM(l.MaGVCN) AS MaGVCN,
          LTRIM(RTRIM(gvcn.HoTen)) AS TenGVCN,
          RTRIM(sv.MSSV) AS MSSV,
          LTRIM(RTRIM(sv.HoTen)) AS HoTen,
          LTRIM(RTRIM(sv.Email)) AS Email,
          LTRIM(RTRIM(sv.TrangThai)) AS TrangThai,
          COALESCE(gpa.GPA, 0) AS GPA,
          gpa.SoMonCoDiem,
          attendance.AttendancePercent
        FROM GIANGVIEN gv
        INNER JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(gv.MaKhoa)
        INNER JOIN NGANH n ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
        INNER JOIN LOP l ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
        LEFT JOIN GIANGVIEN gvcn ON RTRIM(gvcn.MaGV) = RTRIM(l.MaGVCN)
        LEFT JOIN SINHVIEN sv ON RTRIM(sv.MaLop) = RTRIM(l.MaLop)
        OUTER APPLY (
          SELECT
            SUM(CASE
              WHEN score.DiemTongKet >= 8.5 THEN 4.0
              WHEN score.DiemTongKet >= 8.0 THEN 3.5
              WHEN score.DiemTongKet >= 7.0 THEN 3.0
              WHEN score.DiemTongKet >= 6.5 THEN 2.5
              WHEN score.DiemTongKet >= 5.5 THEN 2.0
              WHEN score.DiemTongKet >= 5.0 THEN 1.5
              WHEN score.DiemTongKet >= 4.0 THEN 1.0
              ELSE 0.0
            END * mh.SoTinChi) / NULLIF(SUM(mh.SoTinChi), 0) AS GPA,
            COUNT(*) AS SoMonCoDiem
          FROM DANGKYHOC dk
          INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
          INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
          INNER JOIN DIEM d ON d.MaDK = dk.MaDK
          CROSS APPLY (
            SELECT COALESCE(
              d.DiemTongKet,
              CASE
                WHEN d.DiemGiuaKy IS NOT NULL AND d.DiemCuoiKy IS NOT NULL
                  THEN ROUND(d.DiemGiuaKy * 0.4 + d.DiemCuoiKy * 0.6, 1)
              END
            ) AS DiemTongKet
          ) score
          WHERE RTRIM(dk.MSSV) = RTRIM(sv.MSSV)
            AND score.DiemTongKet IS NOT NULL
            AND mh.SoTinChi > 0
        ) gpa
        OUTER APPLY (
          SELECT
            CAST(
              100.0 * SUM(CASE dd.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END)
              / NULLIF(COUNT_BIG(*), 0)
              AS DECIMAL(5, 1)
            ) AS AttendancePercent
          FROM DANGKYHOC dk
          INNER JOIN DIEMDANH_BUOI buoi ON buoi.MaLHP = dk.MaLHP
          LEFT JOIN DIEMDANH dd
            ON dd.MaBuoi = buoi.MaBuoi
            AND RTRIM(dd.MSSV) = RTRIM(dk.MSSV)
          WHERE RTRIM(dk.MSSV) = RTRIM(sv.MSSV)
        ) attendance
        WHERE RTRIM(gv.MaGV) = @MaGV
        ORDER BY l.MaLop, sv.MSSV;
      `);

    const classes = new Map();
    for (const row of result.recordset) {
      const classId = String(row.MaLop ?? "").trim();
      if (!classId) continue;
      let classGroup = classes.get(classId);
      if (!classGroup) {
        classGroup = {
          id: classId,
          name: String(row.TenLop ?? classId).trim(),
          cohort: String(row.KhoaHoc ?? "").trim(),
          major: String(row.TenNganh ?? "").trim(),
          majorCode: String(row.MaNganh ?? "").trim(),
          studentCount: 0,
          adviser: String(row.TenGVCN ?? "").trim(),
          students: [],
        };
        classes.set(classId, classGroup);
      }
      if (row.MSSV == null) continue;
      const gpa = Number(row.GPA ?? 0);
      const attendance =
        row.AttendancePercent == null ? null : Number(row.AttendancePercent);
      classGroup.studentCount += 1;
      classGroup.students.push({
        id: String(row.MSSV).trim(),
        name: String(row.HoTen ?? "").trim(),
        email: String(row.Email ?? "").trim(),
        gpa,
        hasGrades: Number(row.SoMonCoDiem ?? 0) > 0,
        attendance,
        status: String(row.TrangThai ?? "").trim(),
      });
    }

    res.set("Cache-Control", "no-store");
    return res.json({
      faculty: {
        id: String(teacherResult.recordset[0].MaKhoa ?? "").trim(),
        name: String(teacherResult.recordset[0].TenKhoa ?? "").trim(),
      },
      classes: Array.from(classes.values()),
    });
  } catch (error) {
    console.error("Lỗi GET /api/giangvien/:magv/sinhvien-khoa:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách lớp và sinh viên trong khoa.",
    });
  }
});

<<<<<<< HEAD
app.get("/api/lichhoc", async (_req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT
        lh.MaLich,
        lhp.MaLHP,
        RTRIM(mh.MaMon) AS MaMon,
        LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
        RTRIM(lh.MaLop) AS MaLop,
        LTRIM(RTRIM(lop.TenLop)) AS TenLop,
        CONVERT(varchar(10), lh.NgayCuThe, 23) AS NgayCuThe,
        CONVERT(varchar(5), lh.GioBatDau, 108) AS GioBatDau,
        CONVERT(varchar(5), lh.GioKetThuc, 108) AS GioKetThuc,
        LTRIM(RTRIM(ph.TenPhong)) AS PhongHoc,
        LTRIM(RTRIM(lh.LoaiTiet)) AS LoaiTiet,
        LTRIM(RTRIM(ca.TenCa)) AS TenCa,
        RTRIM(lhp.MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
        teachers.TenGV
      FROM LICHHOC lh
      LEFT JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lh.MaLHP
      LEFT JOIN LOP lop ON RTRIM(lop.MaLop) = RTRIM(lh.MaLop)
      LEFT JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
      LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lh.MaPhong)
      LEFT JOIN CAHOC ca ON ca.MaCa = lh.MaCa
      OUTER APPLY (
        SELECT STRING_AGG(CAST(LTRIM(RTRIM(gv.HoTen)) AS NVARCHAR(MAX)), N', ') AS TenGV
        FROM LOPHOCPHAN_GIANGVIEN lgv
        INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lgv.MaGV)
        WHERE lgv.MaLHP = lh.MaLHP
      ) teachers
      ORDER BY lh.NgayCuThe, lh.GioBatDau, lh.MaLich
    `);

    const weekdays = ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    res.json(result.recordset.map((row) => {
      const date = String(row.NgayCuThe ?? "").trim();
      const weekday = date ? weekdays[new Date(`${date}T00:00:00.000Z`).getUTCDay()] : "";
      return {
        id: String(row.MaLich),
        courseCode: String(row.MaMon ?? "").trim(),
        courseName: String(row.TenMonHoc ?? "").trim(),
        class: String(row.TenLop || row.MaLop || (row.MaLHP ? `LHP ${row.MaLHP}` : "")).trim(),
        maLop: String(row.MaLop ?? "").trim(),
        maLhp: row.MaLHP == null ? undefined : Number(row.MaLHP),
        teacher: String(row.TenGV ?? "").trim(),
        day: weekday,
        startTime: String(row.GioBatDau ?? "").trim(),
        endTime: String(row.GioKetThuc ?? "").trim(),
        shift: String(row.TenCa ?? "").trim(),
        room: String(row.PhongHoc ?? "").trim(),
        type: String(row.LoaiTiet ?? "").toLowerCase().includes("thực hành") ? "TH" : "LT",
        semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
        date,
        maLhp: row.MaLHP == null ? undefined : Number(row.MaLHP),
      };
=======
app.get("/api/sinhvien/:mssv/lichhoc", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const [result, semesterResult] = await Promise.all([
      pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .query(`
        SELECT
          lh.MaLich,
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(lh.MaLop) AS MaLop,
          LTRIM(RTRIM(lop.TenLop)) AS TenLop,
          CONVERT(VARCHAR(10), lh.NgayCuThe, 23) AS NgayHoc,
          CONVERT(VARCHAR(5), lh.GioBatDau, 108) AS GioBatDau,
          CONVERT(VARCHAR(5), lh.GioKetThuc, 108) AS GioKetThuc,
          LTRIM(RTRIM(ph.TenPhong)) AS PhongHoc,
          LTRIM(RTRIM(lh.LoaiTiet)) AS LoaiTiet,
          LTRIM(RTRIM(ca.TenCa)) AS TenCa,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
          teachers.TenGV
        FROM DANGKYHOC dk
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
        INNER JOIN LICHHOC lh
          ON lh.MaLHP = dk.MaLHP
          AND (lh.MaLop IS NULL OR RTRIM(lh.MaLop) = RTRIM(sv.MaLop))
        LEFT JOIN LOP lop ON RTRIM(lop.MaLop) = RTRIM(lh.MaLop)
        LEFT JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lh.MaPhong)
        LEFT JOIN CAHOC ca ON ca.MaCa = lh.MaCa
        OUTER APPLY (
          SELECT STRING_AGG(
            CAST(LTRIM(RTRIM(gv.HoTen)) AS NVARCHAR(MAX)), N', '
          ) AS TenGV
          FROM LOPHOCPHAN_GIANGVIEN lgv
          INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lgv.MaGV)
          WHERE lgv.MaLHP = lh.MaLHP
        ) teachers
        WHERE RTRIM(dk.MSSV) = @MSSV
        ORDER BY lh.NgayCuThe, lh.GioBatDau, lh.MaLich
      `),
      pool.request().query(`
        SELECT LTRIM(RTRIM(TenHocKy)) AS TenHocKy
        FROM HOCKY
        ORDER BY NgayBatDau DESC, MaHocKy DESC
      `),
    ]);

    const weekdays = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      semesters: semesterResult.recordset.map((row) =>
        String(row.TenHocKy ?? "").trim(),
      ).filter(Boolean),
      sessions: result.recordset.map((row) => {
        const date = String(row.NgayHoc ?? "").trim();
        const typeText = String(row.LoaiTiet ?? "").trim().toLocaleLowerCase("vi-VN");
        return {
          id: Number(row.MaLich),
          maLhp: Number(row.MaLHP),
          courseCode: String(row.MaMon ?? "").trim(),
          courseName: String(row.TenMonHoc ?? "").trim(),
          class: String(row.TenLop || row.MaLop || "").trim(),
          teacher: String(row.TenGV ?? "").trim(),
          day: date
            ? weekdays[new Date(`${date}T00:00:00.000Z`).getUTCDay()]
            : "",
          date,
          startTime: String(row.GioBatDau ?? "").trim(),
          endTime: String(row.GioKetThuc ?? "").trim(),
          shift: String(row.TenCa ?? "").trim(),
          room: String(row.PhongHoc ?? "").trim(),
          type: typeText.includes("thực hành")
            ? "TH"
            : typeText.includes("bài tập")
              ? "BT"
              : "LT",
          semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
        };
      }),
    });
  } catch (error) {
    console.error("Lỗi GET lịch học của sinh viên:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải lịch học của sinh viên.",
    });
  }
});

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
    const classNames = new Map(classRows.recordset.map((row) => [row.MaLop, row.TenLop]));
    const roomNames = new Map(roomRows.recordset.map((row) => [row.MaPhong, row.TenPhong]));
    const shiftNames = new Map(shiftRows.recordset.map((row) => [String(row.MaCa), row.TenCa]));
    const teachersBySection = new Map(
      teacherRows.recordset.map((row) => [String(row.MaLHP), row.TenGV]),
    );

    const weekdays = ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    res.json(scheduleRows.recordset.flatMap((row) => {
      const course = courseBySection.get(String(row.MaLHP));
      if (
        faculty &&
        ![course?.MaKhoa, course?.TenKhoa].some(
          (value) => String(value ?? "").trim().toLocaleLowerCase("vi-VN") === normalizedFaculty,
        )
      ) {
        return [];
      }

      const date = String(row.NgayCuThe ?? "").trim();
      const weekday = date ? weekdays[new Date(`${date}T00:00:00.000Z`).getUTCDay()] : "";
      const maLop = String(row.MaLop ?? "").trim();
      return [{
        id: String(row.MaLich),
        courseCode: String(course?.MaMon ?? "").trim(),
        courseName: String(course?.TenMonHoc ?? "").trim(),
        faculty: String(course?.TenKhoa ?? course?.MaKhoa ?? "").trim(),
        facultyCode: String(course?.MaKhoa ?? "").trim(),
        class: String(classNames.get(maLop) || maLop || (row.MaLHP ? `LHP ${row.MaLHP}` : "")).trim(),
        maLop,
        maLhp: row.MaLHP == null ? undefined : Number(row.MaLHP),
        teacher: String(teachersBySection.get(String(row.MaLHP)) ?? "").trim(),
        day: weekday,
        startTime: String(row.GioBatDau ?? "").trim(),
        endTime: String(row.GioKetThuc ?? "").trim(),
        shift: String(shiftNames.get(String(row.MaCa)) ?? "").trim(),
        room: String(roomNames.get(String(row.MaPhong)) ?? row.MaPhong ?? "").trim(),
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
      }];
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    }));
  } catch (error) {
    console.error("Lỗi GET /api/lichhoc:", error);
    res.status(500).json({ success: false, message: "Không thể tải thời khóa biểu." });
  }
});

app.get("/api/lichhoc/lop-da-dang-ky", async (req, res) => {
  const maMon = String(req.query.maMon ?? "").trim().toUpperCase();
  if (!maMon) {
    return res.status(400).json({
      success: false,
      message: "Vui lòng chọn môn học trước.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("MaMon", sql.Char(10), maMon)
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
    res.json(result.recordset.map((row) => ({
      maLhp: Number(row.MaLHP),
      courseCode: String(row.MaMon).trim(),
      courseName: String(row.TenMonHoc).trim(),
      maLop: String(row.MaLop).trim(),
      className: String(row.TenLop).trim(),
      semester: String(row.TenHocKy || row.MaHocKy).trim(),
    })));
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
  const type = requestedType === "LT" || requestedType === "Lý Thuyết" || requestedType === "Lý thuyết"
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
    const result = await pool.request()
      .input("MaLHP", sql.Int, maLhp)
      .input("MaLop", sql.Char(10), maLop)
      .input("NgayCuThe", sql.VarChar(10), date)
      .input("GioBatDau", sql.VarChar(5), startTime)
      .input("GioKetThuc", sql.VarChar(5), endTime)
      .input("MaPhong", sql.VarChar(20), room)
      .input("LoaiTiet", sql.NVarChar(20), type)
      .query(`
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
      message: error.number >= 50001 && error.number <= 50006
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
    const result = await pool.request()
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
    examNoteSchemaPromise = pool.request().query(`
      IF COL_LENGTH(N'dbo.LICHTHI', N'GhiChu') IS NULL
        ALTER TABLE dbo.LICHTHI ADD GhiChu NVARCHAR(500) NULL;
    `).catch((error) => {
      examNoteSchemaPromise = null;
      throw error;
    });
  }
  await examNoteSchemaPromise;
}

<<<<<<< HEAD
=======
let courseSectionStatusSchemaPromise;
async function ensureCourseSectionStatusSchema(pool) {
  if (!courseSectionStatusSchemaPromise) {
    courseSectionStatusSchemaPromise = pool.request().query(`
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
    `).catch((error) => {
      courseSectionStatusSchemaPromise = null;
      throw error;
    });
  }
  await courseSectionStatusSchemaPromise;
}

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
const examFormatFromDb = (value) => {
  const format = String(value || "").trim();
  if (format === "Trắc nghiệm") return "trac_nghiem";
  if (format === "Thực hành") return "thuc_hanh";
  return "tu_luan";
};

const examFormatToDb = (value) => ({
  trac_nghiem: "Trắc nghiệm",
  tu_luan: "Tự luận",
  thuc_hanh: "Thực hành",
})[String(value || "").trim()];

const mapExamRow = (row) => {
  const date = String(row.NgayThi || "").slice(0, 10);
  const weekdays = ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
  const weekday = date ? weekdays[new Date(`${date}T00:00:00.000Z`).getUTCDay()] : "";
  return {
    id: String(row.MaLichThi),
    maLhp: Number(row.MaLHP),
    courseCode: String(row.MaMon || "").trim(),
    courseName: String(row.TenMonHoc || "").trim(),
<<<<<<< HEAD
=======
    semesterCode: String(row.MaHocKy || "").trim(),
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    class: `LHP ${row.MaLHP}`,
    date,
    day: weekday,
    startTime: String(row.GioBatDau || "").slice(0, 5),
    endTime: String(row.GioKetThuc || "").slice(0, 5),
<<<<<<< HEAD
    room: String(row.PhongThi || "").trim(),
=======
    room: String(row.TenPhong || row.MaPhong || row.PhongThi || "").trim(),
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    format: examFormatFromDb(row.HinhThucThi),
    semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
    note: String(row.GhiChu || "").trim(),
  };
};

<<<<<<< HEAD
app.get("/api/lichthi", async (_req, res) => {
=======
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
    return res.json({ success: true, semesters: result.recordset.map(mapSemesterRow) });
  } catch (error) {
    console.error("Lỗi GET /api/admin/hoc-ky:", error);
    return res.status(500).json({ success: false, message: "Không thể tải danh sách học kỳ." });
  }
});

app.get("/api/hoc-ky", async (_req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT RTRIM(MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(TenHocKy)) AS TenHocKy
      FROM HOCKY
      ORDER BY NgayBatDau DESC, MaHocKy DESC
    `);
    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      semesters: result.recordset.map((row) => ({
        code: String(row.MaHocKy ?? "").trim(),
        name: String(row.TenHocKy ?? "").trim(),
      })),
    });
  } catch (error) {
    console.error("Lỗi GET /api/hoc-ky:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách học kỳ.",
    });
  }
});

app.post("/api/admin/hoc-ky", requireAdminSession(), async (req, res) => {
  const code = String(req.body?.code ?? "").trim().toUpperCase();
  const input = validateSemesterInput(req.body);
  if (!/^[A-Z0-9_]{1,10}$/.test(code) || input.error) {
    return res.status(400).json({
      success: false,
      message: input.error || "Mã học kỳ chỉ được gồm chữ in hoa, số, dấu gạch dưới và tối đa 10 ký tự.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("MaHocKy", sql.Char(10), code)
      .input("TenHocKy", sql.NVarChar(50), input.name)
      .input("NgayBatDau", sql.Date, input.startDate)
      .input("NgayKetThuc", sql.Date, input.endDate)
      .query(`
        INSERT INTO HOCKY (MaHocKy, TenHocKy, NgayBatDau, NgayKetThuc)
        VALUES (@MaHocKy, @TenHocKy, @NgayBatDau, @NgayKetThuc);
        SELECT RTRIM(MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(TenHocKy)) AS TenHocKy,
          CONVERT(varchar(10), NgayBatDau, 23) AS NgayBatDau,
          CONVERT(varchar(10), NgayKetThuc, 23) AS NgayKetThuc
        FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy;
      `);
    return res.status(201).json({ success: true, semester: mapSemesterRow(result.recordset[0]) });
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ success: false, message: "Mã học kỳ đã tồn tại." });
    }
    console.error("Lỗi POST /api/admin/hoc-ky:", error);
    return res.status(500).json({ success: false, message: "Không thể thêm học kỳ." });
  }
});

app.put("/api/admin/hoc-ky/:code", requireAdminSession(), async (req, res) => {
  const code = String(req.params.code ?? "").trim().toUpperCase();
  const input = validateSemesterInput(req.body);
  if (!/^[A-Z0-9_]{1,10}$/.test(code) || input.error) {
    return res.status(400).json({
      success: false,
      message: input.error || "Mã học kỳ không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("MaHocKy", sql.Char(10), code)
      .input("TenHocKy", sql.NVarChar(50), input.name)
      .input("NgayBatDau", sql.Date, input.startDate)
      .input("NgayKetThuc", sql.Date, input.endDate)
      .query(`
        UPDATE HOCKY
        SET TenHocKy = @TenHocKy, NgayBatDau = @NgayBatDau, NgayKetThuc = @NgayKetThuc
        WHERE RTRIM(MaHocKy) = @MaHocKy;
        SELECT @@ROWCOUNT AS affected;
      `);
    if (!Number(result.recordset[0]?.affected)) {
      return res.status(404).json({ success: false, message: "Không tìm thấy học kỳ." });
    }
    return res.json({
      success: true,
      semester: { code, name: input.name, startDate: input.startDate, endDate: input.endDate },
    });
  } catch (error) {
    console.error("Lỗi PUT /api/admin/hoc-ky/:code:", error);
    return res.status(500).json({ success: false, message: "Không thể cập nhật học kỳ." });
  }
});

app.delete("/api/admin/hoc-ky/:code", requireAdminSession(), async (req, res) => {
  const code = String(req.params.code ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9_]{1,10}$/.test(code)) {
    return res.status(400).json({ success: false, message: "Mã học kỳ không hợp lệ." });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("MaHocKy", sql.Char(10), code)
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
      return res.status(404).json({ success: false, message: "Không tìm thấy học kỳ." });
    }
    return res.json({ success: true, message: "Đã xóa học kỳ." });
  } catch (error) {
    console.error("Lỗi DELETE /api/admin/hoc-ky/:code:", error);
    return res.status(500).json({ success: false, message: "Không thể xóa học kỳ." });
  }
});

app.get("/api/lichthi", requireAdminSession(), async (_req, res) => {
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  try {
    const pool = await poolPromise;
    await ensureExamNoteSchema(pool);
    const result = await pool.request().query(`
      SELECT lt.MaLichThi, lt.MaLHP,
        CONVERT(varchar(10), lt.NgayThi, 23) AS NgayThi,
        CONVERT(varchar(5), lt.GioBatDau, 108) AS GioBatDau,
        CONVERT(varchar(5), lt.GioKetThuc, 108) AS GioKetThuc,
<<<<<<< HEAD
        lt.PhongThi, lt.HinhThucThi, lt.GhiChu,
=======
        lt.MaPhong, ph.TenPhong, lt.HinhThucThi, lt.GhiChu,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        RTRIM(mh.MaMon) AS MaMon, LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
        RTRIM(hk.MaHocKy) AS MaHocKy, LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
      FROM LICHTHI lt
      INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lt.MaLHP
      INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
<<<<<<< HEAD
=======
      LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lt.MaPhong)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      ORDER BY lt.NgayThi, lt.GioBatDau, lt.MaLichThi
    `);
    res.json(result.recordset.map(mapExamRow));
  } catch (error) {
    console.error("Lỗi GET /api/lichthi:", error);
    res.status(500).json({ success: false, message: "Không thể tải lịch thi." });
  }
});

<<<<<<< HEAD
=======
app.get("/api/sinhvien/:mssv/lichthi", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    await ensureExamNoteSchema(pool);
    const student = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT TOP 1 MSSV
        FROM SINHVIEN
        WHERE RTRIM(MSSV) = @MSSV
      `);
    if (!student.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên.",
      });
    }

    const [result, semesterResult] = await Promise.all([
      pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .query(`
        SELECT
          lt.MaLichThi,
          lt.MaLHP,
          CONVERT(varchar(10), lt.NgayThi, 23) AS NgayThi,
          CONVERT(varchar(5), lt.GioBatDau, 108) AS GioBatDau,
          CONVERT(varchar(5), lt.GioKetThuc, 108) AS GioKetThuc,
          lt.MaPhong,
          ph.TenPhong,
          lt.HinhThucThi,
          lt.GhiChu,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(hk.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
        FROM LICHTHI lt
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lt.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lt.MaPhong)
        WHERE EXISTS (
          SELECT 1
          FROM DANGKYHOC dk
          WHERE dk.MaLHP = lhp.MaLHP
            AND RTRIM(dk.MSSV) = @MSSV
        )
        ORDER BY lt.NgayThi, lt.GioBatDau, lt.MaLichThi
        `),
      pool.request().query(`
        SELECT RTRIM(MaHocKy) AS MaHocKy, LTRIM(RTRIM(TenHocKy)) AS TenHocKy
        FROM HOCKY
        ORDER BY NgayBatDau DESC, MaHocKy DESC
      `),
    ]);

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      exams: result.recordset.map(mapExamRow),
      semesters: semesterResult.recordset.map((row) => ({
        code: String(row.MaHocKy ?? "").trim(),
        name: String(row.TenHocKy ?? "").trim(),
      })),
    });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/lichthi:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải lịch thi của sinh viên.",
    });
  }
});

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
async function saveExam(req, res, updateId = null) {
  const maLhp = Number(req.body?.MaLHP ?? req.body?.maLhp);
  const date = String(req.body?.NgayThi ?? req.body?.date ?? "").trim();
  const startTime = String(req.body?.GioBatDau ?? req.body?.startTime ?? "").trim();
  const endTime = String(req.body?.GioKetThuc ?? req.body?.endTime ?? "").trim();
  const timeToMinutes = (value) => {
    const match = value.match(/^(\d{1,2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  };
  const room = String(req.body?.PhongThi ?? req.body?.room ?? "").trim();
  const format = examFormatToDb(req.body?.HinhThucThi ?? req.body?.format);
  const note = String(req.body?.GhiChu ?? req.body?.note ?? "").trim();

  if (!Number.isInteger(maLhp) || maLhp < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(timeToMinutes(startTime)) || !Number.isFinite(timeToMinutes(endTime)) ||
      timeToMinutes(startTime) >= timeToMinutes(endTime) || !room || !format || note.length > 500) {
    return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ lớp học phần, ngày, giờ, phòng và hình thức thi hợp lệ." });
  }

  try {
    const pool = await poolPromise;
    await ensureExamNoteSchema(pool);
    const section = await pool.request()
      .input("MaLHP", sql.Int, maLhp)
      .query(`SELECT MaLHP FROM LOPHOCPHAN WHERE MaLHP = @MaLHP`);
    if (!section.recordset.length) {
      return res.status(404).json({ success: false, message: "Không tìm thấy lớp học phần." });
    }

<<<<<<< HEAD
=======
    const roomResult = await pool.request()
      .input("Room", sql.NVarChar(100), room)
      .query(`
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

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    const request = pool.request()
      .input("MaLHP", sql.Int, maLhp)
      .input("NgayThi", sql.Date, date)
      .input("GioBatDau", sql.Time, startTime)
      .input("GioKetThuc", sql.Time, endTime)
<<<<<<< HEAD
      .input("PhongThi", sql.NVarChar(20), room)
=======
      .input("MaPhong", sql.VarChar(20), maPhong)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      .input("HinhThucThi", sql.NVarChar(30), format)
      .input("GhiChu", sql.NVarChar(500), note || null);

    let examId = updateId;
    if (updateId == null) {
      const inserted = await request.query(`
<<<<<<< HEAD
        INSERT INTO LICHTHI (MaLHP, NgayThi, GioBatDau, GioKetThuc, PhongThi, HinhThucThi, GhiChu)
        OUTPUT INSERTED.MaLichThi
        VALUES (@MaLHP, @NgayThi, @GioBatDau, @GioKetThuc, @PhongThi, @HinhThucThi, @GhiChu)
=======
        INSERT INTO LICHTHI (MaLHP, NgayThi, GioBatDau, GioKetThuc, MaPhong, HinhThucThi, GhiChu)
        OUTPUT INSERTED.MaLichThi
        VALUES (@MaLHP, @NgayThi, @GioBatDau, @GioKetThuc, @MaPhong, @HinhThucThi, @GhiChu)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      `);
      examId = Number(inserted.recordset[0].MaLichThi);
    } else {
      const updated = await request
        .input("MaLichThi", sql.Int, updateId)
        .query(`
          UPDATE LICHTHI
          SET MaLHP = @MaLHP, NgayThi = @NgayThi, GioBatDau = @GioBatDau,
<<<<<<< HEAD
            GioKetThuc = @GioKetThuc, PhongThi = @PhongThi,
=======
            GioKetThuc = @GioKetThuc, MaPhong = @MaPhong,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
            HinhThucThi = @HinhThucThi, GhiChu = @GhiChu
          WHERE MaLichThi = @MaLichThi
        `);
      if (!updated.rowsAffected[0]) {
        return res.status(404).json({ success: false, message: "Không tìm thấy lịch thi." });
      }
    }

    const result = await pool.request()
      .input("MaLichThi", sql.Int, examId)
      .query(`
        SELECT lt.MaLichThi, lt.MaLHP,
          CONVERT(varchar(10), lt.NgayThi, 23) AS NgayThi,
          CONVERT(varchar(5), lt.GioBatDau, 108) AS GioBatDau,
          CONVERT(varchar(5), lt.GioKetThuc, 108) AS GioKetThuc,
<<<<<<< HEAD
          lt.PhongThi, lt.HinhThucThi, lt.GhiChu,
=======
          lt.MaPhong, ph.TenPhong, lt.HinhThucThi, lt.GhiChu,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
          RTRIM(mh.MaMon) AS MaMon, LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          RTRIM(hk.MaHocKy) AS MaHocKy, LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
        FROM LICHTHI lt
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lt.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
<<<<<<< HEAD
=======
        LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lt.MaPhong)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        WHERE lt.MaLichThi = @MaLichThi
      `);
    const savedExam = result.recordset[0];
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "LichThi",
      title: updateId == null ? "Thêm lịch thi" : "Cập nhật lịch thi",
<<<<<<< HEAD
      content: `Đã ${updateId == null ? "tạo" : "cập nhật"} lịch thi môn ${String(savedExam.TenMonHoc).trim()} ngày ${savedExam.NgayThi} (${savedExam.GioBatDau}-${savedExam.GioKetThuc}) tại phòng ${String(savedExam.PhongThi).trim()}.`,
=======
      content: `Đã ${updateId == null ? "tạo" : "cập nhật"} lịch thi môn ${String(savedExam.TenMonHoc).trim()} ngày ${savedExam.NgayThi} (${savedExam.GioBatDau}-${savedExam.GioKetThuc}) tại phòng ${String(savedExam.TenPhong || savedExam.MaPhong).trim()}.`,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    });
    res.status(updateId == null ? 201 : 200).json({ success: true, exam: mapExamRow(savedExam) });
  } catch (error) {
    console.error(`Lỗi ${updateId == null ? "POST" : "PUT"} /api/lichthi:`, error);
    if (error.number === 547) {
      return res.status(400).json({ success: false, message: "Lớp học phần hoặc hình thức thi không hợp lệ." });
    }
    res.status(500).json({ success: false, message: "Không thể lưu lịch thi." });
  }
}

app.post("/api/lichthi", requireAdminSession(), (req, res) => saveExam(req, res));
app.put("/api/lichthi/:id", requireAdminSession(), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Mã lịch thi không hợp lệ." });
  return saveExam(req, res, id);
});

app.delete("/api/lichthi/:id", requireAdminSession(), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Mã lịch thi không hợp lệ." });
  try {
    const pool = await poolPromise;
    const result = await pool.request().input("MaLichThi", sql.Int, id)
      .query(`DELETE FROM LICHTHI WHERE MaLichThi = @MaLichThi`);
    if (!result.rowsAffected[0]) return res.status(404).json({ success: false, message: "Không tìm thấy lịch thi." });
    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      type: "LichThi",
      title: "Xóa lịch thi",
      content: `Đã xóa lịch thi mã ${id}.`,
    });
    res.json({ success: true, message: "Đã xóa lịch thi." });
  } catch (error) {
    console.error("Lỗi DELETE /api/lichthi:", error);
    res.status(500).json({ success: false, message: "Không thể xóa lịch thi." });
  }
});

<<<<<<< HEAD
=======
async function getCurrentFacultyOfficer(executor, maGV) {
  const result = await executor
    .request()
    .input("MaGV", sql.Char(10), maGV)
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

app.get("/api/giangvien/:magv/monhoc-khoa", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const officer = await getCurrentFacultyOfficer(pool, maGV);
    if (!officer) {
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới xem được danh sách môn học của khoa.",
      });
    }

    const result = await pool
      .request()
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          mh.SoTinChi,
          RTRIM(mh.MaKhoa) AS MaKhoa,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
          sections.SoLop,
          sections.SoLopDangHoc,
          teachers.GiangVienPhuTrach
        FROM MONHOC mh
        LEFT JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(mh.MaKhoa)
        OUTER APPLY (
          SELECT
            COUNT(DISTINCT lhp.MaLHP) AS SoLop,
            COUNT(DISTINCT CASE
              WHEN lhp.TrangThai IS NULL
                OR LTRIM(RTRIM(lhp.TrangThai)) IN (N'Đang mở', N'Mở')
              THEN lhp.MaLHP
            END) AS SoLopDangHoc
          FROM LOPHOCPHAN lhp
          WHERE RTRIM(lhp.MaMon) = RTRIM(mh.MaMon)
        ) sections
        OUTER APPLY (
          SELECT STRING_AGG(CAST(assignedTeachers.HoTen AS NVARCHAR(MAX)), N', ')
            AS GiangVienPhuTrach
          FROM (
            SELECT DISTINCT LTRIM(RTRIM(gv.HoTen)) AS HoTen
            FROM LOPHOCPHAN lhp
            INNER JOIN LOPHOCPHAN_GIANGVIEN lg ON lg.MaLHP = lhp.MaLHP
            INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lg.MaGV)
            WHERE RTRIM(lhp.MaMon) = RTRIM(mh.MaMon)
          ) assignedTeachers
        ) teachers
        WHERE RTRIM(mh.MaKhoa) = @MaKhoa
        ORDER BY mh.MaMon;
      `);

    const [semesterResult, facultyTeacherResult] = await Promise.all([
      pool.request().query(`
        SELECT RTRIM(MaHocKy) AS MaHocKy, LTRIM(RTRIM(TenHocKy)) AS TenHocKy
        FROM HOCKY
        ORDER BY NgayBatDau DESC, MaHocKy DESC
      `),
      pool
        .request()
        .input("MaKhoa", sql.Char(10), officer.MaKhoa)
        .query(`
          SELECT RTRIM(MaGV) AS MaGV, LTRIM(RTRIM(HoTen)) AS HoTen
          FROM GIANGVIEN
          WHERE RTRIM(MaKhoa) = @MaKhoa
          ORDER BY HoTen, MaGV
        `),
    ]);

    res.set("Cache-Control", "no-store");
    return res.json({
      courses: result.recordset.map((row) => ({
        MaMon: String(row.MaMon ?? "").trim(),
        TenMonHoc: String(row.TenMonHoc ?? "").trim(),
        SoTinChi: Number(row.SoTinChi ?? 0),
        MaKhoa: String(row.MaKhoa ?? "").trim(),
        TenKhoa: String(row.TenKhoa ?? "").trim(),
        SoLop: Number(row.SoLop ?? 0),
        SoLopDangHoc: Number(row.SoLopDangHoc ?? 0),
        GiangVienPhuTrach: String(row.GiangVienPhuTrach ?? "").trim(),
      })),
      semesters: semesterResult.recordset.map((row) => ({
        MaHocKy: String(row.MaHocKy ?? "").trim(),
        TenHocKy: String(row.TenHocKy ?? "").trim(),
      })),
      teachers: facultyTeacherResult.recordset.map((row) => ({
        MaGV: String(row.MaGV ?? "").trim(),
        HoTen: String(row.HoTen ?? "").trim(),
      })),
    });
  } catch (error) {
    console.error("Lỗi GET /api/giangvien/:magv/monhoc-khoa:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách môn học của khoa.",
    });
  }
});

app.post("/api/giangvien/:magv/monhoc-khoa", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const maMon = String(req.body?.MaMon ?? "").trim().toUpperCase();
  const tenMonHoc = String(req.body?.TenMonHoc ?? "").trim();
  const soTinChi = Number(req.body?.SoTinChi);

  if (
    !maGV ||
    maGV.length > 10 ||
    !maMon ||
    maMon.length > 10 ||
    !tenMonHoc ||
    tenMonHoc.length > 150 ||
    !Number.isInteger(soTinChi) ||
    soTinChi < 1 ||
    soTinChi > 6
  ) {
    return res.status(400).json({
      success: false,
      message: "Mã môn, tên môn và số tín chỉ từ 1 đến 6 là bắt buộc.",
    });
  }

  let transaction;
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    transaction = new sql.Transaction(pool);
    await transaction.begin();
    const officer = await getCurrentFacultyOfficer(transaction, maGV);
    if (!officer) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới được thêm môn học.",
      });
    }

    await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("TenMonHoc", sql.NVarChar(150), tenMonHoc)
      .input("SoTinChi", sql.Int, soTinChi)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        INSERT INTO MONHOC (MaMon, TenMonHoc, SoTinChi, MaKhoa)
        VALUES (@MaMon, @TenMonHoc, @SoTinChi, @MaKhoa)
      `);

    await recordAdminActivity(transaction, {
      type: "HeThong",
      title: "Khoa đã thêm môn học",
      content: `${officer.HoTen} (${maGV}) thuộc khoa ${officer.MaKhoa} đã thêm môn ${maMon} - ${tenMonHoc} (${soTinChi} tín chỉ).`,
    });
    await notifyFacultyTeachers(transaction, {
      title: "Khoa vừa thêm môn học",
      content: `Khoa ${officer.MaKhoa} vừa thêm môn ${maMon} - ${tenMonHoc} (${soTinChi} tín chỉ).`,
      link: "/teacher/faculty-courses",
      senderTeacherId: maGV,
      facultyId: officer.MaKhoa,
    });
    await transaction.commit();
    return res.status(201).json({
      success: true,
      message: `Đã thêm môn "${tenMonHoc}" và gửi thông báo đến giảng viên trong khoa.`,
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("Lỗi POST /api/giangvien/:magv/monhoc-khoa:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ success: false, message: "Mã môn học đã tồn tại." });
    }
    if (error.number === 547) {
      return res.status(400).json({ success: false, message: "Khoa của giảng viên không hợp lệ." });
    }
    return res.status(500).json({
      success: false,
      message: "Không thể thêm môn học hoặc gửi thông báo đến giảng viên trong khoa.",
    });
  }
});

app.put("/api/giangvien/:magv/monhoc-khoa/:mamon", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const maMon = String(req.params.mamon ?? "").trim().toUpperCase();
  const tenMonHoc = String(req.body?.TenMonHoc ?? "").trim();
  const soTinChi = Number(req.body?.SoTinChi);

  if (
    !maGV ||
    maGV.length > 10 ||
    !maMon ||
    maMon.length > 10 ||
    !tenMonHoc ||
    tenMonHoc.length > 150 ||
    !Number.isInteger(soTinChi) ||
    soTinChi < 1 ||
    soTinChi > 6
  ) {
    return res.status(400).json({
      success: false,
      message: "Tên môn và số tín chỉ từ 1 đến 6 là bắt buộc.",
    });
  }

  let transaction;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin();
    const officer = await getCurrentFacultyOfficer(transaction, maGV);
    if (!officer) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới được sửa môn học.",
      });
    }

    const result = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .input("TenMonHoc", sql.NVarChar(150), tenMonHoc)
      .input("SoTinChi", sql.Int, soTinChi)
      .query(`
        UPDATE MONHOC
        SET TenMonHoc = @TenMonHoc, SoTinChi = @SoTinChi
        WHERE RTRIM(MaMon) = @MaMon AND RTRIM(MaKhoa) = @MaKhoa
      `);
    if (!result.rowsAffected[0]) {
      throw Object.assign(new Error("Không tìm thấy môn học thuộc khoa của bạn."), { statusCode: 404 });
    }

    await recordAdminActivity(transaction, {
      type: "HeThong",
      title: "Khoa đã cập nhật môn học",
      content: `${officer.HoTen} (${maGV}) thuộc khoa ${officer.MaKhoa} đã cập nhật môn ${maMon} - ${tenMonHoc} (${soTinChi} tín chỉ).`,
    });
    await transaction.commit();
    return res.json({
      success: true,
      message: `Đã cập nhật môn "${tenMonHoc}" và gửi thông báo đến Admin.`,
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("Lỗi PUT /api/giangvien/:magv/monhoc-khoa/:mamon:", error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật môn học hoặc gửi thông báo đến Admin.",
    });
  }
});

app.delete("/api/giangvien/:magv/monhoc-khoa/:mamon", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const maMon = String(req.params.mamon ?? "").trim().toUpperCase();
  if (!maGV || maGV.length > 10 || !maMon || maMon.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên hoặc mã môn học không hợp lệ.",
    });
  }

  let transaction;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin();
    const officer = await getCurrentFacultyOfficer(transaction, maGV);
    if (!officer) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới được xóa môn học.",
      });
    }

    const course = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT TOP 1 LTRIM(RTRIM(TenMonHoc)) AS TenMonHoc
        FROM MONHOC WITH (UPDLOCK, HOLDLOCK)
        WHERE RTRIM(MaMon) = @MaMon AND RTRIM(MaKhoa) = @MaKhoa
      `);
    if (!course.recordset.length) {
      throw Object.assign(new Error("Không tìm thấy môn học thuộc khoa của bạn."), { statusCode: 404 });
    }

    const sections = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .query(`
        SELECT COUNT(*) AS Total
        FROM LOPHOCPHAN
        WHERE RTRIM(MaMon) = @MaMon
      `);
    if (Number(sections.recordset[0]?.Total ?? 0) > 0) {
      throw Object.assign(
        new Error("Không thể xóa môn học đã có lớp học phần."),
        { statusCode: 409 },
      );
    }

    await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        DELETE FROM MONHOC
        WHERE RTRIM(MaMon) = @MaMon AND RTRIM(MaKhoa) = @MaKhoa
      `);

    await recordAdminActivity(transaction, {
      type: "HeThong",
      title: "Khoa đã xóa môn học",
      content: `${officer.HoTen} (${maGV}) thuộc khoa ${officer.MaKhoa} đã xóa môn ${maMon} - ${course.recordset[0].TenMonHoc}.`,
    });
    await transaction.commit();
    return res.json({
      success: true,
      message: `Đã xóa môn "${course.recordset[0].TenMonHoc}" và gửi thông báo đến Admin.`,
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("Lỗi DELETE /api/giangvien/:magv/monhoc-khoa/:mamon:", error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    if (error.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa môn học vì đang có dữ liệu liên quan.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Không thể xóa môn học hoặc gửi thông báo đến Admin.",
    });
  }
});

app.post("/api/giangvien/:magv/lophocphan-khoa", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const maMon = String(req.body?.MaMon ?? "").trim().toUpperCase();
  const maHocKy = String(req.body?.MaHocKy ?? "").trim();
  const soSVToiDa = Number(req.body?.SoSVToiDa ?? 60);
  const phongHoc = String(req.body?.PhongHoc ?? "").trim();
  const ghiChu = String(req.body?.GhiChu ?? "").trim();
  const maGVs = Array.isArray(req.body?.MaGVs)
    ? [...new Set(req.body.MaGVs.map((value) => String(value).trim()).filter(Boolean))]
    : [];

  if (
    !maGV ||
    maGV.length > 10 ||
    !maMon ||
    maMon.length > 10 ||
    !maHocKy ||
    maHocKy.length > 10 ||
    !Number.isInteger(soSVToiDa) ||
    soSVToiDa < 10 ||
    soSVToiDa > 300 ||
    phongHoc.length > 20 ||
    ghiChu.length > 500 ||
    maGVs.length === 0 ||
    maGVs.some((id) => id.length > 10)
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin lớp học phần không hợp lệ; cần chọn ít nhất một giảng viên.",
    });
  }

  let transaction;
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    transaction = new sql.Transaction(pool);
    await transaction.begin();
    const officer = await getCurrentFacultyOfficer(transaction, maGV);
    if (!officer) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới được mở lớp học phần.",
      });
    }

    const courseResult = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT TOP 1 LTRIM(RTRIM(TenMonHoc)) AS TenMonHoc
        FROM MONHOC
        WHERE RTRIM(MaMon) = @MaMon AND RTRIM(MaKhoa) = @MaKhoa
      `);
    if (!courseResult.recordset.length) {
      throw Object.assign(new Error("Môn học không thuộc khoa của bạn."), { statusCode: 400 });
    }

    const semesterResult = await new sql.Request(transaction)
      .input("MaHocKy", sql.Char(10), maHocKy)
      .query("SELECT TOP 1 MaHocKy FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy");
    if (!semesterResult.recordset.length) {
      throw Object.assign(new Error("Học kỳ không tồn tại."), { statusCode: 400 });
    }

    const teacherResult = await new sql.Request(transaction)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT RTRIM(MaGV) AS MaGV
        FROM GIANGVIEN
        WHERE RTRIM(MaKhoa) = @MaKhoa
      `);
    const facultyTeacherIds = new Set(
      teacherResult.recordset.map((row) => String(row.MaGV).trim()),
    );
    if (maGVs.some((id) => !facultyTeacherIds.has(id))) {
      throw Object.assign(new Error("Giảng viên được chọn không thuộc khoa."), { statusCode: 400 });
    }

    if (phongHoc) {
      const roomResult = await new sql.Request(transaction)
        .input("MaPhong", sql.VarChar(20), phongHoc)
        .query(`
          SELECT TOP 1 MaPhong
          FROM PHONGHOC WITH (UPDLOCK, HOLDLOCK)
          WHERE RTRIM(MaPhong) = @MaPhong
            AND LTRIM(RTRIM(TrangThai)) = N'Hoạt động'
        `);
      if (!roomResult.recordset.length) {
        throw Object.assign(
          new Error("Phòng học không tồn tại hoặc hiện không hoạt động."),
          { statusCode: 400 },
        );
      }
    }

    const inserted = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaHocKy", sql.Char(10), maHocKy)
      .input("SoSVToiDa", sql.Int, soSVToiDa)
      .input("PhongHoc", sql.NVarChar(20), phongHoc || null)
      .input("GhiChu", sql.NVarChar(500), ghiChu || null)
      .query(`
        INSERT INTO LOPHOCPHAN
          (MaMon, MaHocKy, SoSVToiDa, PhongHoc, GhiChu, TrangThai)
        OUTPUT INSERTED.MaLHP AS MaLHP
        VALUES (@MaMon, @MaHocKy, @SoSVToiDa, @PhongHoc, @GhiChu, N'Đang mở')
      `);
    const maLHP = Number(inserted.recordset[0]?.MaLHP);

    for (const assignedTeacherId of maGVs) {
      await new sql.Request(transaction)
        .input("MaLHP", sql.Int, maLHP)
        .input("MaGV", sql.Char(10), assignedTeacherId)
        .query(`
          INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV)
          VALUES (@MaLHP, @MaGV)
        `);
    }

    await recordAdminActivity(transaction, {
      type: "HeThong",
      title: "Khoa đã mở lớp học phần",
      content: `${officer.HoTen} (${maGV}) thuộc khoa ${officer.MaKhoa} đã mở lớp ${maLHP} cho môn ${maMon} - ${courseResult.recordset[0].TenMonHoc}, học kỳ ${maHocKy}, sĩ số tối đa ${soSVToiDa}, phòng ${phongHoc || "chưa phân công"}.`,
    });
    await notifyFacultyTeachers(transaction, {
      title: "Khoa vừa mở lớp học phần",
      content: `Khoa ${officer.MaKhoa} vừa mở lớp học phần ${maLHP} môn ${maMon} - ${courseResult.recordset[0].TenMonHoc}, học kỳ ${maHocKy}.`,
      link: `/teacher/classes?section=${maLHP}&tab=grades`,
      senderTeacherId: maGV,
      facultyId: officer.MaKhoa,
    });
    await transaction.commit();
    return res.status(201).json({
      success: true,
      MaLHP: maLHP,
      message: `Đã mở lớp học phần ${maLHP} và gửi thông báo đến giảng viên trong khoa.`,
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("Lỗi POST /api/giangvien/:magv/lophocphan-khoa:", error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Môn học, học kỳ hoặc giảng viên được chọn không hợp lệ.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Không thể mở lớp học phần hoặc gửi thông báo đến giảng viên trong khoa.",
    });
  }
});

app.put("/api/giangvien/:magv/lophocphan-khoa/:malhp", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const maLHP = Number(req.params.malhp);
  const maMon = String(req.body?.MaMon ?? "").trim().toUpperCase();
  const maHocKy = String(req.body?.MaHocKy ?? "").trim();
  const soSVToiDa = Number(req.body?.SoSVToiDa);
  const phongHoc = String(req.body?.PhongHoc ?? "").trim();
  const ghiChu = String(req.body?.GhiChu ?? "").trim();
  const status = req.body?.TrangThai;
  const maGVs = Array.isArray(req.body?.MaGVs)
    ? [...new Set(req.body.MaGVs.map((value) => String(value).trim()).filter(Boolean))]
    : [];

  if (
    !maGV ||
    maGV.length > 10 ||
    !Number.isInteger(maLHP) ||
    maLHP < 1 ||
    !maMon ||
    maMon.length > 10 ||
    !maHocKy ||
    maHocKy.length > 10 ||
    !Number.isInteger(soSVToiDa) ||
    soSVToiDa < 10 ||
    soSVToiDa > 300 ||
    phongHoc.length > 20 ||
    ghiChu.length > 500 ||
    !["open", "closed", "completed"].includes(status) ||
    maGVs.length === 0 ||
    maGVs.some((id) => id.length > 10)
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin lớp học phần không hợp lệ; cần chọn ít nhất một giảng viên.",
    });
  }

  let transaction;
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    transaction = new sql.Transaction(pool);
    await transaction.begin();

    const officer = await getCurrentFacultyOfficer(transaction, maGV);
    if (!officer) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới được sửa lớp học phần.",
      });
    }

    const section = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT TOP 1
          lhp.MaLHP,
          (SELECT COUNT(*) FROM DANGKYHOC dk WHERE dk.MaLHP = lhp.MaLHP) AS DaDangKy
        FROM LOPHOCPHAN lhp WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE lhp.MaLHP = @MaLHP
          AND RTRIM(mh.MaKhoa) = @MaKhoa
      `);
    if (!section.recordset.length) {
      throw Object.assign(
        new Error("Không tìm thấy lớp học phần thuộc khoa của bạn."),
        { statusCode: 404 },
      );
    }
    if (soSVToiDa < Number(section.recordset[0].DaDangKy ?? 0)) {
      throw Object.assign(
        new Error("Sĩ số tối đa không được nhỏ hơn số sinh viên đã đăng ký."),
        { statusCode: 409 },
      );
    }

    const courseResult = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT TOP 1 LTRIM(RTRIM(TenMonHoc)) AS TenMonHoc
        FROM MONHOC
        WHERE RTRIM(MaMon) = @MaMon AND RTRIM(MaKhoa) = @MaKhoa
      `);
    if (!courseResult.recordset.length) {
      throw Object.assign(new Error("Môn học không thuộc khoa của bạn."), {
        statusCode: 400,
      });
    }

    const semesterResult = await new sql.Request(transaction)
      .input("MaHocKy", sql.Char(10), maHocKy)
      .query("SELECT TOP 1 MaHocKy FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy");
    if (!semesterResult.recordset.length) {
      throw Object.assign(new Error("Học kỳ không tồn tại."), { statusCode: 400 });
    }

    const teacherResult = await new sql.Request(transaction)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT RTRIM(MaGV) AS MaGV
        FROM GIANGVIEN
        WHERE RTRIM(MaKhoa) = @MaKhoa
      `);
    const facultyTeacherIds = new Set(
      teacherResult.recordset.map((row) => String(row.MaGV).trim()),
    );
    if (maGVs.some((id) => !facultyTeacherIds.has(id))) {
      throw Object.assign(new Error("Giảng viên được chọn không thuộc khoa."), {
        statusCode: 400,
      });
    }

    if (phongHoc) {
      const roomResult = await new sql.Request(transaction)
        .input("MaPhong", sql.VarChar(20), phongHoc)
        .query(`
          SELECT TOP 1 MaPhong
          FROM PHONGHOC
          WHERE RTRIM(MaPhong) = @MaPhong
            AND LTRIM(RTRIM(TrangThai)) = N'Hoạt động'
        `);
      if (!roomResult.recordset.length) {
        throw Object.assign(
          new Error("Phòng học không tồn tại hoặc hiện không hoạt động."),
          { statusCode: 400 },
        );
      }
    }

    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaHocKy", sql.Char(10), maHocKy)
      .input("SoSVToiDa", sql.Int, soSVToiDa)
      .input("PhongHoc", sql.NVarChar(20), phongHoc || null)
      .input("GhiChu", sql.NVarChar(500), ghiChu || null)
      .input("TrangThai", sql.NVarChar(20), sectionStatusToDb(status))
      .query(`
        UPDATE LOPHOCPHAN
        SET MaMon = @MaMon,
            MaHocKy = @MaHocKy,
            SoSVToiDa = @SoSVToiDa,
            PhongHoc = @PhongHoc,
            GhiChu = @GhiChu,
            TrangThai = @TrangThai
        WHERE MaLHP = @MaLHP
      `);

    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .query("DELETE FROM LOPHOCPHAN_GIANGVIEN WHERE MaLHP = @MaLHP");
    for (const assignedTeacherId of maGVs) {
      await new sql.Request(transaction)
        .input("MaLHP", sql.Int, maLHP)
        .input("MaGV", sql.Char(10), assignedTeacherId)
        .query(`
          INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV)
          VALUES (@MaLHP, @MaGV)
        `);
    }

    await recordAdminActivity(transaction, {
      type: "HeThong",
      title: "Khoa đã cập nhật lớp học phần",
      content: `${officer.HoTen} (${maGV}) thuộc khoa ${officer.MaKhoa} đã cập nhật lớp ${maLHP}: môn ${maMon} - ${courseResult.recordset[0].TenMonHoc}, học kỳ ${maHocKy}, trạng thái ${status}, sĩ số tối đa ${soSVToiDa}, phòng ${phongHoc || "chưa phân công"}.`,
    });
    await transaction.commit();
    return res.json({
      success: true,
      message: `Đã cập nhật lớp học phần ${maLHP} và gửi thông báo đến Admin.`,
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("Lỗi PUT /api/giangvien/:magv/lophocphan-khoa/:malhp:", error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Môn học, học kỳ, phòng hoặc giảng viên được chọn không hợp lệ.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật lớp học phần hoặc gửi thông báo đến Admin.",
    });
  }
});

app.delete("/api/giangvien/:magv/lophocphan-khoa/:malhp", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const maLHP = Number(req.params.malhp);
  if (!maGV || maGV.length > 10 || !Number.isInteger(maLHP) || maLHP < 1) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên hoặc mã lớp học phần không hợp lệ.",
    });
  }

  let transaction;
  try {
    const pool = await poolPromise;
    transaction = new sql.Transaction(pool);
    await transaction.begin();
    const officer = await getCurrentFacultyOfficer(transaction, maGV);
    if (!officer) {
      await transaction.rollback();
      return res.status(403).json({
        success: false,
        message: "Chỉ trưởng/phó khoa đang đương nhiệm mới được xóa lớp học phần.",
      });
    }

    const section = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .input("MaKhoa", sql.Char(10), officer.MaKhoa)
      .query(`
        SELECT TOP 1
          RTRIM(lhp.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          (SELECT COUNT(*) FROM DANGKYHOC dk WHERE dk.MaLHP = lhp.MaLHP) AS DaDangKy
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE lhp.MaLHP = @MaLHP AND RTRIM(mh.MaKhoa) = @MaKhoa
      `);
    if (!section.recordset.length) {
      throw Object.assign(
        new Error("Không tìm thấy lớp học phần thuộc khoa của bạn."),
        { statusCode: 404 },
      );
    }
    if (Number(section.recordset[0].DaDangKy ?? 0) > 0) {
      throw Object.assign(
        new Error("Không thể xóa lớp học phần đã có sinh viên đăng ký."),
        { statusCode: 409 },
      );
    }

    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .query("DELETE FROM LOPHOCPHAN_GIANGVIEN WHERE MaLHP = @MaLHP");
    const deleted = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .query("DELETE FROM LOPHOCPHAN WHERE MaLHP = @MaLHP");
    if (!deleted.rowsAffected[0]) {
      throw Object.assign(new Error("Không tìm thấy lớp học phần."), {
        statusCode: 404,
      });
    }

    await recordAdminActivity(transaction, {
      type: "HeThong",
      title: "Khoa đã xóa lớp học phần",
      content: `${officer.HoTen} (${maGV}) thuộc khoa ${officer.MaKhoa} đã xóa lớp ${maLHP} của môn ${section.recordset[0].MaMon} - ${section.recordset[0].TenMonHoc}.`,
    });
    await transaction.commit();
    return res.json({
      success: true,
      message: `Đã xóa lớp học phần ${maLHP} và gửi thông báo đến Admin.`,
    });
  } catch (error) {
    if (transaction) {
      try { await transaction.rollback(); } catch {}
    }
    console.error("Lỗi DELETE /api/giangvien/:magv/lophocphan-khoa/:malhp:", error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    if (error.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa lớp học phần vì đang có dữ liệu liên quan.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Không thể xóa lớp học phần hoặc gửi thông báo đến Admin.",
    });
  }
});

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
// 1) Lấy danh sách môn học kèm tên khoa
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
    const code = String(req.body?.MaMon ?? "").trim().toUpperCase();
    const name = String(req.body?.TenMonHoc ?? "").trim();
    const credits = Number(req.body?.SoTinChi ?? 3);
    const facultyNameOrCode = String(req.body?.MaKhoa ?? "").trim();

    if (!code || !name || !Number.isInteger(credits) || credits < 1 || credits > 6) {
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
        .input("Faculty", sql.NVarChar(100), facultyNameOrCode)
        .query(`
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
      .input("MaKhoa", sql.Char(10), facultyCode)
      .query(`
        INSERT INTO MONHOC (MaMon, TenMonHoc, SoTinChi, MaKhoa)
        VALUES (@MaMon, @TenMonHoc, @SoTinChi, @MaKhoa)
      `);

    res.status(201).json({ success: true, message: `Đã thêm môn học "${name}" thành công.` });
  } catch (error) {
    console.error("Lỗi POST /api/monhoc:", error);
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ success: false, message: "Mã môn học đã tồn tại." });
    }
    if (error.number === 547) {
      return res.status(400).json({ success: false, message: "Khoa được chọn không hợp lệ." });
    }
    res.status(500).json({ success: false, message: "Không thể thêm môn học." });
  }
});

app.put("/api/monhoc/:mamon", async (req, res) => {
  try {
    const code = String(req.params.mamon ?? "").trim().toUpperCase();
    const name = String(req.body?.TenMonHoc ?? "").trim();
    const credits = Number(req.body?.SoTinChi ?? 3);
    const facultyNameOrCode = String(req.body?.MaKhoa ?? "").trim();

    if (!code || !name || !Number.isInteger(credits) || credits < 1 || credits > 6) {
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
        .input("Faculty", sql.NVarChar(100), facultyNameOrCode)
        .query(`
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
      .input("MaKhoa", sql.Char(10), facultyCode)
      .query(`
        UPDATE MONHOC
        SET TenMonHoc = @TenMonHoc,
            SoTinChi = @SoTinChi,
            MaKhoa = @MaKhoa
        WHERE RTRIM(MaMon) = @MaMon
      `);

    if (!result.rowsAffected[0]) {
      return res.status(404).json({ success: false, message: "Không tìm thấy môn học." });
    }
    res.json({ success: true, message: `Đã cập nhật môn học "${name}" thành công.` });
  } catch (error) {
    console.error("Lỗi PUT /api/monhoc/:mamon:", error);
    if (error.number === 547) {
      return res.status(400).json({ success: false, message: "Khoa được chọn không hợp lệ." });
    }
    res.status(500).json({ success: false, message: "Không thể cập nhật môn học." });
  }
});

app.delete("/api/monhoc/:mamon", async (req, res) => {
  try {
    const code = String(req.params.mamon ?? "").trim().toUpperCase();
    if (!code || code.length > 10) {
      return res.status(400).json({ success: false, message: "Mã môn học không hợp lệ." });
    }

    const pool = await poolPromise;
    const sectionCount = await pool
      .request()
      .input("MaMon", sql.Char(10), code)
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
      return res.status(404).json({ success: false, message: "Không tìm thấy môn học." });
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
<<<<<<< HEAD
  if (status === "closed" || status === "completed") return "Đã kết thúc";
=======
  if (status === "closed") return "Đã đóng";
  if (status === "completed") return "Đã kết thúc";
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  return "Đang mở";
};

const sectionStatusFromDb = (status) => {
<<<<<<< HEAD
  return String(status || "").trim() === "Đã kết thúc" ? "completed" : "open";
};

app.get("/api/lophocphan", async (req, res) => {
  try {
    const pool = await poolPromise;
=======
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
      .query(`
        IF COL_LENGTH(N'dbo.LOPHOCPHAN', N'PhongHoc') IS NULL
        BEGIN
          ALTER TABLE dbo.LOPHOCPHAN ADD PhongHoc NVARCHAR(20) NULL;
        END
      `)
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
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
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
<<<<<<< HEAD
        STRING_AGG(RTRIM(gv.MaGV), ',') AS MaGVs,
        STRING_AGG(LTRIM(RTRIM(gv.HoTen)), N' | ') AS TenGVs
=======
        assignments.MaGVs,
        assignments.TenGVs
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      FROM LOPHOCPHAN lhp
      INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
      LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
      LEFT JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
<<<<<<< HEAD
      LEFT JOIN LOPHOCPHAN_GIANGVIEN pc ON pc.MaLHP = lhp.MaLHP
      LEFT JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(pc.MaGV)
      GROUP BY lhp.MaLHP, lhp.MaMon, mh.TenMonHoc, lhp.MaHocKy,
        hk.TenHocKy, lhp.SoSVToiDa, lhp.PhongHoc, lhp.TrangThai
=======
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
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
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
    res.status(500).json({ success: false, message: "Không thể tải lớp học phần." });
  }
});

<<<<<<< HEAD
app.post("/api/lophocphan", async (req, res) => {
  const transaction = new sql.Transaction(await poolPromise);
  try {
=======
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
      (scope === "section" &&
        (!Number.isInteger(sectionId) || sectionId < 1))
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
        const facultyExists = await new sql.Request(transaction)
          .input("TenKhoa", sql.NVarChar(100), faculty)
          .query(`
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
        .input("TenKhoa", sql.NVarChar(100), scope === "faculty" ? faculty : null)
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
          console.error("Lỗi rollback đóng lớp học phần hàng loạt:", rollbackError);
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
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    const maMon = String(req.body?.MaMon ?? "").trim().toUpperCase();
    const maHocKy = String(req.body?.MaHocKy ?? "").trim();
    const maxStudents = Number(req.body?.SoSVToiDa ?? 60);
    const room = String(req.body?.PhongHoc ?? "").trim();
    const note = String(req.body?.GhiChu ?? "").trim();
    const teacherIds = Array.isArray(req.body?.MaGVs)
      ? req.body.MaGVs.map((id) => String(id).trim()).filter(Boolean)
      : [];

    if (!maMon || !maHocKy || !Number.isInteger(maxStudents) || maxStudents < 1 || note.length > 500) {
      return res.status(400).json({ success: false, message: "Môn học, học kỳ, sĩ số tối đa hợp lệ và ghi chú tối đa 500 ký tự là bắt buộc." });
    }
<<<<<<< HEAD
    const pool = await poolPromise;
=======
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    await transaction.begin();
    const request = new sql.Request(transaction);
    const course = await request.input("MaMon", sql.Char(10), maMon).query(
      `SELECT TOP 1 MaMon FROM MONHOC WHERE RTRIM(MaMon) = @MaMon`,
    );
    if (!course.recordset.length) throw Object.assign(new Error("Môn học không tồn tại."), { statusCode: 400 });

    const semester = await new sql.Request(transaction)
      .input("MaHocKy", sql.NVarChar(100), maHocKy)
      .query(`SELECT TOP 1 MaHocKy FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy OR LTRIM(RTRIM(TenHocKy)) = @MaHocKy`);
    if (!semester.recordset.length) throw Object.assign(new Error("Học kỳ không tồn tại."), { statusCode: 400 });
    const dbMaHocKy = String(semester.recordset[0].MaHocKy).trim();

    const insert = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaHocKy", sql.Char(10), dbMaHocKy)
      .input("SoSVToiDa", sql.Int, maxStudents)
      .input("PhongHoc", sql.NVarChar(20), room || null)
      .input("GhiChu", sql.NVarChar(500), note || null)
      .input("TrangThai", sql.NVarChar(20), "Đang mở")
      .query(`
        INSERT INTO LOPHOCPHAN (MaMon, MaHocKy, SoSVToiDa, PhongHoc, GhiChu, TrangThai)
        OUTPUT INSERTED.MaLHP
        VALUES (@MaMon, @MaHocKy, @SoSVToiDa, @PhongHoc, @GhiChu, @TrangThai)
      `);
    const maLhp = Number(insert.recordset[0].MaLHP);

    for (const maGv of teacherIds) {
      await new sql.Request(transaction)
        .input("MaLHP", sql.Int, maLhp)
        .input("MaGV", sql.Char(10), maGv)
        .query(`INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV) VALUES (@MaLHP, @MaGV)`);
    }
    await transaction.commit();
    res.status(201).json({ success: true, MaLHP: maLhp, message: "Mở lớp học phần thành công." });
  } catch (error) {
    try { await transaction.rollback(); } catch {}
    console.error("Lỗi POST /api/lophocphan:", error);
    if (error.statusCode === 400 || error.number === 547) {
      return res.status(400).json({ success: false, message: error.message || "Dữ liệu lớp học phần không hợp lệ." });
    }
    res.status(500).json({ success: false, message: "Không thể mở lớp học phần." });
  }
});

app.put("/api/lophocphan/:malhp", async (req, res) => {
<<<<<<< HEAD
  const transaction = new sql.Transaction(await poolPromise);
  try {
=======
  let transaction;
  try {
    const pool = await poolPromise;
    await ensureSectionRoomColumn(pool);
    transaction = new sql.Transaction(pool);
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    const maLhp = Number(req.params.malhp);
    const maMon = String(req.body?.MaMon ?? "").trim().toUpperCase();
    const maHocKy = String(req.body?.MaHocKy ?? "").trim();
    const maxStudents = Number(req.body?.SoSVToiDa ?? 60);
    const room = String(req.body?.PhongHoc ?? "").trim();
    const note = String(req.body?.GhiChu ?? "").trim();
<<<<<<< HEAD
=======
    const requestedStatus = req.body?.TrangThai;
    const status =
      requestedStatus === undefined
        ? null
        : ["open", "closed", "completed"].includes(requestedStatus)
          ? sectionStatusToDb(requestedStatus)
          : undefined;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    const teacherIds = Array.isArray(req.body?.MaGVs)
      ? req.body.MaGVs.map((id) => String(id).trim()).filter(Boolean)
      : [];

<<<<<<< HEAD
    if (!Number.isInteger(maLhp) || maLhp < 1 || !maMon || !maHocKy || !Number.isInteger(maxStudents) || maxStudents < 1 || note.length > 500) {
      return res.status(400).json({ success: false, message: "Dữ liệu lớp học phần không hợp lệ hoặc ghi chú vượt quá 500 ký tự." });
    }

    const pool = await poolPromise;
=======
    if (!Number.isInteger(maLhp) || maLhp < 1 || !maMon || !maHocKy || !Number.isInteger(maxStudents) || maxStudents < 1 || note.length > 500 || status === undefined) {
      return res.status(400).json({ success: false, message: "Dữ liệu lớp học phần không hợp lệ hoặc ghi chú vượt quá 500 ký tự." });
    }

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    await transaction.begin();
    const current = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLhp)
      .query(`
        SELECT SoSVToiDa,
          (SELECT COUNT(*) FROM DANGKYHOC WHERE MaLHP = @MaLHP) AS DaDangKy
        FROM LOPHOCPHAN WHERE MaLHP = @MaLHP
      `);
    if (!current.recordset.length) throw Object.assign(new Error("Không tìm thấy lớp học phần."), { statusCode: 404 });
    if (maxStudents < Number(current.recordset[0].DaDangKy || 0)) {
      throw Object.assign(new Error("Sĩ số tối đa không được nhỏ hơn số sinh viên đã đăng ký."), { statusCode: 409 });
    }

    const course = await new sql.Request(transaction)
      .input("MaMon", sql.Char(10), maMon)
      .query(`SELECT TOP 1 MaMon FROM MONHOC WHERE RTRIM(MaMon) = @MaMon`);
    if (!course.recordset.length) throw Object.assign(new Error("Môn học không tồn tại."), { statusCode: 400 });
    const semester = await new sql.Request(transaction)
      .input("MaHocKy", sql.NVarChar(100), maHocKy)
      .query(`SELECT TOP 1 MaHocKy FROM HOCKY WHERE RTRIM(MaHocKy) = @MaHocKy OR LTRIM(RTRIM(TenHocKy)) = @MaHocKy`);
    if (!semester.recordset.length) throw Object.assign(new Error("Học kỳ không tồn tại."), { statusCode: 400 });
    const dbMaHocKy = String(semester.recordset[0].MaHocKy).trim();

    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLhp)
      .input("MaMon", sql.Char(10), maMon)
      .input("MaHocKy", sql.Char(10), dbMaHocKy)
      .input("SoSVToiDa", sql.Int, maxStudents)
      .input("PhongHoc", sql.NVarChar(20), room || null)
      .input("GhiChu", sql.NVarChar(500), note || null)
<<<<<<< HEAD
=======
      .input("TrangThai", sql.NVarChar(20), status)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      .query(`
        UPDATE LOPHOCPHAN
        SET MaMon = @MaMon, MaHocKy = @MaHocKy,
        SoSVToiDa = @SoSVToiDa, PhongHoc = @PhongHoc,
<<<<<<< HEAD
        GhiChu = @GhiChu
=======
        GhiChu = @GhiChu, TrangThai = COALESCE(@TrangThai, TrangThai)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        WHERE MaLHP = @MaLHP
      `);
    await new sql.Request(transaction).input("MaLHP", sql.Int, maLhp).query(`DELETE FROM LOPHOCPHAN_GIANGVIEN WHERE MaLHP = @MaLHP`);
    for (const maGv of teacherIds) {
      await new sql.Request(transaction)
        .input("MaLHP", sql.Int, maLhp)
        .input("MaGV", sql.Char(10), maGv)
        .query(`INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV) VALUES (@MaLHP, @MaGV)`);
    }
    await transaction.commit();
    res.json({ success: true, message: "Cập nhật lớp học phần thành công." });
  } catch (error) {
    try { await transaction.rollback(); } catch {}
    console.error("Lỗi PUT /api/lophocphan:", error);
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    if (error.number === 547) return res.status(400).json({ success: false, message: "Giảng viên được chọn không hợp lệ." });
    res.status(500).json({ success: false, message: "Không thể cập nhật lớp học phần." });
  }
});

app.delete("/api/lophocphan/:malhp", async (req, res) => {
  try {
    const maLhp = Number(req.params.malhp);
    if (!Number.isInteger(maLhp) || maLhp < 1) return res.status(400).json({ success: false, message: "Mã lớp học phần không hợp lệ." });
    const pool = await poolPromise;
    const registrations = await pool.request().input("MaLHP", sql.Int, maLhp).query(`SELECT COUNT(*) AS Total FROM DANGKYHOC WHERE MaLHP = @MaLHP`);
    if (Number(registrations.recordset[0]?.Total || 0) > 0) return res.status(409).json({ success: false, message: "Không thể xóa lớp học phần đã có sinh viên đăng ký." });
    const result = await pool.request().input("MaLHP", sql.Int, maLhp).query(`DELETE FROM LOPHOCPHAN WHERE MaLHP = @MaLHP`);
    if (!result.rowsAffected[0]) return res.status(404).json({ success: false, message: "Không tìm thấy lớp học phần." });
    res.json({ success: true, message: "Xóa lớp học phần thành công." });
  } catch (error) {
    console.error("Lỗi DELETE /api/lophocphan:", error);
    res.status(500).json({ success: false, message: "Không thể xóa lớp học phần." });
  }
});

// 2) Lấy danh sách phân công giảng dạy
app.get("/api/phancong", async (req, res) => {
  try {
    const pool = await poolPromise;
    const maGV = String(req.query.MaGV ?? "").trim();
    const request = pool.request();
    if (maGV) {
      request.input("MaGV", sql.Char(10), maGV);
    }

    const result = await request.query(`
      SELECT
        lg.MaLHP,
        RTRIM(lg.MaGV) AS MaGV,
        RTRIM(lg.VaiTro) AS VaiTro,
        RTRIM(lp.MaMon) AS MaMon,
        LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
        mh.SoTinChi,
        LTRIM(RTRIM(gv.HoTen)) AS HoTen,
        RTRIM(gv.MaKhoa) AS MaKhoa,
        LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
        RTRIM(lp.MaHocKy) AS MaHocKy,
        LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
        LTRIM(RTRIM(lp.TrangThai)) AS TrangThai
      FROM LOPHOCPHAN_GIANGVIEN lg
      INNER JOIN LOPHOCPHAN lp ON lg.MaLHP = lp.MaLHP
      INNER JOIN MONHOC mh ON RTRIM(lp.MaMon) = RTRIM(mh.MaMon)
      INNER JOIN GIANGVIEN gv ON RTRIM(lg.MaGV) = RTRIM(gv.MaGV)
      LEFT JOIN KHOA k ON RTRIM(gv.MaKhoa) = RTRIM(k.MaKhoa)
      LEFT JOIN HOCKY hk ON RTRIM(lp.MaHocKy) = RTRIM(hk.MaHocKy)
      ${maGV ? "WHERE RTRIM(lg.MaGV) = @MaGV" : ""}
      ORDER BY gv.HoTen ASC, mh.TenMonHoc ASC;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Lỗi lấy danh sách phân công giảng dạy:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi cơ sở dữ liệu khi lấy danh sách phân công.",
    });
  }
});

// Danh sách sinh viên đã đăng ký lớp học phần được phân công cho giảng viên.
app.get("/api/lophocphan/:malhp/sinhvien", async (req, res) => {
  try {
    const maLHP = Number(req.params.malhp);
    const maGV = String(req.query.MaGV ?? "").trim();
    if (!Number.isInteger(maLHP) || maLHP <= 0 || !maGV) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp học phần và mã giảng viên hợp lệ là bắt buộc.",
      });
    }

    const pool = await poolPromise;
    const assignment = await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT TOP 1 MaLHP
        FROM LOPHOCPHAN_GIANGVIEN
        WHERE MaLHP = @MaLHP AND RTRIM(MaGV) = @MaGV
      `);
    if (!assignment.recordset.length) {
      return res.status(403).json({
        success: false,
        message: "Giảng viên không được phân công lớp học phần này.",
      });
    }

    const result = await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .query(`
        SELECT
          dk.MaDK,
          RTRIM(sv.MSSV) AS MSSV,
          LTRIM(RTRIM(sv.HoTen)) AS HoTen,
          LTRIM(RTRIM(sv.Email)) AS Email,
          CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
          sv.NamHoc,
          LTRIM(RTRIM(sv.TrangThai)) AS TrangThaiSinhVien,
          COALESCE(NULLIF(LTRIM(RTRIM(l.TenLop)), N''), RTRIM(sv.MaLop)) AS TenLop,
          ISNULL((
            SELECT MAX(cb.MucDo)
            FROM CANHBAOHOCTV cb
            WHERE RTRIM(cb.MSSV) = RTRIM(sv.MSSV)
          ), 0) AS MucDoCanhBao,
          d.DiemGiuaKy,
          d.DiemCuoiKy,
          d.DiemTongKet,
          d.DiemChuyenCan,
          dk.NgayDangKy
        FROM DANGKYHOC dk
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        LEFT JOIN DIEM d ON d.MaDK = dk.MaDK
        LEFT JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
        WHERE dk.MaLHP = @MaLHP
        ORDER BY sv.HoTen ASC, sv.MSSV ASC
      `);

    res.json(result.recordset);
  } catch (error) {
    console.error("Lỗi GET /api/lophocphan/:malhp/sinhvien:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải danh sách sinh viên đã đăng ký lớp học phần.",
    });
  }
});

app.get("/api/lophocphan/:malhp/diemdanh", async (req, res) => {
  try {
    const maLHP = Number(req.params.malhp);
    const maGV = String(req.query.MaGV ?? "").trim();
    if (!Number.isInteger(maLHP) || maLHP <= 0 || !maGV) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp học phần và mã giảng viên hợp lệ là bắt buộc.",
      });
    }

    const pool = await poolPromise;
    const assignment = await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT TOP 1 MaLHP
        FROM LOPHOCPHAN_GIANGVIEN
        WHERE MaLHP = @MaLHP AND RTRIM(MaGV) = @MaGV
      `);
    if (!assignment.recordset.length) {
      return res.status(403).json({
        success: false,
        message: "Giảng viên không được phân công lớp học phần này.",
      });
    }

    const result = await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT
          b.MaBuoi,
          CONVERT(VARCHAR(10), b.NgayHoc, 23) AS NgayHoc,
          b.TrangThai AS TrangThaiBuoi,
          RTRIM(dk.MSSV) AS MSSV,
          d.TrangThai AS TrangThaiSinhVien
        FROM DIEMDANH_BUOI b
        LEFT JOIN DANGKYHOC dk ON dk.MaLHP = b.MaLHP
        LEFT JOIN DIEMDANH d
          ON d.MaBuoi = b.MaBuoi AND RTRIM(d.MSSV) = RTRIM(dk.MSSV)
        WHERE b.MaLHP = @MaLHP AND RTRIM(b.MaGV) = @MaGV
        ORDER BY b.MaBuoi, dk.MSSV
      `);

    const sessions = new Map();
    for (const row of result.recordset) {
      let session = sessions.get(row.MaBuoi);
      if (!session) {
        session = {
          MaBuoi: row.MaBuoi,
          NgayHoc: row.NgayHoc,
          TrangThai: row.TrangThaiBuoi,
          students: [],
        };
        sessions.set(row.MaBuoi, session);
      }
      if (row.MSSV) {
        session.students.push({
          MSSV: row.MSSV,
          TrangThai: row.TrangThaiSinhVien,
        });
      }
    }

    res.json({ success: true, sessions: Array.from(sessions.values()) });
  } catch (error) {
    console.error("Lỗi GET /api/lophocphan/:malhp/diemdanh:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tải dữ liệu điểm danh lớp học phần.",
    });
  }
});

app.post("/api/lophocphan/:malhp/diemdanh", async (req, res) => {
  const maLHP = Number(req.params.malhp);
  const maGV = String(req.body?.MaGV ?? "").trim();
  const dateValue = String(req.body?.NgayHoc ?? "").trim();
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  const date = dateMatch ? new Date(`${dateValue}T00:00:00.000Z`) : null;
  if (
    !Number.isInteger(maLHP) ||
    maLHP <= 0 ||
    !maGV ||
    !date ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateValue
  ) {
    return res.status(400).json({
      success: false,
      message: "Mã lớp, mã giảng viên và ngày học hợp lệ là bắt buộc.",
    });
  }

  let transaction;
  let transactionStarted = false;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    transactionStarted = true;

    const assignment = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT TOP 1 MaLHP
        FROM LOPHOCPHAN_GIANGVIEN WITH (UPDLOCK, HOLDLOCK)
        WHERE MaLHP = @MaLHP AND RTRIM(MaGV) = @MaGV
      `);
    if (!assignment.recordset.length) {
      await transaction.rollback();
      transactionStarted = false;
      return res.status(403).json({
        success: false,
        message: "Giảng viên không được phân công lớp học phần này.",
      });
    }

    const inserted = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .input("NgayHoc", sql.Date, date)
      .query(`
        INSERT INTO DIEMDANH_BUOI (MaLHP, MaGV, NgayHoc)
        OUTPUT
          INSERTED.MaBuoi,
          CONVERT(VARCHAR(10), INSERTED.NgayHoc, 23) AS NgayHoc,
          INSERTED.TrangThai
        VALUES (@MaLHP, @MaGV, @NgayHoc)
      `);

    await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .query(`
        WITH AttendanceScores AS (
          SELECT
            dk.MaDK,
            CONVERT(DECIMAL(3, 1), ROUND(
              SUM(CASE d.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END)
                * 10.0 / COUNT(b.MaBuoi),
              1
            )) AS DiemChuyenCan
          FROM DANGKYHOC dk
          INNER JOIN DIEMDANH_BUOI b ON b.MaLHP = dk.MaLHP
          LEFT JOIN DIEMDANH d
            ON d.MaBuoi = b.MaBuoi AND RTRIM(d.MSSV) = RTRIM(dk.MSSV)
          WHERE dk.MaLHP = @MaLHP
          GROUP BY dk.MaDK
        )
        UPDATE d
        SET d.DiemChuyenCan = s.DiemChuyenCan, d.NgayCapNhat = GETDATE()
        FROM DIEM d
        INNER JOIN AttendanceScores s ON s.MaDK = d.MaDK;

        WITH AttendanceScores AS (
          SELECT
            dk.MaDK,
            CONVERT(DECIMAL(3, 1), ROUND(
              SUM(CASE d.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END)
                * 10.0 / COUNT(b.MaBuoi),
              1
            )) AS DiemChuyenCan
          FROM DANGKYHOC dk
          INNER JOIN DIEMDANH_BUOI b ON b.MaLHP = dk.MaLHP
          LEFT JOIN DIEMDANH d
            ON d.MaBuoi = b.MaBuoi AND RTRIM(d.MSSV) = RTRIM(dk.MSSV)
          WHERE dk.MaLHP = @MaLHP
          GROUP BY dk.MaDK
        )
        INSERT INTO DIEM (MaDK, DiemChuyenCan)
        SELECT s.MaDK, s.DiemChuyenCan
        FROM AttendanceScores s
        WHERE NOT EXISTS (SELECT 1 FROM DIEM d WHERE d.MaDK = s.MaDK);
      `);

    await transaction.commit();
    transactionStarted = false;
    res.status(201).json({ success: true, session: inserted.recordset[0] });
  } catch (error) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Lỗi rollback tạo buổi điểm danh:", rollbackError);
      }
    }
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Lớp học phần đã có buổi điểm danh vào ngày này.",
      });
    }
    console.error("Lỗi POST /api/lophocphan/:malhp/diemdanh:", error);
    res.status(500).json({
      success: false,
      message: "Không thể tạo buổi điểm danh.",
    });
  }
});

app.put("/api/diemdanh-buoi/:mabuoi/sinhvien/:mssv", async (req, res) => {
  const maBuoi = Number(req.params.mabuoi);
  const maGV = String(req.body?.MaGV ?? "").trim();
  const maSV = String(req.params.mssv ?? "").trim();
  const status = req.body?.TrangThai;
  if (
    !Number.isInteger(maBuoi) ||
    maBuoi <= 0 ||
    !maGV ||
    !maSV ||
    !(status === null || ["P", "T", "V"].includes(status))
  ) {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu điểm danh không hợp lệ.",
    });
  }

  let transaction;
  let transactionStarted = false;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    transactionStarted = true;

    const session = await new sql.Request(transaction)
      .input("MaBuoi", sql.Int, maBuoi)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT b.MaLHP, b.TrangThai
        FROM DIEMDANH_BUOI b WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN LOPHOCPHAN_GIANGVIEN lg
          ON lg.MaLHP = b.MaLHP AND RTRIM(lg.MaGV) = RTRIM(b.MaGV)
        WHERE b.MaBuoi = @MaBuoi AND RTRIM(b.MaGV) = @MaGV
      `);
    if (!session.recordset.length) {
      await transaction.rollback();
      transactionStarted = false;
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy buổi điểm danh hoặc giảng viên không được phân công.",
      });
    }
    if (session.recordset[0].TrangThai !== "Đang mở") {
      await transaction.rollback();
      transactionStarted = false;
      return res.status(409).json({
        success: false,
        message: "Buổi điểm danh đã khóa.",
      });
    }

    const registration = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, session.recordset[0].MaLHP)
      .input("MSSV", sql.Char(10), maSV)
      .query(`
        SELECT TOP 1 MaDK
        FROM DANGKYHOC WITH (UPDLOCK, HOLDLOCK)
        WHERE MaLHP = @MaLHP AND RTRIM(MSSV) = @MSSV
      `);
    if (!registration.recordset.length) {
      await transaction.rollback();
      transactionStarted = false;
      return res.status(400).json({
        success: false,
        message: "Sinh viên không đăng ký lớp học phần này.",
      });
    }

    await new sql.Request(transaction)
      .input("MaBuoi", sql.Int, maBuoi)
      .input("MSSV", sql.Char(10), maSV)
      .input("TrangThai", sql.Char(1), status)
      .query(`
        UPDATE DIEMDANH WITH (UPDLOCK, HOLDLOCK)
        SET TrangThai = @TrangThai, NgayCapNhat = GETDATE()
        WHERE MaBuoi = @MaBuoi AND RTRIM(MSSV) = @MSSV;

        IF @@ROWCOUNT = 0
          INSERT INTO DIEMDANH (MaBuoi, MSSV, TrangThai)
          VALUES (@MaBuoi, @MSSV, @TrangThai);
      `);

    const attendanceScore = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, session.recordset[0].MaLHP)
      .input("MSSV", sql.Char(10), maSV)
      .query(`
        SELECT
          dk.MaDK,
          CONVERT(DECIMAL(3, 1), ROUND(
            SUM(CASE d.TrangThai WHEN 'P' THEN 1.0 WHEN 'T' THEN 0.5 ELSE 0.0 END)
              * 10.0 / COUNT(b.MaBuoi),
            1
          )) AS DiemChuyenCan
        FROM DANGKYHOC dk
        INNER JOIN DIEMDANH_BUOI b ON b.MaLHP = dk.MaLHP
        LEFT JOIN DIEMDANH d
          ON d.MaBuoi = b.MaBuoi AND RTRIM(d.MSSV) = RTRIM(dk.MSSV)
        WHERE dk.MaLHP = @MaLHP AND RTRIM(dk.MSSV) = @MSSV
        GROUP BY dk.MaDK
      `);
    const score = attendanceScore.recordset[0];
    await new sql.Request(transaction)
      .input("MaDK", sql.Int, score.MaDK)
      .input("DiemChuyenCan", sql.Decimal(3, 1), score.DiemChuyenCan)
      .query(`
        UPDATE DIEM WITH (UPDLOCK, HOLDLOCK)
        SET DiemChuyenCan = @DiemChuyenCan, NgayCapNhat = GETDATE()
        WHERE MaDK = @MaDK;

        IF @@ROWCOUNT = 0
          INSERT INTO DIEM (MaDK, DiemChuyenCan) VALUES (@MaDK, @DiemChuyenCan);
      `);

    await transaction.commit();
    transactionStarted = false;
    res.json({ success: true, DiemChuyenCan: score.DiemChuyenCan });
  } catch (error) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Lỗi rollback lưu điểm danh:", rollbackError);
      }
    }
    console.error("Lỗi PUT /api/diemdanh-buoi/:mabuoi/sinhvien/:mssv:", error);
    res.status(500).json({
      success: false,
      message: "Không thể lưu trạng thái điểm danh.",
    });
  }
});

app.patch("/api/lophocphan/:malhp/diemdanh/trangthai", async (req, res) => {
  const maLHP = Number(req.params.malhp);
  const maGV = String(req.body?.MaGV ?? "").trim();
  const locked = req.body?.Khoa;
  if (!Number.isInteger(maLHP) || maLHP <= 0 || !maGV || typeof locked !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu khóa điểm danh không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const assignment = await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT TOP 1 MaLHP
        FROM LOPHOCPHAN_GIANGVIEN
        WHERE MaLHP = @MaLHP AND RTRIM(MaGV) = @MaGV
      `);
    if (!assignment.recordset.length) {
      return res.status(403).json({
        success: false,
        message: "Giảng viên không được phân công lớp học phần này.",
      });
    }

    await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .input("TrangThai", sql.NVarChar(20), locked ? "Đã khóa" : "Đang mở")
      .query(`
        UPDATE DIEMDANH_BUOI
        SET TrangThai = @TrangThai
        WHERE MaLHP = @MaLHP AND RTRIM(MaGV) = @MaGV
      `);

    res.json({ success: true, TrangThai: locked ? "Đã khóa" : "Đang mở" });
  } catch (error) {
    console.error("Lỗi PATCH /api/lophocphan/:malhp/diemdanh/trangthai:", error);
    res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái khóa điểm danh.",
    });
  }
});

app.put("/api/lophocphan/:malhp/diem", async (req, res) => {
  const maLHP = Number(req.params.malhp);
  const maGV = String(req.body?.MaGV ?? "").trim();
  const gkPct = Number(req.body?.gkPct);
  const ckPct = Number(req.body?.ckPct);
  const grades = req.body?.grades;
  const validScore = (score) =>
    score === null ||
    (typeof score === "number" &&
      Number.isFinite(score) &&
      score >= 0 &&
      score <= 10 &&
      Math.abs(score * 10 - Math.round(score * 10)) < 1e-8);

  if (
    !Number.isInteger(maLHP) ||
    maLHP <= 0 ||
    !maGV ||
    !Number.isFinite(gkPct) ||
    !Number.isFinite(ckPct) ||
    gkPct < 0 ||
    ckPct < 0 ||
    gkPct + ckPct !== 100 ||
    !Array.isArray(grades) ||
    grades.some(
      (grade) =>
        !Number.isInteger(Number(grade?.MaDK)) ||
        Number(grade.MaDK) <= 0 ||
        !validScore(grade.DiemGiuaKy) ||
        !validScore(grade.DiemCuoiKy),
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu bảng điểm không hợp lệ.",
    });
  }

  if (new Set(grades.map((grade) => Number(grade.MaDK))).size !== grades.length) {
    return res.status(400).json({
      success: false,
      message: "Danh sách có mã đăng ký bị trùng.",
    });
  }

  let transaction;
  let transactionStarted = false;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    transactionStarted = true;

    const assignment = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        SELECT TOP 1 MaLHP
        FROM LOPHOCPHAN_GIANGVIEN WITH (UPDLOCK, HOLDLOCK)
        WHERE MaLHP = @MaLHP AND RTRIM(MaGV) = @MaGV
      `);
    if (!assignment.recordset.length) {
      await transaction.rollback();
      transactionStarted = false;
      return res.status(403).json({
        success: false,
        message: "Giảng viên không được phân công lớp học phần này.",
      });
    }

<<<<<<< HEAD
=======
    const course = await new sql.Request(transaction)
      .input("MaLHP", sql.Int, maLHP)
      .query(`
        SELECT LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE lhp.MaLHP = @MaLHP
      `);
    if (!course.recordset.length) {
      await transaction.rollback();
      transactionStarted = false;
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy môn học của lớp học phần.",
      });
    }

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    const savedGrades = [];
    for (const grade of grades) {
      const maDK = Number(grade.MaDK);
      const registration = await new sql.Request(transaction)
        .input("MaDK", sql.Int, maDK)
        .input("MaLHP", sql.Int, maLHP)
        .query(`
<<<<<<< HEAD
          SELECT MaDK
          FROM DANGKYHOC WITH (UPDLOCK, HOLDLOCK)
          WHERE MaDK = @MaDK AND MaLHP = @MaLHP
=======
          SELECT dk.MaDK, RTRIM(dk.MSSV) AS MSSV,
            diem.DiemGiuaKy AS DiemGiuaKyCu,
            diem.DiemCuoiKy AS DiemCuoiKyCu
          FROM DANGKYHOC dk WITH (UPDLOCK, HOLDLOCK)
          LEFT JOIN DIEM diem WITH (UPDLOCK, HOLDLOCK) ON diem.MaDK = dk.MaDK
          WHERE dk.MaDK = @MaDK AND dk.MaLHP = @MaLHP
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        `);
      if (!registration.recordset.length) {
        await transaction.rollback();
        transactionStarted = false;
        return res.status(400).json({
          success: false,
          message: "Có sinh viên không đăng ký lớp học phần này.",
        });
      }

      const midterm = grade.DiemGiuaKy;
      const final = grade.DiemCuoiKy;
      const total =
        midterm === null || final === null
          ? null
          : Math.round((midterm * gkPct / 100 + final * ckPct / 100) * 10) / 10;
      const letter = total === null ? null : gradeLetter(total);
<<<<<<< HEAD
=======
      const previousGrade = registration.recordset[0];
      const gradeChanged =
        (midterm !== null &&
          (previousGrade.DiemGiuaKyCu == null ||
            Number(previousGrade.DiemGiuaKyCu) !== midterm)) ||
        (final !== null &&
          (previousGrade.DiemCuoiKyCu == null ||
            Number(previousGrade.DiemCuoiKyCu) !== final));
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb

      await new sql.Request(transaction)
        .input("MaDK", sql.Int, maDK)
        .input("DiemGiuaKy", sql.Decimal(3, 1), midterm)
        .input("DiemCuoiKy", sql.Decimal(3, 1), final)
        .input("DiemTongKet", sql.Decimal(3, 1), total)
        .input("DiemChu", sql.VarChar(2), letter)
        .query(`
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
<<<<<<< HEAD
=======
      if (gradeChanged) {
        const parts = [];
        if (midterm !== null) parts.push(`điểm giữa kỳ ${midterm.toFixed(1)}`);
        if (final !== null) parts.push(`điểm cuối kỳ ${final.toFixed(1)}`);
        const content =
          `Giảng viên đã cập nhật ${parts.join(" và ")} cho học phần ` +
          `${String(course.recordset[0].TenMonHoc).trim()} (lớp học phần ${maLHP}).`;
        await new sql.Request(transaction)
          .input("MSSV", sql.Char(10), registration.recordset[0].MSSV)
          .input("TieuDe", sql.NVarChar(200), "Điểm học phần đã được cập nhật")
          .input("NoiDung", sql.NVarChar(1000), content)
          .query(`
            INSERT INTO NHATKYHOATDONG
              (MSSV, LoaiHoatDong, TieuDe, NoiDung)
            VALUES (@MSSV, 'Diem', @TieuDe, @NoiDung)
          `);
      }
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      savedGrades.push({ MaDK: maDK, DiemGiuaKy: midterm, DiemCuoiKy: final, DiemTongKet: total, DiemChu: letter });
    }

    await transaction.commit();
    transactionStarted = false;
    res.json({ success: true, grades: savedGrades });
  } catch (error) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Lỗi rollback lưu bảng điểm giảng viên:", rollbackError);
      }
    }
    console.error("Lỗi PUT /api/lophocphan/:malhp/diem:", error);
    res.status(500).json({
      success: false,
      message: "Không thể lưu bảng điểm lớp học phần.",
    });
  }
});

// 3) Tạo phân công giảng dạy mới
app.post("/api/phancong", async (req, res) => {
  try {
    const { MaGV, MaMon, MaLHP, VaiTro } = req.body;

    const cleanMaGV = String(MaGV ?? "").trim();
    const cleanMaMon = String(MaMon ?? "").trim();
    const cleanVaiTro = String(VaiTro ?? "Chính").trim() || "Chính";

    if (!cleanMaGV) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn giảng viên.",
      });
    }

    if (!cleanMaMon && !MaLHP) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn môn học.",
      });
    }

    const pool = await poolPromise;

    const checkGV = await pool
      .request()
      .input("MaGV", sql.VarChar(10), cleanMaGV).query(`
        SELECT TOP 1 RTRIM(gv.MaGV) AS MaGV, gv.HoTen, RTRIM(gv.MaKhoa) AS MaKhoa
        FROM GIANGVIEN gv
        WHERE RTRIM(gv.MaGV) = @MaGV;
      `);

    if (checkGV.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy giảng viên với mã ${cleanMaGV}.`,
      });
    }

    let targetMaLHP = MaLHP ? Number(MaLHP) : null;

    if (
      targetMaLHP !== null &&
      (!Number.isInteger(targetMaLHP) || targetMaLHP <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Mã lớp học phần không hợp lệ.",
      });
    }

    // Frontend gửi MaMon -> tìm lớp học phần của môn.
    if (!targetMaLHP && cleanMaMon) {
      const checkMon = await pool
        .request()
        .input("MaMon", sql.VarChar(10), cleanMaMon).query(`
          SELECT TOP 1 RTRIM(mh.MaMon) AS MaMon, mh.TenMonHoc,
            RTRIM(mh.MaKhoa) AS MaKhoa
          FROM MONHOC mh
          WHERE RTRIM(mh.MaMon) = @MaMon;
        `);

      if (checkMon.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: `Không tìm thấy môn học với mã ${cleanMaMon}.`,
        });
      }

      const teacherFaculty = String(checkGV.recordset[0].MaKhoa ?? "").trim();
      const courseFaculty = String(checkMon.recordset[0].MaKhoa ?? "").trim();
      if (!teacherFaculty || teacherFaculty !== courseFaculty) {
        return res.status(400).json({
          success: false,
          message: "Chỉ có thể phân công môn học thuộc khoa của giảng viên.",
        });
      }

      // Ưu tiên lớp học phần đang mở.
      const findOpenLHP = await pool
        .request()
        .input("MaMon", sql.VarChar(10), cleanMaMon).query(`
          SELECT TOP 1 MaLHP
          FROM LOPHOCPHAN
          WHERE RTRIM(MaMon) = @MaMon
            AND (
              TrangThai IS NULL
              OR LTRIM(RTRIM(TrangThai)) IN (N'Đang mở', N'Mở')
            )
          ORDER BY MaLHP DESC;
        `);

      if (findOpenLHP.recordset.length > 0) {
        targetMaLHP = Number(findOpenLHP.recordset[0].MaLHP);
      } else {
        // Nếu không có lớp đang mở, lấy lớp gần nhất.
        const findAnyLHP = await pool
          .request()
          .input("MaMon", sql.VarChar(10), cleanMaMon).query(`
            SELECT TOP 1 MaLHP
            FROM LOPHOCPHAN
            WHERE RTRIM(MaMon) = @MaMon
            ORDER BY MaLHP DESC;
          `);

        if (findAnyLHP.recordset.length > 0) {
          targetMaLHP = Number(findAnyLHP.recordset[0].MaLHP);
        }
      }

      // Chưa có lớp học phần -> tự tạo ở học kỳ gần nhất.
      if (!targetMaLHP) {
        const getHK = await pool.request().query(`
          SELECT TOP 1 RTRIM(MaHocKy) AS MaHocKy
          FROM HOCKY
          ORDER BY NgayBatDau DESC, MaHocKy DESC;
        `);

        if (getHK.recordset.length === 0) {
          return res.status(400).json({
            success: false,
            message: "Hệ thống chưa có học kỳ để tạo lớp học phần.",
          });
        }

        const maHK = String(getHK.recordset[0].MaHocKy).trim();

        const insertLHP = await pool
          .request()
          .input("MaMon", sql.VarChar(10), cleanMaMon)
          .input("MaHocKy", sql.VarChar(10), maHK)
          .input("SoSVToiDa", sql.Int, 60)
          .input("TrangThai", sql.NVarChar(20), "Đang mở").query(`
            INSERT INTO LOPHOCPHAN
              (MaMon, MaHocKy, SoSVToiDa, TrangThai)
            OUTPUT INSERTED.MaLHP
            VALUES
              (@MaMon, @MaHocKy, @SoSVToiDa, @TrangThai);
          `);

        targetMaLHP = Number(insertLHP.recordset[0].MaLHP);
      }
    }

    if (!targetMaLHP) {
      return res.status(400).json({
        success: false,
        message: "Không xác định được lớp học phần để phân công.",
      });
    }

    // Kiểm tra lớp học phần tồn tại.
    const checkLHP = await pool.request().input("MaLHP", sql.Int, targetMaLHP)
      .query(`
        SELECT TOP 1 lhp.MaLHP, RTRIM(lhp.MaMon) AS MaMon,
          RTRIM(mh.MaKhoa) AS MaKhoa
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE lhp.MaLHP = @MaLHP;
      `);

    if (checkLHP.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lớp học phần.",
      });
    }

    const teacherFaculty = String(checkGV.recordset[0].MaKhoa ?? "").trim();
    const targetCourseFaculty = String(checkLHP.recordset[0].MaKhoa ?? "").trim();
    if (!teacherFaculty || teacherFaculty !== targetCourseFaculty) {
      return res.status(400).json({
        success: false,
        message: "Chỉ có thể phân công môn học thuộc khoa của giảng viên.",
      });
    }

    // Không cho trùng giảng viên + lớp học phần.
    const checkExists = await pool
      .request()
      .input("MaLHP", sql.Int, targetMaLHP)
      .input("MaGV", sql.VarChar(10), cleanMaGV).query(`
        SELECT TOP 1 MaLHP
        FROM LOPHOCPHAN_GIANGVIEN
        WHERE MaLHP = @MaLHP
          AND RTRIM(MaGV) = @MaGV;
      `);

    if (checkExists.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Giảng viên này đã được phân công môn học này rồi.",
      });
    }

    // Thêm phân công vào SQL Server.
    const insertResult = await pool
      .request()
      .input("MaLHP", sql.Int, targetMaLHP)
      .input("MaGV", sql.VarChar(10), cleanMaGV)
      .input("VaiTro", sql.NVarChar(30), cleanVaiTro).query(`
        INSERT INTO LOPHOCPHAN_GIANGVIEN
          (MaLHP, MaGV, VaiTro)
        OUTPUT
          INSERTED.MaLHP,
          RTRIM(INSERTED.MaGV) AS MaGV,
          RTRIM(INSERTED.VaiTro) AS VaiTro
        VALUES
          (@MaLHP, @MaGV, @VaiTro);
      `);

    const created = insertResult.recordset[0];

    console.log(`✅ Đã phân công ${cleanMaGV} -> MaLHP ${targetMaLHP}`);

    return res.status(201).json({
      success: true,
      message: "Phân công giảng dạy thành công!",
      data: {
        MaLHP: Number(created.MaLHP),
        MaGV: String(created.MaGV).trim(),
        VaiTro: String(created.VaiTro).trim(),
        MaMon: checkLHP.recordset[0].MaMon,
      },
    });
  } catch (err) {
    console.error("❌ Lỗi tạo phân công giảng dạy:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Phân công này đã tồn tại.",
      });
    }

    if (err.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Giảng viên, môn học, học kỳ hoặc lớp học phần không hợp lệ.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi tạo phân công.",
    });
  }
});

// 4) Hủy phân công giảng dạy
app.delete("/api/phancong/:malhp/:magv", async (req, res) => {
  try {
    const maLHP = parseInt(req.params.malhp, 10);
    const maGV = String(req.params.magv).trim();

    if (isNaN(maLHP) || !maGV) {
      return res.status(400).json({
        success: false,
        message: "Mã Lớp học phần hoặc Mã giảng viên không hợp lệ.",
      });
    }

    const pool = await poolPromise;
    const delResult = await pool
      .request()
      .input("MaLHP", sql.Int, maLHP)
      .input("MaGV", sql.Char(10), maGV).query(`
        DELETE FROM LOPHOCPHAN_GIANGVIEN
        WHERE MaLHP = @MaLHP AND MaGV = @MaGV
      `);

    if (delResult.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phân công cần hủy.",
      });
    }

    res.json({
      success: true,
      message: "Đã hủy phân công giảng dạy thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi hủy phân công giảng dạy:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi hủy phân công.",
    });
  }
});

// ============================================================
// API QUẢN LÝ LỚP
// ============================================================

// GET: danh sách lớp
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

    const check = await pool
      .request()
      .input("MaLop", sql.VarChar(10), maLop).query(`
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
// 8b. CẢNH BÁO HỌC VỤ (CANHBAOHOCTV) — 3 mức độ
//   Mức 1: chỉ gửi thông báo cảnh báo (SINHVIEN -> "Cảnh báo")
//   Mức 2: giới hạn số học phần được đăng ký trong 1 học kỳ,
//          để sinh viên tập trung cải thiện điểm (áp dụng ở /api/dangky)
//   Mức 3: chuyển SINHVIEN -> "Thôi học", tự động xóa sau 60 ngày
// ============================================================

// Số học phần tối đa được đăng ký/1 học kỳ khi đang ở Mức cảnh báo 2
const GIOI_HAN_LHP_MUCDO_2 = 2;
// Số ngày giữ tài khoản trước khi tự xóa sau khi bị Mức cảnh báo 3
const SO_NGAY_TU_DONG_XOA = 60;

async function issueAutomaticLevelOneWarnings(pool) {
  const transaction = new sql.Transaction(pool);
  await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
  try {
    const result = await new sql.Request(transaction).query(`
      DECLARE @NewWarnings TABLE (MSSV CHAR(10));

      WITH StudentGpa AS (
        SELECT
          sv.MSSV,
          sv.NamHoc,
          SUM(CASE
            WHEN score.DiemTongKet >= 8.5 THEN 4.0
            WHEN score.DiemTongKet >= 8.0 THEN 3.5
            WHEN score.DiemTongKet >= 7.0 THEN 3.0
            WHEN score.DiemTongKet >= 6.5 THEN 2.5
            WHEN score.DiemTongKet >= 5.5 THEN 2.0
            WHEN score.DiemTongKet >= 5.0 THEN 1.5
            WHEN score.DiemTongKet >= 4.0 THEN 1.0
            ELSE 0.0
          END * mh.SoTinChi) / NULLIF(SUM(mh.SoTinChi), 0) AS GPA
        FROM SINHVIEN sv
        INNER JOIN DANGKYHOC dk ON RTRIM(dk.MSSV) = RTRIM(sv.MSSV)
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = dk.MaLHP
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        INNER JOIN DIEM d ON d.MaDK = dk.MaDK
        CROSS APPLY (
          SELECT COALESCE(
            d.DiemTongKet,
            CASE
              WHEN d.DiemGiuaKy IS NOT NULL AND d.DiemCuoiKy IS NOT NULL
                THEN ROUND(d.DiemGiuaKy * 0.4 + d.DiemCuoiKy * 0.6, 1)
            END
          ) AS DiemTongKet
        ) score
        WHERE score.DiemTongKet IS NOT NULL
          AND mh.SoTinChi > 0
          AND sv.TrangThai NOT IN (N'Tốt nghiệp', N'Thôi học')
        GROUP BY sv.MSSV, sv.NamHoc
      )
      INSERT INTO CANHBAOHOCTV (MSSV, MucDo, GhiChu)
      OUTPUT INSERTED.MSSV INTO @NewWarnings (MSSV)
      SELECT g.MSSV, 1, N'Tự động cảnh báo mức 1 do GPA tích lũy thấp.'
      FROM StudentGpa g
      WHERE g.GPA < CASE
        WHEN g.NamHoc = 1 THEN 1.2
        WHEN g.NamHoc = 2 THEN 1.4
        WHEN g.NamHoc = 3 THEN 1.6
        WHEN g.NamHoc >= 4 THEN 1.8
        ELSE 0
      END
      AND NOT EXISTS (
        SELECT 1
        FROM CANHBAOHOCTV cb WITH (UPDLOCK, HOLDLOCK)
        WHERE RTRIM(cb.MSSV) = RTRIM(g.MSSV)
      );

      UPDATE sv
      SET TrangThai = N'Cảnh báo'
      FROM SINHVIEN sv
      INNER JOIN @NewWarnings nw ON RTRIM(nw.MSSV) = RTRIM(sv.MSSV);

      SELECT RTRIM(MSSV) AS MSSV FROM @NewWarnings;
    `);
    await transaction.commit();
    return result.recordset.map((row) => String(row.MSSV).trim());
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

app.post(
  "/api/admin/canhbao/tu-dong",
  requireAdminSession(),
  async (req, res) => {
    try {
      const pool = await poolPromise;
      const warnedStudents = await issueAutomaticLevelOneWarnings(pool);
      for (const studentId of warnedStudents) {
        await recordAdminActivity(pool, {
          adminId: req.adminSession.id,
          studentId,
          type: "CanhBao",
          title: "Cảnh báo học vụ tự động",
          content: "Đã phát sinh cảnh báo mức 1 từ đồng bộ tự động.",
        });
      }
      res.json({ success: true, count: warnedStudents.length, warnedStudents });
    } catch (error) {
      console.error("Lỗi POST /api/admin/canhbao/tu-dong:", error);
      res.status(500).json({
        success: false,
        message: "Không thể tự động đồng bộ cảnh báo học vụ.",
      });
    }
  },
);

// Cảnh báo học vụ và nhắc nhở trong các lớp học phần giảng viên phụ trách
app.get("/api/giangvien/:magv/canhbao", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  if (!maGV || maGV.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã giảng viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        WITH TeacherWarnings AS (
          SELECT
            cb.MaCanhBao,
            RTRIM(sv.MSSV) AS MSSV,
            sv.HoTen,
            LTRIM(RTRIM(sv.Email)) AS Email,
            CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
            sv.NamHoc,
            LTRIM(RTRIM(sv.TrangThai)) AS TrangThaiSinhVien,
            COALESCE(NULLIF(LTRIM(RTRIM(l.TenLop)), N''), RTRIM(sv.MaLop)) AS TenLop,
            cb.MucDo,
            cb.GhiChu,
            cb.NgayCanhBao,
            lhp.MaLHP,
            RTRIM(mh.MaMon) AS MaMon,
            LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
            LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
            COALESCE(followUps.FollowUpRound, 1) AS FollowUpRound,
            ROW_NUMBER() OVER (
<<<<<<< HEAD
              PARTITION BY RTRIM(sv.MSSV), lhp.MaLHP
=======
              PARTITION BY RTRIM(sv.MSSV)
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
              ORDER BY cb.MucDo DESC, cb.NgayCanhBao DESC, cb.MaCanhBao DESC
            ) AS WarningRank
          FROM LOPHOCPHAN_GIANGVIEN lg
          INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lg.MaLHP
          INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
          INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
          INNER JOIN CANHBAOHOCTV cb ON RTRIM(cb.MSSV) = RTRIM(sv.MSSV)
          INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
          LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
          LEFT JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
          OUTER APPLY (
            SELECT MAX(TRY_CONVERT(
              INT,
              REPLACE(nk.TieuDe, N'Cảnh báo học vụ - Đợt ', N'')
            )) AS FollowUpRound
            FROM NHATKYHOATDONG nk
            WHERE RTRIM(nk.MSSV) = RTRIM(sv.MSSV)
              AND nk.LoaiHoatDong = 'CanhBao'
              AND LEFT(nk.TieuDe, LEN(N'Cảnh báo học vụ - Đợt ')) =
                  N'Cảnh báo học vụ - Đợt '
              AND CHARINDEX(
                CONCAT(N'[MaLHP: ', CONVERT(NVARCHAR(20), lhp.MaLHP), N']'),
                nk.NoiDung
              ) > 0
          ) followUps
          WHERE RTRIM(lg.MaGV) = @MaGV
        )
        SELECT
          MaCanhBao,
          MSSV,
          HoTen,
          Email,
          NgaySinh,
          NamHoc,
          TrangThaiSinhVien,
          TenLop,
          MucDo,
          GhiChu,
          NgayCanhBao,
          MaLHP,
          MaMon,
          TenMonHoc,
          TenHocKy,
          FollowUpRound
        FROM TeacherWarnings
        WHERE WarningRank = 1
        ORDER BY NgayCanhBao DESC, MSSV, MaLHP;
      `);
    const reminders = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
<<<<<<< HEAD
=======
        WITH ReminderRows AS (
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        SELECT
          nk.MaNhatKy AS ReminderId,
          RTRIM(sv.MSSV) AS MSSV,
          sv.HoTen,
          LTRIM(RTRIM(sv.Email)) AS Email,
          CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
          sv.NamHoc,
          LTRIM(RTRIM(sv.TrangThai)) AS TrangThaiSinhVien,
          COALESCE(NULLIF(LTRIM(RTRIM(l.TenLop)), N''), RTRIM(sv.MaLop)) AS TenLop,
          nk.TieuDe,
          nk.NoiDung,
          nk.NgayTao,
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
<<<<<<< HEAD
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy
=======
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
          COUNT(*) OVER (
            PARTITION BY RTRIM(sv.MSSV), nk.TieuDe, lhp.MaLHP
          ) AS ReminderCount,
          ROW_NUMBER() OVER (
            PARTITION BY RTRIM(sv.MSSV), nk.TieuDe, lhp.MaLHP
            ORDER BY nk.NgayTao DESC, nk.MaNhatKy DESC
          ) AS ReminderRank
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        FROM LOPHOCPHAN_GIANGVIEN lg
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lg.MaLHP
        INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN NHATKYHOATDONG nk ON RTRIM(nk.MSSV) = RTRIM(sv.MSSV)
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        LEFT JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
        WHERE RTRIM(lg.MaGV) = @MaGV
          AND nk.LoaiHoatDong = 'CanhBao'
          AND nk.TieuDe IN (N'Nhắc nhở điểm', N'Nhắc nhở điểm danh')
          AND CHARINDEX(
            CONCAT(N'(LHP ', CONVERT(NVARCHAR(20), lhp.MaLHP), N').'),
            nk.NoiDung
          ) > 0
<<<<<<< HEAD
        ORDER BY nk.NgayTao DESC, sv.MSSV, lhp.MaLHP;
=======
        )
        SELECT *
        FROM ReminderRows
        WHERE ReminderRank = 1
        ORDER BY NgayTao DESC, MSSV, MaLHP;
      `);
    const facultyReminders = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        WITH CurrentFaculty AS (
          SELECT TOP 1 RTRIM(cvk.MaKhoa) AS MaKhoa
          FROM CHUCVUKHOA cvk
          WHERE RTRIM(cvk.MaGV) = @MaGV
            AND cvk.ChucVu IN (N'Trưởng khoa', N'Phó khoa')
            AND (cvk.NgayBatDau IS NULL OR cvk.NgayBatDau <= CAST(GETDATE() AS DATE))
            AND (cvk.NgayKetThuc IS NULL OR cvk.NgayKetThuc >= CAST(GETDATE() AS DATE))
          ORDER BY cvk.NgayBatDau DESC, cvk.MaChucVu DESC
        ),
        FacultyReminderRows AS (
          SELECT
            nk.MaNhatKy AS ReminderId,
            RTRIM(sv.MSSV) AS MSSV,
            sv.HoTen,
            LTRIM(RTRIM(sv.Email)) AS Email,
            CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
            sv.NamHoc,
            LTRIM(RTRIM(sv.TrangThai)) AS TrangThaiSinhVien,
            COALESCE(NULLIF(LTRIM(RTRIM(l.TenLop)), N''), RTRIM(sv.MaLop)) AS TenLop,
            nk.TieuDe,
            nk.NoiDung,
            nk.NgayTao,
            LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
            COUNT(*) OVER (
              PARTITION BY RTRIM(sv.MSSV), nk.TieuDe
            ) AS ReminderCount,
            ROW_NUMBER() OVER (
              PARTITION BY RTRIM(sv.MSSV), nk.TieuDe
              ORDER BY nk.NgayTao DESC, nk.MaNhatKy DESC
            ) AS ReminderRank
          FROM CurrentFaculty cf
          INNER JOIN KHOA k ON RTRIM(k.MaKhoa) = cf.MaKhoa
          INNER JOIN NHATKYHOATDONG nk
            ON nk.LoaiHoatDong = 'CanhBao'
            AND nk.TieuDe IN (N'Nhắc nhở điểm', N'Nhắc nhở điểm danh')
            AND CHARINDEX(
              CONCAT(N'[MaKhoa: ', cf.MaKhoa, N']'),
              nk.NoiDung
            ) > 0
          INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(nk.MSSV)
          INNER JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
          INNER JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(l.MaNganh)
            AND RTRIM(n.MaKhoa) = cf.MaKhoa
        )
        SELECT *
        FROM FacultyReminderRows
        WHERE ReminderRank = 1
        ORDER BY NgayTao DESC, MSSV;
      `);
    const facultyWarnings = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .query(`
        WITH CurrentFaculty AS (
          SELECT TOP 1 RTRIM(cvk.MaKhoa) AS MaKhoa
          FROM CHUCVUKHOA cvk
          WHERE RTRIM(cvk.MaGV) = @MaGV
            AND cvk.ChucVu IN (N'Trưởng khoa', N'Phó khoa')
            AND (cvk.NgayBatDau IS NULL OR cvk.NgayBatDau <= CAST(GETDATE() AS DATE))
            AND (cvk.NgayKetThuc IS NULL OR cvk.NgayKetThuc >= CAST(GETDATE() AS DATE))
          ORDER BY cvk.NgayBatDau DESC, cvk.MaChucVu DESC
        ),
        FacultyWarningRows AS (
          SELECT
            nk.MaNhatKy AS WarningId,
            RTRIM(sv.MSSV) AS MSSV,
            sv.HoTen,
            LTRIM(RTRIM(sv.Email)) AS Email,
            CONVERT(VARCHAR(10), sv.NgaySinh, 23) AS NgaySinh,
            sv.NamHoc,
            LTRIM(RTRIM(sv.TrangThai)) AS TrangThaiSinhVien,
            COALESCE(NULLIF(LTRIM(RTRIM(l.TenLop)), N''), RTRIM(sv.MaLop)) AS TenLop,
            nk.TieuDe,
            nk.NoiDung,
            nk.NgayTao,
            LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
            MAX(TRY_CONVERT(
              INT,
              REPLACE(nk.TieuDe, N'Cảnh báo học vụ - Đợt ', N'')
            )) OVER (PARTITION BY RTRIM(sv.MSSV)) AS FollowUpRound,
            ROW_NUMBER() OVER (
              PARTITION BY RTRIM(sv.MSSV)
              ORDER BY nk.NgayTao DESC, nk.MaNhatKy DESC
            ) AS WarningRank
          FROM CurrentFaculty cf
          INNER JOIN KHOA k ON RTRIM(k.MaKhoa) = cf.MaKhoa
          INNER JOIN NHATKYHOATDONG nk
            ON nk.LoaiHoatDong = 'CanhBao'
            AND LEFT(nk.TieuDe, LEN(N'Cảnh báo học vụ - Đợt ')) =
                N'Cảnh báo học vụ - Đợt '
            AND CHARINDEX(N'[CanhBaoKhoa: 1]', nk.NoiDung) > 0
            AND CHARINDEX(
              CONCAT(N'[MaKhoa: ', cf.MaKhoa, N']'),
              nk.NoiDung
            ) > 0
          INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(nk.MSSV)
          INNER JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
          INNER JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(l.MaNganh)
            AND RTRIM(n.MaKhoa) = cf.MaKhoa
        )
        SELECT *
        FROM FacultyWarningRows
        WHERE WarningRank = 1
        ORDER BY NgayTao DESC, MSSV;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      `);

    res.set("Cache-Control", "no-store");
    const academicWarnings = result.recordset.map((row) => ({
      id: String(row.MSSV).trim(),
      name: String(row.HoTen ?? "").trim(),
      email: String(row.Email ?? "").trim(),
      dateOfBirth: String(row.NgaySinh ?? "").trim(),
      year: row.NamHoc == null ? null : Number(row.NamHoc),
      studentStatus: String(row.TrangThaiSinhVien ?? "").trim(),
      class: String(row.TenLop ?? "").trim(),
      type: "academic",
      detail: `Cảnh báo học vụ mức ${row.MucDo}${
        row.GhiChu ? ` — ${String(row.GhiChu).trim()}` : ""
      }`,
      severity: Number(row.MucDo) >= 2 ? "danger" : "warning",
      course: `${String(row.MaMon ?? "").trim()} - ${String(
        row.TenMonHoc ?? "",
      ).trim()}`,
      maLhp: Number(row.MaLHP),
      mucDo: Number(row.MucDo),
      ghiChu: row.GhiChu ? String(row.GhiChu).trim() : "",
      ngayCanhBao: row.NgayCanhBao,
      semester: String(row.TenHocKy ?? "").trim(),
      maCanhBao: Number(row.MaCanhBao),
      followUpRound: Number(row.FollowUpRound ?? 1),
    }));
    const studentReminders = reminders.recordset.map((row) => ({
      id: String(row.MSSV).trim(),
      name: String(row.HoTen ?? "").trim(),
      email: String(row.Email ?? "").trim(),
      dateOfBirth: String(row.NgaySinh ?? "").trim(),
      year: row.NamHoc == null ? null : Number(row.NamHoc),
      studentStatus: String(row.TrangThaiSinhVien ?? "").trim(),
      class: String(row.TenLop ?? "").trim(),
      type:
        String(row.TieuDe).trim() === "Nhắc nhở điểm"
          ? "grade"
          : "attendance",
      detail: String(row.NoiDung ?? "").trim(),
      severity: "warning",
      course: `${String(row.MaMon ?? "").trim()} - ${String(
        row.TenMonHoc ?? "",
      ).trim()}`,
      maLhp: Number(row.MaLHP),
      mucDo: 0,
      ghiChu: "",
      ngayCanhBao: row.NgayTao,
      semester: String(row.TenHocKy ?? "").trim(),
      reminderId: Number(row.ReminderId),
<<<<<<< HEAD
    }));

    return res.json(
      [...academicWarnings, ...studentReminders].sort(
=======
      reminderCount: Number(row.ReminderCount ?? 1),
    }));
    const facultyStudentReminders = facultyReminders.recordset.map((row) => ({
      id: String(row.MSSV).trim(),
      name: String(row.HoTen ?? "").trim(),
      email: String(row.Email ?? "").trim(),
      dateOfBirth: String(row.NgaySinh ?? "").trim(),
      year: row.NamHoc == null ? null : Number(row.NamHoc),
      studentStatus: String(row.TrangThaiSinhVien ?? "").trim(),
      class: String(row.TenLop ?? "").trim(),
      type: String(row.TieuDe).trim() === "Nhắc nhở điểm" ? "grade" : "attendance",
      detail: String(row.NoiDung ?? "").trim(),
      severity: "warning",
      course: `Toàn khoa ${String(row.TenKhoa ?? "").trim()}`.trim(),
      maLhp: 0,
      mucDo: 0,
      ghiChu: "",
      ngayCanhBao: row.NgayTao,
      semester: "",
      reminderId: Number(row.ReminderId),
      reminderCount: Number(row.ReminderCount ?? 1),
      reminderScope: "faculty",
    }));
    const facultyAcademicWarnings = facultyWarnings.recordset.map((row) => ({
      id: String(row.MSSV).trim(),
      name: String(row.HoTen ?? "").trim(),
      email: String(row.Email ?? "").trim(),
      dateOfBirth: String(row.NgaySinh ?? "").trim(),
      year: row.NamHoc == null ? null : Number(row.NamHoc),
      studentStatus: String(row.TrangThaiSinhVien ?? "").trim(),
      class: String(row.TenLop ?? "").trim(),
      type: "academic",
      detail: String(row.NoiDung ?? "").trim(),
      severity: Number(row.FollowUpRound ?? 1) >= 2 ? "danger" : "warning",
      course: `Khoa ${String(row.TenKhoa ?? "").trim()}`,
      maLhp: 0,
      mucDo: Number(row.FollowUpRound ?? 1),
      ghiChu: String(row.NoiDung ?? "").trim(),
      ngayCanhBao: row.NgayTao,
      semester: "",
      maCanhBao: Number(row.WarningId),
      followUpRound: Number(row.FollowUpRound ?? 1),
      warningScope: "faculty",
    }));

    return res.json(
      [
        ...academicWarnings,
        ...facultyAcademicWarnings,
        ...studentReminders,
        ...facultyStudentReminders,
      ].sort(
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        (a, b) =>
          new Date(b.ngayCanhBao).getTime() -
          new Date(a.ngayCanhBao).getTime(),
      ),
    );
  } catch (error) {
    console.error("Lỗi GET /api/giangvien/:magv/canhbao:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách cảnh báo sinh viên.",
    });
  }
});

app.post("/api/giangvien/:magv/canhbao/gui-tiep", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const mssv = String(req.body?.MSSV ?? "").trim();
  const maLHP = Number(req.body?.MaLHP);

  if (
    !maGV ||
    maGV.length > 10 ||
    !mssv ||
    mssv.length > 10 ||
    !Number.isInteger(maLHP) ||
    maLHP <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin cảnh báo không hợp lệ.",
    });
  }

  let transaction;
  try {
    transaction = new sql.Transaction(await poolPromise);
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
    const student = await new sql.Request(transaction)
      .input("MaGV", sql.Char(10), maGV)
      .input("MSSV", sql.Char(10), mssv)
      .input("MaLHP", sql.Int, maLHP)
      .query(`
        SELECT TOP (1)
          RTRIM(sv.MSSV) AS MSSV,
          LTRIM(RTRIM(sv.HoTen)) AS HoTen,
          LTRIM(RTRIM(gv.HoTen)) AS TenGiangVien,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          COALESCE(followUps.LastRound, 1) AS LastRound
        FROM LOPHOCPHAN_GIANGVIEN lg
        INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lg.MaGV)
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lg.MaLHP
        INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        OUTER APPLY (
          SELECT MAX(TRY_CONVERT(
            INT,
            REPLACE(nk.TieuDe, N'Cảnh báo học vụ - Đợt ', N'')
          )) AS LastRound
          FROM NHATKYHOATDONG nk WITH (UPDLOCK, HOLDLOCK)
          WHERE RTRIM(nk.MSSV) = RTRIM(sv.MSSV)
            AND nk.LoaiHoatDong = 'CanhBao'
            AND LEFT(nk.TieuDe, LEN(N'Cảnh báo học vụ - Đợt ')) =
                N'Cảnh báo học vụ - Đợt '
            AND CHARINDEX(
              CONCAT(N'[MaLHP: ', CONVERT(NVARCHAR(20), lhp.MaLHP), N']'),
              nk.NoiDung
            ) > 0
        ) followUps
        WHERE RTRIM(lg.MaGV) = @MaGV
          AND lhp.MaLHP = @MaLHP
          AND RTRIM(sv.MSSV) = @MSSV
      `);

    if (!student.recordset.length) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message:
          "Sinh viên không đăng ký lớp học phần được phân công cho giảng viên.",
      });
    }

    const warning = student.recordset[0];
    const round = Number(warning.LastRound) + 1;
    const title = `Cảnh báo học vụ - Đợt ${round}`;
    const content =
      `Giảng viên ${String(warning.TenGiangVien).trim()} gửi cảnh báo học vụ đợt ${round} ` +
      `cho ${String(warning.HoTen).trim()} (${mssv}), học phần ` +
      `${String(warning.MaMon).trim()} - ${String(warning.TenMonHoc).trim()}. ` +
      `[MaLHP: ${maLHP}]`;

    const inserted = await new sql.Request(transaction)
      .input("MSSV", sql.Char(10), mssv)
      .input("TieuDe", sql.NVarChar(200), title)
      .input("NoiDung", sql.NVarChar(1000), content)
      .query(`
        INSERT INTO NHATKYHOATDONG
          (MaAdmin, MSSV, LoaiHoatDong, TieuDe, NoiDung)
        OUTPUT INSERTED.MaNhatKy AS id, INSERTED.NgayTao AS happenedAt
        VALUES (NULL, @MSSV, 'CanhBao', @TieuDe, @NoiDung);
      `);

    await transaction.commit();
    return res.status(201).json({
      success: true,
      round,
      id: Number(inserted.recordset[0].id),
      happenedAt: inserted.recordset[0].happenedAt,
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Lỗi rollback khi gửi cảnh báo học vụ:", rollbackError);
      }
    }
    console.error("Lỗi POST /api/giangvien/:magv/canhbao/gui-tiep:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể lưu lần gửi cảnh báo tiếp theo.",
    });
  }
});

app.post("/api/giangvien/:magv/nhacnho", async (req, res) => {
  const maGV = String(req.params.magv ?? "").trim();
  const mssv = String(req.body?.MSSV ?? "").trim();
  const maLHP = Number(req.body?.MaLHP);
  const reminderType = String(req.body?.LoaiNhacNho ?? "").trim();

  if (
    !maGV ||
    maGV.length > 10 ||
    !mssv ||
    mssv.length > 10 ||
    !Number.isInteger(maLHP) ||
    maLHP <= 0 ||
    !["Diem", "DiemDanh"].includes(reminderType)
  ) {
    return res.status(400).json({
      success: false,
      message: "Thông tin nhắc nhở không hợp lệ.",
    });
  }

  const title =
    reminderType === "Diem" ? "Nhắc nhở điểm" : "Nhắc nhở điểm danh";

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("MaGV", sql.Char(10), maGV)
      .input("MSSV", sql.Char(10), mssv)
      .input("MaLHP", sql.Int, maLHP)
      .input("TieuDe", sql.NVarChar(200), title)
      .query(`
        INSERT INTO NHATKYHOATDONG
          (MaAdmin, MSSV, LoaiHoatDong, TieuDe, NoiDung)
        OUTPUT
          INSERTED.MaNhatKy AS id,
          INSERTED.TieuDe AS title,
          INSERTED.NoiDung AS text,
          INSERTED.NgayTao AS happenedAt
        SELECT
          NULL,
          RTRIM(sv.MSSV),
          'CanhBao',
          @TieuDe,
          CONCAT(
            N'Giảng viên ', LTRIM(RTRIM(gv.HoTen)),
            N' gửi nhắc nhở ',
            CASE WHEN @TieuDe = N'Nhắc nhở điểm' THEN N'điểm' ELSE N'điểm danh' END,
            N' cho học phần ', RTRIM(mh.MaMon), N' - ',
            LTRIM(RTRIM(mh.TenMonHoc)),
            N' (LHP ', lhp.MaLHP, N').'
          )
        FROM LOPHOCPHAN_GIANGVIEN lg
        INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lg.MaGV)
        INNER JOIN LOPHOCPHAN lhp ON lhp.MaLHP = lg.MaLHP
        INNER JOIN DANGKYHOC dk ON dk.MaLHP = lhp.MaLHP
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = RTRIM(dk.MSSV)
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE RTRIM(lg.MaGV) = @MaGV
          AND lhp.MaLHP = @MaLHP
          AND RTRIM(sv.MSSV) = @MSSV;
      `);

    if (!result.recordset.length) {
      return res.status(404).json({
        success: false,
        message:
          "Không tìm thấy sinh viên đã đăng ký lớp học phần được phân công cho giảng viên.",
      });
    }

    res.status(201).json({
      success: true,
      notification: result.recordset[0],
    });
  } catch (error) {
    console.error("Lỗi POST /api/giangvien/:magv/nhacnho:", error);
    res.status(500).json({
      success: false,
      message: "Không thể gửi nhắc nhở sinh viên.",
    });
  }
});

<<<<<<< HEAD
=======
app.post(
  "/api/giangvien/:magv/sinhvien-khoa/:mssv/nhacnho",
  async (req, res) => {
    const maGV = String(req.params.magv ?? "").trim();
    const mssv = String(req.params.mssv ?? "").trim();
    const reminderType = String(req.body?.LoaiNhacNho ?? "").trim();

    if (
      !maGV ||
      maGV.length > 10 ||
      !mssv ||
      mssv.length > 10 ||
      !["Diem", "DiemDanh"].includes(reminderType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Thông tin nhắc nhở không hợp lệ.",
      });
    }

    const title =
      reminderType === "Diem" ? "Nhắc nhở điểm" : "Nhắc nhở điểm danh";

    try {
      const pool = await poolPromise;
      const roleResult = await pool
        .request()
        .input("MaGV", sql.Char(10), maGV)
        .query(`
        SELECT TOP 1 RTRIM(cvk.MaKhoa) AS MaKhoa, cvk.ChucVu
        FROM CHUCVUKHOA cvk
        WHERE RTRIM(cvk.MaGV) = @MaGV
          AND cvk.ChucVu IN (N'Trưởng khoa', N'Phó khoa')
          AND (cvk.NgayBatDau IS NULL OR cvk.NgayBatDau <= CAST(GETDATE() AS DATE))
          AND (cvk.NgayKetThuc IS NULL OR cvk.NgayKetThuc >= CAST(GETDATE() AS DATE))
        ORDER BY cvk.NgayBatDau DESC, cvk.MaChucVu DESC;
      `);

      if (!roleResult.recordset.length) {
        return res.status(403).json({
          success: false,
          message:
            "Chỉ trưởng khoa hoặc phó khoa đang đương nhiệm mới được gửi nhắc nhở.",
        });
      }

      const facultyCode = String(roleResult.recordset[0].MaKhoa ?? "").trim();
      const result = await pool
        .request()
        .input("MaGV", sql.Char(10), maGV)
        .input("MSSV", sql.Char(10), mssv)
        .input("MaKhoa", sql.Char(10), facultyCode)
        .input(
          "ChucVu",
          sql.NVarChar(30),
          String(roleResult.recordset[0].ChucVu).trim(),
        )
        .input("MaKhoaTag", sql.NVarChar(10), facultyCode)
        .input("MaGVTag", sql.NVarChar(10), maGV)
        .input("LoaiNhacNho", sql.NVarChar(20), reminderType)
        .input("TieuDe", sql.NVarChar(200), title)
        .query(`
        INSERT INTO NHATKYHOATDONG
          (MaAdmin, MSSV, LoaiHoatDong, TieuDe, NoiDung)
        OUTPUT
          INSERTED.MaNhatKy AS id,
          INSERTED.TieuDe AS title,
          INSERTED.NoiDung AS text,
          INSERTED.NgayTao AS happenedAt
        SELECT
          NULL,
          RTRIM(sv.MSSV),
          'CanhBao',
          @TieuDe,
          CONCAT(
            @ChucVu, N' ', LTRIM(RTRIM(gv.HoTen)),
            N' gửi nhắc nhở ',
            CASE WHEN @TieuDe = N'Nhắc nhở điểm' THEN N'điểm' ELSE N'điểm danh' END,
            N' cho sinh viên. ',
            N'[MaKhoa: ', @MaKhoaTag, N'] ',
            N'[MaGV: ', @MaGVTag, N'] ',
            N'[LoaiNhacNho: ', @LoaiNhacNho, N']'
          )
        FROM GIANGVIEN gv
        INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = @MSSV
        INNER JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
        INNER JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(l.MaNganh)
        WHERE RTRIM(gv.MaGV) = @MaGV
          AND RTRIM(n.MaKhoa) = @MaKhoa;
      `);

      if (!result.recordset.length) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy sinh viên thuộc khoa của giảng viên.",
        });
      }

      return res.status(201).json({
        success: true,
        notification: result.recordset[0],
      });
    } catch (error) {
      console.error(
        "Lỗi POST /api/giangvien/:magv/sinhvien-khoa/:mssv/nhacnho:",
        error,
      );
      return res.status(500).json({
        success: false,
        message: "Không thể gửi nhắc nhở sinh viên.",
      });
    }
  },
);

app.post(
  "/api/giangvien/:magv/sinhvien-khoa/:mssv/canhbao",
  async (req, res) => {
    const maGV = String(req.params.magv ?? "").trim();
    const mssv = String(req.params.mssv ?? "").trim();

    if (!maGV || maGV.length > 10 || !mssv || mssv.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Mã giảng viên hoặc mã sinh viên không hợp lệ.",
      });
    }

    let transaction;
    try {
      transaction = new sql.Transaction(await poolPromise);
      await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
      const student = await new sql.Request(transaction)
        .input("MaGV", sql.Char(10), maGV)
        .input("MSSV", sql.Char(10), mssv)
        .query(`
          SELECT TOP 1
            RTRIM(cvk.MaKhoa) AS MaKhoa,
            LTRIM(RTRIM(cvk.ChucVu)) AS ChucVu,
            LTRIM(RTRIM(gv.HoTen)) AS TenGiangVien,
            RTRIM(sv.MSSV) AS MSSV,
            LTRIM(RTRIM(sv.HoTen)) AS HoTen,
            LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
            COALESCE(warnings.LastRound, 0) AS LastRound
          FROM CHUCVUKHOA cvk
          INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(cvk.MaGV)
          INNER JOIN SINHVIEN sv ON RTRIM(sv.MSSV) = @MSSV
          INNER JOIN LOP l ON RTRIM(l.MaLop) = RTRIM(sv.MaLop)
          INNER JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(l.MaNganh)
            AND RTRIM(n.MaKhoa) = RTRIM(cvk.MaKhoa)
          INNER JOIN KHOA k ON RTRIM(k.MaKhoa) = RTRIM(cvk.MaKhoa)
          OUTER APPLY (
            SELECT MAX(TRY_CONVERT(
              INT,
              REPLACE(nk.TieuDe, N'Cảnh báo học vụ - Đợt ', N'')
            )) AS LastRound
            FROM NHATKYHOATDONG nk WITH (UPDLOCK, HOLDLOCK)
            WHERE RTRIM(nk.MSSV) = RTRIM(sv.MSSV)
              AND nk.LoaiHoatDong = 'CanhBao'
              AND LEFT(nk.TieuDe, LEN(N'Cảnh báo học vụ - Đợt ')) =
                  N'Cảnh báo học vụ - Đợt '
              AND CHARINDEX(N'[CanhBaoKhoa: 1]', nk.NoiDung) > 0
              AND CHARINDEX(
                CONCAT(N'[MaKhoa: ', RTRIM(cvk.MaKhoa), N']'),
                nk.NoiDung
              ) > 0
          ) warnings
          WHERE RTRIM(cvk.MaGV) = @MaGV
            AND cvk.ChucVu IN (N'Trưởng khoa', N'Phó khoa')
            AND (cvk.NgayBatDau IS NULL OR cvk.NgayBatDau <= CAST(GETDATE() AS DATE))
            AND (cvk.NgayKetThuc IS NULL OR cvk.NgayKetThuc >= CAST(GETDATE() AS DATE));
        `);

      if (!student.recordset.length) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy sinh viên thuộc khoa hoặc chức vụ khoa không còn hiệu lực.",
        });
      }

      const warning = student.recordset[0];
      const round = Number(warning.LastRound) + 1;
      const title = `Cảnh báo học vụ - Đợt ${round}`;
      const content =
        `${warning.ChucVu} ${String(warning.TenGiangVien).trim()} gửi cảnh báo học vụ đợt ${round} ` +
        `cho ${String(warning.HoTen).trim()} (${mssv}), thuộc khoa ${String(warning.TenKhoa).trim()}. ` +
        `[CanhBaoKhoa: 1] [MaKhoa: ${String(warning.MaKhoa).trim()}] [MaGV: ${maGV}]`;
      const inserted = await new sql.Request(transaction)
        .input("MSSV", sql.Char(10), mssv)
        .input("TieuDe", sql.NVarChar(200), title)
        .input("NoiDung", sql.NVarChar(1000), content)
        .query(`
          INSERT INTO NHATKYHOATDONG
            (MaAdmin, MSSV, LoaiHoatDong, TieuDe, NoiDung)
          OUTPUT
            INSERTED.MaNhatKy AS id,
            INSERTED.TieuDe AS title,
            INSERTED.NoiDung AS text,
            INSERTED.NgayTao AS happenedAt
          VALUES (NULL, @MSSV, 'CanhBao', @TieuDe, @NoiDung);
        `);

      await transaction.commit();
      return res.status(201).json({
        success: true,
        round,
        notification: inserted.recordset[0],
      });
    } catch (error) {
      if (transaction) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error("Lỗi rollback khi gửi cảnh báo khoa:", rollbackError);
        }
      }
      console.error(
        "Lỗi POST /api/giangvien/:magv/sinhvien-khoa/:mssv/canhbao:",
        error,
      );
      return res.status(500).json({
        success: false,
        message: "Không thể lưu cảnh báo sinh viên khoa.",
      });
    }
  },
);

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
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
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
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

<<<<<<< HEAD
=======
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
    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(`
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
      `);

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      notifications: result.recordset.map((row) => ({
        id: Number(row.id),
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
              : row.type === "LichHoc"
                ? "schedule"
                : row.type === "LichThi"
                  ? "exam"
                  : "study",
      })),
      unreadCount: result.recordset.filter((row) => !row.isRead).length,
    });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/thongbao:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải thông báo sinh viên.",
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
      .input("MaNhatKy", sql.Int, notificationId)
      .query(`
        UPDATE NHATKYHOATDONG
        SET DaDoc = 1
        WHERE MaNhatKy = @MaNhatKy
          AND RTRIM(MSSV) = @MSSV;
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

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
// Lấy lịch sử cảnh báo của 1 sinh viên
app.get("/api/sinhvien/:mssv/canhbao", async (req, res) => {
  try {
    const pool = await poolPromise;
    const mssv = req.params.mssv.trim();

    const result = await pool.request().input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT MaCanhBao, MSSV, MucDo, GhiChu, NgayCanhBao
        FROM CANHBAOHOCTV
        WHERE RTRIM(MSSV) = @MSSV
        ORDER BY MucDo ASC;
      `);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Lỗi GET /api/sinhvien/:mssv/canhbao:", err);
    res.status(500).json({ message: "Không lấy được lịch sử cảnh báo." });
  }
});

// Chỉ cập nhật trạng thái cho chức năng "Đã cải thiện" / "Hoàn tác".
// Frontend giữ thay đổi tạm thời và chỉ gọi API này khi admin đăng xuất.
app.patch("/api/sinhvien/:mssv/trangthai", requireAdminSession(), async (req, res) => {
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
      .input("TrangThai", sql.NVarChar(20), trangThai)
      .query(`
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
});

// Gửi cảnh báo mới — mức độ tự tăng dần theo lịch sử hiện có (1 -> 2 -> 3)
app.post("/api/sinhvien/:mssv/canhbao", requireAdminSession(), async (req, res) => {
  const mssv = req.params.mssv.trim();
  const ghiChu = req.body?.GhiChu ? String(req.body.GhiChu).trim() : null;

  try {
    const pool = await poolPromise;

    // Sinh viên phải tồn tại và chưa Thôi học
    const svCheck = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT MSSV, TrangThai,
          LTRIM(RTRIM(CONCAT(Ho, N' ', TenLot, N' ', Ten))) AS HoTen
        FROM SINHVIEN
        WHERE RTRIM(MSSV) = @MSSV;
      `);
    if (svCheck.recordset.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy sinh viên." });
    }
    if (svCheck.recordset[0].TrangThai === "Thôi học") {
      return res.status(409).json({
        message: "Sinh viên đã ở trạng thái Thôi học, không thể cảnh báo thêm.",
      });
    }

    // Xác định mức độ tiếp theo (tối đa 3)
    const existing = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(
        `SELECT MAX(MucDo) AS MaxMucDo FROM CANHBAOHOCTV WHERE RTRIM(MSSV) = @MSSV;`,
      );
    const currentMax = existing.recordset[0].MaxMucDo || 0;
    const mucDoMoi = currentMax + 1;

    if (mucDoMoi > 3) {
      return res.status(409).json({
        message: "Sinh viên đã đạt Mức độ 3, không thể gửi thêm cảnh báo.",
      });
    }

    // Ghi cảnh báo mới
    const insertResult = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MucDo", sql.Int, mucDoMoi)
      .input("GhiChu", sql.NVarChar(500), ghiChu).query(`
        INSERT INTO CANHBAOHOCTV (MSSV, MucDo, GhiChu)
        OUTPUT INSERTED.MaCanhBao, INSERTED.NgayCanhBao
        VALUES (@MSSV, @MucDo, @GhiChu);
      `);

    // Cập nhật trạng thái sinh viên theo mức độ:
    // Mức 1 & 2 -> "Cảnh báo" (mức 2 còn bị giới hạn đăng ký ở /api/dangky)
    // Mức 3 -> "Thôi học" (sẽ bị job dọn dẹp bên dưới tự xóa sau 60 ngày)
    const trangThaiMoi = mucDoMoi >= 3 ? "Thôi học" : "Cảnh báo";
    await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("TrangThai", sql.NVarChar(20), trangThaiMoi)
      .query(
        `UPDATE SINHVIEN SET TrangThai = @TrangThai WHERE RTRIM(MSSV) = @MSSV;`,
      );

    await recordAdminActivity(pool, {
      adminId: req.adminSession.id,
      studentId: mssv,
      type: "CanhBao",
      title: `Cảnh báo học vụ mức ${mucDoMoi}`,
      content: `Đã gửi cảnh báo học vụ mức ${mucDoMoi} cho ${String(svCheck.recordset[0].HoTen).trim()}.${ghiChu ? ` Ghi chú: ${ghiChu}` : ""}`,
    });

    res.status(201).json({
      MaCanhBao: insertResult.recordset[0].MaCanhBao,
      MSSV: mssv,
      MucDo: mucDoMoi,
      GhiChu: ghiChu,
      NgayCanhBao: insertResult.recordset[0].NgayCanhBao,
      TrangThai: trangThaiMoi,
    });
  } catch (err) {
    console.error("❌ Lỗi POST /api/sinhvien/:mssv/canhbao:", err);
    res.status(500).json({ message: "Gửi cảnh báo thất bại." });
  }
});

// ============================================================
// 8c. ĐĂNG KÝ HỌC PHẦN — áp dụng giới hạn khi đang ở Mức cảnh báo 2
// ============================================================

<<<<<<< HEAD
=======
app.get("/api/sinhvien/:mssv/hocphan-mo", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  if (!mssv || mssv.length > 10) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const student = await pool.request()
      .input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT TOP 1 RTRIM(n.MaKhoa) AS MaKhoa
        FROM SINHVIEN sv
        INNER JOIN LOP lop ON RTRIM(lop.MaLop) = RTRIM(sv.MaLop)
        INNER JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(lop.MaNganh)
        WHERE RTRIM(sv.MSSV) = @MSSV
      `);
    if (!student.recordset.length) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy sinh viên hoặc khoa của sinh viên.",
      });
    }

    const result = await pool.request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MaKhoa", sql.Char(10), String(student.recordset[0].MaKhoa).trim())
      .query(`
        SELECT
          lhp.MaLHP,
          RTRIM(mh.MaMon) AS MaMon,
          LTRIM(RTRIM(mh.TenMonHoc)) AS TenMonHoc,
          mh.SoTinChi,
          RTRIM(lhp.MaHocKy) AS MaHocKy,
          LTRIM(RTRIM(hk.TenHocKy)) AS TenHocKy,
          lhp.SoSVToiDa,
          LTRIM(RTRIM(lhp.GhiChu)) AS GhiChu,
          enrollment.SoDaDangKy,
          LTRIM(RTRIM(lhp.PhongHoc)) AS PhongHoc,
          teachers.TenGV,
          meeting.LichHoc,
          CASE WHEN EXISTS (
            SELECT 1 FROM DANGKYHOC dk
            WHERE dk.MaLHP = lhp.MaLHP AND RTRIM(dk.MSSV) = @MSSV
          ) THEN 1 ELSE 0 END AS DaDangKy
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        OUTER APPLY (
          SELECT COUNT(*) AS SoDaDangKy
          FROM DANGKYHOC dk
          WHERE dk.MaLHP = lhp.MaLHP
        ) enrollment
        OUTER APPLY (
          SELECT STRING_AGG(
            CAST(LTRIM(RTRIM(gv.HoTen)) AS NVARCHAR(MAX)), N', '
          ) AS TenGV
          FROM LOPHOCPHAN_GIANGVIEN lgv
          INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lgv.MaGV)
          WHERE lgv.MaLHP = lhp.MaLHP
        ) teachers
        OUTER APPLY (
          SELECT STRING_AGG(
            CAST(CONCAT(
              CONVERT(varchar(10), sessions.NgayCuThe, 103), N' ',
              CONVERT(varchar(5), sessions.GioBatDau, 108), N'-',
              CONVERT(varchar(5), sessions.GioKetThuc, 108),
              CASE WHEN sessions.TenPhong IS NULL THEN N''
                ELSE CONCAT(N' · ', sessions.TenPhong) END
            ) AS NVARCHAR(MAX)), N' | '
          ) AS LichHoc
          FROM (
            SELECT DISTINCT lh.NgayCuThe, lh.GioBatDau, lh.GioKetThuc,
              LTRIM(RTRIM(ph.TenPhong)) AS TenPhong
            FROM LICHHOC lh
            LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lh.MaPhong)
            WHERE lh.MaLHP = lhp.MaLHP
          ) sessions
        ) meeting
        WHERE RTRIM(mh.MaKhoa) = @MaKhoa
          AND LTRIM(RTRIM(lhp.TrangThai)) = N'Đang mở'
        ORDER BY hk.NgayBatDau, lhp.MaLHP
      `);

    res.set("Cache-Control", "no-store");
    return res.json({
      success: true,
      courses: result.recordset.map((row) => ({
        maLhp: Number(row.MaLHP),
        courseCode: String(row.MaMon ?? "").trim(),
        courseName: String(row.TenMonHoc ?? "").trim(),
        credits: Number(row.SoTinChi ?? 0),
        semesterCode: String(row.MaHocKy ?? "").trim(),
        semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
        slots: Number(row.SoSVToiDa ?? 0),
        enrolled: Number(row.SoDaDangKy ?? 0),
        note: String(row.GhiChu ?? "").trim(),
        teacher: String(row.TenGV ?? "").trim() || "Chưa phân công",
        time: String(row.LichHoc ?? "").trim() || "Chưa xếp lịch",
        room: String(row.PhongHoc ?? "").trim() || "Chưa xếp phòng",
        registered: Boolean(row.DaDangKy),
      })),
    });
  } catch (error) {
    console.error("Lỗi GET /api/sinhvien/:mssv/hocphan-mo:", error);
    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách học phần mở.",
    });
  }
});

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
// Danh sách học phần sinh viên đã đăng ký
app.get("/api/dangky/:mssv", async (req, res) => {
  try {
    const pool = await poolPromise;
<<<<<<< HEAD
    const mssv = req.params.mssv.trim();
=======
    const mssv = String(req.params.mssv ?? "").trim();
    if (!mssv || mssv.length > 10) {
      return res.status(400).json({ success: false, message: "Mã sinh viên không hợp lệ." });
    }
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb

    const result = await pool.request().input("MSSV", sql.Char(10), mssv)
      .query(`
        SELECT d.MaDK, d.MaLHP, d.NgayDangKy,
<<<<<<< HEAD
               m.TenMonHoc, m.SoTinChi, lhp.MaHocKy
        FROM DANGKYHOC d
        JOIN LOPHOCPHAN lhp ON lhp.MaLHP = d.MaLHP
        JOIN MONHOC m ON m.MaMon = lhp.MaMon
=======
               RTRIM(m.MaMon) AS MaMon, m.TenMonHoc, m.SoTinChi,
               lhp.MaHocKy, hk.TenHocKy, lhp.SoSVToiDa,
               LTRIM(RTRIM(lhp.GhiChu)) AS GhiChu,
               LTRIM(RTRIM(lhp.PhongHoc)) AS PhongHoc,
               teachers.TenGV, meeting.LichHoc
        FROM DANGKYHOC d
        JOIN LOPHOCPHAN lhp ON lhp.MaLHP = d.MaLHP
        JOIN MONHOC m ON m.MaMon = lhp.MaMon
        LEFT JOIN HOCKY hk ON RTRIM(hk.MaHocKy) = RTRIM(lhp.MaHocKy)
        OUTER APPLY (
          SELECT STRING_AGG(
            CAST(LTRIM(RTRIM(gv.HoTen)) AS NVARCHAR(MAX)), N', '
          ) AS TenGV
          FROM LOPHOCPHAN_GIANGVIEN lgv
          INNER JOIN GIANGVIEN gv ON RTRIM(gv.MaGV) = RTRIM(lgv.MaGV)
          WHERE lgv.MaLHP = lhp.MaLHP
        ) teachers
        OUTER APPLY (
          SELECT STRING_AGG(
            CAST(CONCAT(
              CONVERT(varchar(10), sessions.NgayCuThe, 103), N' ',
              CONVERT(varchar(5), sessions.GioBatDau, 108), N'-',
              CONVERT(varchar(5), sessions.GioKetThuc, 108),
              CASE WHEN sessions.TenPhong IS NULL THEN N''
                ELSE CONCAT(N' · ', sessions.TenPhong) END
            ) AS NVARCHAR(MAX)), N' | '
          ) AS LichHoc
          FROM (
            SELECT DISTINCT lh.NgayCuThe, lh.GioBatDau, lh.GioKetThuc,
              LTRIM(RTRIM(ph.TenPhong)) AS TenPhong
            FROM LICHHOC lh
            LEFT JOIN PHONGHOC ph ON RTRIM(ph.MaPhong) = RTRIM(lh.MaPhong)
            WHERE lh.MaLHP = lhp.MaLHP
          ) sessions
        ) meeting
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        WHERE RTRIM(d.MSSV) = @MSSV
        ORDER BY d.NgayDangKy DESC;
      `);

<<<<<<< HEAD
    res.json(result.recordset);
=======
    res.set("Cache-Control", "no-store");
    res.json(result.recordset.map((row) => ({
      maLhp: Number(row.MaLHP),
      courseCode: String(row.MaMon ?? "").trim(),
      courseName: String(row.TenMonHoc ?? "").trim(),
      credits: Number(row.SoTinChi ?? 0),
      semesterCode: String(row.MaHocKy ?? "").trim(),
      semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
      slots: Number(row.SoSVToiDa ?? 0),
      note: String(row.GhiChu ?? "").trim(),
      teacher: String(row.TenGV ?? "").trim() || "Chưa phân công",
      time: String(row.LichHoc ?? "").trim() || "Chưa xếp lịch",
      room: String(row.PhongHoc ?? "").trim() || "Chưa xếp phòng",
      registeredAt: row.NgayDangKy,
    })));
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  } catch (err) {
    console.error("❌ Lỗi GET /api/dangky/:mssv:", err);
    res.status(500).json({ message: "Không lấy được danh sách đăng ký." });
  }
});

// Đăng ký 1 học phần
app.post("/api/dangky", async (req, res) => {
  const mssv = String(req.body?.MSSV || "").trim();
  const maLHP = Number(req.body?.MaLHP);

<<<<<<< HEAD
  if (!mssv || !maLHP) {
    return res.status(400).json({ message: "Thiếu MSSV hoặc MaLHP." });
=======
  if (!mssv || mssv.length > 10 || !Number.isInteger(maLHP) || maLHP < 1) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên hoặc mã lớp học phần không hợp lệ.",
    });
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  }

  try {
    const pool = await poolPromise;

    const sv = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
<<<<<<< HEAD
      .query(`SELECT TrangThai FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV;`);
=======
      .query(`
        SELECT sv.TrangThai, RTRIM(n.MaKhoa) AS MaKhoa
        FROM SINHVIEN sv
        LEFT JOIN LOP lop ON RTRIM(lop.MaLop) = RTRIM(sv.MaLop)
        LEFT JOIN NGANH n ON RTRIM(n.MaNganh) = RTRIM(lop.MaNganh)
        WHERE RTRIM(sv.MSSV) = @MSSV;
      `);
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    if (sv.recordset.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy sinh viên." });
    }
    if (sv.recordset[0].TrangThai === "Thôi học") {
      return res.status(409).json({
        message: "Sinh viên đã thôi học, không thể đăng ký học phần.",
      });
    }

    const lhp = await pool.request().input("MaLHP", sql.Int, maLHP).query(`
        SELECT MaLHP, MaHocKy, SoSVToiDa, TrangThai,
          (SELECT COUNT(*) FROM DANGKYHOC d WHERE d.MaLHP = LOPHOCPHAN.MaLHP) AS SoDaDangKy
        FROM LOPHOCPHAN WHERE MaLHP = @MaLHP;
      `);
    if (lhp.recordset.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy lớp học phần." });
    }
    const section = lhp.recordset[0];
<<<<<<< HEAD
    if (String(section.TrangThai || "").trim() === "Đã kết thúc") {
=======
    const faculty = await pool.request()
      .input("MaLHP", sql.Int, maLHP)
      .query(`
        SELECT RTRIM(mh.MaKhoa) AS MaKhoa
        FROM LOPHOCPHAN lhp
        INNER JOIN MONHOC mh ON RTRIM(mh.MaMon) = RTRIM(lhp.MaMon)
        WHERE lhp.MaLHP = @MaLHP;
      `);
    const studentFacultyCode = String(sv.recordset[0].MaKhoa ?? "").trim();
    const courseFacultyCode = String(faculty.recordset[0]?.MaKhoa ?? "").trim();
    if (!studentFacultyCode || !courseFacultyCode) {
      return res.status(409).json({
        message: "Không xác định được khoa của sinh viên hoặc học phần.",
      });
    }
    if (studentFacultyCode !== courseFacultyCode) {
      return res.status(403).json({
        message: "Sinh viên chỉ được đăng ký học phần thuộc khoa của mình.",
      });
    }
    const sectionStatus = String(section.TrangThai ?? "").trim();
    if (sectionStatus === "Đã đóng") {
      return res.status(409).json({
        message: "Lớp học phần đã đóng, không thể đăng ký.",
      });
    }
    if (sectionStatus === "Đã kết thúc") {
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      return res
        .status(409)
        .json({ message: "Lớp học phần đã kết thúc, không thể đăng ký." });
    }
<<<<<<< HEAD
=======
    if (sectionStatus !== "Đang mở") {
      return res.status(409).json({
        message: "Lớp học phần hiện không mở đăng ký.",
      });
    }
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    if (section.SoDaDangKy >= section.SoSVToiDa) {
      return res.status(409).json({ message: "Lớp học phần đã đầy." });
    }

    // Kiểm tra mức cảnh báo hiện tại — Mức 2 giới hạn số học phần/kỳ
    const canhBao = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .query(
        `SELECT MAX(MucDo) AS MaxMucDo FROM CANHBAOHOCTV WHERE RTRIM(MSSV) = @MSSV;`,
      );
    const mucDoHienTai = canhBao.recordset[0].MaxMucDo || 0;

    if (mucDoHienTai === 2) {
      const daDangKyKy = await pool
        .request()
        .input("MSSV", sql.Char(10), mssv)
        .input("MaHocKy", sql.Char(10), section.MaHocKy).query(`
          SELECT COUNT(*) AS SoLuong
          FROM DANGKYHOC d
          JOIN LOPHOCPHAN l ON l.MaLHP = d.MaLHP
          WHERE RTRIM(d.MSSV) = @MSSV AND l.MaHocKy = @MaHocKy;
        `);
      if (daDangKyKy.recordset[0].SoLuong >= GIOI_HAN_LHP_MUCDO_2) {
        return res.status(409).json({
          message: `Sinh viên đang ở Mức cảnh báo 2, chỉ được đăng ký tối đa ${GIOI_HAN_LHP_MUCDO_2} học phần/học kỳ để tập trung cải thiện điểm.`,
        });
      }
    }

    const insert = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MaLHP", sql.Int, maLHP).query(`
        INSERT INTO DANGKYHOC (MSSV, MaLHP)
        OUTPUT INSERTED.MaDK, INSERTED.NgayDangKy
        VALUES (@MSSV, @MaLHP);
      `);

    res.status(201).json({
      MaDK: insert.recordset[0].MaDK,
      MSSV: mssv,
      MaLHP: maLHP,
      NgayDangKy: insert.recordset[0].NgayDangKy,
    });
  } catch (err) {
    console.error("❌ Lỗi POST /api/dangky:", err);
    if (err.number === 2627 || err.number === 2601) {
      return res
        .status(409)
        .json({ message: "Sinh viên đã đăng ký học phần này rồi." });
    }
    res.status(500).json({ message: "Đăng ký học phần thất bại." });
  }
});

<<<<<<< HEAD
=======
app.delete("/api/dangky/:mssv/:malhp", async (req, res) => {
  const mssv = String(req.params.mssv ?? "").trim();
  const maLHP = Number(req.params.malhp);
  if (!mssv || mssv.length > 10 || !Number.isInteger(maLHP) || maLHP < 1) {
    return res.status(400).json({
      success: false,
      message: "Mã sinh viên hoặc mã lớp học phần không hợp lệ.",
    });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input("MSSV", sql.Char(10), mssv)
      .input("MaLHP", sql.Int, maLHP)
      .query(`
        DELETE dk
        OUTPUT DELETED.MaDK
        FROM DANGKYHOC dk
        WHERE RTRIM(dk.MSSV) = @MSSV
          AND dk.MaLHP = @MaLHP
          AND NOT EXISTS (
            SELECT 1 FROM DIEM d WHERE d.MaDK = dk.MaDK
          );
      `);
    if (!result.recordset.length) {
      const registration = await pool.request()
        .input("MSSV", sql.Char(10), mssv)
        .input("MaLHP", sql.Int, maLHP)
        .query(`
          SELECT TOP 1
            CASE WHEN EXISTS (
              SELECT 1 FROM DIEM d WHERE d.MaDK = dk.MaDK
            ) THEN 1 ELSE 0 END AS HasGrade
          FROM DANGKYHOC dk
          WHERE RTRIM(dk.MSSV) = @MSSV AND dk.MaLHP = @MaLHP;
        `);
      if (registration.recordset[0]?.HasGrade) {
        return res.status(409).json({
          success: false,
          message: "Không thể hủy học phần đã có điểm.",
        });
      }
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đăng ký học phần.",
      });
    }
    res.json({ success: true, message: "Đã hủy đăng ký học phần." });
  } catch (error) {
    console.error("Lỗi DELETE /api/dangky/:mssv/:malhp:", error);
    res.status(500).json({
      success: false,
      message: "Hủy đăng ký học phần thất bại.",
    });
  }
});

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
// ============================================================
// 8d. JOB TỰ ĐỘNG XÓA SINH VIÊN "THÔI HỌC" SAU 60 NGÀY (Mức cảnh báo 3)
// ============================================================
async function xoaSinhVienThoiHocQuaHan() {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("SoNgay", sql.Int, SO_NGAY_TU_DONG_XOA).query(`
        SELECT DISTINCT sv.MSSV
        FROM SINHVIEN sv
        JOIN CANHBAOHOCTV cb
          ON RTRIM(cb.MSSV) = RTRIM(sv.MSSV) AND cb.MucDo = 3
        WHERE sv.TrangThai = N'Thôi học'
          AND cb.NgayCanhBao <= DATEADD(day, -@SoNgay, GETDATE());
      `);

    for (const row of result.recordset) {
      await pool
        .request()
        .input("MSSV", sql.Char(10), row.MSSV)
        .query(`DELETE FROM SINHVIEN WHERE RTRIM(MSSV) = @MSSV;`);
      console.log(
        `🗑️ Đã tự động xóa sinh viên ${row.MSSV} (Thôi học quá ${SO_NGAY_TU_DONG_XOA} ngày).`,
      );
    }
  } catch (err) {
    console.error("❌ Lỗi job tự động xóa sinh viên Thôi học:", err);
  }
}

// Chạy kiểm tra 1 lần khi khởi động, sau đó lặp lại mỗi 24 giờ
xoaSinhVienThoiHocQuaHan();
setInterval(xoaSinhVienThoiHocQuaHan, 24 * 60 * 60 * 1000);

// ============================================================
// 9. KHỞI ĐỘNG SERVER
// ============================================================

app.listen(5000, "0.0.0.0", () => {
  console.log("🚀 Backend API đang chạy tại http://0.0.0.0:5000");
<<<<<<< HEAD
  console.log("🌐 Backend LAN: http://192.168.1.14:5000");
=======
  const lanAddresses = Object.values(os.networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter((address) => address.family === "IPv4" && !address.internal)
    .map((address) => address.address);
  for (const address of new Set(lanAddresses)) {
    console.log(`🌐 Backend LAN: http://${address}:5000`);
  }
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
});
