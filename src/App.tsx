import { useState, useEffect, useMemo } from "react";
import type { CSSProperties, Dispatch, SetStateAction, FormEvent } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import "./login.css";
import Dashboard from "./Dashboard";
import TeacherDashboard from "./TeacherDashboard";
import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";
import {
  INITIAL_TEACHERS,
  INITIAL_COURSES,
  INITIAL_SCHEDULE,
  INITIAL_EXAMS,
  INITIAL_ADMINS,
  INITIAL_FACULTIES,
  INITIAL_MAJORS,
  INITIAL_CLASS_GROUPS,
  INITIAL_COURSE_SECTIONS,
  INITIAL_GRADES,
  calculateStudentGpa,
  type StudentAccount,
  type TeacherAccount,
  type Course,
  type ScheduleEntry,
  type Classroom,
  type ExamEntry,
  type AdminAccount,
  type Faculty,
  type Major,
  type ClassGroup,
  type CourseSection,
  type StudentGrade,
} from "./store";

export type TeachingAssignment = {
  MaLHP: number;
  MaGV: string;
  HoTen: string;
  VaiTro?: string;
  MaMon: string;
  TenMonHoc: string;
  SoTinChi?: number;
  MaKhoa?: string;
  TenKhoa?: string;
  MaHocKy?: string;
  TenHocKy?: string;
  PhongHoc?: string;
  TrangThai?: string;
};

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function saveStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

// Backend API: dùng cùng hostname với trang web.
// Ví dụ mở bằng 192.168.1.14 thì frontend sẽ gọi 192.168.1.14:5000,
// tránh trường hợp browser ở máy khác gọi nhầm localhost của chính máy đó.
const API_BASE = `http://${window.location.hostname}:5000`;
const TEACHER_SESSION_KEY = "et_teacher_session";
<<<<<<< HEAD
=======
const STUDENT_SESSION_KEY = "et_student_session";
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
const adminAuthHeaders = () => ({
  Authorization:
    "Bearer " + (localStorage.getItem("et_admin_session") || ""),
});

type Role = "student" | "teacher";

function clearTeacherSession() {
  try {
    sessionStorage.removeItem(TEACHER_SESSION_KEY);
  } catch (error) {
    console.error("Không thể xóa phiên giảng viên:", error);
  }
}

function restoreTeacherSession(): TeacherAccount | undefined {
  try {
    const saved = sessionStorage.getItem(TEACHER_SESSION_KEY);
    if (!saved) return undefined;

    const account = JSON.parse(saved) as Partial<TeacherAccount>;
    if (
      typeof account.id !== "string" ||
      !account.id.trim() ||
      typeof account.name !== "string" ||
      !account.name.trim() ||
      typeof account.email !== "string" ||
      !account.email.trim() ||
      account.status !== "active"
    ) {
      clearTeacherSession();
      return undefined;
    }

    return {
      id: account.id,
      name: account.name,
      email: account.email,
      password: "",
      faculty: typeof account.faculty === "string" ? account.faculty : "",
      title: typeof account.title === "string" ? account.title : "",
      activeCourses: Number.isFinite(account.activeCourses)
        ? Number(account.activeCourses)
        : 0,
      status: "active",
      createdAt: typeof account.createdAt === "string" ? account.createdAt : "",
      dateOfBirth:
        typeof account.dateOfBirth === "string" ? account.dateOfBirth : "",
      phone: typeof account.phone === "string" ? account.phone : "",
    };
  } catch (error) {
    console.error("Không thể khôi phục phiên giảng viên:", error);
    clearTeacherSession();
    return undefined;
  }
}

const PANELS = {
  student: {
    accentColor: "#06b6d4",
    tag: "Cổng sinh viên",
    headline: (
      <>
        Theo dõi hành trình{" "}
        <em style={{ color: "#06b6d4", fontStyle: "normal" }}>học tập</em> của
        bạn mọi lúc, mọi nơi.
      </>
    ),
    desc: "Nắm bắt tiến độ từng môn học, điểm số, tín chỉ tích lũy và mục tiêu tốt nghiệp — tất cả trên một nền tảng duy nhất.",
    quote:
      '"Cảnh báo học vụ xuất hiện đúng lúc giúp tôi chủ động cải thiện kết quả học tập sớm hơn."',
    captionImg: "Theo dõi tiến độ học tập theo thời gian thực",
    imgSrc:
      "https://images.unsplash.com/photo-1758270704763-22072a90d3b6?w=700&h=440&fit=crop&auto=format",
    imgAlt: "Sinh viên trong giảng đường",
  },
  teacher: {
    accentColor: "#4ade80",
    tag: "Cổng giảng viên",
    headline: (
      <>
        Quản lý lớp học &{" "}
        <em style={{ color: "#4ade80", fontStyle: "normal" }}>đánh giá</em> sinh
        viên hiệu quả hơn.
      </>
    ),
    desc: "Theo dõi điểm số, chuyên cần, tiến độ từng sinh viên và tổng hợp báo cáo lớp học chỉ trong vài giây.",
    quote:
      '"Theo dõi tiến độ học tập, đồng hành cùng sinh viên trên hành trình phát triển."',
    captionImg: "Quản lý lớp học & đánh giá sinh viên hiệu quả",
    imgSrc:
      "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=700&h=440&fit=crop&auto=format",
    imgAlt: "Giảng viên trong lớp học",
  },
};

const COLORS = {
  student: {
    primary: "#3b4fd8",
    primaryDark: "#2535b0",
    ring: "rgba(59,79,216,0.1)",
    shadow: "rgba(59,79,216,0.35)",
    gradient: "linear-gradient(135deg, #3b4fd8 0%, #1a237e 100%)",
    pillShadow: "rgba(59,79,216,0.14)",
    switcherColor: "#3b4fd8",
  },
  teacher: {
    primary: "#16a34a",
    primaryDark: "#15803d",
    ring: "rgba(22,163,74,0.1)",
    shadow: "rgba(22,163,74,0.35)",
    gradient: "linear-gradient(135deg, #16a34a 0%, #14532d 100%)",
    pillShadow: "rgba(22,163,74,0.14)",
    switcherColor: "#16a34a",
  },
};

// Component Trang Đăng Nhập Sinh viên / Giảng viên (Đã xóa nút Admin)
function LoginPage({
  students,
  teachers,
  setLoggedInStudent,
<<<<<<< HEAD
=======
  setStudentSessionReady,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  setLoggedInTeacher,
}: {
  students: StudentAccount[];
  teachers: TeacherAccount[];
  setLoggedInStudent: (s: StudentAccount) => void;
<<<<<<< HEAD
=======
  setStudentSessionReady: (ready: boolean) => void;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  setLoggedInTeacher: (t: TeacherAccount) => void;
}) {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [remember, setRemember] = useState(false);

  const isStudent = role === "student";
  const panel = PANELS[role];
  const colors = COLORS[role];

  const cssVars = {
    "--lp-accent": panel.accentColor,
    "--lp-primary": colors.primary,
    "--lp-ring": colors.ring,
  } as CSSProperties;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoading(true);

    if (role === "teacher") {
      try {
        const response = await fetch(`${API_BASE}/api/giangvien/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = (await response.json().catch(() => null)) as
          | {
              success?: boolean;
              message?: string;
              teacher?: Record<string, unknown>;
            }
          | null;

        if (!response.ok || !data?.success) {
          setLoginError(
            data?.message || "Email/mã giảng viên hoặc mật khẩu không đúng.",
          );
          return;
        }

        const row = data.teacher;
        const id = String(row?.MaGV ?? "").trim();
        const name = String(row?.HoTen ?? "").trim();
        const teacherEmail = String(row?.Email ?? "").trim();
        if (!row || !id || !name || !teacherEmail) {
          setLoginError("Máy chủ trả về thông tin giảng viên không hợp lệ.");
          return;
        }

        const knownTeacher = teachers.find((teacher) => teacher.id === id);
        const apiActiveCourses = Number(row.ActiveCourses);
        const isoDate = row.NgaySinh ? String(row.NgaySinh).slice(0, 10) : "";
        const [year, month, day] = isoDate.split("-");
        const account: TeacherAccount = {
          id,
          name,
          email: teacherEmail,
          password: "",
          faculty: String(row.TenKhoa ?? row.MaKhoa ?? "").trim(),
          title: String(row.HocHamHocVi ?? "").trim(),
          activeCourses: Number.isFinite(apiActiveCourses)
            ? apiActiveCourses
            : (knownTeacher?.activeCourses ?? 0),
          status: String(row.TrangThai ?? "").trim() === "Đình chỉ"
            ? "suspended"
            : "active",
          createdAt:
            knownTeacher?.createdAt ?? new Date().toLocaleDateString("vi-VN"),
          dateOfBirth:
            year && month && day ? `${day}/${month}/${year}` : isoDate,
          phone: String(row.DienThoai ?? "").trim(),
        };

        sessionStorage.setItem(
          TEACHER_SESSION_KEY,
          JSON.stringify({ ...account, password: undefined }),
        );
        setLoggedInTeacher(account);
        navigate("/teacher/dashboard");
      } catch (error) {
        console.error("Lỗi gọi API đăng nhập giảng viên:", error);
        setLoginError(error instanceof TypeError
          ? "Không thể kết nối tới máy chủ. Hãy kiểm tra Backend Server."
          : "Không thể lưu phiên đăng nhập giảng viên trong trình duyệt.");
      } finally {
        setLoading(false);
      }
      return;
    }

    setTimeout(() => {
      setLoading(false);
      const found = students.find(
        (s) =>
          (s.email === email || s.id === email) &&
          s.password === password &&
          s.status !== "suspended",
      );
      if (found) {
<<<<<<< HEAD
        setLoggedInStudent(found);
=======
        try {
        if (remember) {
          localStorage.setItem(STUDENT_SESSION_KEY, found.id);
          sessionStorage.removeItem(STUDENT_SESSION_KEY);
        } else {
          sessionStorage.setItem(STUDENT_SESSION_KEY, found.id);
          localStorage.removeItem(STUDENT_SESSION_KEY);
        }
      } catch (error) {
          console.error("Không thể lưu phiên đăng nhập sinh viên:", error);
          setLoginError("Không thể lưu phiên đăng nhập trong trình duyệt.");
          return;
        }
        setLoggedInStudent(found);
        setStudentSessionReady(true);
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        navigate("/dashboard");
      } else {
        setLoginError(
          "Email/MSSV hoặc mật khẩu không đúng, hoặc tài khoản chưa được kích hoạt.",
        );
      }
    }, 1000);
  };

  const switchRole = (r: Role) => {
    setRole(r);
    setEmail("");
    setPassword("");
    setLoginError("");
    setLoading(false);
  };

  return (
    <div className="lp-wrapper" style={cssVars}>
      {/* ── LEFT PANEL ── */}
      <div className="lp-left">
        <div
          className="animated-gradient-student absolute inset-0"
          style={{
            opacity: isStudent ? 1 : 0,
            transition: "opacity 0.7s ease",
          }}
        />
        <div
          className="animated-gradient-teacher absolute inset-0"
          style={{
            opacity: isStudent ? 0 : 1,
            transition: "opacity 0.7s ease",
          }}
        />
        <div className="lp-fade" />

        <div className="lp-dots">
          <svg width="100%" height="100%">
            <defs>
              <pattern
                id="lp-dots"
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="14" cy="14" r="1.4" fill="white" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#lp-dots)" />
          </svg>
        </div>

        <div
          className="lp-orb"
          style={{
            width: 300,
            height: 300,
            top: -80,
            right: -80,
            background: `radial-gradient(circle, ${panel.accentColor}22 0%, transparent 70%)`,
          }}
        />
        <div
          className="lp-orb"
          style={{
            width: 220,
            height: 220,
            bottom: 60,
            left: -40,
            background: `radial-gradient(circle, ${panel.accentColor}18 0%, transparent 70%)`,
          }}
        />

        <div className="lp-logo" style={{ position: "relative", zIndex: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 6,
            }}
          >
            <div
              className="lp-logo-icon"
              style={{
                background: `linear-gradient(135deg, ${panel.accentColor},${colors.primary})`,
              }}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c0 0 2 3 6 3s6-3 6-3v-5" />
              </svg>
            </div>
            <span className="lp-logo-name">StudentHub</span>
          </div>
          <p className="lp-logo-sub">Hệ thống theo dõi tiến độ học tập</p>
        </div>

        <div className="lp-hero">
          <p className="lp-tag" style={{ color: panel.accentColor }}>
            {panel.tag}
          </p>
          <h1 className="lp-headline">{panel.headline}</h1>
          <p className="lp-desc">{panel.desc}</p>
          <div className="lp-illustration">
            <img
              src={PANELS.student.imgSrc}
              alt={PANELS.student.imgAlt}
              style={{ opacity: isStudent ? 1 : 0 }}
            />
            <img
              src={PANELS.teacher.imgSrc}
              alt={PANELS.teacher.imgAlt}
              style={{ opacity: isStudent ? 0 : 1 }}
            />
            <div className="lp-illustration-overlay" />
            <p className="lp-caption" style={{ opacity: isStudent ? 1 : 0 }}>
              {PANELS.student.captionImg}
            </p>
            <p className="lp-caption" style={{ opacity: isStudent ? 0 : 1 }}>
              {PANELS.teacher.captionImg}
            </p>
          </div>
        </div>

        <div className="lp-quote-wrap">
          <div className="lp-quote-line" />
          <p className="lp-quote">{panel.quote}</p>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="lp-right">
        <div className="lp-form-wrap">
          {/* Mobile logo */}
          <div className="lp-mobile-logo">
            <div
              className="lp-mobile-logo-icon"
              style={{
                background: `linear-gradient(135deg, ${panel.accentColor},${colors.primary})`,
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c0 0 2 3 6 3s6-3 6-3v-5" />
              </svg>
            </div>
            <span className="lp-mobile-logo-name">StudentHub</span>
          </div>

          {/* Tab switcher */}
          <div className="lp-switcher">
            <div
              className="lp-switcher-pill"
              style={{
                left: isStudent ? 4 : "calc(50% + 2px)",
                boxShadow: `0 1px 6px ${colors.pillShadow}`,
              }}
            />
            <button
              className="lp-switcher-btn"
              onClick={() => switchRole("student")}
              style={{ color: isStudent ? colors.switcherColor : "#94a3b8" }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
              Sinh viên
            </button>
            <button
              className="lp-switcher-btn"
              onClick={() => switchRole("teacher")}
              style={{ color: !isStudent ? colors.switcherColor : "#94a3b8" }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Giảng viên
            </button>
          </div>

          {/* Heading */}
          <div className="lp-heading">
            <h2 className="lp-title">
              {isStudent ? "Đăng nhập sinh viên" : "Đăng nhập giảng viên"}
            </h2>
            <p className="lp-subtitle">
              {isStudent
                ? "Nhập MSSV và mật khẩu để xem tiến độ học tập của bạn"
                : "Nhập email giảng viên để quản lý lớp học và sinh viên"}
            </p>
          </div>

          {/* Form */}
          <form className="lp-form" onSubmit={handleSubmit}>
            <div className="lp-field">
              <label>{isStudent ? "Email / MSSV" : "Email giảng viên"}</label>
              <div className="lp-input-wrap">
                <span className="lp-input-icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <input
                  className="lp-input"
                  type="text"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setLoginError("");
                  }}
                  placeholder={
                    isStudent
                      ? "sv@student.edu.vn hoặc MSSV"
                      : "gv@university.edu.vn"
                  }
                  required
                />
              </div>
            </div>

            <div className="lp-field">
              <div className="lp-field-row">
                <label>Mật khẩu</label>
                <a href="#" className="lp-forgot">
                  Quên mật khẩu?
                </a>
              </div>
              <div className="lp-input-wrap">
                <span className="lp-input-icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  className="lp-input lp-input-pr"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="Nhập mật khẩu"
                  required
                />
                <button
                  type="button"
                  className="lp-eye"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Login error */}
            {loginError && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: "0.78rem",
                  color: "#ef4444",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: 10,
                  padding: "8px 12px",
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {loginError}
              </div>
            )}

            {/* Remember */}
            <div className="lp-remember">
              <button
                type="button"
                className="lp-checkbox"
                onClick={() => setRemember(!remember)}
                style={{
                  background: remember ? colors.primary : "#fff",
                  outline: `1.5px solid ${remember ? colors.primary : "#e2e6f3"}`,
                }}
              >
                {remember && (
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="white"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="2,6 5,9 10,3" />
                  </svg>
                )}
              </button>
              <span>Ghi nhớ đăng nhập</span>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="lp-submit"
              disabled={loading}
              style={{
                background: loading ? "#94a3b8" : colors.gradient,
                boxShadow: loading ? "none" : `0 4px 16px ${colors.shadow}`,
              }}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  Đang đăng nhập...
                </>
              ) : (
                <>
                  {isStudent ? "Đăng nhập" : "Vào cổng giảng viên"}
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="lp-divider">
            <div className="lp-divider-line" />
            <span>hoặc đăng nhập qua</span>
            <div className="lp-divider-line" />
          </div>

          {/* SSO */}
          <div className="lp-sso">
<<<<<<< HEAD
            <button type="button" className="lp-sso-btn">
=======
            <button
              type="button"
              className="lp-sso-btn"
              onClick={() => window.location.assign("https://accounts.google.com/")}
            >
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
              <svg width="17" height="17" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
<<<<<<< HEAD
              Google
            </button>
            <button type="button" className="lp-sso-btn">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <rect
                  width="18"
                  height="18"
                  x="3"
                  y="3"
                  rx="3"
                  fill="#0078d4"
                />
                <rect
                  width="7.5"
                  height="7.5"
                  x="4.5"
                  y="4.5"
                  rx="1"
                  fill="white"
                />
                <rect
                  width="7.5"
                  height="7.5"
                  x="13.5"
                  y="4.5"
                  rx="1"
                  fill="white"
                  opacity="0.7"
                />
                <rect
                  width="7.5"
                  height="7.5"
                  x="4.5"
                  y="13.5"
                  rx="1"
                  fill="white"
                  opacity="0.7"
                />
                <rect
                  width="7.5"
                  height="7.5"
                  x="13.5"
                  y="13.5"
                  rx="1"
                  fill="white"
                  opacity="0.4"
                />
              </svg>
              Microsoft
            </button>
          </div>

          {/* Footer */}
          <div className="lp-footer">
            <p
              style={{
                opacity: isStudent ? 1 : 0,
                pointerEvents: isStudent ? "auto" : "none",
              }}
            >
              Chưa có tài khoản? <a href="#">Liên hệ phòng đào tạo</a>
            </p>
            <p
              style={{
                opacity: isStudent ? 0 : 1,
                pointerEvents: isStudent ? "none" : "auto",
              }}
            >
              Cần hỗ trợ tài khoản?{" "}
              <a href="#" style={{ color: "#16a34a" }}>
                Liên hệ phòng đào tạo
              </a>
            </p>
=======
              Tiếp tục với Google
            </button>
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
          </div>

          <p className="lp-terms">
            Bằng cách đăng nhập, bạn đồng ý với{" "}
            <a href="#">Điều khoản sử dụng</a> và{" "}
            <a href="#">Chính sách bảo mật</a>
          </p>
        </div>
      </div>
    </div>
  );
}

// Component AdminLoginWrapper
function AdminLoginWrapper({
  admins,
  setAdmins,
  setLoggedInAdminId,
<<<<<<< HEAD
  setAdminSessionReady,
  loadAdminsFromApi,
  loadGradesFromApi,
=======
  setAdminSessionError,
  setAdminSessionReady,
  loadAdminsFromApi,
  loadGradesFromApi,
  loadExamsFromApi,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
}: {
  admins: AdminAccount[];
  setAdmins: Dispatch<SetStateAction<AdminAccount[]>>;
  setLoggedInAdminId: (id: string) => void;
<<<<<<< HEAD
  setAdminSessionReady: (ready: boolean) => void;
  loadAdminsFromApi: () => Promise<void>;
  loadGradesFromApi: () => Promise<void>;
=======
  setAdminSessionError: (message: string) => void;
  setAdminSessionReady: (ready: boolean) => void;
  loadAdminsFromApi: () => Promise<void>;
  loadGradesFromApi: () => Promise<void>;
  loadExamsFromApi: () => Promise<void>;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
}) {
  const navigate = useNavigate();

  // AdminLogin.tsx đăng nhập trực tiếp bằng SQL Server API.
  // Khi API trả về admin thành công, lưu admin vào state của App
  // rồi chuyển sang dashboard.
  const handleAdminLoginSuccess = (admin: {
    MaAdmin: number;
    HoTen: string;
    TenTaiKhoan: string;
    VaiTro: string;
  }) => {
    console.log("✅ APP NHẬN ADMIN TỪ SQL SERVER:", admin);

    const adminId = String(admin.MaAdmin);
    const existingAdmin = admins.find((item) => item.id === adminId);
    const loggedInAdmin: AdminAccount = {
      id: adminId,
      name: admin.HoTen,
      username: admin.TenTaiKhoan,
      password: "",
      role: admin.VaiTro === "System Master" ? "master" : "staff",
      createdAt:
        existingAdmin?.createdAt || new Date().toLocaleDateString("vi-VN"),
    };

    setAdmins((previous) =>
      previous.some((item) => item.id === adminId)
        ? previous.map((item) => (item.id === adminId ? loggedInAdmin : item))
        : [...previous, loggedInAdmin],
    );
    setLoggedInAdminId(adminId);
<<<<<<< HEAD
    setAdminSessionReady(true);
    void loadAdminsFromApi();
    void loadGradesFromApi();
=======
    setAdminSessionError("");
    setAdminSessionReady(true);
    void loadAdminsFromApi();
    void loadGradesFromApi();
    void loadExamsFromApi();
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb

    navigate("/admin/dashboard", { replace: true });
  };

  return (
    <AdminLogin
      onLoginSuccess={handleAdminLoginSuccess}
      onBackToMain={() => navigate("/")}
    />
  );
}

export default function App() {
  // Shared account data — persisted to localStorage
  // Sinh viên lấy trực tiếp từ SQL Server qua Backend API
  const [students, setStudents] = useState<StudentAccount[]>([]);
  const [pendingWarningChanges, setPendingWarningChanges] = useState<
    Record<string, "active" | "warning">
  >({});
  const [teachers, setTeachers] = useState<TeacherAccount[]>([]);
  const [teachingAssignments, setTeachingAssignments] = useState<
    TeachingAssignment[]
  >([]);
  const [courses, setCourses] = useState<Course[]>(() =>
    loadStorage("et_courses", INITIAL_COURSES),
  );
  const [schedule, setSchedule] = useState<ScheduleEntry[]>(() =>
    loadStorage("et_schedule", INITIAL_SCHEDULE),
  );
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [exams, setExams] = useState<ExamEntry[]>(() =>
    loadStorage("et_exams", INITIAL_EXAMS),
  );
  const [admins, setAdmins] = useState<AdminAccount[]>(() =>
    loadStorage("et_admins", INITIAL_ADMINS),
  );
  const [faculties, setFaculties] = useState<Faculty[]>(() =>
    loadStorage("et_faculties", INITIAL_FACULTIES),
  );
  const [majors, setMajors] = useState<Major[]>(() =>
    loadStorage("et_majors", INITIAL_MAJORS),
  );
  const [classGroups, setClassGroups] = useState<ClassGroup[]>([]);
  const [courseSections, setCourseSections] = useState<CourseSection[]>(() =>
    loadStorage("et_sections", INITIAL_COURSE_SECTIONS),
  );
  const [grades, setGrades] = useState<StudentGrade[]>(() =>
    loadStorage("et_grades", INITIAL_GRADES),
  );
  const [gradeDataAvailable, setGradeDataAvailable] = useState(false);
  const studentsWithCurrentGpa = useMemo(
    () =>
      students.map((student) => {
        if (!gradeDataAvailable) return student;

        const result = calculateStudentGpa(
          grades.filter(
            (grade) => grade.studentId.trim() === student.id.trim(),
          ),
        );
        return {
          ...student,
          gpa: result.gpa ?? 0,
          hasGradedCourses: result.courseCount > 0,
        };
      }),
    [students, grades, gradeDataAvailable],
  );
  const [gradeLoadError, setGradeLoadError] = useState("");
  const [gradeLoading, setGradeLoading] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  // Persist every state change
  useEffect(() => saveStorage("et_courses", courses), [courses]);
  useEffect(() => saveStorage("et_schedule", schedule), [schedule]);
  useEffect(() => saveStorage("et_exams", exams), [exams]);
  useEffect(() => saveStorage("et_admins", admins), [admins]);
  useEffect(() => saveStorage("et_faculties", faculties), [faculties]);
  useEffect(() => saveStorage("et_majors", majors), [majors]);
  useEffect(() => saveStorage("et_sections", courseSections), [courseSections]);
  useEffect(() => saveStorage("et_grades", grades), [grades]);

  // Logged-in accounts
  const [loggedInStudent, setLoggedInStudent] = useState<
    StudentAccount | undefined
  >();
<<<<<<< HEAD
=======
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const [studentLoadError, setStudentLoadError] = useState("");
  const [studentSessionReady, setStudentSessionReady] = useState(
    () =>
      !localStorage.getItem(STUDENT_SESSION_KEY) &&
      !sessionStorage.getItem(STUDENT_SESSION_KEY),
  );
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  const [loggedInTeacher, setLoggedInTeacher] = useState<
    TeacherAccount | undefined
  >(restoreTeacherSession);
  const [loggedInAdminId, setLoggedInAdminId] = useState<string>("");
<<<<<<< HEAD
=======
  const [adminSessionError, setAdminSessionError] = useState("");
  const [adminSessionRetryKey, setAdminSessionRetryKey] = useState(0);
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  const [adminSessionReady, setAdminSessionReady] = useState(
    () => !localStorage.getItem("et_admin_session"),
  );

  // ── Sinh viên: đồng bộ trực tiếp với SQL Server qua Backend API ──
  const mapApiStudent = (row: any): StudentAccount => {
    const statusMap: Record<string, StudentAccount["status"]> = {
      "Hoạt động": "active",
      "Cảnh báo": "warning",
      "Đình chỉ": "suspended",
      "Bảo lưu": "reserved",
      "Tốt nghiệp": "graduated",
      "Thôi học": "dropout",
    };

    return {
      id: String(row.MSSV ?? "").trim(),
      name: String(row.HoTen ?? "").trim(),
      gender: (String(row.GioiTinh ?? "Nam").trim() === "Nữ"
        ? "Nữ"
        : String(row.GioiTinh ?? "Nam").trim() === "Khác"
          ? "Khác"
          : "Nam") as StudentAccount["gender"],
      dateOfBirth:
        row.NgaySinh || row.dateOfBirth
          ? (() => {
              const iso = String(row.NgaySinh ?? row.dateOfBirth).slice(0, 10);
              const parts = iso.split("-");
              return parts.length === 3
                ? `${parts[2]}/${parts[1]}/${parts[0]}`
                : iso;
            })()
          : "",
      email: String(row.Email ?? "").trim(),
      password: String(row.MatKhau ?? ""),
      class: String(row.TenLop ?? row.MaLop ?? "").trim(),
      major: String(row.TenNganh ?? "").trim(),
      faculty: String(row.TenKhoa ?? "").trim(),
      year: Number(row.NamHoc ?? 1),
      status: statusMap[row.TrangThai] ?? "active",
      gpa: Number(row.GPA ?? 0),
      attendance: Number(row.Attendance ?? 100),
      credits: Number(row.Credits ?? 0),
      failedCourses: Number(row.FailedCourses ?? 0),
      debtCredits: Number(row.DebtCredits ?? 0),
      dGrades: Number(row.DGrades ?? 0),
      warningLevel: Number(row.MucDoCanhBao ?? 0),
      hasGradedCourses: Number(row.SoMonCoDiem ?? 0) > 0,
      createdAt: row.NgayTao
        ? new Date(row.NgayTao).toLocaleDateString("vi-VN")
        : new Date().toLocaleDateString("vi-VN"),
    } as StudentAccount;
  };

  const loadStudentsFromApi = async () => {
    try {
      console.log("🔄 Đang tải danh sách sinh viên từ SQL Server...");

      const res = await fetch(`${API_BASE}/api/sinhvien`, {
        method: "GET",
        cache: "no-store",
      });

      const rows = await res.json();

      if (!res.ok) {
        throw new Error(rows?.message || `API lỗi ${res.status}`);
      }

      if (!Array.isArray(rows)) {
        throw new Error("Backend không trả về mảng sinh viên.");
      }

      const mappedStudents = rows.map(mapApiStudent);

      console.log(
        `✅ Backend trả về ${mappedStudents.length} sinh viên:`,
        mappedStudents,
      );
<<<<<<< HEAD
      setStudents(mappedStudents);
    } catch (err) {
      console.error("❌ Không tải được sinh viên từ Backend:", err);
      setStudents([]);
=======
      setStudentLoadError("");
      setStudents(mappedStudents);
    } catch (err) {
      console.error("❌ Không tải được sinh viên từ Backend:", err);
      setStudentLoadError(
        err instanceof Error
          ? err.message
          : "Không thể tải danh sách sinh viên từ máy chủ.",
      );
    } finally {
      setStudentsLoaded(true);
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    }
  };

  // ── Lớp: đồng bộ trực tiếp với SQL Server ──
  const loadClassGroupsFromApi = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/lop`, {
        method: "GET",
        cache: "no-store",
      });

      const rows = await res.json().catch(() => []);

      if (!res.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${res.status}`);
      }

      const mapped: ClassGroup[] = rows.map((r: any) => {
        const facultyCode = String(r.MaKhoa ?? "").trim();
        const majorCode = String(r.MaNganh ?? "").trim();

        const faculty = faculties.find(
          (f) =>
            String(f.code ?? "").trim() === facultyCode ||
            String(f.id ?? "").trim() === facultyCode,
        );

        const major = majors.find(
          (m) =>
            String(m.code ?? "").trim() === majorCode ||
            String(m.id ?? "").trim() === majorCode,
        );

        return {
          id: String(r.MaLop ?? "").trim(),
          name: String(r.TenLop ?? "").trim(),
          cohort: String(r.Khoa_Hoc ?? "").trim(),
          facultyId: facultyCode || faculty?.id || "",
          majorId: majorCode,
          // Giữ luôn tên ngành từ API /api/lop để hiển thị được
          // ngay cả khi localStorage của frontend chưa có ngành đó.
          majorName: String(r.TenNganh ?? "").trim(),
          studentCount: Number(r.SoSinhVien ?? 0),
          adviser: String(r.TenGVCN ?? "").trim() || undefined,
        } as ClassGroup & { majorName?: string };
      });

      setClassGroups(mapped);
      console.log(`✅ Backend trả về ${mapped.length} lớp.`);
    } catch (err) {
      console.error("❌ Không tải được danh sách lớp từ Backend:", err);
      setClassGroups([]);
    }
  };

  // Khi App mở lên: lấy dữ liệu chính từ SQL Server.
  useEffect(() => {
    void loadStudentsFromApi();
    void loadTeachersFromApi();
    void loadFacultiesFromApi();
    void loadMajorsFromApi();
    void loadCoursesFromApi();
    void loadScheduleFromApi();
<<<<<<< HEAD
    void loadExamsFromApi();
=======
    if (localStorage.getItem("et_admin_session")) {
      void loadExamsFromApi();
    }
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    void loadClassroomsFromApi();
    void loadCourseSectionsFromApi();
    void loadTeachingAssignmentsFromApi();
  }, []);

<<<<<<< HEAD
=======
  useEffect(() => {
    if (studentSessionReady) return;
    const savedStudentId =
      localStorage.getItem(STUDENT_SESSION_KEY) ||
      sessionStorage.getItem(STUDENT_SESSION_KEY);
    if (!savedStudentId) {
      setLoggedInStudent(undefined);
      setStudentSessionReady(true);
      return;
    }
    if (!studentsLoaded || studentLoadError) return;

    const restoredStudent = students.find(
      (student) => student.id.trim() === savedStudentId.trim(),
    );
    if (restoredStudent && restoredStudent.status !== "suspended") {
      setLoggedInStudent(restoredStudent);
    } else {
      localStorage.removeItem(STUDENT_SESSION_KEY);
      sessionStorage.removeItem(STUDENT_SESSION_KEY);
      setLoggedInStudent(undefined);
    }
    setStudentSessionReady(true);
  }, [studentSessionReady, students, studentsLoaded, studentLoadError]);

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  // Lớp phải tải lại sau khi Khoa/Ngành đã có dữ liệu.
  // Nếu tải Lớp cùng lúc với Khoa/Ngành, mapping MaNganh -> majorId có thể chạy quá sớm.
  useEffect(() => {
    if (faculties.length === 0 || majors.length === 0) return;
    void loadClassGroupsFromApi();
  }, [faculties, majors]);

  const setPendingWarningStatus = (
    studentId: string,
    status: "active" | "warning",
  ) => {
    const normalizedId = studentId.trim();

    setStudents((prev) =>
      prev.map((student) =>
        student.id.trim() === normalizedId ? { ...student, status } : student,
      ),
    );

    setPendingWarningChanges((prev) => ({
      ...prev,
      [normalizedId]: status,
    }));
  };

  const flushPendingWarningChanges = async () => {
    const pending = pendingWarningChanges;
    const entries = Object.entries(pending) as [string, "active" | "warning"][];

    if (entries.length === 0) return true;

    try {
      for (const [studentId, status] of entries) {
        const res = await fetch(
          `${API_BASE}/api/sinhvien/${encodeURIComponent(studentId)}/trangthai`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...adminAuthHeaders(),
            },
            body: JSON.stringify({
              TrangThai: status === "warning" ? "Cảnh báo" : "Hoạt động",
            }),
          },
        );

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.message || `Không lưu được ${studentId}`);
        }
      }

      setPendingWarningChanges({});
      return true;
    } catch (error) {
      console.error(
        "❌ Không thể lưu trạng thái cảnh báo khi đăng xuất:",
        error,
      );
      alert(
        error instanceof Error
          ? error.message
          : "Không thể lưu trạng thái cảnh báo. Vui lòng thử lại.",
      );
      return false;
    }
  };

  const addStudent = async (s: StudentAccount): Promise<boolean> => {
    try {
      const res = await fetch(`${API_BASE}/api/sinhvien`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminAuthHeaders(),
        },
        body: JSON.stringify({
          MSSV: s.id.trim(),
          HoTen: s.name.trim(),
          GioiTinh: String((s as any).gender ?? "Nam").trim() || "Nam",
          Email: s.email.trim(),
          NgaySinh: (s as any).dob || (s as any).dateOfBirth || null,
          MatKhau: s.password,
          // Form đang lưu TÊN lớp (ví dụ: "Công nghệ thông tin K48B").
          // Database cần MÃ lớp (ví dụ: "CTK48B").
          MaLop: (() => {
            const selectedClassName = String((s as any).class ?? "").trim();
            const selectedClass = classGroups.find(
              (c) =>
                String(c.name ?? "").trim() === selectedClassName ||
                String(c.id ?? "").trim() === selectedClassName,
            );
            return (
              String(selectedClass?.id ?? selectedClassName).trim() || null
            );
          })(),
          NamHoc: s.year ?? 1,
          TrangThai:
            (
              {
                active: "Hoạt động",
                warning: "Cảnh báo",
                suspended: "Đình chỉ",
                reserved: "Bảo lưu",
                graduated: "Tốt nghiệp",
                dropout: "Thôi học",
              } as Record<string, string>
            )[s.status] ?? "Hoạt động",
        }),
      });

      const data = await res.json();

      // Backend/SQL Server báo lỗi (ví dụ MSSV hoặc Email bị trùng).
      // Trả false để AdminDashboard KHÔNG hiện thông báo thành công.
      if (!res.ok) {
        alert(data.message || "Thêm sinh viên thất bại.");
        return false;
      }

      setStudents((prev) => [...prev, { ...s, id: s.id.trim() }]);
      console.log("✅ Frontend đã thêm sinh viên vào SQL Server:", s.id);

      return true;
    } catch (err) {
      console.error("❌ Lỗi gọi API thêm sinh viên:", err);
      alert("Không kết nối được Backend tại cổng 5000.");
      return false;
    }
  };

  const updateStudent = async (s: StudentAccount): Promise<boolean> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/sinhvien/${encodeURIComponent(s.id.trim())}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...adminAuthHeaders(),
          },
          body: JSON.stringify({
            HoTen: s.name.trim(),
            GioiTinh: String((s as any).gender ?? "Nam").trim() || "Nam",
            Email: s.email.trim(),
            NgaySinh: (s as any).dob || (s as any).dateOfBirth || null,
            MatKhau: s.password || "",
            // Form đang lưu TÊN lớp (ví dụ: "Công nghệ thông tin K48B").
            // Database cần MÃ lớp (ví dụ: "CTK48B").
            MaLop: (() => {
              const selectedClassName = String((s as any).class ?? "").trim();
              const selectedClass = classGroups.find(
                (c) =>
                  String(c.name ?? "").trim() === selectedClassName ||
                  String(c.id ?? "").trim() === selectedClassName,
              );
              return (
                String(selectedClass?.id ?? selectedClassName).trim() || null
              );
            })(),
            NamHoc: s.year ?? 1,
            TrangThai:
              (
                {
                  active: "Hoạt động",
                  warning: "Cảnh báo",
                  suspended: "Đình chỉ",
                  reserved: "Bảo lưu",
                  graduated: "Tốt nghiệp",
                  dropout: "Thôi học",
                } as Record<string, string>
              )[s.status] ?? "Hoạt động",
          }),
        },
      );

      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Cập nhật sinh viên thất bại.");
        return false;
      }

      setStudents((prev) =>
        prev.map((p) => (p.id.trim() === s.id.trim() ? s : p)),
      );
      console.log("✅ Frontend đã cập nhật sinh viên trong SQL Server:", s.id);
      return true;
    } catch (err) {
      console.error("❌ Lỗi gọi API cập nhật sinh viên:", err);
      alert("Không kết nối được Backend tại cổng 5000.");
      return false;
    }
  };

  const deleteStudent = async (id: string) => {
    try {
      const cleanId = id.trim();
      const res = await fetch(
        `${API_BASE}/api/sinhvien/${encodeURIComponent(cleanId)}`,
        { method: "DELETE", headers: adminAuthHeaders() },
      );

      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Xóa sinh viên thất bại.");
        return;
      }

      setStudents((prev) => prev.filter((s) => s.id.trim() !== cleanId));
      console.log("🗑️ Frontend đã xóa sinh viên khỏi SQL Server:", cleanId);
    } catch (err) {
      console.error("❌ Lỗi gọi API xóa sinh viên:", err);
      alert("Không kết nối được Backend tại cổng 5000.");
    }
  };

  // ── Giảng viên: đồng bộ trực tiếp với SQL Server qua Backend API ──
  const mapApiTeacher = (row: any): TeacherAccount => {
    const status = String(row.TrangThai ?? "Hoạt động").trim();

    return {
      id: String(row.MaGV ?? "").trim(),
      name: String(row.HoTen ?? "").trim(),
      email: String(row.Email ?? "").trim(),
      password: String(row.MatKhau ?? ""),
      faculty: String(row.TenKhoa ?? row.MaKhoa ?? "").trim(),
      title: String(row.HocHamHocVi ?? "").trim(),
      dateOfBirth: row.NgaySinh
        ? (() => {
            const iso = String(row.NgaySinh).slice(0, 10);
            const [y, m, d] = iso.split("-");
            return y && m && d ? `${d}/${m}/${y}` : iso;
          })()
        : "",
      phone: String(row.DienThoai ?? "").trim(),
      status: status === "Đình chỉ" ? "suspended" : "active",
      activeCourses: Number(row.ActiveCourses ?? 0),
      createdAt: row.NgayTao
        ? new Date(row.NgayTao).toLocaleDateString("vi-VN")
        : new Date().toLocaleDateString("vi-VN"),
    };
  };

  const loadTeachersFromApi = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/giangvien`, {
        method: "GET",
        cache: "no-store",
      });
      const rows = await res.json();

      if (!res.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${res.status}`);
      }

      setTeachers(rows.map(mapApiTeacher));
      console.log(`✅ Backend trả về ${rows.length} giảng viên.`);
    } catch (err) {
      console.error("❌ Không tải được giảng viên từ Backend:", err);
      setTeachers([]);
    }
  };

  const loadFacultiesFromApi = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/khoa`, {
        method: "GET",
        cache: "no-store",
      });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          const mappedFaculties: Faculty[] = rows.map((r: any) => {
            const code = String(r.MaKhoa ?? "").trim();
            // Giữ lại id cũ của frontend (ví dụ F001) nếu khoa đã tồn tại
            // để liên kết với facultyId của INITIAL_MAJORS/localStorage.
            const existing =
              INITIAL_FACULTIES.find(
                (f) =>
                  String(f.code ?? "").trim() === code ||
                  String(f.id ?? "").trim() === code,
              ) ??
              faculties.find(
                (f) =>
                  String(f.code ?? "").trim() === code ||
                  String(f.id ?? "").trim() === code,
              );
            return {
              id: existing?.id ?? code,
              code,
              name: String(r.TenKhoa ?? "").trim(),
              description: r.MoTa ? String(r.MoTa).trim() : "",
              createdAt: r.NgayThanhLap
                ? (() => {
                    const iso = String(r.NgayThanhLap).slice(0, 10);
                    const [y, m, d] = iso.split("-");
                    return y && m && d ? `${d}/${m}/${y}` : iso;
                  })()
                : "",
              roles: Array.isArray(r.roles) ? r.roles : [],
            };
          });
          const normalizedFaculties = mappedFaculties.filter((faculty) => {
            const majorWithSameCode = majors.find(
              (major) =>
                major.code === faculty.code || major.id === faculty.code,
            );
            if (!majorWithSameCode) return true;

            const parentFaculty = mappedFaculties.find(
              (item) =>
                item.id === majorWithSameCode.facultyId ||
                item.code === majorWithSameCode.facultyId,
            );
            return !parentFaculty || parentFaculty.id === faculty.id;
          });

          setFaculties(normalizedFaculties);
          console.log(
            `✅ Backend trả về ${normalizedFaculties.length} khoa sau khi chuẩn hóa.`,
          );
        }
      }
    } catch (e) {
      console.warn("Không tải được danh sách khoa từ backend:", e);
    }
  };

  const loadMajorsFromApi = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/nganh`, {
        method: "GET",
        cache: "no-store",
      });
      const rows = await res.json().catch(() => []);
      if (!res.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${res.status}`);
      }

      setMajors(
        rows.map((row: any) => {
          const code = String(row.MaNganh ?? "").trim();
          const facultyCode = String(row.MaKhoa ?? "").trim();
          const faculty =
            faculties.find(
              (item) => item.code === facultyCode || item.id === facultyCode,
            ) ??
            INITIAL_FACULTIES.find(
              (item) => item.code === facultyCode || item.id === facultyCode,
            );
          return {
            id: code,
            code,
            name: String(row.TenNganh ?? "").trim(),
            facultyId: faculty?.id ?? facultyCode,
            credits: Number(row.SoTinChiTotNghiep ?? 0),
            duration: Number(row.ThoiGianDaoTao ?? 0),
            note: String(row.GhiChu ?? "").trim(),
          } as Major;
        }),
      );
      console.log(`✅ Backend trả về ${rows.length} ngành.`);
      return { success: true };
    } catch (error) {
      console.warn("Không tải được danh sách ngành từ backend:", error);
      return {
        success: false,
        message: "Không tải được danh sách ngành từ máy chủ.",
      };
    }
  };

  const loadCoursesFromApi = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/monhoc`, {
        method: "GET",
        cache: "no-store",
      });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          setCourses(
            rows.map((r: any) => ({
              code: String(r.MaMon).trim(),
              name: String(r.TenMonHoc).trim(),
              credits: Number(r.SoTinChi || 3),
              faculty: String(r.TenKhoa || r.MaKhoa || "").trim(),
              teacher: "Giảng viên mẫu",
              teacherId: "",
              students: 0,
              semester: "HK1 2024-2025",
              status: "ongoing" as const,
            })),
          );
          console.log(`✅ Backend trả về ${rows.length} môn học.`);
        }
      }
    } catch (e) {
      console.warn("Không tải được môn học từ backend:", e);
    }
  };

  const loadScheduleFromApi = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/lichhoc`, {
        method: "GET",
        cache: "no-store",
      });
      const rows = await response.json().catch(() => []);
      if (!response.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${response.status}`);
      }
      setSchedule(
        rows.map((row: any) => ({
          id: String(row.id ?? ""),
          maLhp: row.maLhp == null ? undefined : Number(row.maLhp),
          maLop: String(row.maLop ?? "").trim(),
<<<<<<< HEAD
=======
          faculty: String(row.faculty ?? "").trim(),
          facultyCode: String(row.facultyCode ?? "").trim(),
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
          courseCode: String(row.courseCode ?? "").trim(),
          courseName: String(row.courseName ?? "").trim(),
          class: String(row.class ?? "").trim(),
          teacher: String(row.teacher ?? "").trim(),
          day: String(row.day ?? "").trim(),
          date: String(row.date ?? "").trim(),
          shift: String(row.shift ?? "").trim(),
          startTime: String(row.startTime ?? "").trim(),
          endTime: String(row.endTime ?? "").trim(),
          room: String(row.room ?? "").trim(),
          type: String(row.type ?? "LT").trim() as ScheduleEntry["type"],
          semester: String(row.semester ?? "").trim(),
        })),
      );
    } catch (error) {
      console.warn("Không tải được thời khóa biểu từ backend:", error);
    }
  };

  const loadExamsFromApi = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/lichthi`, {
        cache: "no-store",
<<<<<<< HEAD
=======
        headers: adminAuthHeaders(),
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      });
      const rows = await response.json().catch(() => []);
      if (!response.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${response.status}`);
      }
      setExams(
        rows.map((row: any) => ({
          id: String(row.id ?? ""),
          maLhp: row.maLhp == null ? undefined : Number(row.maLhp),
          courseCode: String(row.courseCode ?? "").trim(),
          courseName: String(row.courseName ?? "").trim(),
          class: String(row.class ?? "").trim(),
          date: String(row.date ?? "").trim(),
          day: String(row.day ?? "").trim(),
          startTime: String(row.startTime ?? "").trim(),
          endTime: String(row.endTime ?? "").trim(),
          room: String(row.room ?? "").trim(),
          format: String(row.format ?? "tu_luan") as ExamEntry["format"],
          semester: String(row.semester ?? "").trim(),
          note: String(row.note ?? "").trim(),
        })),
      );
    } catch (error) {
      console.warn("Không tải được lịch thi từ backend:", error);
    }
  };

<<<<<<< HEAD
  const loadClassroomsFromApi = async () => {
=======
  const loadClassroomsFromApi = async (): Promise<{
    success: boolean;
    classrooms?: Classroom[];
    message?: string;
  }> => {
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    try {
      const res = await fetch(`${API_BASE}/api/phonghoc`, {
        method: "GET",
        cache: "no-store",
      });
      const rows = await res.json().catch(() => []);
      if (!res.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${res.status}`);
      }
<<<<<<< HEAD
      setClassrooms(
        rows.map((row: any) => ({
=======
      const rooms: Classroom[] = rows.map((row: any) => ({
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
          code: String(row.MaPhong ?? "").trim(),
          name: String(row.TenPhong ?? "").trim(),
          building: String(row.ToaNha ?? "").trim(),
          capacity: Number(row.SucChua ?? 0),
          type: String(
            row.LoaiPhong ?? "Lý thuyết",
          ).trim() as Classroom["type"],
          status: String(
            row.TrangThai ?? "Hoạt động",
          ).trim() as Classroom["status"],
<<<<<<< HEAD
        })),
      );
      return { success: true };
=======
        }));
      setClassrooms(rooms);
      return { success: true, classrooms: rooms };
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    } catch (error) {
      console.warn("Không tải được danh sách phòng học:", error);
      return {
        success: false,
<<<<<<< HEAD
=======
        classrooms: [],
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        message: "Không tải được phòng học từ máy chủ.",
      };
    }
  };

<<<<<<< HEAD
  const loadCourseSectionsFromApi = async () => {
=======
  const loadCourseSectionsFromApi = async (): Promise<{
    success: boolean;
    sections?: CourseSection[];
    message?: string;
  }> => {
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    try {
      const res = await fetch(`${API_BASE}/api/lophocphan`, {
        method: "GET",
        cache: "no-store",
      });
      const rows = await res.json().catch(() => []);
      if (!res.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${res.status}`);
      }
<<<<<<< HEAD
      setCourseSections(
        rows.map((row: any) => ({
          id: String(row.MaLHP),
          courseCode: String(row.MaMon ?? "").trim(),
          courseName: String(row.TenMonHoc ?? "").trim(),
          teacherIds: Array.isArray(row.MaGVs) ? row.MaGVs : [],
          teacherNames: Array.isArray(row.TenGVs) ? row.TenGVs : [],
          maxStudents: Number(row.SoSVToiDa ?? 0),
          enrolled: Number(row.DaDangKy ?? 0),
          semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
          room: String(row.PhongHoc ?? "").trim(),
          note: String(row.GhiChu ?? "").trim(),
          status: row.TrangThai === "completed" ? "completed" : "open",
          createdAt: "",
        })),
      );
      console.log(`✅ Backend trả về ${rows.length} lớp học phần.`);
      return { success: true };
=======
      const sections: CourseSection[] = rows.map((row: any) => ({
        id: String(row.MaLHP),
        courseCode: String(row.MaMon ?? "").trim(),
        courseName: String(row.TenMonHoc ?? "").trim(),
        teacherIds: Array.isArray(row.MaGVs) ? row.MaGVs : [],
        teacherNames: Array.isArray(row.TenGVs) ? row.TenGVs : [],
        maxStudents: Number(row.SoSVToiDa ?? 0),
        enrolled: Number(row.DaDangKy ?? 0),
        semester: String(row.TenHocKy || row.MaHocKy || "").trim(),
        room: String(row.PhongHoc ?? "").trim(),
        note: String(row.GhiChu ?? "").trim(),
        status:
          row.TrangThai === "closed"
            ? "closed"
            : row.TrangThai === "completed"
              ? "completed"
              : "open",
        createdAt: "",
      }));
      setCourseSections(sections);
      console.log(`✅ Backend trả về ${rows.length} lớp học phần.`);
      return { success: true, sections };
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
    } catch (error) {
      console.warn("Không tải được lớp học phần từ backend:", error);
      return {
        success: false,
<<<<<<< HEAD
=======
        sections: [],
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        message: "Không tải được lớp học phần từ máy chủ.",
      };
    }
  };

  const loadGradesFromApi = async () => {
    setGradeLoadError("");
    setGradeLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/diem`, {
        cache: "no-store",
        headers: adminAuthHeaders(),
      });
      const rows = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${response.status}`);
      }
      setGrades(
        rows.map((row: any) => ({
          id: String(row.id ?? ""),
          studentId: String(row.studentId ?? "").trim(),
          studentName: String(row.studentName ?? "").trim(),
          courseCode: String(row.courseCode ?? "").trim(),
          courseName: String(row.courseName ?? "").trim(),
          sectionId: String(row.sectionId ?? "").trim(),
          midterm: Number(row.midterm ?? 0),
          final: Number(row.final ?? 0),
          total: row.total == null ? null : Number(row.total),
          semester: String(row.semester ?? "").trim(),
          credits: Number(row.credits ?? 0),
        })),
      );
      setGradeDataAvailable(true);
      try {
        const response = await fetch(
          `${API_BASE}/api/admin/canhbao/tu-dong`,
          {
            method: "POST",
            headers: adminAuthHeaders(),
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.message || "Không thể đồng bộ cảnh báo.");
        }
        await loadStudentsFromApi();
      } catch (error) {
        console.error("Lỗi tự động đồng bộ cảnh báo học vụ:", error);
      }
    } catch (error) {
      console.warn("Không tải được điểm từ backend:", error);
      setGrades([]);
      setGradeDataAvailable(false);
      setGradeLoadError(
        error instanceof Error
          ? error.message
          : "Không tải được danh sách điểm từ máy chủ.",
      );
    } finally {
      setGradeLoading(false);
    }
  };

  const loadAdminsFromApi = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/admins`, {
        cache: "no-store",
        headers: adminAuthHeaders(),
      });
      const rows = await response.json().catch(() => []);
      if (!response.ok || !Array.isArray(rows)) {
        throw new Error(rows?.message || `API lỗi ${response.status}`);
      }
      setAdmins(
        rows.map((row: any) => ({
          id: String(row.id ?? ""),
          name: String(row.name ?? "").trim(),
          username: String(row.username ?? "").trim(),
          password:
            row.role === "master" ? String(row.password ?? "") : "",
          createdAt: String(row.createdAt ?? "").trim(),
          role: row.role === "master" ? "master" : "staff",
        })),
      );
    } catch (error) {
      console.warn("Không tải được danh sách quản trị viên:", error);
    }
  };

  useEffect(() => {
    const sessionToken = localStorage.getItem("et_admin_session");
    if (!sessionToken) return;

    let active = true;
    const restoreAdminSession = async () => {
<<<<<<< HEAD
=======
      let invalidSession = false;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
      try {
        const response = await fetch(`${API_BASE}/api/admin/session`, {
          cache: "no-store",
          headers: adminAuthHeaders(),
        });
        const data = await response.json().catch(() => ({}));
<<<<<<< HEAD
=======
        invalidSession = response.status === 401;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        if (!response.ok || !data.success || !data.admin?.id) {
          throw new Error(data.message || "Phiên quản trị không hợp lệ.");
        }
        if (
          !active ||
          localStorage.getItem("et_admin_session") !== sessionToken
        ) {
          return;
        }
        const currentAdmin: AdminAccount = {
          id: String(data.admin.id),
          name: String(data.admin.name ?? "").trim(),
          username: String(data.admin.username ?? "").trim(),
          password: "",
          createdAt: String(data.admin.createdAt ?? "").trim(),
          role: data.admin.role === "master" ? "master" : "staff",
        };
        setLoggedInAdminId(currentAdmin.id);
<<<<<<< HEAD
=======
        setAdminSessionError("");
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        setAdmins((previous) => [
          ...previous.filter((admin) => admin.id !== currentAdmin.id),
          currentAdmin,
        ]);
        void loadAdminsFromApi();
        void loadGradesFromApi();
      } catch (error) {
        console.warn("Không thể khôi phục phiên quản trị:", error);
<<<<<<< HEAD
        if (localStorage.getItem("et_admin_session") === sessionToken) {
          localStorage.removeItem("et_admin_session");
          setLoggedInAdminId("");
=======
        if (
          active &&
          localStorage.getItem("et_admin_session") === sessionToken &&
          invalidSession
        ) {
          localStorage.removeItem("et_admin_session");
          setLoggedInAdminId("");
        } else if (
          active &&
          localStorage.getItem("et_admin_session") === sessionToken
        ) {
          setAdminSessionError(
            error instanceof Error
              ? error.message
              : "Không thể kết nối để xác thực phiên quản trị.",
          );
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        }
      } finally {
        if (active) setAdminSessionReady(true);
      }
    };

    void restoreAdminSession();
    return () => {
      active = false;
    };
<<<<<<< HEAD
  }, []);
=======
  }, [adminSessionRetryKey]);
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb

  const loadTeachingAssignmentsFromApi = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/phancong`, {
        method: "GET",
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setTeachingAssignments(data);
          console.log(`✅ Backend trả về ${data.length} phân công giảng dạy.`);
        }
      }
    } catch (err) {
      console.error("❌ Không tải được phân công từ Backend:", err);
    }
  };

  const teacherPayload = (t: TeacherAccount) => {
    const facultyName = String(t.faculty ?? "").trim();
    const faculty = faculties.find(
      (f) => f.name.trim() === facultyName || f.code.trim() === facultyName,
    );

    return {
      MaGV: t.id.trim(),
      HoTen: t.name.trim(),
      Email: t.email.trim(),
      NgaySinh: t.dateOfBirth || null,
      DienThoai: t.phone || null,
      MatKhau: t.password,
      MaKhoa: faculty?.code?.trim() || null,
      HocHamHocVi: t.title || null,
      TrangThai: t.status === "suspended" ? "Đình chỉ" : "Hoạt động",
    };
  };

  const addTeacher = async (
    t: TeacherAccount,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/giangvien`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminAuthHeaders(),
        },
        body: JSON.stringify(teacherPayload(t)),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Thêm giảng viên thất bại.",
        };
      }

      await loadTeachersFromApi();
      return {
        success: true,
        message: data.message || "Thêm giảng viên thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API thêm giảng viên:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateTeacher = async (
    t: TeacherAccount,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(t.id.trim())}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...adminAuthHeaders(),
          },
          body: JSON.stringify(teacherPayload(t)),
        },
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Cập nhật giảng viên thất bại.",
        };
      }

      await loadTeachersFromApi();
      return {
        success: true,
        message: data.message || "Cập nhật giảng viên thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API cập nhật giảng viên:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteTeacher = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const cleanId = id.trim();
      const res = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(cleanId)}`,
        { method: "DELETE", headers: adminAuthHeaders() },
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Xóa giảng viên thất bại.",
        };
      }

      setTeachers((prev) => prev.filter((t) => t.id.trim() !== cleanId));
      return {
        success: true,
        message: data.message || "Xóa giảng viên thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API xóa giảng viên:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addTeachingAssignment = async (data: {
    MaGV: string;
    MaMon: string;
    MaLHP?: number;
    VaiTro?: string;
  }): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/phancong`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: resData.message || "Phân công giảng dạy thất bại.",
        };
      }
      await loadTeachingAssignmentsFromApi();
      await loadTeachersFromApi();
      return {
        success: true,
        message: resData.message || "Phân công giảng dạy thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API phân công giảng dạy:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteTeachingAssignment = async (
    maLhp: number,
    maGv: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/phancong/${maLhp}/${encodeURIComponent(maGv.trim())}`,
        { method: "DELETE" },
      );
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: resData.message || "Hủy phân công thất bại.",
        };
      }
      await loadTeachingAssignmentsFromApi();
      await loadTeachersFromApi();
      return {
        success: true,
        message: resData.message || "Đã hủy phân công thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API hủy phân công:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const getCoursePayload = (course: Course) => {
    const faculty = faculties.find(
      (item) =>
        item.name === course.faculty ||
        item.code === course.faculty ||
        item.id === course.faculty,
    );
    return {
      MaMon: course.code.trim().toUpperCase(),
      TenMonHoc: course.name.trim(),
      SoTinChi: Number(course.credits),
      MaKhoa: faculty?.code?.trim() || "",
    };
  };

  const addCourse = async (
    course: Course,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/monhoc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(getCoursePayload(course)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Thêm môn học thất bại.",
        };
      }
      await loadCoursesFromApi();
      return {
        success: true,
        message: data.message || "Thêm môn học thành công.",
      };
    } catch (error) {
      console.error("Lỗi API thêm môn học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateCourse = async (
    course: Course,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/monhoc/${encodeURIComponent(course.code)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(getCoursePayload(course)),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Cập nhật môn học thất bại.",
        };
      }
      await loadCoursesFromApi();
      return {
        success: true,
        message: data.message || "Cập nhật môn học thành công.",
      };
    } catch (error) {
      console.error("Lỗi API cập nhật môn học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteCourse = async (
    code: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/monhoc/${encodeURIComponent(code.trim())}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Xóa môn học thất bại.",
        };
      }
      await loadCoursesFromApi();
      return {
        success: true,
        message: data.message || "Đã xóa môn học thành công.",
      };
    } catch (error) {
      console.error("Lỗi API xóa môn học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addClassroom = async (
    classroom: Classroom,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/phonghoc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          MaPhong: classroom.code.trim().toUpperCase(),
          TenPhong: classroom.name.trim(),
          ToaNha: classroom.building.trim(),
          SucChua: Number(classroom.capacity),
          LoaiPhong: classroom.type,
          TrangThai: classroom.status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Thêm phòng học thất bại.",
        };
      }
      await loadClassroomsFromApi();
      return {
        success: true,
        message: data.message || "Thêm phòng học thành công.",
      };
    } catch (error) {
      console.error("Lỗi API thêm phòng học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateClassroom = async (
    classroom: Classroom,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/phonghoc/${encodeURIComponent(classroom.code)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            TenPhong: classroom.name.trim(),
            ToaNha: classroom.building.trim(),
            SucChua: Number(classroom.capacity),
            LoaiPhong: classroom.type,
            TrangThai: classroom.status,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Cập nhật phòng học thất bại.",
        };
      }
      await loadClassroomsFromApi();
      return {
        success: true,
        message: data.message || "Cập nhật phòng học thành công.",
      };
    } catch (error) {
      console.error("Lỗi API cập nhật phòng học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteClassroom = async (
    code: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/phonghoc/${encodeURIComponent(code.trim())}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Xóa phòng học thất bại.",
        };
      }
      await loadClassroomsFromApi();
      return {
        success: true,
        message: data.message || "Xóa phòng học thành công.",
      };
    } catch (error) {
      console.error("Lỗi API xóa phòng học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addSchedule = async (
    entry: ScheduleEntry,
  ): Promise<{ success: boolean; message?: string }> => {
    if (!entry.date && !entry.maLhp && !entry.maLop) {
      setSchedule((prev) => [...prev, entry]);
      return { success: true };
    }

    try {
      const response = await fetch(`${API_BASE}/api/lichhoc`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminAuthHeaders(),
        },
        body: JSON.stringify({
          MaLHP: entry.maLhp,
          MaLop: entry.maLop,
          NgayCuThe: entry.date,
          GioBatDau: entry.startTime,
          GioKetThuc: entry.endTime,
          PhongHoc: entry.room,
          LoaiTiet: entry.type === "TH" ? "Thực hành" : "Lý Thuyết",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        return {
          success: false,
          message: data.message || "Không thể lưu lịch học.",
        };
      }
      const savedEntry = { ...entry, id: String(data.id) };
      setSchedule((current) => [
        ...current.filter((item) => item.id !== savedEntry.id),
        savedEntry,
      ]);
      await loadScheduleFromApi();
      return { success: true, message: data.message };
    } catch (error) {
      console.error("Lỗi API tạo lịch học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };
  const deleteSchedule = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/api/lichhoc/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: adminAuthHeaders(),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        return {
          success: false,
          message: data.message || "Không thể xóa lịch học.",
        };
      }
      await loadScheduleFromApi();
      return { success: true, message: data.message };
    } catch (error) {
      console.error("Lỗi API xóa lịch học:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const examApiPayload = (entry: ExamEntry) => ({
    MaLHP: Number(entry.maLhp),
    NgayThi: entry.date,
    GioBatDau: entry.startTime,
    GioKetThuc: entry.endTime,
    PhongThi: entry.room,
    HinhThucThi: entry.format,
    GhiChu: entry.note,
  });

  const addExam = async (
    entry: ExamEntry,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/api/lichthi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminAuthHeaders(),
        },
        body: JSON.stringify(examApiPayload(entry)),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.exam)
        return {
          success: false,
          message: data.message || "Thêm lịch thi thất bại.",
        };
      setExams((previous) => [...previous, data.exam as ExamEntry]);
      return { success: true, message: "Đã lưu lịch thi vào cơ sở dữ liệu." };
    } catch (error) {
      console.error("Lỗi API thêm lịch thi:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateExam = async (
    entry: ExamEntry,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(
        `${API_BASE}/api/lichthi/${encodeURIComponent(entry.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...adminAuthHeaders(),
          },
          body: JSON.stringify(examApiPayload(entry)),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.exam)
        return {
          success: false,
          message: data.message || "Cập nhật lịch thi thất bại.",
        };
      setExams((previous) =>
        previous.map((item) =>
          item.id === entry.id ? (data.exam as ExamEntry) : item,
        ),
      );
      return { success: true, message: "Đã cập nhật lịch thi." };
    } catch (error) {
      console.error("Lỗi API cập nhật lịch thi:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteExam = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(
        `${API_BASE}/api/lichthi/${encodeURIComponent(id)}`,
        { method: "DELETE", headers: adminAuthHeaders() },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        return {
          success: false,
          message: data.message || "Xóa lịch thi thất bại.",
        };
      setExams((previous) => previous.filter((item) => item.id !== id));
      return { success: true, message: data.message || "Đã xóa lịch thi." };
    } catch (error) {
      console.error("Lỗi API xóa lịch thi:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addAdmin = async (
    admin: AdminAccount,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/api/admins`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeaders() },
        body: JSON.stringify({
          HoTen: admin.name,
          TenTaiKhoan: admin.username,
          MatKhau: admin.password,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.admin)
        return {
          success: false,
          message: data.message || "Thêm quản trị viên thất bại.",
        };
      setAdmins((previous) => [...previous, data.admin as AdminAccount]);
      return {
        success: true,
        message: data.message || "Đã thêm quản trị viên.",
      };
    } catch (error) {
      console.error("Lỗi API thêm quản trị viên:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateAdmin = async (
    admin: AdminAccount,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(
        `${API_BASE}/api/admins/${encodeURIComponent(admin.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...adminAuthHeaders(),
          },
          body: JSON.stringify({
            HoTen: admin.name,
            TenTaiKhoan: admin.username,
            ...(admin.password ? { MatKhauMoi: admin.password } : {}),
          }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.admin)
        return {
          success: false,
          message: data.message || "Cập nhật quản trị viên thất bại.",
        };
      setAdmins((previous) =>
        previous.map((item) =>
          item.id === admin.id ? (data.admin as AdminAccount) : item,
        ),
      );
      return {
        success: true,
        message: data.message || "Đã cập nhật quản trị viên.",
      };
    } catch (error) {
      console.error("Lỗi API cập nhật quản trị viên:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteAdmin = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(
        `${API_BASE}/api/admins/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: adminAuthHeaders(),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        return {
          success: false,
          message: data.message || "Xóa quản trị viên thất bại.",
        };
      setAdmins((previous) => previous.filter((admin) => admin.id !== id));
      return {
        success: true,
        message: data.message || "Đã xóa quản trị viên.",
      };
    } catch (error) {
      console.error("Lỗi API xóa quản trị viên:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const changeAdminPassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(`${API_BASE}/api/admin/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeaders() },
        body: JSON.stringify({
          MatKhauHienTai: currentPassword,
          MatKhauMoi: newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));
      return response.ok
        ? { success: true, message: data.message || "Đã đổi mật khẩu." }
        : { success: false, message: data.message || "Đổi mật khẩu thất bại." };
    } catch (error) {
      console.error("Lỗi API đổi mật khẩu quản trị viên:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addFaculty = async (
    f: Faculty,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const cleanCode = (f.code || f.id).trim().toUpperCase();
      const res = await fetch(`${API_BASE}/api/khoa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          MaKhoa: cleanCode,
          TenKhoa: f.name.trim(),
          MoTa: f.description?.trim() || "",
          NgayThanhLap: f.createdAt || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Thêm khoa thất bại.",
        };
      }
      await loadFacultiesFromApi();
      return {
        success: true,
        message: data.message || "Thêm khoa thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi gọi API thêm khoa:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateFaculty = async (
    f: Faculty,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const cleanCode = (f.code || f.id).trim().toUpperCase();
      const res = await fetch(
        `${API_BASE}/api/khoa/${encodeURIComponent(cleanCode)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            TenKhoa: f.name.trim(),
            MoTa: f.description?.trim() || "",
            NgayThanhLap: f.createdAt || null,
            roles: f.roles || [],
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Cập nhật khoa thất bại.",
        };
      }
      await loadFacultiesFromApi();
      return {
        success: true,
        message: data.message || "Cập nhật khoa thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi gọi API cập nhật khoa:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteFaculty = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const cleanId = id.trim().toUpperCase();
      const res = await fetch(
        `${API_BASE}/api/khoa/${encodeURIComponent(cleanId)}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Xóa khoa thất bại.",
        };
      }
      await loadFacultiesFromApi();
      return {
        success: true,
        message: data.message || "Xóa khoa thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi gọi API xóa khoa:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const getMajorPayload = (major: Major) => {
    const faculty = faculties.find(
      (item) => item.id === major.facultyId || item.code === major.facultyId,
    );
    return {
      MaNganh: major.code.trim(),
      TenNganh: major.name.trim(),
      MaKhoa: faculty?.code?.trim() || major.facultyId.trim(),
      SoTinChiTotNghiep: Number(major.credits),
      ThoiGianDaoTao: Number(major.duration),
      GhiChu: major.note?.trim() || "",
    };
  };

  const addMajor = async (
    major: Major,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/nganh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(getMajorPayload(major)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Thêm ngành thất bại.",
        };
      }
      await loadMajorsFromApi();
      return {
        success: true,
        message: data.message || "Thêm ngành thành công.",
      };
    } catch (error) {
      console.error("Lỗi gọi API thêm ngành:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateMajor = async (
    major: Major,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/nganh/${encodeURIComponent(major.code || major.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(getMajorPayload(major)),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Cập nhật ngành thất bại.",
        };
      }
      await loadMajorsFromApi();
      return {
        success: true,
        message: data.message || "Cập nhật ngành thành công.",
      };
    } catch (error) {
      console.error("Lỗi gọi API cập nhật ngành:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteMajor = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const major = majors.find((item) => item.id === id || item.code === id);
      const code = major?.code ?? id;
      const res = await fetch(
        `${API_BASE}/api/nganh/${encodeURIComponent(code)}`,
        {
          method: "DELETE",
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Xóa ngành thất bại.",
        };
      }
      await loadMajorsFromApi();
      return {
        success: true,
        message: data.message || "Xóa ngành thành công.",
      };
    } catch (error) {
      console.error("Lỗi gọi API xóa ngành:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addClassGroup = async (
    c: ClassGroup,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const faculty = faculties.find(
        (f) => f.id === c.facultyId || f.code === c.facultyId,
      );

      const major = majors.find(
        (m) => m.id === c.majorId || m.code === c.majorId,
      );

      const teacher = teachers.find(
        (t) =>
          t.id.trim() === String(c.adviser ?? "").trim() ||
          t.name.trim() === String(c.adviser ?? "").trim(),
      );

      const res = await fetch(`${API_BASE}/api/lop`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          MaLop: c.id.trim(),
          TenLop: c.name.trim(),
          Khoa_Hoc: c.cohort.trim(),
          MaNganh: major?.code?.trim() || c.majorId.trim(),
          MaGVCN: teacher?.id?.trim() || null,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Thêm lớp thất bại.",
        };
      }

      await loadClassGroupsFromApi();

      return {
        success: true,
        message: data.message || "Thêm lớp thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API thêm lớp:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateClassGroup = async (
    c: ClassGroup,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const classId = String(c.id ?? "").trim();

      const major = majors.find(
        (m) =>
          String(m.id ?? "").trim() === String(c.majorId ?? "").trim() ||
          String(m.code ?? "").trim() === String(c.majorId ?? "").trim(),
      );

      const teacher = teachers.find(
        (t) =>
          String(t.id ?? "").trim() === String(c.adviser ?? "").trim() ||
          String(t.name ?? "").trim() === String(c.adviser ?? "").trim(),
      );

      const payload = {
        MaLop: classId,
        TenLop: String(c.name ?? "").trim(),
        Khoa_Hoc: String(c.cohort ?? "").trim(),
        MaNganh: String(major?.code ?? major?.id ?? c.majorId ?? "").trim(),
        MaGVCN: teacher?.id?.trim() || null,
      };

      const res = await fetch(
        `${API_BASE}/api/lop/${encodeURIComponent(classId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          message: data?.message || `API lỗi ${res.status}`,
        };
      }

      await loadClassGroupsFromApi();

      return {
        success: true,
        message: data?.message || "Đã cập nhật lớp thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API cập nhật lớp:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const deleteClassGroup = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const cleanId = id.trim();

      const res = await fetch(
        `${API_BASE}/api/lop/${encodeURIComponent(cleanId)}`,
        { method: "DELETE" },
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          message: data.message || "Xóa lớp thất bại.",
        };
      }

      await loadClassGroupsFromApi();

      return {
        success: true,
        message: data.message || "Đã xóa lớp thành công!",
      };
    } catch (err) {
      console.error("❌ Lỗi API xóa lớp:", err);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const courseSectionPayload = (section: CourseSection) => ({
    MaMon: section.courseCode,
    MaHocKy: section.semester,
    SoSVToiDa: Number(section.maxStudents),
    PhongHoc: section.room?.trim() || "",
    GhiChu: section.note?.trim() || "",
    MaGVs: section.teacherIds,
<<<<<<< HEAD
=======
    TrangThai: section.status,
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  });

  const addCourseSection = async (
    section: CourseSection,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/lophocphan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(courseSectionPayload(section)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        return {
          success: false,
          message: data.message || "Mở lớp học phần thất bại.",
        };
      await loadCourseSectionsFromApi();
      return {
        success: true,
        message: data.message || "Mở lớp học phần thành công.",
      };
    } catch (error) {
      console.error("Lỗi API thêm lớp học phần:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const updateCourseSection = async (
    section: CourseSection,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/lophocphan/${encodeURIComponent(section.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(courseSectionPayload(section)),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        return {
          success: false,
          message: data.message || "Cập nhật lớp học phần thất bại.",
        };
      await loadCourseSectionsFromApi();
      return {
        success: true,
        message: data.message || "Cập nhật lớp học phần thành công.",
      };
    } catch (error) {
      console.error("Lỗi API cập nhật lớp học phần:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

<<<<<<< HEAD
=======
  const closeCourseSections = async (
    scope: "all" | "faculty" | "section",
    faculty?: string,
    sectionId?: string,
  ): Promise<{
    success: boolean;
    message?: string;
    updatedCount?: number;
  }> => {
    try {
      const response = await fetch(`${API_BASE}/api/lophocphan/dong-hang-loat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminAuthHeaders(),
        },
        body: JSON.stringify({ scope, faculty, sectionId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Đóng lớp học phần thất bại.",
        };
      }
      await loadCourseSectionsFromApi();
      return {
        success: true,
        message: data.message || "Đã đóng các lớp học phần đang mở.",
        updatedCount: Number(data.updatedCount ?? 0),
      };
    } catch (error) {
      console.error("Lỗi API đóng hàng loạt lớp học phần:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  const deleteCourseSection = async (
    id: string,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(
        `${API_BASE}/api/lophocphan/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        return {
          success: false,
          message: data.message || "Xóa lớp học phần thất bại.",
        };
      await loadCourseSectionsFromApi();
      return {
        success: true,
        message: data.message || "Xóa lớp học phần thành công.",
      };
    } catch (error) {
      console.error("Lỗi API xóa lớp học phần:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };

  const addGrade = (g: StudentGrade) => setGrades((prev) => [...prev, g]);
  const updateGrade = async (
    grade: StudentGrade,
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await fetch(
        `${API_BASE}/api/diem/${encodeURIComponent(grade.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...adminAuthHeaders(),
          },
          body: JSON.stringify({
            DiemGiuaKy: grade.midterm,
            DiemCuoiKy: grade.final,
          }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        return {
          success: false,
          message: data.message || "Cập nhật điểm thất bại.",
        };
      if (data.id !== String(grade.id) || !Number.isFinite(Number(data.total))) {
        return {
          success: false,
          message: "Máy chủ trả về kết quả cập nhật điểm không hợp lệ.",
        };
      }
      const saved = { ...grade, total: Number(data.total ?? grade.total) };
      setGrades((previous) =>
        previous.map((item) => (item.id === saved.id ? saved : item)),
      );
      setStatsRefreshKey((key) => key + 1);
      return { success: true };
    } catch (error) {
      console.error("Lỗi API cập nhật điểm:", error);
      return {
        success: false,
        message: "Không kết nối được Backend tại cổng 5000.",
      };
    }
  };
  const deleteGrade = (id: string) =>
    setGrades((prev) => prev.filter((g) => g.id !== id));

  return (
    <BrowserRouter>
      <Routes>
        {/* Trang đăng nhập Sinh viên/Giảng viên (Trang chủ) */}
        <Route
          path="/"
          element={
            <LoginPage
              students={students}
              teachers={teachers}
              setLoggedInStudent={setLoggedInStudent}
<<<<<<< HEAD
=======
              setStudentSessionReady={setStudentSessionReady}
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
              setLoggedInTeacher={setLoggedInTeacher}
            />
          }
        />

        {/* TRANG ĐĂNG NHẬP ADMIN BẰNG LINK RIÊNG: /admin hoặc /admin/login */}
        <Route
          path="/admin/login"
          element={
            <AdminLoginWrapper
              admins={admins}
              setAdmins={setAdmins}
              setLoggedInAdminId={setLoggedInAdminId}
<<<<<<< HEAD
              setAdminSessionReady={setAdminSessionReady}
              loadAdminsFromApi={loadAdminsFromApi}
              loadGradesFromApi={loadGradesFromApi}
=======
              setAdminSessionError={setAdminSessionError}
              setAdminSessionReady={setAdminSessionReady}
              loadAdminsFromApi={loadAdminsFromApi}
              loadGradesFromApi={loadGradesFromApi}
              loadExamsFromApi={loadExamsFromApi}
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
            />
          }
        />
        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />

        {/* Dashboard Admin */}
        <Route
          path="/admin/dashboard"
          element={
            !adminSessionReady ? (
              <div role="status" style={{ padding: 24 }}>
                Đang khôi phục phiên quản trị...
              </div>
<<<<<<< HEAD
=======
            ) : adminSessionError &&
              localStorage.getItem("et_admin_session") ? (
              <div
                role="alert"
                style={{
                  maxWidth: 560,
                  margin: "10vh auto",
                  padding: 24,
                  borderRadius: 12,
                  background: "#fff",
                  boxShadow: "0 8px 30px #0f172a14",
                  color: "#334155",
                }}
              >
                <h2 style={{ marginTop: 0 }}>Chưa xác thực được phiên</h2>
                <p>{adminSessionError}</p>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="ad-btn-primary"
                    onClick={() => {
                      setAdminSessionError("");
                      setAdminSessionReady(false);
                      setAdminSessionRetryKey((key) => key + 1);
                    }}
                  >
                    Thử lại
                  </button>
                  <button
                    className="ad-btn-outline"
                    onClick={() => {
                      localStorage.removeItem("et_admin_session");
                      setLoggedInAdminId("");
                      setAdminSessionError("");
                    }}
                  >
                    Đăng nhập lại
                  </button>
                </div>
              </div>
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
            ) : !localStorage.getItem("et_admin_session") ||
              !loggedInAdminId ? (
              <Navigate to="/admin/login" replace />
            ) : (
              <AdminDashboard
              students={studentsWithCurrentGpa}
              teachers={teachers}
              courses={courses}
              schedule={schedule}
              classrooms={classrooms}
<<<<<<< HEAD
=======
              onReloadClassrooms={loadClassroomsFromApi}
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
              teachingAssignments={teachingAssignments}
              onAddAssignment={addTeachingAssignment}
              onDeleteAssignment={deleteTeachingAssignment}
              admins={admins}
              faculties={faculties}
              majors={majors}
              classGroups={classGroups}
              courseSections={courseSections}
<<<<<<< HEAD
=======
              onReloadCourseSections={loadCourseSectionsFromApi}
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
              grades={grades}
              gradeLoadError={gradeLoadError}
              gradeLoading={gradeLoading}
              onReloadGrades={() => loadGradesFromApi()}
              statsRefreshKey={statsRefreshKey}
              onAddStudent={addStudent}
              onUpdateStudent={updateStudent}
              onDeleteStudent={deleteStudent}
              onAddTeacher={addTeacher}
              onUpdateTeacher={updateTeacher}
              onDeleteTeacher={deleteTeacher}
              onAddCourse={addCourse}
              onUpdateCourse={updateCourse}
              onDeleteCourse={deleteCourse}
              pendingWarningChanges={pendingWarningChanges}
              onPendingWarningChange={setPendingWarningStatus}
              exams={exams}
              onAddExam={addExam}
              onUpdateExam={updateExam}
              onDeleteExam={deleteExam}
              onAddSchedule={addSchedule}
              onAddClassroom={addClassroom}
              onUpdateClassroom={updateClassroom}
              onDeleteClassroom={deleteClassroom}
              onDeleteSchedule={deleteSchedule}
              onAddAdmin={addAdmin}
              onUpdateAdmin={updateAdmin}
              onDeleteAdmin={deleteAdmin}
              onChangeAdminPassword={changeAdminPassword}
              onAddFaculty={addFaculty}
              onUpdateFaculty={updateFaculty}
              onDeleteFaculty={deleteFaculty}
              onAddMajor={addMajor}
              onUpdateMajor={updateMajor}
              onDeleteMajor={deleteMajor}
              onAddClassGroup={addClassGroup}
              onUpdateClassGroup={updateClassGroup}
              onDeleteClassGroup={deleteClassGroup}
              onAddCourseSection={addCourseSection}
              onUpdateCourseSection={updateCourseSection}
<<<<<<< HEAD
=======
              onCloseCourseSections={closeCourseSections}
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
              onDeleteCourseSection={deleteCourseSection}
              onAddGrade={addGrade}
              onUpdateGrade={updateGrade}
              onDeleteGrade={deleteGrade}
              currentAdminId={loggedInAdminId}
              onLogout={async () => {
                const saved = await flushPendingWarningChanges();
                if (saved) {
                  try {
                    await fetch(`${API_BASE}/api/admin/logout`, {
                      method: "POST",
                      headers: adminAuthHeaders(),
                    });
                  } finally {
                    localStorage.removeItem("et_admin_session");
                    window.location.href = "/admin/login";
                  }
                }
              }}
              onViewStudentDashboard={() =>
                (window.location.href = "/dashboard")
              }
              onViewTeacherDashboard={() =>
                (window.location.href = "/teacher/dashboard")
              }
            />
            )
          }
        />

        {/* Dashboard Sinh viên */}
        <Route
          path="/dashboard"
          element={
<<<<<<< HEAD
            <Dashboard
              account={loggedInStudent}
              onLogout={() => (window.location.href = "/")}
            />
=======
            !studentSessionReady ? (
              studentLoadError ? (
                <div role="alert" style={{ maxWidth: 480, margin: "10vh auto", padding: 24, textAlign: "center" }}>
                  <p>Không thể khôi phục phiên sinh viên: {studentLoadError}</p>
                  <button
                    type="button"
                    className="ad-btn-outline"
                    onClick={() => {
                      setStudentsLoaded(false);
                      void loadStudentsFromApi();
                    }}
                  >
                    Thử tải lại
                  </button>
                </div>
              ) : (
                <div role="status" style={{ padding: 24 }}>
                  Đang khôi phục phiên sinh viên...
                </div>
              )
            ) : !loggedInStudent ? (
              <Navigate to="/" replace />
            ) : (
              <Dashboard
                account={loggedInStudent}
                onLogout={() => {
                  localStorage.removeItem(STUDENT_SESSION_KEY);
                  sessionStorage.removeItem(STUDENT_SESSION_KEY);
                  setLoggedInStudent(undefined);
                  window.location.href = "/";
                }}
              />
            )
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
          }
        />

        {/* Dashboard Giảng viên */}
        <Route
          path="/teacher/dashboard"
          element={
            loggedInTeacher ? (
              <TeacherDashboard
                account={loggedInTeacher}
                faculties={faculties}
                onLogout={() => {
                  clearTeacherSession();
                  setLoggedInTeacher(undefined);
                  window.location.href = "/";
                }}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Tự động về trang chủ nếu nhập bậy URL */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
