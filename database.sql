create database WebSiteQuanLySinhVien
go
use WebSiteQuanLySinhVien
go

-- ============================================================
CREATE TABLE QUANTRIVIEN (
    MaAdmin         INT IDENTITY(1,1) PRIMARY KEY,
    HoTen           NVARCHAR(100) NOT NULL,
    TenTaiKhoan     VARCHAR(50)   NOT NULL UNIQUE,
    MatKhau         VARCHAR(255)  NOT NULL,
    VaiTro          VARCHAR(20)   DEFAULT 'Staff Admin' CHECK (VaiTro IN ('System Master','Staff Admin')),
    NgayTao         DATETIME2     DEFAULT GETDATE()
);

CREATE TABLE KHOA (
    MaKhoa          CHAR(10)      PRIMARY KEY,
    TenKhoa         NVARCHAR(100) NOT NULL,
    MoTa            NVARCHAR(MAX),
    NgayThanhLap    DATE
);

CREATE TABLE NGANH (
    MaNganh             CHAR(10)      PRIMARY KEY,
    TenNganh            NVARCHAR(100) NOT NULL,
    MaKhoa              CHAR(10)      REFERENCES KHOA(MaKhoa) ON UPDATE CASCADE ON DELETE NO ACTION NOT NULL,
    SoTinChiTotNghiep   INT           DEFAULT 140,
    ThoiGianDaoTao      INT           DEFAULT 4
);

CREATE TABLE GIANGVIEN (
    MaGV            CHAR(10)      PRIMARY KEY,
    HoTen           NVARCHAR(100) NOT NULL,
    Email           VARCHAR(100)  NOT NULL UNIQUE,
    NgaySinh        DATE,
    DienThoai       VARCHAR(15),
    MatKhau         VARCHAR(255)  NOT NULL,
    MaKhoa          CHAR(10)      REFERENCES KHOA(MaKhoa) ON UPDATE CASCADE ON DELETE SET NULL,
    HocHamHocVi     NVARCHAR(50),
    TrangThai       NVARCHAR(20)  DEFAULT N'Hoạt động' CHECK (TrangThai IN (N'Hoạt động', N'Đình chỉ')),
    NgayTao         DATETIME2     DEFAULT GETDATE()
);

CREATE TABLE CHUCVUKHOA (
    MaChucVu       INT IDENTITY(1,1) PRIMARY KEY,
    MaKhoa         CHAR(10) NOT NULL,
    MaGV           CHAR(10) NOT NULL,
    ChucVu         NVARCHAR(30) NOT NULL,
    NgayBatDau     DATE NOT NULL,
    NgayKetThuc    DATE NULL,

    CONSTRAINT FK_ChucVuKhoa_Khoa
        FOREIGN KEY (MaKhoa)
        REFERENCES KHOA(MaKhoa)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT FK_ChucVuKhoa_GiangVien
        FOREIGN KEY (MaGV)
        REFERENCES GIANGVIEN(MaGV)
        ON DELETE CASCADE,

    CONSTRAINT CK_ChucVuKhoa_ChucVu
        CHECK (ChucVu IN (N'Trưởng khoa', N'Phó khoa')),

    CONSTRAINT CK_ChucVuKhoa_Ngay
        CHECK (NgayKetThuc IS NULL OR NgayKetThuc >= NgayBatDau)
);

CREATE TABLE LOP (
    MaLop           CHAR(10)      PRIMARY KEY,
    TenLop          NVARCHAR(50)  NOT NULL,
    Khoa_Hoc        VARCHAR(20),
    MaNganh         CHAR(10)      REFERENCES NGANH(MaNganh) ON UPDATE CASCADE ON DELETE NO ACTION NOT NULL,
    MaGVCN          CHAR(10)      REFERENCES GIANGVIEN(MaGV) ON UPDATE NO ACTION ON DELETE SET NULL
);

CREATE TABLE SINHVIEN (
    MSSV            CHAR(10)      PRIMARY KEY,
    HoTen           NVARCHAR(100) NOT NULL,
    Email           VARCHAR(100)  NOT NULL UNIQUE,
    NgaySinh        DATE,
    MatKhau         VARCHAR(255)  NOT NULL,
    MaLop           CHAR(10)      REFERENCES LOP(MaLop) ON UPDATE CASCADE ON DELETE SET NULL,
    NamHoc          INT,
    TrangThai       NVARCHAR(20)  DEFAULT N'Hoạt động' CHECK (TrangThai IN (N'Hoạt động', N'Cảnh báo', N'Đình chỉ', N'Bảo lưu', N'Tốt nghiệp', N'Thôi học')),
    NgayTao         DATETIME2     DEFAULT GETDATE()
);


CREATE TABLE CANHBAOHOCTV (
    MaCanhBao       INT IDENTITY(1,1) PRIMARY KEY,

    MSSV            CHAR(10) NOT NULL,

    MucDo           INT NOT NULL,

    GhiChu          NVARCHAR(500),

    NgayCanhBao     DATETIME2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_CanhBaoHocVu_SinhVien
        FOREIGN KEY (MSSV)
        REFERENCES SINHVIEN(MSSV)
        ON DELETE CASCADE,

    CONSTRAINT CK_CanhBaoHocVu_MucDo
        CHECK (MucDo IN (1, 2, 3)),

    CONSTRAINT UC_CanhBaoHocVu_MSSV_MucDo
        UNIQUE (MSSV, MucDo)
);

CREATE TABLE HOCKY (
    MaHocKy         CHAR(10)      PRIMARY KEY,
    TenHocKy        NVARCHAR(50)  NOT NULL,
    NgayBatDau      DATE,
    NgayKetThuc     DATE
);

CREATE TABLE MONHOC (
    MaMon           CHAR(10)      PRIMARY KEY,
    TenMonHoc       NVARCHAR(150) NOT NULL,
    SoTinChi        INT           NOT NULL DEFAULT 3,
    MaKhoa          CHAR(10)      REFERENCES KHOA(MaKhoa) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE LOPHOCPHAN (
    MaLHP           INT IDENTITY(1,1) PRIMARY KEY,
    MaMon           CHAR(10)      REFERENCES MONHOC(MaMon) ON UPDATE CASCADE ON DELETE NO ACTION NOT NULL,
    MaHocKy         CHAR(10)      REFERENCES HOCKY(MaHocKy) ON UPDATE CASCADE ON DELETE NO ACTION NOT NULL,
    SoSVToiDa       INT           DEFAULT 60,
    PhongHoc        NVARCHAR(20),
    TrangThai       NVARCHAR(20)  DEFAULT N'đang mở' CHECK (TrangThai IN (N'Chưa mở', N'Đang mở', N'Đã kết thúc'))
);

CREATE TABLE LOPHOCPHAN_GIANGVIEN (
    MaLHP           INT           REFERENCES LOPHOCPHAN(MaLHP) ON DELETE CASCADE NOT NULL,
    MaGV            CHAR(10)      REFERENCES GIANGVIEN(MaGV) ON DELETE CASCADE NOT NULL,
    VaiTro          NVARCHAR(30)  DEFAULT N'Chính',
    PRIMARY KEY (MaLHP, MaGV)
);

CREATE TABLE DANGKYHOC (
    MaDK            INT IDENTITY(1,1) PRIMARY KEY,
    MSSV            CHAR(10)      REFERENCES SINHVIEN(MSSV) ON DELETE CASCADE NOT NULL,
    MaLHP           INT           REFERENCES LOPHOCPHAN(MaLHP) ON DELETE CASCADE NOT NULL,
    NgayDangKy      DATETIME2     DEFAULT GETDATE(),
    CONSTRAINT UC_DangKy UNIQUE (MSSV, MaLHP)
);

CREATE TABLE DIEM (
    MaDiem          INT IDENTITY(1,1) PRIMARY KEY,
    MaDK            INT REFERENCES DANGKYHOC(MaDK) ON DELETE CASCADE NOT NULL UNIQUE,
    DiemChuyenCan   DECIMAL(3,1),
    DiemGiuaKy      DECIMAL(3,1),
    DiemCuoiKy      DECIMAL(3,1),
    DiemTongKet     DECIMAL(3,1),
    NgayCapNhat     DATETIME2 DEFAULT GETDATE(),

    CONSTRAINT CK_Diem_ChuyenCan CHECK (DiemChuyenCan BETWEEN 0 AND 10),
    CONSTRAINT CK_Diem_GiuaKy CHECK (DiemGiuaKy BETWEEN 0 AND 10),
    CONSTRAINT CK_Diem_CuoiKy CHECK (DiemCuoiKy BETWEEN 0 AND 10),
    CONSTRAINT CK_Diem_TongKet CHECK (DiemTongKet BETWEEN 0 AND 10)
);

CREATE TABLE LICHHOC (
    MaLich          INT IDENTITY(1,1) PRIMARY KEY,
    MaLHP           INT           REFERENCES LOPHOCPHAN(MaLHP) ON DELETE CASCADE,
    MaLop           CHAR(10)      REFERENCES LOP(MaLop) ON DELETE NO ACTION,
    NgayCuThe       DATE,
    GioBatDau       TIME          NOT NULL,
    GioKetThuc      TIME          NOT NULL,
    PhongHoc        NVARCHAR(20),
    LoaiTiet        NVARCHAR(20)  DEFAULT N'Lý thuyết' CHECK (LoaiTiet IN (N'Lý Thuyết', N'Thực hành'))
   
);

CREATE TABLE LICHTHI (
    MaLichThi       INT IDENTITY(1,1) PRIMARY KEY,
    MaLHP           INT REFERENCES LOPHOCPHAN(MaLHP) ON DELETE CASCADE NOT NULL,
    NgayThi         DATE NOT NULL,
    GioBatDau       TIME NOT NULL,
    GioKetThuc      TIME NOT NULL,
    PhongThi        NVARCHAR(20),
    HinhThucThi     NVARCHAR(30) DEFAULT N'Tự luận'
        CHECK (HinhThucThi IN (N'Tự luận', N'Trắc nghiệm', N'Thực hành'))
   
);

-- ============================================================
-- 1. DỮ LIỆU QUẢN TRỊ VIÊN
-- Mật khẩu mặc định: 123456
-- ============================================================
INSERT INTO QUANTRIVIEN (HoTen, TenTaiKhoan, MatKhau, VaiTro) VALUES
(N'Nguyễn Văn Quản Lý', 'admin', '123456', 'System Master'),
(N'Trần Thị Giáo Vũ', 'giaovu', '123456', 'Staff Admin');

-- ============================================================
-- 2. DỮ LIỆU KHOA
-- ============================================================
INSERT INTO KHOA (MaKhoa, TenKhoa, MoTa, NgayThanhLap)
VALUES
('KTDT', N'Khoa Kỹ thuật Điện – Điện tử',
 N'Đào tạo Kỹ thuật điện, Điện tử viễn thông, Điều khiển và tự động hóa',
 '2007-06-10'),

('KHMT', N'Khoa Khoa học Máy tính',
 N'Đào tạo Khoa học máy tính, Trí tuệ nhân tạo, Khoa học dữ liệu',
 '2009-09-01'),

('HTTT', N'Khoa Hệ thống Thông tin',
 N'Đào tạo Hệ thống thông tin, Cơ sở dữ liệu và Quản trị hệ thống',
 '2010-08-20'),

('QTKD', N'Khoa Quản trị Kinh doanh',
 N'Đào tạo Quản trị kinh doanh, Marketing và Quản trị doanh nghiệp',
 '2007-09-15'),

('ToanTin', N'Khoa Toán – Tin học',
 N'Đào tạo Toán học, Toán ứng dụng và Tin học',
 '2006-08-25');
-- ============================================================
-- 3. DỮ LIỆU NGÀNH
-- ============================================================
INSERT INTO NGANH (MaNganh, TenNganh, MaKhoa, SoTinChiTotNghiep, ThoiGianDaoTao) VALUES
('SE', N'Kỹ thuật Phần mềm', 'CNTT', 145, 4),
('IT', N'Công nghệ Thông tin', 'CNTT', 140, 4),
('BA', N'Quản trị Kinh doanh', 'KT', 135, 4),
('ENG', N'Ngôn ngữ Anh', 'NgoaiNgu', 130, 4);

-- ============================================================
-- 4. DỮ LIỆU GIẢNG VIÊN
-- Mật khẩu mặc định: 123456
-- ============================================================
INSERT INTO GIANGVIEN (MaGV, HoTen, Email, NgaySinh, DienThoai, MatKhau, MaKhoa, HocHamHocVi, TrangThai) VALUES
('GV001', N'PGS.TS Nguyễn Văn A', 'nguyenvana@university.edu.vn', '1978-05-12', '0905123456', '123456', 'CNTT', N'Phó Giáo sư', N'Hoạt động'),
('GV002', N'TS. Trần Thị B', 'tranthib@university.edu.vn', '1985-11-20', '0905654321', '123456', 'CNTT', N'Tiến sĩ', N'Hoạt động'),
('GV003', N'ThS. Lê Hoàng C', 'lehoangc@university.edu.vn', '1990-02-15', '0914112233', '123456', 'KT', N'Thạc sĩ', N'Hoạt động'),
('GV004', N'ThS. Phạm Thị D', 'phamthid@university.edu.vn', '1992-08-08', '0988776655', '123456', 'NgoaiNgu', N'Thạc sĩ', N'Hoạt động');

-- ============================================================
-- 5. DỮ LIỆU CHỨC VỤ KHOA
-- ============================================================
INSERT INTO CHUCVUKHOA (MaKhoa, MaGV, ChucVu, NgayBatDau) VALUES
('CNTT', 'GV001', N'Trưởng khoa', '2020-01-01'),
('KT', 'GV003', N'Trưởng khoa', '2021-06-01');

-- ============================================================
-- 6. DỮ LIỆU LỚP SỰ PHẠM / CHÍNH KHÓA
-- ============================================================
INSERT INTO LOP (MaLop, TenLop, Khoa_Hoc, MaNganh, MaGVCN) VALUES
('CTK48A', N'Kỹ thuật phần mềm K48A', 'K48', 'SE', 'GV001'),
('CTK48B', N'Công nghệ thông tin K48B', 'K48', 'IT', 'GV002'),
('QTK48A', N'Quản trị kinh doanh K48A', 'K48', 'BA', 'GV003');

-- ============================================================
-- 7. DỮ LIỆU SINH VIÊN
-- Mật khẩu mặc định: 123456
-- ============================================================
INSERT INTO SINHVIEN (MSSV, HoTen, Email, NgaySinh, MatKhau, MaLop, NamHoc, TrangThai) VALUES
('2110001', N'Nguyễn Anh Dũng', '2110001@student.edu.vn', '2003-04-10', '123456', 'CTK48A', 3, N'Hoạt động'),
('2110002', N'Trần Bích Phương', '2110002@student.edu.vn', '2003-09-18', '123456', 'CTK48A', 3, N'Hoạt động'),
('2110003', N'Lê Minh Cường', '2110003@student.edu.vn', '2003-12-05', '123456', 'CTK48B', 3, N'Hoạt động'),
('2110004', N'Phạm Thu Thảo', '2110004@student.edu.vn', '2003-01-22', '123456', 'QTK48A', 3, N'Hoạt động');

-- ============================================================
-- 8. DỮ LIỆU HỌC KỲ
-- ============================================================
INSERT INTO HOCKY (MaHocKy, TenHocKy, NgayBatDau, NgayKetThuc) VALUES
('HK2025_1', N'Học kỳ 1 (2025-2026)', '2025-09-01', '2026-01-15'),
('HK2025_2', N'Học kỳ 2 (2025-2026)', '2026-02-01', '2026-06-15');

-- ============================================================
-- 9. DỮ LIỆU MÔN HỌC
-- ============================================================
INSERT INTO MONHOC (MaMon, TenMonHoc, SoTinChi, MaKhoa) VALUES
('CSDL01', N'Cơ sở dữ liệu', 3, 'CNTT'),
('LTTQ01', N'Lập trình trực quan (C#)', 3, 'CNTT'),
('KTDC01', N'Kinh tế học đại cương', 2, 'KT'),
('ENG01', N'Tiếng Anh chuyên ngành', 2, 'NgoaiNgu');

-- ============================================================
-- 10. DỮ LIỆU LỚP HỌC PHẦN
-- ============================================================
INSERT INTO LOPHOCPHAN (MaMon, MaHocKy, SoSVToiDa, PhongHoc, TrangThai) VALUES
('CSDL01', 'HK2025_1', 60, 'A12.101', N'Đang mở'),
('LTTQ01', 'HK2025_1', 50, 'A12.102', N'Đang mở'),
('KTDC01', 'HK2025_1', 80, 'B11.201', N'Đang mở');

-- ============================================================
-- 11. PHÂN CÔNG GIẢNG VIÊN DẠY LHP
-- ============================================================
INSERT INTO LOPHOCPHAN_GIANGVIEN (MaLHP, MaGV, VaiTro) VALUES
(1, 'GV001', N'Chính'),
(2, 'GV002', N'Chính'),
(3, 'GV003', N'Chính');

-- ============================================================
-- 12. DỮ LIỆU ĐĂNG KÝ HỌC
-- ============================================================
INSERT INTO DANGKYHOC (MSSV, MaLHP) VALUES
('2110001', 1),
('2110001', 2),
('2110002', 1),
('2110003', 2),
('2110004', 3);

-- ============================================================
-- 13. DỮ LIỆU ĐIỂM
-- ============================================================
INSERT INTO DIEM (MaDK, DiemChuyenCan, DiemGiuaKy, DiemCuoiKy, DiemTongKet) VALUES
(1, 9.0, 8.5, 8.0, 8.3),
(2, 10.0, 9.0, 9.5, 9.3),
(3, 8.0, 7.5, 7.0, 7.3),
(4, 9.5, 8.0, 8.5, 8.5);

-- ============================================================
-- 14. DỮ LIỆU LỊCH HỌC
-- ============================================================
INSERT INTO LICHHOC (MaLHP, MaLop, NgayCuThe, GioBatDau, GioKetThuc, PhongHoc, LoaiTiet) VALUES
(1, 'CTK48A', '2025-09-15', '07:00:00', '10:30:00', 'A12.101', N'Lý Thuyết'),
(2, 'CTK48A', '2025-09-16', '13:00:00', '16:30:00', 'A12.102', N'Thực hành');

-- ============================================================
-- 15. DỮ LIỆU LỊCH THI
-- ============================================================
INSERT INTO LICHTHI (MaLHP, NgayThi, GioBatDau, GioKetThuc, PhongThi, HinhThucThi) VALUES
(1, '2026-01-05', '08:00:00', '09:30:00', 'A12.101', N'Thực hành'),
(2, '2026-01-07', '13:30:00', '15:00:00', 'A12.102', N'Thực hành');


USE WebSiteQuanLySinhVien;
GO



SELECT * FROM SINHVIEN
select * from KHOA