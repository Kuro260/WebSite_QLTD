const express = require("express");
const cors = require("cors");
const { sql, poolPromise } = require("./db.cjs");

const app = express();

app.use(cors());
app.use(express.json());

// ============================================================
// 1. API KIỂM TRA SERVER
// ============================================================

app.get("/api/test", (req, res) => {
  res.json({
    message: "Server Node.js đang chạy tốt!",
  });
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

app.get("/api/sinhvien", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        sv.*,
        l.TenLop,
        k.TenKhoa
      FROM SINHVIEN sv
      LEFT JOIN LOP l
        ON RTRIM(sv.MaLop) = RTRIM(l.MaLop)
      LEFT JOIN NGANH n
        ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
      LEFT JOIN KHOA k
        ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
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
    });
  } catch (err) {
    console.error("❌ Lỗi đăng nhập admin:", err);

    return res.status(500).json({
      success: false,

      message: "Lỗi máy chủ hoặc cơ sở dữ liệu.",
    });
  }
});
// ============================================================
// 4. API THÊM SINH VIÊN
// ============================================================

app.post("/api/sinhvien", async (req, res) => {
  try {
    const { MSSV, HoTen, Email, NgaySinh, MatKhau, MaLop, NamHoc, TrangThai } =
      req.body;

    // Kiểm tra dữ liệu bắt buộc
    if (!MSSV || !HoTen || !Email || !MatKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ MSSV, họ tên, email và mật khẩu.",
      });
    }

    const pool = await poolPromise;

    await pool
      .request()
      .input("MSSV", sql.Char(10), MSSV.trim())
      .input("HoTen", sql.NVarChar(100), HoTen.trim())
      .input("Email", sql.VarChar(100), Email.trim())
      .input("NgaySinh", sql.Date, parseVietnameseDate(NgaySinh))
      .input("MatKhau", sql.VarChar(255), MatKhau)
      .input("MaLop", sql.Char(10), MaLop ? MaLop.trim() : null)
      .input("NamHoc", sql.Int, NamHoc || null)
      .input("TrangThai", sql.NVarChar(20), TrangThai || "Hoạt động").query(`
        INSERT INTO SINHVIEN
        (
          MSSV,
          HoTen,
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
          @HoTen,
          @Email,
          @NgaySinh,
          @MatKhau,
          @MaLop,
          @NamHoc,
          @TrangThai
        )
      `);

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

app.put("/api/sinhvien/:mssv", async (req, res) => {
  try {
    const mssv = req.params.mssv;

    const { HoTen, Email, NgaySinh, MatKhau, MaLop, NamHoc, TrangThai } =
      req.body;

    if (!HoTen || !Email) {
      return res.status(400).json({
        success: false,
        message: "Họ tên và email không được để trống.",
      });
    }

    const pool = await poolPromise;

    const result = await pool
      .request()
      .input("MSSV", sql.Char(10), mssv.trim())
      .input("HoTen", sql.NVarChar(100), HoTen.trim())
      .input("Email", sql.VarChar(100), Email.trim())
      .input("NgaySinh", sql.Date, NgaySinh || null)
      .input("MatKhau", sql.VarChar(255), MatKhau || null)
      .input("MaLop", sql.Char(10), MaLop ? MaLop.trim() : null)
      .input("NamHoc", sql.Int, NamHoc || null)
      .input("TrangThai", sql.NVarChar(20), TrangThai || "Hoạt động").query(`
        UPDATE SINHVIEN
        SET
          HoTen = @HoTen,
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

app.delete("/api/sinhvien/:mssv", async (req, res) => {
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

    if (!MaGV || !HoTen || !Email || !MatKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ Mã GV, Họ tên, Email và Mật khẩu.",
      });
    }

    const cleanMaGV = String(MaGV).trim();
    const cleanHoTen = String(HoTen).trim();
    const cleanEmail = String(Email).trim().toLowerCase();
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
      .input("MatKhau", sql.VarChar(255), String(MatKhau))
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

    if (!maGV || !HoTen || !Email) {
      return res.status(400).json({
        success: false,
        message: "Mã GV, Họ tên và Email là bắt buộc.",
      });
    }

    const cleanEmail = String(Email).trim().toLowerCase();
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
      .input("MatKhau", sql.VarChar(255), MatKhau ? String(MatKhau) : "123456")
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
          MatKhau = @MatKhau,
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

// ============================================================
// 8B. API MÔN HỌC & PHÂN CÔNG GIẢNG DẠY (GIẢNG VIÊN - BỘ MÔN)
// ============================================================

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

// 2) Lấy danh sách phân công giảng dạy
app.get("/api/phancong", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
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
        LTRIM(RTRIM(lp.PhongHoc)) AS PhongHoc,
        LTRIM(RTRIM(lp.TrangThai)) AS TrangThai
      FROM LOPHOCPHAN_GIANGVIEN lg
      INNER JOIN LOPHOCPHAN lp ON lg.MaLHP = lp.MaLHP
      INNER JOIN MONHOC mh ON RTRIM(lp.MaMon) = RTRIM(mh.MaMon)
      INNER JOIN GIANGVIEN gv ON RTRIM(lg.MaGV) = RTRIM(gv.MaGV)
      LEFT JOIN KHOA k ON RTRIM(gv.MaKhoa) = RTRIM(k.MaKhoa)
      LEFT JOIN HOCKY hk ON RTRIM(lp.MaHocKy) = RTRIM(hk.MaHocKy)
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
        SELECT TOP 1 RTRIM(MaGV) AS MaGV, HoTen
        FROM GIANGVIEN
        WHERE RTRIM(MaGV) = @MaGV;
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
          SELECT TOP 1 RTRIM(MaMon) AS MaMon, TenMonHoc
          FROM MONHOC
          WHERE RTRIM(MaMon) = @MaMon;
        `);

      if (checkMon.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: `Không tìm thấy môn học với mã ${cleanMaMon}.`,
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
        SELECT TOP 1 MaLHP, RTRIM(MaMon) AS MaMon
        FROM LOPHOCPHAN
        WHERE MaLHP = @MaLHP;
      `);

    if (checkLHP.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lớp học phần.",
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
// 9. KHỞI ĐỘNG SERVER
// ============================================================

// ============================================================
// API QUẢN LÝ NGÀNH
// ============================================================

app.get("/api/nganh", async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool.request().query(`
      SELECT
        RTRIM(n.MaNganh) AS MaNganh,
        LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
        RTRIM(n.MaKhoa) AS MaKhoa,
        LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
        n.SoTinChiTotNghiep,
        n.ThoiGianDaoTao,
        COUNT(l.MaLop) AS SoLop
      FROM NGANH n
      LEFT JOIN KHOA k
        ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
      LEFT JOIN LOP l
        ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
      GROUP BY
        n.MaNganh, n.TenNganh, n.MaKhoa, k.TenKhoa,
        n.SoTinChiTotNghiep, n.ThoiGianDaoTao
      ORDER BY n.MaNganh;
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Lỗi GET /api/nganh:", err);
    res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách ngành.",
    });
  }
});

app.get("/api/nganh/:manganh", async (req, res) => {
  try {
    const maNganh = String(req.params.manganh || "").trim();

    const pool = await poolPromise;
    const result = await pool.request().input("MaNganh", sql.Char(10), maNganh)
      .query(`
        SELECT
          RTRIM(n.MaNganh) AS MaNganh,
          LTRIM(RTRIM(n.TenNganh)) AS TenNganh,
          RTRIM(n.MaKhoa) AS MaKhoa,
          LTRIM(RTRIM(k.TenKhoa)) AS TenKhoa,
          n.SoTinChiTotNghiep,
          n.ThoiGianDaoTao,
          COUNT(l.MaLop) AS SoLop
        FROM NGANH n
        LEFT JOIN KHOA k ON RTRIM(n.MaKhoa) = RTRIM(k.MaKhoa)
        LEFT JOIN LOP l ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
        WHERE RTRIM(n.MaNganh) = @MaNganh
        GROUP BY
          n.MaNganh, n.TenNganh, n.MaKhoa, k.TenKhoa,
          n.SoTinChiTotNghiep, n.ThoiGianDaoTao;
      `);

    if (!result.recordset.length) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy ngành ${maNganh}.`,
      });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    console.error("❌ Lỗi GET /api/nganh/:manganh:", err);
    res.status(500).json({
      success: false,
      message: "Không thể lấy thông tin ngành.",
    });
  }
});

app.post("/api/nganh", async (req, res) => {
  try {
    const maNganh = String(req.body.MaNganh ?? "").trim();
    const tenNganh = String(req.body.TenNganh ?? "").trim();
    const maKhoa = String(req.body.MaKhoa ?? "").trim();
    const soTinChi = Number(req.body.SoTinChiTotNghiep ?? 140);
    const thoiGian = Number(req.body.ThoiGianDaoTao ?? 4);

    if (!maNganh || !tenNganh || !maKhoa) {
      return res.status(400).json({
        success: false,
        message: "Mã ngành, tên ngành và khoa là bắt buộc.",
      });
    }

    const pool = await poolPromise;

    const khoa = await pool.request().input("MaKhoa", sql.Char(10), maKhoa)
      .query(`
        SELECT TOP 1 MaKhoa
        FROM KHOA
        WHERE RTRIM(MaKhoa) = @MaKhoa;
      `);

    if (!khoa.recordset.length) {
      return res.status(400).json({
        success: false,
        message: `Không tìm thấy khoa ${maKhoa}.`,
      });
    }

    await pool
      .request()
      .input("MaNganh", sql.Char(10), maNganh)
      .input("TenNganh", sql.NVarChar(100), tenNganh)
      .input("MaKhoa", sql.Char(10), maKhoa)
      .input("SoTinChiTotNghiep", sql.Int, soTinChi)
      .input("ThoiGianDaoTao", sql.Int, thoiGian).query(`
        INSERT INTO NGANH
          (MaNganh, TenNganh, MaKhoa, SoTinChiTotNghiep, ThoiGianDaoTao)
        VALUES
          (@MaNganh, @TenNganh, @MaKhoa, @SoTinChiTotNghiep, @ThoiGianDaoTao);
      `);

    res.status(201).json({
      success: true,
      message: "Thêm ngành thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi POST /api/nganh:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã ngành đã tồn tại.",
      });
    }

    if (err.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Mã khoa không tồn tại.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể thêm ngành.",
    });
  }
});

app.put("/api/nganh/:manganh", async (req, res) => {
  try {
    const oldMaNganh = String(req.params.manganh || "").trim();
    const maNganh = String(req.body.MaNganh ?? oldMaNganh).trim();
    const tenNganh = String(req.body.TenNganh ?? "").trim();
    const maKhoa = String(req.body.MaKhoa ?? "").trim();
    const soTinChi = Number(req.body.SoTinChiTotNghiep ?? 140);
    const thoiGian = Number(req.body.ThoiGianDaoTao ?? 4);

    if (!oldMaNganh || !maNganh || !tenNganh || !maKhoa) {
      return res.status(400).json({
        success: false,
        message: "Mã ngành, tên ngành và khoa là bắt buộc.",
      });
    }

    const pool = await poolPromise;

    const khoa = await pool.request().input("MaKhoa", sql.Char(10), maKhoa)
      .query(`
        SELECT TOP 1 MaKhoa FROM KHOA
        WHERE RTRIM(MaKhoa) = @MaKhoa;
      `);

    if (!khoa.recordset.length) {
      return res.status(400).json({
        success: false,
        message: `Không tìm thấy khoa ${maKhoa}.`,
      });
    }

    const exists = await pool
      .request()
      .input("MaNganh", sql.Char(10), oldMaNganh).query(`
        SELECT TOP 1 MaNganh FROM NGANH
        WHERE RTRIM(MaNganh) = @MaNganh;
      `);

    if (!exists.recordset.length) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy ngành ${oldMaNganh}.`,
      });
    }

    await pool
      .request()
      .input("OldMaNganh", sql.Char(10), oldMaNganh)
      .input("MaNganh", sql.Char(10), maNganh)
      .input("TenNganh", sql.NVarChar(100), tenNganh)
      .input("MaKhoa", sql.Char(10), maKhoa)
      .input("SoTinChiTotNghiep", sql.Int, soTinChi)
      .input("ThoiGianDaoTao", sql.Int, thoiGian).query(`
        UPDATE NGANH
        SET
          MaNganh = @MaNganh,
          TenNganh = @TenNganh,
          MaKhoa = @MaKhoa,
          SoTinChiTotNghiep = @SoTinChiTotNghiep,
          ThoiGianDaoTao = @ThoiGianDaoTao
        WHERE RTRIM(MaNganh) = @OldMaNganh;
      `);

    res.json({
      success: true,
      message: "Cập nhật ngành thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi PUT /api/nganh:", err);

    if (err.number === 2627 || err.number === 2601) {
      return res.status(409).json({
        success: false,
        message: "Mã ngành mới đã tồn tại.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật ngành.",
    });
  }
});

app.delete("/api/nganh/:manganh", async (req, res) => {
  try {
    const maNganh = String(req.params.manganh || "").trim();
    const pool = await poolPromise;

    const check = await pool.request().input("MaNganh", sql.Char(10), maNganh)
      .query(`
        SELECT COUNT(l.MaLop) AS SoLop
        FROM NGANH n
        LEFT JOIN LOP l ON RTRIM(l.MaNganh) = RTRIM(n.MaNganh)
        WHERE RTRIM(n.MaNganh) = @MaNganh;
      `);

    if (!check.recordset.length) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy ngành ${maNganh}.`,
      });
    }

    const soLop = Number(check.recordset[0].SoLop || 0);

    if (soLop > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa ngành vì đang có ${soLop} lớp sử dụng ngành này.`,
      });
    }

    await pool.request().input("MaNganh", sql.Char(10), maNganh).query(`
        DELETE FROM NGANH
        WHERE RTRIM(MaNganh) = @MaNganh;
      `);

    res.json({
      success: true,
      message: "Xóa ngành thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi DELETE /api/nganh:", err);

    if (err.number === 547) {
      return res.status(409).json({
        success: false,
        message: "Không thể xóa ngành vì đang có dữ liệu liên quan.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể xóa ngành.",
    });
  }
});

app.listen(5000, "0.0.0.0", () => {
  console.log("🚀 Backend API đang chạy tại http://0.0.0.0:5000");
  console.log("🌐 Backend LAN: http://192.168.1.14:5000");
});
