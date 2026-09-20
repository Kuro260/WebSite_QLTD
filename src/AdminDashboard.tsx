import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import "./admin-dashboard.css";
import type {
  StudentAccount,
  TeacherAccount,
  Course,
  ScheduleEntry,
  ExamEntry,
  AdminAccount,
  Faculty,
  FacultyRole,
  Major,
  ClassGroup,
  CourseSection,
  StudentGrade,
} from "./store";

type NavItem =
  | "overview"
  | "students"
  | "teachers"
  | "courses"
  | "schedule"
  | "stats"
  | "admins"
  | "academia"
  | "grades";

type Props = {
  students: StudentAccount[];
  teachers: TeacherAccount[];
  courses: Course[];
  schedule: ScheduleEntry[];
  exams: ExamEntry[];
  admins: AdminAccount[];
  faculties: Faculty[];
  majors: Major[];
  classGroups: ClassGroup[];
  courseSections: CourseSection[];
  grades: StudentGrade[];
  onAddStudent: (s: StudentAccount) => void;
  onUpdateStudent: (s: StudentAccount) => void;
  onDeleteStudent: (id: string) => void;
  onAddTeacher: (t: TeacherAccount) => Promise<any> | void;
  onUpdateTeacher: (t: TeacherAccount) => Promise<any> | void;
  onDeleteTeacher: (id: string) => Promise<any> | void;
  teachingAssignments?: any[];
  onAddAssignment?: (data: {
    MaGV: string;
    MaMon: string;
    MaLHP?: number;
    VaiTro?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  onDeleteAssignment?: (
    maLhp: number,
    maGv: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onAddCourse: (c: Course) => void;
  onDeleteCourse: (code: string) => void;
  onAddSchedule: (e: ScheduleEntry) => void;
  onDeleteSchedule: (id: string) => void;
  onAddExam: (e: ExamEntry) => void;
  onUpdateExam: (e: ExamEntry) => void;
  onDeleteExam: (id: string) => void;
  onAddAdmin: (a: AdminAccount) => void;
  onUpdateAdmin: (a: AdminAccount) => void;
  onDeleteAdmin: (id: string) => void;
  onAddFaculty: (f: Faculty) => void;
  onUpdateFaculty: (f: Faculty) => void;
  onDeleteFaculty: (id: string) => void;
  onAddMajor: (m: Major) => void;
  onUpdateMajor: (m: Major) => void;
  onDeleteMajor: (id: string) => void;
  onAddClassGroup: (
    c: ClassGroup,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteClassGroup: (
    id: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onUpdateClassGroup: (
    c: ClassGroup,
  ) => Promise<{ success: boolean; message?: string }>;
  onAddCourseSection: (s: CourseSection) => void;
  onUpdateCourseSection: (s: CourseSection) => void;
  onDeleteCourseSection: (id: string) => void;
  onAddGrade: (g: StudentGrade) => void;
  onUpdateGrade: (g: StudentGrade) => void;
  onDeleteGrade: (id: string) => void;
  currentAdminId: string;
  onLogout: () => void;
  onViewStudentDashboard: () => void;
  onViewTeacherDashboard: () => void;
};

const NAV: { id: NavItem; label: string; icon: string }[] = [
  {
    id: "overview",
    label: "Tổng quan",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    id: "students",
    label: "Quản lý sinh viên",
    icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  },
  {
    id: "teachers",
    label: "Quản lý giảng viên",
    icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
  },
  {
    id: "academia",
    label: "Khoa · Ngành · Lớp",
    icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
  },
  {
    id: "courses",
    label: "Quản lý môn học",
    icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
  },
  {
    id: "grades",
    label: "Sửa điểm",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  },
  {
    id: "schedule",
    label: "Quản lý lịch học",
    icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
  {
    id: "stats",
    label: "Thống kê",
    icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
  {
    id: "admins",
    label: "Quản lý quản trị viên",
    icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  },
];

function Icon({ path, size = 18 }: { path: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
  icon,
  trend,
}: {
  label: string;
  value: string | number;
  sub: string;
  color: string;
  icon: string;
  trend?: string;
}) {
  return (
    <div className="ad-stat-card">
      <div className="ad-stat-top">
        <div
          className="ad-stat-icon"
          style={{ background: color + "18", color }}
        >
          <Icon path={icon} size={18} />
        </div>
        {trend && <span className="ad-stat-trend">{trend}</span>}
      </div>
      <p className="ad-stat-val" style={{ color }}>
        {value}
      </p>
      <p className="ad-stat-label">{label}</p>
      <p className="ad-stat-sub">{sub}</p>
    </div>
  );
}

/* ── Shared UI components ── */
function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      style={{
        position: "fixed",
        bottom: 28,
        right: 28,
        zIndex: 9999,
        background: "#10b981",
        color: "#fff",
        borderRadius: 12,
        padding: "12px 20px",
        fontSize: "0.88rem",
        fontWeight: 600,
        boxShadow: "0 8px 28px rgba(16,185,129,0.35)",
        display: "flex",
        alignItems: "center",
        gap: 10,
        animation: "fadeInUp 0.25s ease",
      }}
    >
      <span>✓</span>
      <span>{message}</span>
      <button
        onClick={onClose}
        style={{
          background: "none",
          border: "none",
          color: "#fff",
          cursor: "pointer",
          fontSize: "1rem",
          lineHeight: 1,
          marginLeft: 4,
        }}
      >
        ✕
      </button>
    </div>
  );
}

function SubTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: 0,
        marginBottom: 20,
        borderBottom: "2px solid #eef0ff",
      }}
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          style={{
            padding: "9px 22px",
            fontSize: "0.85rem",
            fontWeight: 600,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: active === t.id ? "#4f46e5" : "#94a3b8",
            borderBottom:
              active === t.id ? "2px solid #4f46e5" : "2px solid transparent",
            marginBottom: -2,
            transition: "all 0.15s",
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="ad-modal-bg" onClick={onCancel}>
      <div
        className="ad-modal ad-modal-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ad-modal-header">
          <h3>Xác nhận xóa</h3>
          <button className="ad-modal-close" onClick={onCancel}>
            ✕
          </button>
        </div>
        <div className="ad-modal-body">
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ fontSize: "1.5rem" }}>⚠️</span>
            <p
              style={{
                color: "#374151",
                fontSize: "0.88rem",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              {message}
            </p>
          </div>
        </div>
        <div className="ad-modal-footer">
          <button className="ad-btn-outline" onClick={onCancel}>
            Hủy
          </button>
          <button className="ad-btn-danger" onClick={onConfirm}>
            Xác nhận xóa
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── OVERVIEW ── */
const FACULTY_COLORS = [
  "#4f46e5",
  "#0891b2",
  "#059669",
  "#d97706",
  "#8b5cf6",
  "#ec4899",
];

const RECENT_ACTIVITY = [
  {
    icon: "👤",
    text: "Sinh viên Nguyễn Văn An vừa được thêm vào hệ thống",
    time: "5 phút trước",
    type: "info",
  },
  {
    icon: "⚠️",
    text: "Trần Thị Bình bị cảnh báo học vụ do GPA dưới 2.0",
    time: "32 phút trước",
    type: "warn",
  },
  {
    icon: "📋",
    text: "Lịch thi HK1 2024–2025 đã được cập nhật",
    time: "1 giờ trước",
    type: "info",
  },
  {
    icon: "🎓",
    text: "Giảng viên Lê Minh Tuấn được phân công lớp IT3040",
    time: "2 giờ trước",
    type: "info",
  },
  {
    icon: "❌",
    text: "Lê Hoàng Khải bị đình chỉ học tập",
    time: "3 giờ trước",
    type: "danger",
  },
  {
    icon: "📝",
    text: "Điểm thi môn Mạng máy tính đã được cập nhật",
    time: "Hôm qua",
    type: "info",
  },
];

function OverviewPage({
  students,
  teachers,
  courses,
  faculties: facs,
}: Pick<Props, "students" | "teachers" | "courses" | "faculties">) {
  const warned = students.filter((s) => s.status === "warning").length;
  const active = students.filter((s) => s.status === "active").length;
  const avgGpa = (
    students.reduce((a, s) => a + s.gpa, 0) / (students.length || 1)
  ).toFixed(2);
  const uniqueFacs = Array.from(
    new Set(students.map((s) => s.faculty).filter(Boolean)),
  );

  const atRisk = students.filter(
    (s) =>
      s.gpa < 2.5 || (s.failedCourses ?? 0) > 0 || (s.debtCredits ?? 0) >= 10,
  );

  const reasons = (s: StudentAccount) => {
    const r: string[] = [];
    if (s.gpa < 2.5) r.push(`GPA ${s.gpa}`);
    if ((s.failedCourses ?? 0) > 0) r.push(`${s.failedCourses} môn F`);
    if ((s.debtCredits ?? 0) >= 10) r.push(`Nợ ${s.debtCredits} TC`);
    return r;
  };

  const facChartData = uniqueFacs.map((f) => ({
    name: f.length > 12 ? f.slice(0, 12) + "…" : f,
    "Sinh viên": students.filter((s) => s.faculty === f).length,
  }));

  return (
    <div className="ad-page">
      {/* ── 5 KPI cards ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 16,
          marginBottom: 24,
        }}
      >
        {[
          {
            label: "Tổng sinh viên",
            value: students.length,
            sub: `${active} đang học`,
            color: "#4f46e5",
            icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
          },
          {
            label: "Tổng giảng viên",
            value: teachers.length,
            sub: `${teachers.filter((t) => t.status === "active").length} hoạt động`,
            color: "#0891b2",
            icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
          },
          {
            label: "Tổng môn học",
            value: courses.length,
            sub: `${courses.filter((c) => c.status === "ongoing").length} đang mở`,
            color: "#059669",
            icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253",
          },
          {
            label: "Tổng khoa",
            value: facs.length || uniqueFacs.length,
            sub: "đơn vị đào tạo",
            color: "#8b5cf6",
            icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
          },
          {
            label: "Cần chú ý",
            value: warned + atRisk.filter((s) => s.status !== "warning").length,
            sub: `${warned} cảnh báo · ${atRisk.filter((s) => s.status !== "warning").length} rủi ro`,
            color: "#ef4444",
            icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
          },
        ].map((c) => (
          <div
            key={c.label}
            style={{
              background: "#fff",
              borderRadius: 18,
              padding: "20px 20px 16px",
              boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
              border: "1px solid #f1f3fa",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: c.color + "15",
                color: c.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon path={c.icon} size={18} />
            </div>
            <p
              style={{
                fontSize: "1.7rem",
                fontWeight: 800,
                color: c.color,
                margin: 0,
                lineHeight: 1,
              }}
            >
              {c.value}
            </p>
            <p
              style={{
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
              }}
            >
              {c.label}
            </p>
            <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: 0 }}>
              {c.sub}
            </p>
          </div>
        ))}
      </div>

      {/* ── Main row: at-risk table + activity + faculty chart ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 340px",
          gap: 20,
          marginBottom: 20,
        }}
      >
        {/* At-risk table */}
        <div className="ad-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="ad-card-header" style={{ padding: "18px 22px 14px" }}>
            <h3 className="ad-card-title">Sinh viên cần được chú ý</h3>
            {atRisk.length > 0 && (
              <span
                style={{
                  fontSize: "0.73rem",
                  fontWeight: 700,
                  background: "#fef3c7",
                  color: "#b45309",
                  borderRadius: 20,
                  padding: "3px 12px",
                }}
              >
                {atRisk.length} sinh viên
              </span>
            )}
          </div>
          {atRisk.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 0",
                color: "#94a3b8",
              }}
            >
              <div style={{ fontSize: "2.2rem", marginBottom: 10 }}>✅</div>
              <p style={{ fontSize: "0.85rem" }}>
                Không có sinh viên nào cần chú ý
              </p>
            </div>
          ) : (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>MSSV</th>
                    <th>Họ và tên</th>
                    <th>GPA</th>
                    <th>Điểm danh</th>
                    <th>Lý do cảnh báo</th>
                  </tr>
                </thead>
                <tbody>
                  {atRisk.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span className="ad-code">{s.id}</span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 600,
                            color: "#0f172a",
                            display: "block",
                            fontSize: "0.85rem",
                          }}
                        >
                          {s.name}
                        </span>
                        <span style={{ fontSize: "0.71rem", color: "#94a3b8" }}>
                          {s.major ?? s.faculty}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`ad-score ${s.gpa >= 3.2 ? "good" : s.gpa >= 2.5 ? "ok" : "bad"}`}
                        >
                          {s.gpa}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: "0.82rem",
                            fontWeight: 600,
                            color:
                              (s.attendance ?? 80) < 70 ? "#ef4444" : "#374151",
                          }}
                        >
                          {s.attendance ?? 80}%
                        </span>
                      </td>
                      <td>
                        <div
                          style={{ display: "flex", flexWrap: "wrap", gap: 4 }}
                        >
                          {reasons(s).map((r) => (
                            <span
                              key={r}
                              style={{
                                fontSize: "0.69rem",
                                background: "#fef3c7",
                                color: "#92400e",
                                border: "1px solid #fde68a",
                                borderRadius: 5,
                                padding: "2px 7px",
                                fontWeight: 700,
                              }}
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent activity */}
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">Hoạt động gần đây</h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {RECENT_ACTIVITY.map((a, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 12,
                  padding: "11px 0",
                  borderBottom:
                    i < RECENT_ACTIVITY.length - 1
                      ? "1px solid #f8f9fc"
                      : "none",
                }}
              >
                <span style={{ fontSize: "1rem", flexShrink: 0, marginTop: 1 }}>
                  {a.icon}
                </span>
                <div>
                  <p
                    style={{
                      fontSize: "0.78rem",
                      color: "#374151",
                      margin: "0 0 3px",
                      lineHeight: 1.4,
                    }}
                  >
                    {a.text}
                  </p>
                  <p
                    style={{ fontSize: "0.69rem", color: "#94a3b8", margin: 0 }}
                  >
                    {a.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Faculty distribution bar chart ── */}
      <div className="ad-card">
        <div className="ad-card-header">
          <h3 className="ad-card-title">Phân bố sinh viên theo khoa</h3>
          <span className="ad-badge">{students.length} sinh viên</span>
        </div>
        {facChartData.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "32px 0",
              color: "#94a3b8",
              fontSize: "0.85rem",
            }}
          >
            Chưa có dữ liệu khoa.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={facChartData}
              margin={{ top: 4, right: 16, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#f0f0ff"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #e8eaff",
                  fontSize: "0.82rem",
                }}
                cursor={{ fill: "#f5f3ff" }}
              />
              <Bar dataKey="Sinh viên" radius={[6, 6, 0, 0]}>
                {facChartData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={FACULTY_COLORS[i % FACULTY_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/* ── STUDENTS PAGE ── */
function StudentsPage({
  students,
  faculties,
  majors,
  onAdd,
  onUpdate,
  onDelete,
}: {
  students: StudentAccount[];
  faculties: Faculty[];
  majors: Major[];
  onAdd: (s: StudentAccount) => void;
  onUpdate: (s: StudentAccount) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [fac, setFac] = useState("all");
  const [gpaFilter, setGpaFilter] = useState("all");
  const [editing, setEditing] = useState<StudentAccount | null>(null);
  const [form, setForm] = useState<Partial<StudentAccount>>({});
  const [showForm, setShowForm] = useState(false);
  const [confirmDel, setConfirmDel] = useState<StudentAccount | null>(null);
  const [detail, setDetail] = useState<StudentAccount | null>(null);
  const [toast, setToast] = useState("");
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    student: StudentAccount;
  } | null>(null);
  const [warnTarget, setWarnTarget] = useState<StudentAccount | null>(null);
  const [warningHistory, setWarningHistory] = useState<
    {
      MucDo: number;
      GhiChu?: string | null;
      NgayCanhBao?: string;
      MaCanhBao?: number;
    }[]
  >([]);
  const [warningLoading, setWarningLoading] = useState(false);
  const [warningSaving, setWarningSaving] = useState(false);
  const [warnNote, setWarnNote] = useState("");
  const nextWarningLevel =
    warningHistory.length === 0
      ? 1
      : Math.max(...warningHistory.map((x) => Number(x.MucDo) || 0)) + 1;

  const STUDENT_STATUS_LABELS: Record<string, string> = {
    active: "Hoạt động",
    warning: "Cảnh báo",
    suspended: "Đình chỉ",
    reserved: "Bảo lưu",
    graduated: "Tốt nghiệp",
    dropout: "Thôi học",
  };
  const STUDENT_STATUS_PILL: Record<string, string> = {
    active: "active",
    warning: "warning",
    suspended: "bad",
    reserved: "done",
    graduated: "good",
    dropout: "inactive",
  };

  const studentFacultyNames = Array.from(
    new Set(students.map((s) => s.faculty).filter(Boolean)),
  );
  const filtered = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.id.includes(search) ||
      s.email.toLowerCase().includes(search.toLowerCase());
    const matchesFaculty = fac === "all" || s.faculty === fac;
    const matchesGpa =
      gpaFilter === "all" ||
      (gpaFilter === "good" && s.gpa >= 3.2) ||
      (gpaFilter === "ok" && s.gpa >= 2.5 && s.gpa < 3.2) ||
      (gpaFilter === "bad" && s.gpa < 2.5);

    return matchesSearch && matchesFaculty && matchesGpa;
  });

  const resetStudentFilters = () => {
    setSearch("");
    setFac("all");
    setGpaFilter("all");
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const getReasons = (s: StudentAccount) => {
    const r: string[] = [];
    if (s.gpa < 2.5) r.push(`GPA thấp (${s.gpa})`);
    if ((s.failedCourses ?? 0) > 0) r.push(`Có ${s.failedCourses} môn F`);
    if ((s.debtCredits ?? 0) >= 10) r.push(`Nợ ${s.debtCredits} tín chỉ`);
    if ((s.dGrades ?? 0) >= 4) r.push(`Có ${s.dGrades} môn điểm D`);
    return r;
  };

  const openEdit = (s: StudentAccount) => {
    setEditing(s);
    setForm({ ...s });
    setShowForm(true);
  };

  const initAdd = () => {
    setEditing(null);
    setForm({
      status: "active",
      year: 1,
      gpa: 0,
      credits: 0,
      attendance: 100,
      dateOfBirth: "",
      faculty: "Khoa Công nghệ Thông tin",
      createdAt: new Date().toLocaleDateString("vi-VN"),
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.id || !form.name || !form.email || !form.password) return;

    if (editing) {
      onUpdate(form as StudentAccount);
      showToast("Đã cập nhật thông tin sinh viên thành công!");
      setEditing(null);
      setForm({});
      setShowForm(false);
      return;
    }

    onAdd(form as StudentAccount);
    showToast("Đã thêm sinh viên mới thành công!");
    setEditing(null);
    setForm({});
    setShowForm(false);
  };

  const doDelete = (s: StudentAccount) => {
    onDelete(s.id);
    setConfirmDel(null);
    setDetail(null);
    showToast(`Đã xóa sinh viên ${s.name} thành công!`);
  };

  const openWarning = async (student: StudentAccount) => {
    setWarnTarget(student);
    setWarnNote("");
    setWarningHistory([]);
    setWarningLoading(true);
    try {
      const API_BASE = `http://${window.location.hostname}:5000`;
      const response = await fetch(
        `${API_BASE}/api/sinhvien/${encodeURIComponent(student.id)}/canhbao`,
      );
      if (!response.ok) throw new Error("Không thể lấy lịch sử cảnh báo");
      const data = await response.json();
      setWarningHistory(Array.isArray(data) ? data : (data.history ?? []));
    } catch (error) {
      console.error("❌ Lỗi lấy lịch sử cảnh báo:", error);
      showToast("Không lấy được lịch sử cảnh báo từ máy chủ.");
    } finally {
      setWarningLoading(false);
    }
  };

  const sendWarning = async () => {
    if (!warnTarget || warningSaving || nextWarningLevel > 3) return;
    setWarningSaving(true);
    try {
      const API_BASE = `http://${window.location.hostname}:5000`;
      const response = await fetch(
        `${API_BASE}/api/sinhvien/${encodeURIComponent(warnTarget.id)}/canhbao`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ GhiChu: warnNote.trim() || null }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.message || "Gửi cảnh báo thất bại");
      const savedLevel = Number(data.MucDo ?? data.mucDo ?? nextWarningLevel);
      const savedNote = warnNote.trim() || null;
      setWarningHistory((prev) => [
        ...prev,
        {
          MaCanhBao: data.MaCanhBao ?? data.maCanhBao,
          MucDo: savedLevel,
          GhiChu: savedNote,
          NgayCanhBao: data.NgayCanhBao ?? new Date().toISOString(),
        },
      ]);
      const updatedStudent = {
        ...warnTarget,
        status:
          savedLevel >= 3
            ? ("dropout" as StudentAccount["status"])
            : ("warning" as StudentAccount["status"]),
      };
      onUpdate(updatedStudent);
      setDetail(savedLevel >= 3 ? updatedStudent : detail);
      showToast(
        savedLevel >= 3
          ? `Đã gửi Mức độ 3. ${warnTarget.name} đã chuyển sang Thôi học.`
          : `Đã gửi Mức độ ${savedLevel} cho ${warnTarget.name}.`,
      );
      setWarnTarget(null);
      setWarnNote("");
    } catch (error) {
      console.error("❌ Lỗi gửi cảnh báo:", error);
      showToast(
        error instanceof Error ? error.message : "Gửi cảnh báo thất bại.",
      );
    } finally {
      setWarningSaving(false);
    }
  };

  return (
    <div className="ad-page">
      <div className="ad-card">
        <div className="ad-card-header">
          <h3 className="ad-card-title">
            Danh sách sinh viên ({students.length})
          </h3>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              className="ad-search"
              placeholder="Tìm tên, MSSV, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="ad-select-sm"
              value={fac}
              onChange={(e) => setFac(e.target.value)}
            >
              <option value="all">Tất cả khoa</option>
              {studentFacultyNames.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              className="ad-select-sm"
              value={gpaFilter}
              onChange={(e) => setGpaFilter(e.target.value)}
              title="Lọc theo GPA"
            >
              <option value="all">Tất cả GPA</option>
              <option value="good">GPA ≥ 3.2</option>
              <option value="ok">GPA 2.5 – 3.19</option>
              <option value="bad">GPA &lt; 2.5</option>
            </select>
            <button
              className="ad-btn-outline"
              onClick={resetStudentFilters}
              title="Đặt lại bộ lọc"
            >
              ↺ Reset
            </button>
            <button className="ad-btn-primary" onClick={initAdd}>
              + Thêm sinh viên
            </button>
          </div>
        </div>

        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>MSSV</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Khoa</th>
                <th>GPA</th>
                <th>Điểm danh</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      textAlign: "center",
                      padding: 32,
                      color: "#94a3b8",
                    }}
                  >
                    Không có sinh viên nào
                  </td>
                </tr>
              )}
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  onDoubleClick={() => setDetail(s)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setCtxMenu({ x: e.clientX, y: e.clientY, student: s });
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <td>
                    <span className="ad-code">{s.id}</span>
                  </td>
                  <td>
                    <span
                      style={{
                        fontWeight: 600,
                        color: "#0f172a",
                        display: "block",
                        fontSize: "0.83rem",
                      }}
                    >
                      {s.name}
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                      Năm {s.year}
                      {s.major ? ` · ${s.major}` : ""}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.78rem", color: "#374151" }}>
                    {s.email}
                  </td>
                  <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                    {s.faculty}
                  </td>
                  <td>
                    <span
                      className={`ad-score ${s.gpa >= 3.2 ? "good" : s.gpa >= 2.5 ? "ok" : "bad"}`}
                    >
                      {s.gpa}
                    </span>
                  </td>
                  <td>
                    <div className="ad-prog-wrap">
                      <div className="ad-prog-bar">
                        <div
                          style={{
                            height: "100%",
                            width: `${s.attendance}%`,
                            background:
                              s.attendance >= 80 ? "#10b981" : "#ef4444",
                            borderRadius: 999,
                          }}
                        />
                      </div>
                      <span className="ad-prog-pct">{s.attendance}%</span>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`ad-pill ${STUDENT_STATUS_PILL[s.status] ?? "active"}`}
                    >
                      {STUDENT_STATUS_LABELS[s.status] ?? s.status}
                    </span>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="ad-act-btn edit"
                        onClick={() => openEdit(s)}
                      >
                        Sửa
                      </button>
                      <button
                        className="ad-act-btn del"
                        onClick={() => setConfirmDel(s)}
                      >
                        Xóa
                      </button>
                      {getReasons(s).length > 0 && (
                        <button
                          className="ad-act-btn"
                          style={{
                            background: "#fef3c7",
                            color: "#92400e",
                            border: "1px solid #fde68a",
                          }}
                          onClick={() => setDetail(s)}
                        >
                          ⚠
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div
          className="ad-modal-bg"
          onClick={() => {
            setEditing(null);
            setShowForm(false);
          }}
        >
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>
                {editing
                  ? "Chỉnh sửa thông tin sinh viên"
                  : "Thêm sinh viên mới"}
              </h3>
              <button
                className="ad-modal-close"
                onClick={() => {
                  setEditing(null);
                  setShowForm(false);
                }}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field">
                  <label>MSSV *</label>
                  <input
                    className="ad-form-input"
                    value={form.id || ""}
                    onChange={(e) => {
                      const mssv = e.target.value;
                      setForm((f) => ({
                        ...f,
                        id: mssv,
                        // Khi thêm mới: tự động tạo email từ MSSV
                        ...(!editing && {
                          email: mssv.trim()
                            ? `${mssv.trim()}@student.edu.vn`
                            : "",
                        }),
                      }));
                    }}
                    placeholder="22520001"
                    disabled={!!editing}
                  />
                </div>
                <div className="ad-form-field">
                  <label>Họ và tên *</label>
                  <input
                    className="ad-form-input"
                    value={form.name || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Email *</label>
                  <input
                    className="ad-form-input"
                    type="email"
                    value={form.email || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="mssv@student.edu.vn"
                    readOnly={!editing}
                    title={
                      !editing ? "Email được tự động tạo từ MSSV" : undefined
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label>Ngày sinh</label>
                  <input
                    className="ad-form-input"
                    type="date"
                    value={form.dateOfBirth || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, dateOfBirth: e.target.value }))
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label>Mật khẩu *</label>
                  <input
                    className="ad-form-input"
                    value={form.password || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, password: e.target.value }))
                    }
                    placeholder="Nhập mật khẩu"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Khoa</label>
                  <select
                    className="ad-form-input"
                    value={form.faculty || ""}
                    onChange={(e) => {
                      const selectedFaculty = e.target.value;
                      const facultyObj = faculties.find(
                        (f) => f.name === selectedFaculty,
                      );
                      const validMajors = facultyObj
                        ? majors.filter((m) => m.facultyId === facultyObj.id)
                        : [];
                      const currentMajor = validMajors.some(
                        (m) => m.name === form.major,
                      )
                        ? form.major
                        : "";

                      setForm((f) => ({
                        ...f,
                        faculty: selectedFaculty,
                        major: currentMajor,
                      }));
                    }}
                  >
                    <option value="">-- Chọn khoa --</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Ngành</label>
                  <select
                    className="ad-form-input"
                    value={form.major || ""}
                    disabled={!form.faculty}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, major: e.target.value }))
                    }
                  >
                    <option value="">
                      {!form.faculty
                        ? "-- Chọn khoa trước --"
                        : "-- Chọn ngành --"}
                    </option>
                    {(() => {
                      const selectedFaculty = faculties.find(
                        (f) => f.name === form.faculty,
                      );
                      const majorsForFaculty = selectedFaculty
                        ? majors.filter(
                            (m) => m.facultyId === selectedFaculty.id,
                          )
                        : [];

                      return majorsForFaculty.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name} ({m.code})
                        </option>
                      ));
                    })()}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Lớp</label>
                  <input
                    className="ad-form-input"
                    value={form.class || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, class: e.target.value }))
                    }
                    placeholder="CNTT2022A"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Năm học</label>
                  <input
                    className="ad-form-input"
                    type="number"
                    min={1}
                    max={6}
                    value={form.year ?? 1}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, year: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label>Trạng thái</label>
                  <select
                    className="ad-form-input"
                    value={form.status || "active"}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as StudentAccount["status"],
                      }))
                    }
                  >
                    <option value="active">Hoạt động</option>
                    <option value="warning">Cảnh báo</option>
                    <option value="suspended">Đình chỉ</option>
                    <option value="reserved">Bảo lưu</option>
                    <option value="graduated">Tốt nghiệp</option>
                    <option value="dropout">Thôi học</option>
                  </select>
                </div>
              </div>
              {(!form.id || !form.name || !form.email || !form.password) && (
                <p
                  style={{
                    fontSize: "0.78rem",
                    color: "#ef4444",
                    marginTop: 10,
                  }}
                >
                  * Vui lòng điền đầy đủ các trường bắt buộc: MSSV, Họ tên,
                  Email, Mật khẩu.
                </p>
              )}
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => {
                  setEditing(null);
                  setShowForm(false);
                }}
              >
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                onClick={handleSave}
                disabled={
                  !form.id || !form.name || !form.email || !form.password
                }
              >
                {editing ? "Lưu thay đổi" : "Thêm sinh viên"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {detail && (
        <div className="ad-modal-bg" onClick={() => setDetail(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 560 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Chi tiết sinh viên</h3>
              <button
                className="ad-modal-close"
                onClick={() => setDetail(null)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div
                style={{
                  display: "flex",
                  gap: 14,
                  alignItems: "center",
                  marginBottom: 18,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 13,
                    background: "#4f46e520",
                    color: "#4f46e5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "1.1rem",
                  }}
                >
                  {detail.name.split(" ").slice(-1)[0]?.charAt(0) ?? "S"}
                </div>
                <div>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "1rem",
                      color: "#0f172a",
                      margin: 0,
                    }}
                  >
                    {detail.name}
                  </p>
                  <p
                    style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}
                  >
                    {detail.id} · {detail.major}
                  </p>
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px 20px",
                  fontSize: "0.85rem",
                }}
              >
                {[
                  ["Email", detail.email],
                  ["Ngày sinh", detail.dateOfBirth || "—"],
                  ["Khoa", detail.faculty],
                  ["Năm học", `Năm ${detail.year}`],
                  ["Lớp", (detail as any).class ?? "—"],
                  ["GPA", detail.gpa],
                  ["Điểm danh", `${detail.attendance}%`],
                  ["Tín chỉ", detail.credits],
                  ["Nợ tín chỉ", detail.debtCredits ?? 0],
                  ["Môn F", detail.failedCourses ?? 0],
                  ["Ngày tạo", detail.createdAt],
                ].map(([k, v]) => (
                  <div key={String(k)}>
                    <span
                      style={{
                        color: "#94a3b8",
                        display: "block",
                        fontSize: "0.75rem",
                        marginBottom: 2,
                      }}
                    >
                      {k}
                    </span>
                    <span style={{ fontWeight: 600, color: "#374151" }}>
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>
              {getReasons(detail).length > 0 && (
                <div
                  style={{
                    marginTop: 14,
                    padding: "10px 14px",
                    background: "#fef3c7",
                    borderRadius: 10,
                    border: "1px solid #fde68a",
                  }}
                >
                  <p
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "#92400e",
                      marginBottom: 6,
                    }}
                  >
                    Cảnh báo học vụ:
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {getReasons(detail).map((r) => (
                      <span
                        key={r}
                        style={{
                          fontSize: "0.75rem",
                          background: "#fff",
                          color: "#92400e",
                          border: "1px solid #fde68a",
                          borderRadius: 4,
                          padding: "2px 8px",
                          fontWeight: 600,
                        }}
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setDetail(null)}
              >
                Đóng
              </button>
              <button
                className="ad-btn-outline"
                style={{ color: "#3b82f6", borderColor: "#3b82f6" }}
                onClick={() => {
                  openEdit(detail);
                  setDetail(null);
                }}
              >
                Chỉnh sửa
              </button>
              <button
                className="ad-btn-danger"
                onClick={() => {
                  setConfirmDel(detail);
                  setDetail(null);
                }}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {ctxMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 200 }}
          onClick={() => setCtxMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setCtxMenu(null);
          }}
        >
          <div
            style={{
              position: "fixed",
              left: ctxMenu.x,
              top: ctxMenu.y,
              background: "#fff",
              borderRadius: 10,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              border: "1px solid #e2e6f3",
              minWidth: 190,
              zIndex: 201,
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "8px 0" }}>
              <div
                style={{
                  padding: "3px 10px 5px",
                  fontSize: "0.72rem",
                  color: "#94a3b8",
                  fontWeight: 600,
                  borderBottom: "1px solid #f1f5f9",
                  marginBottom: 4,
                }}
              >
                {ctxMenu.student.name}
              </div>
              <button
                onClick={() => {
                  setDetail(ctxMenu.student);
                  setCtxMenu(null);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  width: "100%",
                  padding: "9px 16px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.84rem",
                  color: "#374151",
                  textAlign: "left",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#f8fafc")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "none")
                }
              >
                <span>👤</span> Xem chi tiết
              </button>
              <button
                onClick={() => {
                  void openWarning(ctxMenu.student);
                  setCtxMenu(null);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  width: "100%",
                  padding: "9px 16px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.84rem",
                  color: "#d97706",
                  textAlign: "left",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#fffbeb")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "none")
                }
              >
                <span>⚠️</span> Cảnh báo điểm
              </button>
              <div
                style={{ height: 1, background: "#f1f5f9", margin: "4px 0" }}
              />
              <button
                onClick={() => {
                  openEdit(ctxMenu.student);
                  setCtxMenu(null);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  width: "100%",
                  padding: "9px 16px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.84rem",
                  color: "#374151",
                  textAlign: "left",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#f8fafc")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "none")
                }
              >
                <span>✏️</span> Chỉnh sửa
              </button>
              <button
                onClick={() => {
                  setConfirmDel(ctxMenu.student);
                  setCtxMenu(null);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  width: "100%",
                  padding: "9px 16px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "0.84rem",
                  color: "#ef4444",
                  textAlign: "left",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#fff5f5")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "none")
                }
              >
                <span>🗑</span> Xóa sinh viên
              </button>
            </div>
          </div>
        </div>
      )}

      {warnTarget && (
        <div className="ad-modal-bg" onClick={() => setWarnTarget(null)}>
          <div
            className="ad-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 560 }}
          >
            <div className="ad-modal-header">
              <h3>⚠️ Cảnh báo học vụ</h3>
              <button
                className="ad-modal-close"
                onClick={() => setWarnTarget(null)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: 10,
                  padding: "12px 16px",
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    color: "#92400e",
                    fontSize: "0.9rem",
                  }}
                >
                  {warnTarget.name}
                </div>
                <div
                  style={{
                    fontSize: "0.78rem",
                    color: "#b45309",
                    marginTop: 2,
                  }}
                >
                  MSSV: {warnTarget.id} · {warnTarget.faculty}
                </div>
              </div>
              <div
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: "12px 14px",
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                  MỨC ĐỘ TIẾP THEO
                </div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 800,
                    color: nextWarningLevel >= 3 ? "#dc2626" : "#d97706",
                    marginTop: 3,
                  }}
                >
                  {warningLoading
                    ? "Đang kiểm tra..."
                    : nextWarningLevel <= 3
                      ? `Mức độ ${nextWarningLevel}`
                      : "Đã đủ 3 mức độ"}
                </div>
                <p
                  style={{
                    margin: "7px 0 0",
                    fontSize: "0.76rem",
                    color: "#64748b",
                  }}
                >
                  Hệ thống tự xác định mức độ dựa trên lịch sử trong CSDL. Không
                  cần chọn thủ công.
                </p>
              </div>
              {warningHistory.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "#374151",
                      marginBottom: 8,
                    }}
                  >
                    Lịch sử cảnh báo
                  </div>
                  <div style={{ display: "grid", gap: 7 }}>
                    {[...warningHistory]
                      .sort((a, b) => Number(a.MucDo) - Number(b.MucDo))
                      .map((item, i) => (
                        <div
                          key={`${item.MucDo}-${item.MaCanhBao ?? i}`}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "86px 1fr",
                            gap: 10,
                            padding: "9px 11px",
                            borderRadius: 8,
                            background: "#f8fafc",
                            border: "1px solid #eef2f7",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: "0.76rem",
                              color:
                                Number(item.MucDo) >= 3 ? "#dc2626" : "#b45309",
                            }}
                          >
                            Mức độ {item.MucDo}
                          </span>
                          <div>
                            <div
                              style={{
                                fontSize: "0.72rem",
                                color: "#94a3b8",
                                marginBottom: 2,
                              }}
                            >
                              {item.NgayCanhBao
                                ? new Date(item.NgayCanhBao).toLocaleString(
                                    "vi-VN",
                                  )
                                : "—"}
                            </div>
                            <div
                              style={{ fontSize: "0.78rem", color: "#475569" }}
                            >
                              {item.GhiChu || "Không có ghi chú"}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
              {nextWarningLevel <= 3 ? (
                <div
                  className="ad-form-grid"
                  style={{ gridTemplateColumns: "1fr" }}
                >
                  <div className="ad-form-field">
                    <label>Ghi chú cảnh báo</label>
                    <textarea
                      className="ad-form-input"
                      rows={4}
                      style={{ resize: "vertical", fontFamily: "inherit" }}
                      placeholder="Nhập nội dung cảnh báo, yêu cầu cải thiện hoặc hướng dẫn thêm..."
                      value={warnNote}
                      onChange={(e) => setWarnNote(e.target.value)}
                      disabled={warningSaving}
                    />
                  </div>
                  {nextWarningLevel === 3 && (
                    <div
                      style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "#fef2f2",
                        border: "1px solid #fecaca",
                        color: "#991b1b",
                        fontSize: "0.78rem",
                      }}
                    >
                      <strong>Mức độ 3:</strong> sau khi gửi thành công, hệ
                      thống tự động chuyển sinh viên thành{" "}
                      <strong>Thôi học</strong>.
                    </div>
                  )}
                </div>
              ) : (
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 9,
                    background: "#f1f5f9",
                    color: "#475569",
                    fontSize: "0.8rem",
                  }}
                >
                  Sinh viên này đã đủ 3 mức độ cảnh báo. Không thể tạo thêm.
                </div>
              )}
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-ghost"
                onClick={() => setWarnTarget(null)}
                disabled={warningSaving}
              >
                Hủy
              </button>
              {nextWarningLevel <= 3 && (
                <button
                  className={
                    nextWarningLevel === 3 ? "ad-btn-danger" : "ad-btn-primary"
                  }
                  style={
                    nextWarningLevel < 3 ? { background: "#d97706" } : undefined
                  }
                  onClick={() => void sendWarning()}
                  disabled={warningLoading || warningSaving}
                >
                  {warningSaving
                    ? "Đang lưu..."
                    : nextWarningLevel === 3
                      ? "Gửi Mức độ 3 & chuyển Thôi học"
                      : `Gửi Mức độ ${nextWarningLevel}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmDel && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa sinh viên "${confirmDel.name}" (${confirmDel.id})? Sau khi xóa, sinh viên sẽ không thể đăng nhập.`}
          onConfirm={() => doDelete(confirmDel)}
          onCancel={() => setConfirmDel(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── TEACHERS PAGE ── */
function TeachersPage({
  teachers,
  schedule,
  courseSections,
  courses,
  faculties,
  teachingAssignments = [],
  onAddAssignment,
  onDeleteAssignment,
  onAdd,
  onUpdate,
  onDelete,
  onAddSchedule,
}: {
  teachers: TeacherAccount[];
  schedule: ScheduleEntry[];
  courseSections: CourseSection[];
  courses: Course[];
  faculties: Faculty[];
  teachingAssignments?: any[];
  onAddAssignment?: (data: {
    MaGV: string;
    MaMon: string;
    MaLHP?: number;
    VaiTro?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  onDeleteAssignment?: (
    maLhp: number,
    maGv: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onAdd: (t: TeacherAccount) => Promise<any> | void;
  onUpdate: (t: TeacherAccount) => Promise<any> | void;
  onDelete: (id: string) => Promise<any> | void;
  onAddSchedule: (e: ScheduleEntry) => void;
}) {
  const [sub, setSub] = useState<"list" | "assign">("list");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<TeacherAccount | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<TeacherAccount>>({});
  const [confirmDel, setConfirmDel] = useState<TeacherAccount | null>(null);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [facFilter, setFacFilter] = useState("all");
  const [aTeacher, setATeacher] = useState("");
  const [aCourse, setACourse] = useState("");
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    teacher: TeacherAccount;
  } | null>(null);

  const resetTeacherFilters = () => {
    setSearch("");
    setFacFilter("all");
  };

  const teacherFaculties = Array.from(
    new Set(teachers.map((t) => t.faculty).filter(Boolean)),
  );

  const filtered = teachers.filter(
    (t) =>
      (facFilter === "all" || t.faculty === facFilter) &&
      (t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.id.includes(search) ||
        t.email.toLowerCase().includes(search.toLowerCase())),
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const openEdit = (t: TeacherAccount) => {
    setEditing(t);
    setForm({ ...t });
    setFormError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.id || !form.name || !form.email || !form.password) {
      setFormError("Vui lòng điền đầy đủ các trường bắt buộc (*).");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const res: any = await onUpdate(form as TeacherAccount);
        if (res && res.success === false) {
          setFormError(res.message || "Cập nhật giảng viên thất bại.");
          return;
        }
        showToast("Đã cập nhật thông tin giảng viên thành công!");
      } else {
        const res: any = await onAdd(form as TeacherAccount);
        if (res && res.success === false) {
          setFormError(res.message || "Thêm giảng viên mới thất bại.");
          return;
        }
        showToast("Đã thêm giảng viên mới thành công!");
      }
      setShowForm(false);
      setEditing(null);
      setForm({});
    } catch (err: any) {
      setFormError(err.message || "Đã xảy ra lỗi khi lưu thông tin.");
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async (t: TeacherAccount) => {
    try {
      const res: any = await onDelete(t.id);
      if (res && res.success === false) {
        alert(res.message || `Không thể xóa giảng viên ${t.name}.`);
        return;
      }
      setConfirmDel(null);
      showToast(`Đã xóa giảng viên ${t.name} thành công!`);
    } catch (err: any) {
      alert(err.message || "Lỗi khi xóa giảng viên.");
    }
  };

  const handleAssign = async () => {
    if (!aTeacher || !aCourse) {
      alert("Vui lòng chọn cả Giảng viên và Môn học.");
      return;
    }
    const teacher = teachers.find((t) => t.id === aTeacher);
    const course = courses.find((c) => c.code === aCourse);
    if (!teacher || !course) return;

    if (onAddAssignment) {
      const res = await onAddAssignment({
        MaGV: aTeacher,
        MaMon: aCourse,
      });
      if (res && res.success === false) {
        showToast(res.message || "Phân công thất bại.");
        return;
      }
      showToast(`Đã phân công ${teacher.name} đảm nhiệm môn ${course.name}!`);
      setACourse("");
      return;
    }

    const already = schedule.find(
      (s) => s.teacher === teacher.name && s.courseCode === aCourse && !s.day,
    );
    if (already) {
      showToast("Giảng viên này đã được phân công môn học đó rồi!");
      return;
    }
    onAddSchedule({
      id: "pc_" + Date.now(),
      courseCode: aCourse,
      courseName: course.name,
      teacher: teacher.name,
      class: "",
      room: "",
      day: "",
      startTime: "",
      endTime: "",
      type: "LT",
      semester: "",
    });
    showToast(`Đã phân công ${teacher.name} đảm nhiệm môn ${course.name}!`);
    setACourse("");
  };

  const handleUnassign = async (
    maLhp: number,
    maGv: string,
    courseName: string,
    teacherName: string,
  ) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn hủy phân công môn "${courseName}" cho giảng viên ${teacherName}?`,
      )
    ) {
      return;
    }
    if (onDeleteAssignment) {
      const res = await onDeleteAssignment(maLhp, maGv);
      if (res && res.success === false) {
        showToast(res.message || "Hủy phân công thất bại.");
        return;
      }
      showToast(`Đã hủy phân công môn "${courseName}" thành công!`);
    }
  };

  // Assignments = schedule entries that have no day (pure subject assignments)
  const assignments = schedule.filter((s) => s.day === "");
  const teacherAssignments = (name: string) =>
    assignments.filter((s) => s.teacher === name);

  const stripTitle = (name: string) =>
    name.replace(/^(?:(?:GS|PGS|TS|ThS|BS|KS)\.\s*)+/gi, "").trim();

  const generateTeacherEmail = (rawName: string) => {
    const normalized = stripTitle(rawName)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/Đ/g, "D")
      .replace(/đ/g, "d")
      .replace(/[^a-zA-Z\s]/g, " ")
      .trim()
      .toLowerCase();

    const parts = normalized.split(/\s+/).filter(Boolean);
    if (!parts.length) return "";
    const lastName = parts[parts.length - 1];
    const initials = parts
      .slice(0, -1)
      .map((p) => p.charAt(0))
      .join("");
    return `${lastName}${initials}@university.edu.vn`;
  };

  const formatTeacherDob = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  };

  const formatTeacherDobForDisplay = (value?: string) => {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split("-");
      return `${d}/${m}/${y}`;
    }
    return value;
  };

  return (
    <div className="ad-page" onClick={() => setCtxMenu(null)}>
      {ctxMenu && (
        <div
          style={{
            position: "fixed",
            top: ctxMenu.y,
            left: ctxMenu.x,
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            zIndex: 1000,
            minWidth: 190,
            padding: 6,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: "7px 12px 5px",
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "#94a3b8",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            {stripTitle(ctxMenu.teacher.name)}
          </div>
          <hr
            style={{
              margin: "4px 0",
              border: "none",
              borderTop: "1px solid #f1f5f9",
            }}
          />
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              width: "100%",
              padding: "8px 12px",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.82rem",
              color: "#374151",
              borderRadius: 8,
            }}
            onClick={() => {
              openEdit(ctxMenu.teacher);
              setCtxMenu(null);
            }}
          >
            ✏️ Chỉnh sửa thông tin
          </button>
          <button
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              width: "100%",
              padding: "8px 12px",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.82rem",
              color: "#ef4444",
              borderRadius: 8,
            }}
            onClick={() => {
              setConfirmDel(ctxMenu.teacher);
              setCtxMenu(null);
            }}
          >
            🗑 Xóa giảng viên
          </button>
        </div>
      )}
      <SubTabs
        tabs={[
          { id: "list", label: "Danh sách giảng viên" },
          { id: "assign", label: "Phân công giảng dạy" },
        ]}
        active={sub}
        onChange={(id) => setSub(id as "list" | "assign")}
      />

      {sub === "list" && (
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">
              Danh sách giảng viên ({teachers.length})
            </h3>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                className="ad-search"
                placeholder="Tìm tên, mã GV, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="ad-select-sm"
                value={facFilter}
                onChange={(e) => setFacFilter(e.target.value)}
              >
                <option value="all">Tất cả khoa</option>
                {teacherFaculties.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <button
                className="ad-btn-outline"
                onClick={resetTeacherFilters}
                title="Đặt lại bộ lọc"
              >
                ↺ Reset
              </button>
              <button
                className="ad-btn-primary"
                onClick={() => {
                  setEditing(null);
                  setForm({
                    status: "active",
                    activeCourses: 0,
                    title: "Thạc sĩ",
                    createdAt: new Date().toLocaleDateString("vi-VN"),
                  });
                  setShowForm(true);
                }}
              >
                + Thêm giảng viên
              </button>
            </div>
          </div>
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Mã GV</th>
                  <th>Họ tên</th>
                  <th>Ngày sinh</th>
                  <th>Email</th>
                  <th>Khoa</th>
                  <th>Học hàm</th>
                  <th>Phân công</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      style={{
                        textAlign: "center",
                        padding: 32,
                        color: "#94a3b8",
                      }}
                    >
                      Không có giảng viên nào
                    </td>
                  </tr>
                )}
                {filtered.map((t) => {
                  const dbAssigns = teachingAssignments.filter(
                    (a: any) => a.MaGV === t.id,
                  );
                  const assigns = teacherAssignments(t.name);
                  const assignCount =
                    teachingAssignments.length > 0 || dbAssigns.length > 0
                      ? dbAssigns.length
                      : assigns.length;
                  const sectionCount = courseSections.filter((s) =>
                    s.teacherIds.includes(t.id),
                  ).length;
                  return (
                    <tr
                      key={t.id}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setCtxMenu({ x: e.clientX, y: e.clientY, teacher: t });
                      }}
                      style={{ cursor: "context-menu" }}
                    >
                      <td>
                        <span
                          className="ad-code"
                          style={{ background: "#ecfdf5", color: "#059669" }}
                        >
                          {t.id}
                        </span>
                      </td>
                      <td
                        style={{
                          fontWeight: 600,
                          color: "#0f172a",
                          fontSize: "0.83rem",
                        }}
                      >
                        {stripTitle(t.name)}
                      </td>
                      <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {formatTeacherDobForDisplay(t.dateOfBirth) || "—"}
                      </td>
                      <td style={{ fontSize: "0.78rem", color: "#374151" }}>
                        {t.email}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        {t.faculty}
                      </td>
                      <td>
                        <span className="ad-pill done">{t.title}</span>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 2,
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              color: "#4f46e5",
                              fontSize: "0.8rem",
                            }}
                          >
                            {assignCount} bộ môn
                          </span>
                          <span
                            style={{ fontSize: "0.72rem", color: "#94a3b8" }}
                          >
                            {sectionCount} lớp HP
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`ad-pill ${t.status === "active" ? "active" : "bad"}`}
                        >
                          {t.status === "active" ? "Hoạt động" : "Đình chỉ"}
                        </span>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="ad-act-btn edit"
                            onClick={() => openEdit(t)}
                            title="Sửa giảng viên"
                          >
                            Sửa
                          </button>
                          <button
                            className="ad-act-btn del"
                            onClick={() => setConfirmDel(t)}
                            title="Xóa giảng viên"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {sub === "assign" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">Tạo phân công bộ môn</h3>
            </div>
            <div className="ad-form-grid">
              <div className="ad-form-field">
                <label>Giảng viên</label>
                <input
                  className="ad-form-input"
                  list="assign-teacher-list"
                  value={aTeacher}
                  onChange={(e) => {
                    const val = e.target.value;
                    setATeacher(val);
                    const found = teachers.find(
                      (t) => t.name === val || t.id === val,
                    );
                    if (found) setATeacher(found.id);
                  }}
                  placeholder="Gõ tên hoặc mã giảng viên..."
                />
                <datalist id="assign-teacher-list">
                  {teachers
                    .filter((t) => t.status === "active")
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.faculty}
                      </option>
                    ))}
                </datalist>
                {aTeacher && teachers.find((t) => t.id === aTeacher) && (
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#4f46e5",
                      marginTop: 4,
                      display: "block",
                    }}
                  >
                    ✓ {teachers.find((t) => t.id === aTeacher)?.name}
                  </span>
                )}
              </div>
              <div className="ad-form-field">
                <label>Môn học</label>
                <input
                  className="ad-form-input"
                  list="assign-course-list"
                  value={aCourse}
                  onChange={(e) => setACourse(e.target.value)}
                  placeholder="Gõ mã hoặc tên môn học..."
                />
                <datalist id="assign-course-list">
                  {courses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.faculty})
                    </option>
                  ))}
                </datalist>
                {aCourse && courses.find((c) => c.code === aCourse) && (
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#4f46e5",
                      marginTop: 4,
                      display: "block",
                    }}
                  >
                    ✓ {courses.find((c) => c.code === aCourse)?.name}
                  </span>
                )}
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <button className="ad-btn-primary" onClick={handleAssign}>
                Tạo phân công
              </button>
            </div>
          </div>

          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                Bộ môn phụ trách theo giảng viên
              </h3>
            </div>
            {teachers.map((t) => {
              const dbAssigns = teachingAssignments.filter(
                (a: any) => a.MaGV === t.id,
              );
              const localAssigns = teacherAssignments(t.name);
              const hasAssignments =
                dbAssigns.length > 0 ||
                (teachingAssignments.length === 0 && localAssigns.length > 0);
              if (!hasAssignments) return null;

              return (
                <div
                  key={t.id}
                  style={{
                    marginBottom: 16,
                    paddingBottom: 16,
                    borderBottom: "1px solid #f0f0ff",
                  }}
                >
                  <p
                    style={{
                      fontWeight: 700,
                      color: "#374151",
                      fontSize: "0.88rem",
                      marginBottom: 8,
                    }}
                  >
                    {t.name}{" "}
                    <span
                      style={{
                        color: "#94a3b8",
                        fontWeight: 400,
                        fontSize: "0.78rem",
                      }}
                    >
                      ({t.id} · {t.faculty})
                    </span>
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {dbAssigns.length > 0
                      ? dbAssigns.map((s: any) => (
                          <div
                            key={`${s.MaLHP}_${s.MaGV}`}
                            style={{
                              background: "#f0f0ff",
                              borderRadius: 8,
                              padding: "6px 12px",
                              fontSize: "0.8rem",
                              color: "#4f46e5",
                              border: "1px solid #ede9fe",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <span>
                              {s.TenMonHoc}{" "}
                              <span
                                style={{
                                  color: "#a78bfa",
                                  fontWeight: 400,
                                  fontSize: "0.72rem",
                                }}
                              >
                                ({s.MaMon})
                              </span>
                              {s.VaiTro && s.VaiTro !== "Chính" && (
                                <span
                                  style={{
                                    marginLeft: 6,
                                    fontSize: "0.7rem",
                                    background: "#e0e7ff",
                                    color: "#4338ca",
                                    padding: "1px 6px",
                                    borderRadius: 4,
                                  }}
                                >
                                  {s.VaiTro}
                                </span>
                              )}
                            </span>
                            {onDeleteAssignment && (
                              <button
                                type="button"
                                title={`Hủy phân công môn ${s.TenMonHoc}`}
                                onClick={() =>
                                  handleUnassign(
                                    s.MaLHP,
                                    s.MaGV,
                                    s.TenMonHoc,
                                    t.name,
                                  )
                                }
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  cursor: "pointer",
                                  color: "#94a3b8",
                                  fontWeight: "bold",
                                  fontSize: "0.85rem",
                                  lineHeight: 1,
                                  padding: "0 2px",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  borderRadius: 4,
                                  transition: "all 0.15s ease",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.color = "#ef4444";
                                  e.currentTarget.style.background = "#fee2e2";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.color = "#94a3b8";
                                  e.currentTarget.style.background =
                                    "transparent";
                                }}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))
                      : localAssigns.map((s) => (
                          <div
                            key={s.id}
                            style={{
                              background: "#f0f0ff",
                              borderRadius: 8,
                              padding: "6px 14px",
                              fontSize: "0.8rem",
                              color: "#4f46e5",
                              border: "1px solid #ede9fe",
                              fontWeight: 600,
                            }}
                          >
                            {s.courseName}{" "}
                            <span
                              style={{
                                color: "#a78bfa",
                                fontWeight: 400,
                                fontSize: "0.72rem",
                              }}
                            >
                              ({s.courseCode})
                            </span>
                          </div>
                        ))}
                  </div>
                </div>
              );
            })}
            {teachers.every((t) => {
              const dbCount = teachingAssignments.filter(
                (a: any) => a.MaGV === t.id,
              ).length;
              return dbCount === 0 && teacherAssignments(t.name).length === 0;
            }) && (
              <p
                style={{
                  color: "#94a3b8",
                  fontSize: "0.85rem",
                  textAlign: "center",
                  padding: 20,
                }}
              >
                Chưa có phân công bộ môn nào
              </p>
            )}
          </div>
        </div>
      )}

      {showForm && (
        <div className="ad-modal-bg" onClick={() => setShowForm(false)}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>
                {editing ? "Sửa tài khoản giảng viên" : "Thêm giảng viên mới"}
              </h3>
              <button
                className="ad-modal-close"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              {formError && (
                <div
                  style={{
                    padding: "10px 14px",
                    marginBottom: 16,
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: 10,
                    color: "#ef4444",
                    fontSize: "0.82rem",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span>⚠️</span>
                  <span>{formError}</span>
                </div>
              )}
              <div className="ad-form-grid">
                <div className="ad-form-field">
                  <label>Mã giảng viên *</label>
                  <input
                    className="ad-form-input"
                    value={form.id || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, id: e.target.value }))
                    }
                    placeholder="GV010"
                    disabled={!!editing}
                  />
                </div>
                <div className="ad-form-field">
                  <label>Họ và tên *</label>
                  <input
                    className="ad-form-input"
                    value={form.name || ""}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((f) => ({
                        ...f,
                        name,
                        ...(editing
                          ? {}
                          : { email: generateTeacherEmail(name) }),
                      }));
                    }}
                    placeholder="Nguyễn Ngọc Anh"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Email *</label>
                  <input
                    className="ad-form-input"
                    type="email"
                    value={form.email || ""}
                    readOnly={!editing}
                    title={
                      !editing ? "Email được tự động tạo từ họ tên" : undefined
                    }
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="anhnn@university.edu.vn"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Mật khẩu *</label>
                  <input
                    className="ad-form-input"
                    value={form.password || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, password: e.target.value }))
                    }
                    placeholder="Nhập mật khẩu"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Số điện thoại</label>
                  <input
                    className="ad-form-input"
                    inputMode="numeric"
                    maxLength={15}
                    value={form.phone || ""}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        phone: e.target.value.replace(/\D/g, "").slice(0, 15),
                      }))
                    }
                    placeholder="0905123456"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Khoa</label>
                  <input
                    className="ad-form-input"
                    list="teacher-faculty-list"
                    value={form.faculty || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, faculty: e.target.value }))
                    }
                    placeholder="Gõ hoặc chọn khoa..."
                  />
                  <datalist id="teacher-faculty-list">
                    {faculties.map((f) => (
                      <option key={f.id} value={f.name} />
                    ))}
                  </datalist>
                </div>
                <div className="ad-form-field">
                  <label>Học hàm / Học vị</label>
                  <input
                    className="ad-form-input"
                    list="teacher-title-list"
                    value={form.title || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    placeholder="Gõ hoặc chọn..."
                  />
                  <datalist id="teacher-title-list">
                    <option value="Thạc sĩ" />
                    <option value="Tiến sĩ" />
                    <option value="Phó giáo sư" />
                    <option value="Giáo sư" />
                  </datalist>
                </div>
                <div className="ad-form-field">
                  <label>Ngày sinh</label>
                  <input
                    className="ad-form-input"
                    inputMode="numeric"
                    maxLength={10}
                    value={formatTeacherDobForDisplay(form.dateOfBirth)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        dateOfBirth: formatTeacherDob(e.target.value),
                      }))
                    }
                    placeholder="dd/mm/yyyy"
                  />
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "#94a3b8",
                      marginTop: 4,
                    }}
                  >
                    Gõ 2 số → tự thêm /, ví dụ 12/05/1990
                  </span>
                </div>
                <div className="ad-form-field">
                  <label>Trạng thái</label>
                  <select
                    className="ad-form-input"
                    value={form.status || "active"}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as TeacherAccount["status"],
                      }))
                    }
                  >
                    <option value="active">Hoạt động</option>
                    <option value="suspended">Đình chỉ</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setShowForm(false)}
              >
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                onClick={handleSave}
                disabled={saving}
              >
                {saving
                  ? "Đang lưu..."
                  : editing
                    ? "Lưu thay đổi"
                    : "Thêm giảng viên"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDel && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa giảng viên "${confirmDel.name}" (${confirmDel.id})?`}
          onConfirm={() => doDelete(confirmDel)}
          onCancel={() => setConfirmDel(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── COURSES PAGE ── */
function CoursesPage({
  courses,
  teachers,
  faculties,
  courseSections,
  onAdd,
  onDelete,
  onAddSection,
  onUpdateSection,
  onDeleteSection,
}: {
  courses: Course[];
  teachers: TeacherAccount[];
  faculties: Faculty[];
  courseSections: CourseSection[];
  onAdd: (c: Course) => void;
  onDelete: (code: string) => void;
  onAddSection: (s: CourseSection) => void;
  onUpdateSection: (s: CourseSection) => void;
  onDeleteSection: (id: string) => void;
}) {
  const [sub, setSub] = useState<"list" | "sections">("list");
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [form, setForm] = useState<Partial<Course>>({ credits: 3 });
  const [search, setSearch] = useState("");
  const [courseFacFilter, setCourseFacFilter] = useState("all");
  const [confirmDelCourse, setConfirmDelCourse] = useState<Course | null>(null);
  const [confirmDelSection, setConfirmDelSection] =
    useState<CourseSection | null>(null);
  const [toast, setToast] = useState("");

  // Section form
  const [sForm, setSForm] = useState<{
    courseCode: string;
    teacherIds: string[];
    maxStudents: number;
    semester: string;
    room: string;
    status: CourseSection["status"];
  }>({
    courseCode: "",
    teacherIds: [],
    maxStudents: 60,
    semester: "HK1 2024-2025",
    room: "",
    status: "open",
  });
  const [editSection, setEditSection] = useState<CourseSection | null>(null);
  const [sectionSearch, setSectionSearch] = useState("");
  const [sectionSemFilter, setSectionSemFilter] = useState("all");

  const courseFaculties = Array.from(
    new Set(courses.map((c) => c.faculty).filter(Boolean)),
  );

  const filtered = courses.filter(
    (c) =>
      (courseFacFilter === "all" || c.faculty === courseFacFilter) &&
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.faculty.toLowerCase().includes(search.toLowerCase())),
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleSave = () => {
    if (!form.code || !form.name) return;
    onAdd({
      code: form.code,
      name: form.name,
      credits: form.credits ?? 3,
      faculty: form.faculty ?? "",
      teacher: "",
      teacherId: "",
      students: 0,
      semester: "",
      status: "planned",
    });
    showToast("Đã thêm môn học mới thành công!");
    setForm({ credits: 3 });
    setShowAddCourse(false);
  };

  const doDeleteCourse = (c: Course) => {
    onDelete(c.code);
    setConfirmDelCourse(null);
    showToast(`Đã xóa môn học "${c.name}" thành công!`);
  };

  const setTeacherAtIndex = (idx: number, id: string) => {
    setSForm((f) => {
      const next = [...f.teacherIds];
      next[idx] = id;
      return {
        ...f,
        teacherIds: next.filter((v, i, arr) =>
          v !== "" || i === idx ? true : false,
        ),
      };
    });
  };
  const addTeacherSlot = () =>
    setSForm((f) => ({ ...f, teacherIds: [...f.teacherIds, ""] }));
  const removeTeacherSlot = (idx: number) =>
    setSForm((f) => ({
      ...f,
      teacherIds: f.teacherIds.filter((_, i) => i !== idx),
    }));

  const handleSaveSection = () => {
    const validTeacherIds = sForm.teacherIds.filter(Boolean);
    if (!sForm.courseCode || validTeacherIds.length === 0) return;
    const course = courses.find((c) => c.code === sForm.courseCode);
    if (!course) return;
    const teacherNames = validTeacherIds.map(
      (id) => teachers.find((t) => t.id === id)?.name ?? id,
    );
    const now = new Date();
    if (editSection) {
      onUpdateSection({
        ...editSection,
        teacherIds: validTeacherIds,
        teacherNames,
        maxStudents: sForm.maxStudents,
        semester: sForm.semester,
        room: sForm.room,
        status: sForm.status,
      });
      showToast("Đã cập nhật lớp học phần thành công!");
    } else {
      onAddSection({
        id: "CS" + Date.now(),
        courseCode: sForm.courseCode,
        courseName: course.name,
        teacherIds: validTeacherIds,
        teacherNames,
        maxStudents: sForm.maxStudents,
        enrolled: 0,
        semester: sForm.semester,
        room: sForm.room,
        status: "open",
        createdAt: `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`,
      });
      showToast("Đã mở lớp học phần mới thành công!");
    }
    setSForm({
      courseCode: "",
      teacherIds: [],
      maxStudents: 60,
      semester: "HK1 2024-2025",
      room: "",
      status: "open",
    });
    setEditSection(null);
  };

  const openEditSection = (s: CourseSection) => {
    setEditSection(s);
    setSForm({
      courseCode: s.courseCode,
      teacherIds: s.teacherIds,
      maxStudents: s.maxStudents,
      semester: s.semester,
      room: s.room ?? "",
      status: s.status,
    });
  };

  const doDeleteSection = (s: CourseSection) => {
    onDeleteSection(s.id);
    setConfirmDelSection(null);
    showToast("Đã xóa lớp học phần thành công!");
  };

  const filteredSections = courseSections.filter(
    (s) =>
      (sectionSemFilter === "all" || s.semester === sectionSemFilter) &&
      (s.courseName.toLowerCase().includes(sectionSearch.toLowerCase()) ||
        s.courseCode.toLowerCase().includes(sectionSearch.toLowerCase()) ||
        s.teacherNames
          .join(" ")
          .toLowerCase()
          .includes(sectionSearch.toLowerCase())),
  );

  const allSemesters = Array.from(
    new Set(courseSections.map((s) => s.semester)),
  );

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "list", label: "Danh sách môn học" },
          { id: "sections", label: "Lớp học phần" },
        ]}
        active={sub}
        onChange={(id) => {
          setSub(id as "list" | "sections");
          setEditSection(null);
          setShowAddCourse(false);
        }}
      />

      {sub === "list" && (
        <>
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                Danh sách môn học ({filtered.length}/{courses.length})
              </h3>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input
                  className="ad-search"
                  placeholder="Tìm mã môn, tên, khoa..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="ad-select-sm"
                  value={courseFacFilter}
                  onChange={(e) => setCourseFacFilter(e.target.value)}
                >
                  <option value="all">Tất cả khoa</option>
                  {courseFaculties.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <button
                  className="ad-btn-primary"
                  onClick={() => setShowAddCourse(true)}
                >
                  + Thêm môn học
                </button>
              </div>
            </div>
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn học</th>
                    <th>Số tín chỉ</th>
                    <th>Khoa</th>
                    <th>Số lớp HP</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          textAlign: "center",
                          padding: 28,
                          color: "#94a3b8",
                        }}
                      >
                        Không tìm thấy môn học nào
                      </td>
                    </tr>
                  )}
                  {filtered.map((c, i) => {
                    const sectionCount = courseSections.filter(
                      (s) => s.courseCode === c.code,
                    ).length;
                    return (
                      <tr key={i}>
                        <td>
                          <span className="ad-code">{c.code}</span>
                        </td>
                        <td
                          style={{
                            fontWeight: 600,
                            color: "#0f172a",
                            fontSize: "0.83rem",
                          }}
                        >
                          {c.name}
                        </td>
                        <td style={{ fontWeight: 600, color: "#4f46e5" }}>
                          {c.credits} TC
                        </td>
                        <td style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                          {c.faculty}
                        </td>
                        <td>
                          <span
                            style={{
                              background:
                                sectionCount > 0 ? "#ede9fe" : "#f1f5f9",
                              color: sectionCount > 0 ? "#4f46e5" : "#94a3b8",
                              borderRadius: 6,
                              padding: "2px 10px",
                              fontSize: "0.8rem",
                              fontWeight: 700,
                            }}
                          >
                            {sectionCount} lớp
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              className="ad-act-btn"
                              style={{
                                background: "#f0f0ff",
                                color: "#4f46e5",
                                borderColor: "#ede9fe",
                              }}
                              onClick={() => {
                                setSForm((f) => ({ ...f, courseCode: c.code }));
                                setSub("sections");
                              }}
                            >
                              + Mở lớp
                            </button>
                            <button
                              className="ad-act-btn del"
                              onClick={() => setConfirmDelCourse(c)}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {showAddCourse && (
            <div
              className="ad-modal-bg"
              onClick={() => {
                setShowAddCourse(false);
                setForm({ credits: 3 });
              }}
            >
              <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
                <div className="ad-modal-header">
                  <h3>Thêm môn học mới</h3>
                  <button
                    className="ad-modal-close"
                    onClick={() => {
                      setShowAddCourse(false);
                      setForm({ credits: 3 });
                    }}
                  >
                    ✕
                  </button>
                </div>
                <div className="ad-modal-body">
                  <div className="ad-form-grid">
                    <div className="ad-form-field">
                      <label>Mã môn *</label>
                      <input
                        className="ad-form-input"
                        value={form.code || ""}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, code: e.target.value }))
                        }
                        placeholder="IT3040"
                      />
                    </div>
                    <div className="ad-form-field">
                      <label>Tên môn học *</label>
                      <input
                        className="ad-form-input"
                        value={form.name || ""}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, name: e.target.value }))
                        }
                        placeholder="Trí tuệ nhân tạo"
                      />
                    </div>
                    <div className="ad-form-field">
                      <label>Số tín chỉ</label>
                      <input
                        className="ad-form-input"
                        type="number"
                        min={1}
                        max={6}
                        value={form.credits ?? 3}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            credits: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <div className="ad-form-field">
                      <label>Khoa</label>
                      <select
                        className="ad-form-input"
                        value={form.faculty || ""}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, faculty: e.target.value }))
                        }
                      >
                        <option value="">-- Chọn khoa --</option>
                        {faculties.map((f) => (
                          <option key={f.id} value={f.name}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p
                    style={{
                      fontSize: "0.78rem",
                      color: "#94a3b8",
                      marginTop: 12,
                    }}
                  >
                    Giảng viên, học kỳ và trạng thái sẽ thiết lập khi mở lớp học
                    phần.
                  </p>
                  {(!form.code || !form.name) && (
                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "#ef4444",
                        marginTop: 6,
                      }}
                    >
                      * Vui lòng điền Mã môn và Tên môn học.
                    </p>
                  )}
                </div>
                <div className="ad-modal-footer">
                  <button
                    className="ad-btn-outline"
                    onClick={() => {
                      setShowAddCourse(false);
                      setForm({ credits: 3 });
                    }}
                  >
                    Hủy
                  </button>
                  <button
                    className="ad-btn-primary"
                    onClick={handleSave}
                    disabled={!form.code || !form.name}
                  >
                    Thêm môn học
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {sub === "sections" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Open/Edit section form */}
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                {editSection ? "Chỉnh sửa lớp học phần" : "Mở lớp học phần mới"}
              </h3>
              {editSection && (
                <button
                  className="ad-btn-outline"
                  onClick={() => {
                    setEditSection(null);
                    setSForm({
                      courseCode: "",
                      teacherIds: [],
                      maxStudents: 60,
                      semester: "HK1 2024-2025",
                      room: "",
                      status: "open",
                    });
                  }}
                >
                  ✕ Hủy sửa
                </button>
              )}
            </div>
            <div className="ad-form-grid">
              <div className="ad-form-field">
                <label>Môn học *</label>
                <select
                  className="ad-form-input"
                  value={sForm.courseCode}
                  onChange={(e) =>
                    setSForm((f) => ({ ...f, courseCode: e.target.value }))
                  }
                  disabled={!!editSection}
                >
                  <option value="">-- Chọn môn học --</option>
                  {courses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ad-form-field">
                <label>Số SV tối đa</label>
                <input
                  className="ad-form-input"
                  type="number"
                  min={10}
                  max={300}
                  value={sForm.maxStudents}
                  onChange={(e) =>
                    setSForm((f) => ({
                      ...f,
                      maxStudents: Number(e.target.value),
                    }))
                  }
                />
              </div>
              <div className="ad-form-field">
                <label>Học kỳ</label>
                <select
                  className="ad-form-input"
                  value={sForm.semester}
                  onChange={(e) =>
                    setSForm((f) => ({ ...f, semester: e.target.value }))
                  }
                >
                  <option>HK1 2024-2025</option>
                  <option>HK2 2024-2025</option>
                  <option>HK1 2025-2026</option>
                  <option>HK2 2025-2026</option>
                </select>
              </div>
              <div className="ad-form-field">
                <label>Phòng học</label>
                <input
                  className="ad-form-input"
                  value={sForm.room}
                  onChange={(e) =>
                    setSForm((f) => ({ ...f, room: e.target.value }))
                  }
                  placeholder="B1-301"
                />
              </div>
              {editSection && (
                <div className="ad-form-field">
                  <label>Trạng thái</label>
                  <select
                    className="ad-form-input"
                    value={sForm.status}
                    onChange={(e) =>
                      setSForm((f) => ({
                        ...f,
                        status: e.target.value as CourseSection["status"],
                      }))
                    }
                  >
                    <option value="open">Đang mở</option>
                    <option value="closed">Đã đóng</option>
                    <option value="completed">Hoàn thành</option>
                  </select>
                </div>
              )}
            </div>
            {/* Multi-teacher combobox rows */}
            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <label
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    color: "#374151",
                  }}
                >
                  Giảng viên phụ trách *
                </label>
                <button
                  type="button"
                  onClick={addTeacherSlot}
                  style={{
                    padding: "3px 10px",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    borderRadius: 6,
                    border: "1px solid #4f46e5",
                    background: "#ede9fe",
                    color: "#4f46e5",
                    cursor: "pointer",
                  }}
                >
                  + Thêm GV
                </button>
              </div>
              {(sForm.teacherIds.length === 0 ? [""] : sForm.teacherIds).map(
                (tid, idx) => {
                  const selectedTeacher = teachers.find((t) => t.id === tid);
                  // Filter teachers by course faculty if course is selected
                  const courseFaculty = courses.find(
                    (c) => c.code === sForm.courseCode,
                  )?.faculty;
                  const eligibleTeachers = courseFaculty
                    ? teachers.filter(
                        (t) =>
                          t.status === "active" && t.faculty === courseFaculty,
                      )
                    : teachers.filter((t) => t.status === "active");
                  const listId = `teacher-slot-${idx}`;
                  return (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.78rem",
                          color: "#94a3b8",
                          minWidth: 88,
                          fontWeight: 600,
                        }}
                      >
                        Giảng viên {idx + 1}
                      </span>
                      <div style={{ flex: 1, position: "relative" }}>
                        <input
                          className="ad-form-input"
                          list={listId}
                          value={selectedTeacher ? selectedTeacher.name : tid}
                          onChange={(e) => {
                            const val = e.target.value;
                            const found = teachers.find(
                              (t) => t.name === val || t.id === val,
                            );
                            setTeacherAtIndex(idx, found ? found.id : val);
                          }}
                          placeholder="Gõ tên hoặc chọn giảng viên..."
                          style={{ margin: 0 }}
                        />
                        <datalist id={listId}>
                          {eligibleTeachers.map((t) => (
                            <option key={t.id} value={t.name}>
                              {t.name} — {t.title}
                            </option>
                          ))}
                        </datalist>
                      </div>
                      {selectedTeacher && (
                        <span
                          style={{
                            fontSize: "0.72rem",
                            color: "#059669",
                            whiteSpace: "nowrap",
                          }}
                        >
                          ✓ {selectedTeacher.faculty}
                        </span>
                      )}
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => removeTeacherSlot(idx)}
                          style={{
                            background: "#fef2f2",
                            border: "1px solid #fecaca",
                            color: "#ef4444",
                            borderRadius: 6,
                            padding: "4px 8px",
                            cursor: "pointer",
                            fontSize: "0.8rem",
                            fontWeight: 700,
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                },
              )}
              {sForm.teacherIds.filter(Boolean).length === 0 && (
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "#ef4444",
                    marginTop: 4,
                  }}
                >
                  Cần chọn ít nhất 1 giảng viên
                </p>
              )}
              {courses.find((c) => c.code === sForm.courseCode)?.faculty && (
                <p
                  style={{
                    fontSize: "0.73rem",
                    color: "#94a3b8",
                    marginTop: 4,
                  }}
                >
                  💡 Đang lọc giảng viên thuộc khoa:{" "}
                  <strong>
                    {courses.find((c) => c.code === sForm.courseCode)?.faculty}
                  </strong>
                </p>
              )}
            </div>
            <div style={{ marginTop: 16 }}>
              <button className="ad-btn-primary" onClick={handleSaveSection}>
                {editSection ? "Lưu thay đổi" : "Mở lớp học phần"}
              </button>
            </div>
          </div>

          {/* Sections list */}
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                Tất cả lớp học phần ({filteredSections.length})
              </h3>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input
                  className="ad-search"
                  placeholder="Tìm môn, giảng viên..."
                  value={sectionSearch}
                  onChange={(e) => setSectionSearch(e.target.value)}
                />
                <select
                  className="ad-select-sm"
                  value={sectionSemFilter}
                  onChange={(e) => setSectionSemFilter(e.target.value)}
                >
                  <option value="all">Tất cả học kỳ</option>
                  {allSemesters.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Môn học</th>
                    <th>Giảng viên</th>
                    <th>SV đăng ký / Tối đa</th>
                    <th>Học kỳ</th>
                    <th>Phòng</th>
                    <th>Trạng thái</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSections.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        style={{
                          textAlign: "center",
                          padding: 28,
                          color: "#94a3b8",
                        }}
                      >
                        Chưa có lớp học phần nào
                      </td>
                    </tr>
                  )}
                  {filteredSections.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span
                          className="ad-code"
                          style={{ fontSize: "0.72rem" }}
                        >
                          {s.id}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: "0.82rem",
                            color: "#0f172a",
                            display: "block",
                          }}
                        >
                          {s.courseName}
                        </span>
                        <span className="ad-code">{s.courseCode}</span>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 3,
                          }}
                        >
                          {s.teacherNames.map((tn, i) => (
                            <span
                              key={i}
                              style={{
                                fontSize: "0.78rem",
                                color: "#374151",
                                background: "#f8f9ff",
                                borderRadius: 4,
                                padding: "2px 6px",
                                display: "inline-block",
                              }}
                            >
                              {tn}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              color:
                                s.enrolled >= s.maxStudents
                                  ? "#ef4444"
                                  : "#374151",
                            }}
                          >
                            {s.enrolled}
                          </span>
                          <span style={{ color: "#94a3b8" }}>/</span>
                          <span style={{ color: "#64748b" }}>
                            {s.maxStudents}
                          </span>
                          <div
                            style={{
                              width: 50,
                              height: 5,
                              background: "#f0f0ff",
                              borderRadius: 999,
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                height: "100%",
                                width: `${Math.min((s.enrolled / s.maxStudents) * 100, 100)}%`,
                                background:
                                  s.enrolled >= s.maxStudents
                                    ? "#ef4444"
                                    : "#4f46e5",
                                borderRadius: 999,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {s.semester}
                      </td>
                      <td>
                        <span
                          className="ad-code"
                          style={{ background: "#f0f0ff" }}
                        >
                          {s.room || "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`ad-pill ${s.status === "open" ? "active" : s.status === "completed" ? "done" : "warning"}`}
                        >
                          {s.status === "open"
                            ? "Đang mở"
                            : s.status === "completed"
                              ? "Hoàn thành"
                              : "Đã đóng"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="ad-act-btn edit"
                            onClick={() => openEditSection(s)}
                          >
                            Sửa
                          </button>
                          <button
                            className="ad-act-btn del"
                            onClick={() => setConfirmDelSection(s)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {confirmDelCourse && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa môn học "${confirmDelCourse.name}" (${confirmDelCourse.code})?`}
          onConfirm={() => doDeleteCourse(confirmDelCourse)}
          onCancel={() => setConfirmDelCourse(null)}
        />
      )}
      {confirmDelSection && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa lớp học phần "${confirmDelSection.courseName}" — ${confirmDelSection.semester}?`}
          onConfirm={() => doDeleteSection(confirmDelSection)}
          onCancel={() => setConfirmDelSection(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── SCHEDULE PAGE ── */
function SchedulePage({
  schedule,
  exams,
  courses,
  teachers,
  onAdd,
  onDelete,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
}: {
  schedule: ScheduleEntry[];
  exams: ExamEntry[];
  courses: Course[];
  teachers: TeacherAccount[];
  onAdd: (e: ScheduleEntry) => void;
  onDelete: (id: string) => void;
  onAddExam: (e: ExamEntry) => void;
  onUpdateExam: (e: ExamEntry) => void;
  onDeleteExam: (id: string) => void;
}) {
  const [sub, setSub] = useState<"create" | "view" | "exam">("create");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<ScheduleEntry>>({
    type: "LT",
    semester: "HK1 2024-2025",
  });
  const [search, setSearch] = useState("");
  const [dayFilter, setDayFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"class" | "teacher" | "room">(
    "class",
  );
  const [viewFilter, setViewFilter] = useState("");
  const [confirmDel, setConfirmDel] = useState<ScheduleEntry | null>(null);
  const [toast, setToast] = useState("");

  const DAY_NAMES = [
    "CN",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
  ];

  const deriveDayFromDate = (dateStr: string): string => {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    return DAY_NAMES[d.getDay()] ?? "";
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const blankSchForm = (): Partial<ScheduleEntry> => ({
    type: "LT",
    semester: "HK1 2024-2025",
  });

  const handleSave = () => {
    if (!form.courseCode || !(form as any).date) return;
    const day = deriveDayFromDate((form as any).date);
    onAdd({
      ...form,
      id: "sch_" + Date.now(),
      day,
      type: form.type ?? "LT",
      semester: form.semester ?? "HK1 2024-2025",
      teacher: form.teacher ?? "",
      class: form.class ?? "",
      room: form.room ?? "",
      startTime: form.startTime ?? "",
      endTime: form.endTime ?? "",
      courseName: form.courseName ?? "",
    } as ScheduleEntry);
    showToast("Đã tạo lịch học thành công!");
    setForm(blankSchForm());
    setShowForm(false);
  };

  const closeSchForm = () => {
    setShowForm(false);
    setForm(blankSchForm());
  };

  const doDelete = (s: ScheduleEntry) => {
    onDelete(s.id);
    setConfirmDel(null);
    showToast("Đã xóa lịch học thành công!");
  };

  const filtered = schedule.filter(
    (s) =>
      s.day !== "" &&
      (s.courseName.toLowerCase().includes(search.toLowerCase()) ||
        s.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        s.teacher.toLowerCase().includes(search.toLowerCase()) ||
        s.class.toLowerCase().includes(search.toLowerCase()) ||
        s.room.toLowerCase().includes(search.toLowerCase())),
  );

  const classes = Array.from(new Set(schedule.map((s) => s.class)))
    .filter(Boolean)
    .sort();
  const teacherNames = Array.from(new Set(schedule.map((s) => s.teacher)))
    .filter(Boolean)
    .sort();
  const rooms = Array.from(new Set(schedule.map((s) => s.room)))
    .filter(Boolean)
    .sort();

  const viewSchedule = schedule.filter((s) => {
    if (!viewFilter) return true;
    if (viewMode === "class") return s.class === viewFilter;
    if (viewMode === "teacher") return s.teacher === viewFilter;
    return s.room === viewFilter;
  });

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "create", label: "Tạo lịch học" },
          { id: "view", label: "Xem thời khóa biểu" },
          { id: "exam", label: "Lịch thi" },
        ]}
        active={sub}
        onChange={(id) => setSub(id as "create" | "view" | "exam")}
      />

      {sub === "create" && (
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">
              Tất cả lịch học ({filtered.length}/{schedule.length})
            </h3>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="ad-search"
                placeholder="Tìm môn, lớp, GV, phòng..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                className="ad-btn-primary"
                onClick={() => setShowForm(true)}
              >
                + Thêm lịch học
              </button>
            </div>
          </div>
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Môn học</th>
                  <th>Lớp</th>
                  <th>Giảng viên</th>
                  <th>Ngày học</th>
                  <th>Giờ</th>
                  <th>Phòng</th>
                  <th>Loại</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      style={{
                        textAlign: "center",
                        padding: 28,
                        color: "#94a3b8",
                      }}
                    >
                      Chưa có lịch học nào. Bấm "+ Thêm lịch học" để tạo mới.
                    </td>
                  </tr>
                )}
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: "0.82rem",
                          color: "#0f172a",
                          display: "block",
                        }}
                      >
                        {s.courseName}
                      </span>
                      <span className="ad-code">{s.courseCode}</span>
                    </td>
                    <td
                      style={{
                        fontSize: "0.8rem",
                        color: "#374151",
                        fontWeight: 600,
                      }}
                    >
                      {s.class}
                    </td>
                    <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                      {s.teacher}
                    </td>
                    <td>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: "0.82rem",
                          color: "#4f46e5",
                        }}
                      >
                        {s.day}
                      </span>
                      {(s as any).date && (
                        <span
                          style={{
                            display: "block",
                            fontSize: "0.72rem",
                            color: "#64748b",
                            fontWeight: 400,
                          }}
                        >
                          {(s as any).date}
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "#374151" }}>
                      {s.startTime} – {s.endTime}
                    </td>
                    <td>
                      <span
                        className="ad-code"
                        style={{ background: "#f0f0ff" }}
                      >
                        {s.room}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`ad-pill ${s.type === "LT" ? "active" : "good"}`}
                      >
                        {s.type === "LT" ? "Lý thuyết" : "Thực hành"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="ad-act-btn del"
                        onClick={() => setConfirmDel(s)}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <div className="ad-modal-bg" onClick={closeSchForm}>
          <div
            className="ad-modal"
            style={{ maxWidth: 600 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Thêm lịch học mới</h3>
              <button className="ad-modal-close" onClick={closeSchForm}>
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Môn học *</label>
                  <select
                    className="ad-form-input"
                    value={form.courseCode || ""}
                    onChange={(e) => {
                      const c = courses.find((c) => c.code === e.target.value);
                      setForm((f) => ({
                        ...f,
                        courseCode: e.target.value,
                        courseName: c?.name ?? "",
                        teacher: c?.teacher ?? "",
                      }));
                    }}
                  >
                    <option value="">-- Chọn môn --</option>
                    {courses
                      .filter((c) => c.status === "ongoing")
                      .map((c) => (
                        <option key={c.code + c.teacher} value={c.code}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Lớp</label>
                  <input
                    className="ad-form-input"
                    value={form.class || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, class: e.target.value }))
                    }
                    placeholder="CNTT2022A"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Ngày học cụ thể *</label>
                  <input
                    className="ad-form-input"
                    type="date"
                    value={(form as any).date || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, date: e.target.value }))
                    }
                  />
                  {(form as any).date && (
                    <p
                      style={{
                        fontSize: "0.72rem",
                        color: "#4f46e5",
                        marginTop: 4,
                        fontWeight: 600,
                      }}
                    >
                      → {deriveDayFromDate((form as any).date)}
                    </p>
                  )}
                </div>
                <div className="ad-form-field">
                  <label>Giờ bắt đầu</label>
                  <input
                    className="ad-form-input"
                    value={form.startTime || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startTime: e.target.value }))
                    }
                    placeholder="7:00"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Giờ kết thúc</label>
                  <input
                    className="ad-form-input"
                    value={form.endTime || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, endTime: e.target.value }))
                    }
                    placeholder="9:30"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Phòng học</label>
                  <input
                    className="ad-form-input"
                    value={form.room || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, room: e.target.value }))
                    }
                    placeholder="B1-301"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Loại tiết</label>
                  <select
                    className="ad-form-input"
                    value={form.type || "LT"}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        type: e.target.value as ScheduleEntry["type"],
                      }))
                    }
                  >
                    <option value="LT">Lý thuyết</option>
                    <option value="TH">Thực hành</option>
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Học kỳ</label>
                  <select
                    className="ad-form-input"
                    value={form.semester || "HK1 2024-2025"}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, semester: e.target.value }))
                    }
                  >
                    <option>HK1 2024-2025</option>
                    <option>HK2 2024-2025</option>
                    <option>HK1 2025-2026</option>
                    <option>HK2 2025-2026</option>
                  </select>
                </div>
              </div>
              {(!form.courseCode || !(form as any).date) && (
                <p
                  style={{
                    fontSize: "0.78rem",
                    color: "#ef4444",
                    marginTop: 10,
                  }}
                >
                  * Vui lòng chọn môn học và ngày học.
                </p>
              )}
            </div>
            <div className="ad-modal-footer">
              <button className="ad-btn-outline" onClick={closeSchForm}>
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                disabled={!form.courseCode || !(form as any).date}
                onClick={handleSave}
              >
                Tạo lịch học
              </button>
            </div>
          </div>
        </div>
      )}

      {sub === "view" && (
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">Xem thời khóa biểu</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <div
                style={{
                  display: "flex",
                  background: "#f0f0ff",
                  borderRadius: 8,
                  padding: 3,
                }}
              >
                {(
                  [
                    ["class", "Theo lớp"],
                    ["teacher", "Theo GV"],
                    ["room", "Theo phòng"],
                  ] as const
                ).map(([m, l]) => (
                  <button
                    key={m}
                    onClick={() => {
                      setViewMode(m);
                      setViewFilter("");
                    }}
                    style={{
                      padding: "5px 12px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      borderRadius: 6,
                      border: "none",
                      cursor: "pointer",
                      background: viewMode === m ? "#4f46e5" : "transparent",
                      color: viewMode === m ? "#fff" : "#64748b",
                      transition: "all 0.15s",
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <select
                className="ad-select-sm"
                value={viewFilter}
                onChange={(e) => setViewFilter(e.target.value)}
              >
                <option value="">
                  —{" "}
                  {viewMode === "class"
                    ? "Chọn lớp"
                    : viewMode === "teacher"
                      ? "Chọn giảng viên"
                      : "Chọn phòng"}{" "}
                  —
                </option>
                {(viewMode === "class"
                  ? classes
                  : viewMode === "teacher"
                    ? teacherNames
                    : rooms
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          {viewSchedule.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 20px",
                color: "#94a3b8",
              }}
            >
              <div style={{ fontSize: "2.5rem", marginBottom: 10 }}>📅</div>
              <p style={{ fontSize: "0.88rem" }}>
                Chọn{" "}
                {viewMode === "class"
                  ? "lớp"
                  : viewMode === "teacher"
                    ? "giảng viên"
                    : "phòng học"}{" "}
                để xem thời khóa biểu.
              </p>
            </div>
          ) : (
            <>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "#94a3b8",
                  margin: "0 0 12px",
                }}
              >
                {viewSchedule.length} tiết học
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))",
                  gap: 12,
                }}
              >
                {DAY_NAMES.slice(1)
                  .concat(DAY_NAMES[0])
                  .map((day: string) => {
                    const slots = viewSchedule.filter((s) => s.day === day);
                    if (!slots.length) return null;
                    return (
                      <div
                        key={day}
                        style={{
                          background: "#f8f9ff",
                          borderRadius: 12,
                          padding: 14,
                          border: "1px solid #e8eaff",
                        }}
                      >
                        <p
                          style={{
                            fontWeight: 700,
                            color: "#4f46e5",
                            fontSize: "0.85rem",
                            marginBottom: 10,
                          }}
                        >
                          {day}
                        </p>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          {slots
                            .sort((a, b) =>
                              a.startTime.localeCompare(b.startTime),
                            )
                            .map((s) => (
                              <div
                                key={s.id}
                                style={{
                                  background: "#fff",
                                  borderRadius: 8,
                                  padding: "8px 12px",
                                  borderLeft: "3px solid #4f46e5",
                                  fontSize: "0.78rem",
                                }}
                              >
                                <p
                                  style={{
                                    fontWeight: 700,
                                    color: "#0f172a",
                                    margin: "0 0 4px",
                                  }}
                                >
                                  {s.courseName}
                                </p>
                                <div
                                  style={{
                                    color: "#64748b",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 2,
                                  }}
                                >
                                  <span>
                                    🕐 {s.startTime}–{s.endTime}
                                  </span>
                                  {viewMode !== "class" && (
                                    <span>👥 {s.class}</span>
                                  )}
                                  {viewMode !== "teacher" && (
                                    <span>👤 {s.teacher}</span>
                                  )}
                                  {viewMode !== "room" && (
                                    <span>📍 {s.room}</span>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </>
          )}
        </div>
      )}

      {sub === "exam" && (
        <ExamTab
          exams={exams}
          courses={courses}
          onAdd={onAddExam}
          onUpdate={onUpdateExam}
          onDelete={onDeleteExam}
        />
      )}

      {confirmDel && (
        <ConfirmDialog
          message="Bạn có chắc muốn xóa lịch học này không?"
          onConfirm={() => doDelete(confirmDel)}
          onCancel={() => setConfirmDel(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── EXAM TAB ── */
const EXAM_FORMAT_LABELS: Record<ExamEntry["format"], string> = {
  trac_nghiem: "Trắc nghiệm",
  tu_luan: "Tự luận",
  thuc_hanh: "Thực hành",
};
const EXAM_FORMAT_PILL: Record<ExamEntry["format"], string> = {
  trac_nghiem: "active",
  tu_luan: "good",
  thuc_hanh: "warning",
};

function ExamTab({
  exams,
  courses,
  onAdd,
  onUpdate,
  onDelete,
}: {
  exams: ExamEntry[];
  courses: Course[];
  onAdd: (e: ExamEntry) => void;
  onUpdate: (e: ExamEntry) => void;
  onDelete: (id: string) => void;
}) {
  const DAY_NAMES = [
    "CN",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
  ];
  const deriveDayFromDate = (dateStr: string) => {
    if (!dateStr) return "";
    return DAY_NAMES[new Date(dateStr + "T00:00:00").getDay()] ?? "";
  };

  const blankForm = (): Partial<ExamEntry> => ({
    format: "trac_nghiem",
    semester: "HK1 2024-2025",
    note: "",
  });

  const [showForm, setShowForm] = useState(false);
  const [editExam, setEditExam] = useState<ExamEntry | null>(null);
  const [form, setForm] = useState<Partial<ExamEntry>>(blankForm());
  const [search, setSearch] = useState("");
  const [filterFormat, setFilterFormat] = useState<ExamEntry["format"] | "all">(
    "all",
  );
  const [filterSemester, setFilterSemester] = useState("all");
  const [confirmDel, setConfirmDel] = useState<ExamEntry | null>(null);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const openAdd = () => {
    setEditExam(null);
    setForm(blankForm());
    setShowForm(true);
  };
  const openEdit = (e: ExamEntry) => {
    setEditExam(e);
    setForm({ ...e });
    setShowForm(true);
  };
  const closeForm = () => {
    setShowForm(false);
    setEditExam(null);
    setForm(blankForm());
  };

  const handleSave = () => {
    if (
      !form.courseCode ||
      !form.date ||
      !form.room ||
      !form.startTime ||
      !form.endTime
    )
      return;
    const day = deriveDayFromDate(form.date);
    if (editExam) {
      onUpdate({ ...editExam, ...form, day } as ExamEntry);
      showToast("Đã cập nhật lịch thi thành công!");
    } else {
      onAdd({
        ...form,
        id: "exam_" + Date.now(),
        day,
        note: form.note ?? "",
      } as ExamEntry);
      showToast("Đã thêm lịch thi thành công!");
    }
    closeForm();
  };

  const semesters = Array.from(new Set(exams.map((e) => e.semester)))
    .filter(Boolean)
    .sort();

  const filtered = exams.filter((e) => {
    const q = search.toLowerCase();
    const matchSearch =
      e.courseName.toLowerCase().includes(q) ||
      e.courseCode.toLowerCase().includes(q) ||
      e.class.toLowerCase().includes(q) ||
      e.room.toLowerCase().includes(q);
    const matchFormat = filterFormat === "all" || e.format === filterFormat;
    const matchSem = filterSemester === "all" || e.semester === filterSemester;
    return matchSearch && matchFormat && matchSem;
  });

  const canSave =
    !!form.courseCode &&
    !!form.date &&
    !!form.room &&
    !!form.startTime &&
    !!form.endTime;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="ad-card">
        <div className="ad-card-header">
          <h3 className="ad-card-title">
            Lịch thi ({filtered.length}/{exams.length})
          </h3>
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <input
              className="ad-search"
              placeholder="Tìm môn, lớp, phòng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="ad-select-sm"
              value={filterFormat}
              onChange={(e) =>
                setFilterFormat(e.target.value as ExamEntry["format"] | "all")
              }
            >
              <option value="all">Tất cả hình thức</option>
              <option value="trac_nghiem">Trắc nghiệm</option>
              <option value="tu_luan">Tự luận</option>
              <option value="thuc_hanh">Thực hành</option>
            </select>
            {semesters.length > 0 && (
              <select
                className="ad-select-sm"
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
              >
                <option value="all">Tất cả học kỳ</option>
                {semesters.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
            <button className="ad-btn-primary" onClick={openAdd}>
              + Thêm lịch thi
            </button>
          </div>
        </div>
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Môn học</th>
                <th>Lớp</th>
                <th>Ngày thi</th>
                <th>Giờ</th>
                <th>Phòng thi</th>
                <th>Hình thức</th>
                <th>Học kỳ</th>
                <th>Ghi chú</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={10}
                    style={{
                      textAlign: "center",
                      padding: 28,
                      color: "#94a3b8",
                    }}
                  >
                    Chưa có lịch thi nào
                  </td>
                </tr>
              )}
              {filtered.map((e, i) => (
                <tr key={e.id}>
                  <td style={{ color: "#94a3b8", fontSize: "0.78rem" }}>
                    {i + 1}
                  </td>
                  <td>
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: "0.82rem",
                        color: "#0f172a",
                        display: "block",
                      }}
                    >
                      {e.courseName}
                    </span>
                    <span className="ad-code">{e.courseCode}</span>
                  </td>
                  <td style={{ fontWeight: 600, fontSize: "0.8rem" }}>
                    {e.class}
                  </td>
                  <td>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: "0.82rem",
                        color: "#4f46e5",
                        display: "block",
                      }}
                    >
                      {e.day}
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
                      {e.date}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.8rem", color: "#374151" }}>
                    {e.startTime} – {e.endTime}
                  </td>
                  <td>
                    <span
                      className="ad-code"
                      style={{ background: "#fff7ed", color: "#c2410c" }}
                    >
                      {e.room}
                    </span>
                  </td>
                  <td>
                    <span className={`ad-pill ${EXAM_FORMAT_PILL[e.format]}`}>
                      {EXAM_FORMAT_LABELS[e.format]}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                    {e.semester}
                  </td>
                  <td
                    style={{
                      fontSize: "0.78rem",
                      color: "#94a3b8",
                      maxWidth: 120,
                    }}
                  >
                    {e.note || "—"}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 5 }}>
                      <button
                        className="ad-act-btn edit"
                        onClick={() => openEdit(e)}
                      >
                        Sửa
                      </button>
                      <button
                        className="ad-act-btn del"
                        onClick={() => setConfirmDel(e)}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="ad-modal-bg" onClick={closeForm}>
          <div
            className="ad-modal"
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>{editExam ? "Chỉnh sửa lịch thi" : "Thêm lịch thi mới"}</h3>
              <button className="ad-modal-close" onClick={closeForm}>
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Môn học *</label>
                  <select
                    className="ad-form-input"
                    value={form.courseCode || ""}
                    onChange={(e) => {
                      const c = courses.find((c) => c.code === e.target.value);
                      setForm((f) => ({
                        ...f,
                        courseCode: e.target.value,
                        courseName: c?.name ?? "",
                      }));
                    }}
                  >
                    <option value="">-- Chọn môn học --</option>
                    {courses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Lớp</label>
                  <input
                    className="ad-form-input"
                    value={form.class || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, class: e.target.value }))
                    }
                    placeholder="CNTT2022A"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Ngày thi *</label>
                  <input
                    className="ad-form-input"
                    type="date"
                    value={form.date || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, date: e.target.value }))
                    }
                  />
                  {form.date && (
                    <p
                      style={{
                        fontSize: "0.72rem",
                        color: "#4f46e5",
                        marginTop: 4,
                        fontWeight: 600,
                      }}
                    >
                      → {deriveDayFromDate(form.date)}
                    </p>
                  )}
                </div>
                <div className="ad-form-field">
                  <label>Giờ bắt đầu *</label>
                  <input
                    className="ad-form-input"
                    value={form.startTime || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startTime: e.target.value }))
                    }
                    placeholder="7:30"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Giờ kết thúc *</label>
                  <input
                    className="ad-form-input"
                    value={form.endTime || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, endTime: e.target.value }))
                    }
                    placeholder="9:30"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Phòng thi *</label>
                  <input
                    className="ad-form-input"
                    value={form.room || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, room: e.target.value }))
                    }
                    placeholder="A1-101"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Hình thức thi</label>
                  <select
                    className="ad-form-input"
                    value={form.format || "trac_nghiem"}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        format: e.target.value as ExamEntry["format"],
                      }))
                    }
                  >
                    <option value="trac_nghiem">Trắc nghiệm</option>
                    <option value="tu_luan">Tự luận</option>
                    <option value="thuc_hanh">Thực hành</option>
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Học kỳ</label>
                  <select
                    className="ad-form-input"
                    value={form.semester || "HK1 2024-2025"}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, semester: e.target.value }))
                    }
                  >
                    <option>HK1 2024-2025</option>
                    <option>HK2 2024-2025</option>
                    <option>HK1 2025-2026</option>
                    <option>HK2 2025-2026</option>
                  </select>
                </div>
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Ghi chú</label>
                  <input
                    className="ad-form-input"
                    value={form.note || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, note: e.target.value }))
                    }
                    placeholder="Mang CMND, không dùng tài liệu..."
                  />
                </div>
              </div>
              {!canSave && (
                <p
                  style={{
                    fontSize: "0.78rem",
                    color: "#ef4444",
                    marginTop: 10,
                  }}
                >
                  * Vui lòng điền đầy đủ: môn học, ngày thi, giờ và phòng thi.
                </p>
              )}
            </div>
            <div className="ad-modal-footer">
              <button className="ad-btn-outline" onClick={closeForm}>
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                disabled={!canSave}
                onClick={handleSave}
              >
                {editExam ? "Lưu thay đổi" : "Thêm lịch thi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDel && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa lịch thi môn "${confirmDel.courseName}" không?`}
          onConfirm={() => {
            onDelete(confirmDel.id);
            setConfirmDel(null);
            showToast("Đã xóa lịch thi thành công!");
          }}
          onCancel={() => setConfirmDel(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── ADMINS PAGE ── */
function AdminsPage({
  admins,
  currentAdminId,
  onAdd,
  onUpdate,
  onDelete,
}: {
  admins: AdminAccount[];
  currentAdminId: string;
  onAdd: (a: AdminAccount) => void;
  onUpdate: (a: AdminAccount) => void;
  onDelete: (id: string) => void;
}) {
  const [sub, setSub] = useState<"list" | "password">("list");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", username: "", password: "" });
  const [search, setSearch] = useState("");
  const [confirmDel, setConfirmDel] = useState<AdminAccount | null>(null);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [toast, setToast] = useState("");

  const currentAdmin = admins.find((a) => a.id === currentAdminId);
  const isMaster = currentAdmin?.role === "master";

  const filtered = admins.filter(
    (a) =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.username.toLowerCase().includes(search.toLowerCase()),
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.username.trim() || !form.password.trim())
      return;
    const now = new Date();
    const date = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
    onAdd({
      id: "adm_" + Date.now(),
      name: form.name.trim(),
      username: form.username.trim(),
      password: form.password.trim(),
      createdAt: date,
      role: "staff",
    });
    showToast("Đã thêm quản trị viên mới thành công!");
    setShowForm(false);
    setForm({ name: "", username: "", password: "" });
  };

  const doDelete = (a: AdminAccount) => {
    onDelete(a.id);
    setConfirmDel(null);
    showToast(`Đã xóa quản trị viên ${a.name} thành công!`);
  };

  const handleChangePass = () => {
    setPwError("");
    if (!pwForm.current.trim()) {
      setPwError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (currentAdmin?.password !== pwForm.current) {
      setPwError("Mật khẩu hiện tại không đúng.");
      return;
    }
    if (!pwForm.next.trim() || pwForm.next.length < 6) {
      setPwError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError("Xác nhận mật khẩu không khớp.");
      return;
    }
    if (currentAdmin)
      onUpdate({ ...currentAdmin, password: pwForm.next.trim() });
    setPwForm({ current: "", next: "", confirm: "" });
    showToast("Đã đổi mật khẩu thành công!");
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "list", label: "Danh sách quản trị viên" },
          { id: "password", label: "Đổi mật khẩu" },
        ]}
        active={sub}
        onChange={(id) => setSub(id as "list" | "password")}
      />

      {sub === "list" && (
        <>
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                Quản lý quản trị viên ({filtered.length}/{admins.length})
              </h3>
              <div style={{ display: "flex", gap: 10 }}>
                <input
                  className="ad-search"
                  placeholder="Tìm theo tên hoặc tài khoản..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {isMaster && (
                  <button
                    className="ad-btn-primary"
                    onClick={() => setShowForm(true)}
                  >
                    + Thêm quản trị viên
                  </button>
                )}
              </div>
            </div>
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Họ và tên</th>
                    <th>Tài khoản</th>
                    <th>Vai trò</th>
                    <th>Mật khẩu</th>
                    <th>Ngày tạo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          textAlign: "center",
                          padding: 28,
                          color: "#94a3b8",
                        }}
                      >
                        Không tìm thấy quản trị viên nào
                      </td>
                    </tr>
                  )}
                  {filtered.map((a, i) => {
                    const canSeePass = isMaster && a.role === "staff";
                    const revealed = revealedIds.has(a.id);
                    return (
                      <tr key={a.id}>
                        <td style={{ color: "#94a3b8", fontSize: "0.78rem" }}>
                          {i + 1}
                        </td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 8,
                                background:
                                  a.role === "master" ? "#4f46e520" : "#f0fdf4",
                                color:
                                  a.role === "master" ? "#4f46e5" : "#059669",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 700,
                                fontSize: "0.8rem",
                              }}
                            >
                              {a.name.split(" ").slice(-1)[0]?.charAt(0) ?? "A"}
                            </div>
                            <div>
                              <span
                                style={{
                                  fontWeight: 600,
                                  fontSize: "0.85rem",
                                  color: "#0f172a",
                                  display: "block",
                                }}
                              >
                                {a.name}
                              </span>
                              {a.id === currentAdminId && (
                                <span
                                  style={{
                                    fontSize: "0.7rem",
                                    color: "#4f46e5",
                                    fontWeight: 600,
                                  }}
                                >
                                  ● Đang đăng nhập
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="ad-code">{a.username}</span>
                        </td>
                        <td>
                          <span
                            className={`ad-pill ${a.role === "master" ? "active" : "good"}`}
                            style={{ fontSize: "0.72rem" }}
                          >
                            {a.role === "master"
                              ? "👑 System Master"
                              : "🛠 Admin Staff"}
                          </span>
                        </td>
                        <td>
                          {canSeePass ? (
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "0.8rem",
                                  fontFamily: "monospace",
                                  color: "#374151",
                                  minWidth: 80,
                                }}
                              >
                                {revealed
                                  ? a.password
                                  : "•".repeat(Math.min(a.password.length, 8))}
                              </span>
                              <button
                                onClick={() => toggleReveal(a.id)}
                                style={{
                                  fontSize: "0.72rem",
                                  padding: "2px 6px",
                                  borderRadius: 5,
                                  border: "1px solid #e2e8f0",
                                  background: "#f8fafc",
                                  color: "#64748b",
                                  cursor: "pointer",
                                }}
                              >
                                {revealed ? "Ẩn" : "Hiện"}
                              </button>
                            </div>
                          ) : (
                            <span
                              style={{
                                fontSize: "0.8rem",
                                color: "#cbd5e1",
                                letterSpacing: 2,
                              }}
                            >
                              {"•".repeat(8)}
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                          {a.createdAt}
                        </td>
                        <td>
                          {a.role === "master" ? (
                            <span
                              style={{
                                fontSize: "0.75rem",
                                color: "#94a3b8",
                                padding: "4px 8px",
                              }}
                            >
                              Mặc định
                            </span>
                          ) : isMaster ? (
                            <button
                              className="ad-act-btn del"
                              onClick={() => setConfirmDel(a)}
                            >
                              Xóa
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {sub === "password" && (
        <div className="ad-card" style={{ maxWidth: 480 }}>
          <div className="ad-card-header">
            <div>
              <h3 className="ad-card-title">Đổi mật khẩu</h3>
              <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: 0 }}>
                Tài khoản: <strong>{currentAdmin?.username}</strong>
              </p>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              padding: "4px 0",
            }}
          >
            <div className="ad-form-field">
              <label>Mật khẩu hiện tại *</label>
              <input
                className="ad-form-input"
                type="password"
                value={pwForm.current}
                onChange={(e) =>
                  setPwForm((f) => ({ ...f, current: e.target.value }))
                }
                placeholder="Nhập mật khẩu hiện tại"
              />
            </div>
            <div className="ad-form-field">
              <label>Mật khẩu mới *</label>
              <input
                className="ad-form-input"
                type="password"
                value={pwForm.next}
                onChange={(e) =>
                  setPwForm((f) => ({ ...f, next: e.target.value }))
                }
                placeholder="Tối thiểu 6 ký tự"
              />
            </div>
            <div className="ad-form-field">
              <label>Xác nhận mật khẩu mới *</label>
              <input
                className="ad-form-input"
                type="password"
                value={pwForm.confirm}
                onChange={(e) =>
                  setPwForm((f) => ({ ...f, confirm: e.target.value }))
                }
                placeholder="Nhập lại mật khẩu mới"
              />
            </div>
            {pwError && (
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "#ef4444",
                  fontWeight: 600,
                }}
              >
                {pwError}
              </p>
            )}
            <button
              className="ad-btn-primary"
              style={{ width: "fit-content" }}
              onClick={handleChangePass}
            >
              Đổi mật khẩu
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="ad-modal-bg" onClick={() => setShowForm(false)}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>Thêm Admin Staff</h3>
              <button
                className="ad-modal-close"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "#94a3b8",
                  marginBottom: 14,
                }}
              >
                Quản trị viên mới sẽ có vai trò <strong>Admin Staff</strong>.
              </p>
              <div className="ad-form-grid">
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Họ và tên</label>
                  <input
                    className="ad-form-input"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Tên tài khoản</label>
                  <input
                    className="ad-form-input"
                    value={form.username}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, username: e.target.value }))
                    }
                    placeholder="admin02"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Mật khẩu</label>
                  <input
                    className="ad-form-input"
                    type="password"
                    value={form.password}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, password: e.target.value }))
                    }
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setShowForm(false)}
              >
                Hủy
              </button>
              <button className="ad-btn-primary" onClick={handleSave}>
                Thêm quản trị viên
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDel && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa quản trị viên "${confirmDel.name}"?`}
          onConfirm={() => doDelete(confirmDel)}
          onCancel={() => setConfirmDel(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── ACADEMIA PAGE (Khoa / Ngành / Lớp) ── */
function AcademiaPage({
  faculties,
  majors,
  classGroups,
  teachers,
  onAddFaculty,
  onUpdateFaculty,
  onDeleteFaculty,
  onAddMajor,
  onUpdateMajor,
  onDeleteMajor,
  onAddClassGroup,
  onDeleteClassGroup,
  onUpdateClassGroup,
}: {
  faculties: Faculty[];
  majors: Major[];
  classGroups: ClassGroup[];
  teachers: TeacherAccount[];
  onAddFaculty: (f: Faculty) => void;
  onUpdateFaculty: (f: Faculty) => void;
  onDeleteFaculty: (id: string) => void;
  onAddMajor: (m: Major) => void;
  onUpdateMajor: (m: Major) => void;
  onDeleteMajor: (id: string) => void;
  onAddClassGroup: (
    c: ClassGroup,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteClassGroup: (
    id: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onUpdateClassGroup: (
    c: ClassGroup,
  ) => Promise<{ success: boolean; message?: string }>;
}) {
  const [sub, setSub] = useState<"faculties" | "majors" | "classes">(
    "faculties",
  );
  const [toast, setToast] = useState("");
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  // ── Faculty state ──
  const [facSearch, setFacSearch] = useState("");
  const [showFacForm, setShowFacForm] = useState(false);
  const [fForm, setFForm] = useState<Partial<Faculty>>({});
  const [editFaculty, setEditFaculty] = useState<Faculty | null>(null);
  const [confirmDelFac, setConfirmDelFac] = useState<Faculty | null>(null);
  const [roleModal, setRoleModal] = useState<Faculty | null>(null);
  const [roleForm, setRoleForm] = useState<{
    dean: string;
    viceDean1: string;
    viceDean2: string;
  }>({ dean: "", viceDean1: "", viceDean2: "" });

  const openFacEdit = (f: Faculty) => {
    setEditFaculty(f);
    setFForm({ name: f.name, code: f.code, description: f.description });
    setShowFacForm(true);
  };
  const closeFacForm = () => {
    setShowFacForm(false);
    setEditFaculty(null);
    setFForm({});
  };

  const saveFaculty = () => {
    if (!fForm.name || !fForm.code) return;
    if (editFaculty) {
      onUpdateFaculty({ ...editFaculty, ...fForm } as Faculty);
      showToast("Đã cập nhật khoa thành công!");
    } else {
      onAddFaculty({
        id: "F" + Date.now(),
        createdAt: new Date().toLocaleDateString("vi-VN"),
        roles: [],
        ...fForm,
      } as Faculty);
      showToast("Đã thêm khoa mới thành công!");
    }
    closeFacForm();
  };

  const openRoleModal = (f: Faculty) => {
    const roles = f.roles ?? [];
    const dean = roles.find((r) => r.position === "dean");
    const vices = roles.filter((r) => r.position === "vice_dean");
    setRoleForm({
      dean: dean?.teacherId ?? "",
      viceDean1: vices[0]?.teacherId ?? "",
      viceDean2: vices[1]?.teacherId ?? "",
    });
    setRoleModal(f);
  };

  const saveRoles = () => {
    if (!roleModal) return;
    const roles: FacultyRole[] = [];
    const addRole = (id: string, pos: FacultyRole["position"]) => {
      const t = teachers.find((t) => t.id === id);
      if (t)
        roles.push({ teacherId: t.id, teacherName: t.name, position: pos });
    };
    addRole(roleForm.dean, "dean");
    addRole(roleForm.viceDean1, "vice_dean");
    addRole(roleForm.viceDean2, "vice_dean");
    onUpdateFaculty({ ...roleModal, roles });
    setRoleModal(null);
    showToast("Đã cập nhật phân công chức vụ khoa thành công!");
  };

  const filteredFaculties = faculties.filter(
    (f) =>
      f.name.toLowerCase().includes(facSearch.toLowerCase()) ||
      f.code.toLowerCase().includes(facSearch.toLowerCase()),
  );

  // ── Major state ──
  const [majorSearch, setMajorSearch] = useState("");
  const [showMajorForm, setShowMajorForm] = useState(false);
  const [mForm, setMForm] = useState<Partial<Major>>({
    credits: 140,
    duration: 4,
  });
  const [editMajor, setEditMajor] = useState<Major | null>(null);
  const [confirmDelMajor, setConfirmDelMajor] = useState<Major | null>(null);
  const [majorFacFilter, setMajorFacFilter] = useState("all");

  const resetMajorFilters = () => {
    setMajorSearch("");
    setMajorFacFilter("all");
  };

  const openMajorEdit = (m: Major) => {
    setEditMajor(m);
    setMForm({
      name: m.name,
      code: m.code,
      facultyId: m.facultyId,
      credits: m.credits,
      duration: m.duration,
    });
    setShowMajorForm(true);
  };
  const closeMajorForm = () => {
    setShowMajorForm(false);
    setEditMajor(null);
    setMForm({ credits: 140, duration: 4 });
  };

  const saveMajor = () => {
    if (!mForm.name || !mForm.code || !mForm.facultyId) return;
    if (editMajor) {
      onUpdateMajor({ ...editMajor, ...mForm } as Major);
      showToast("Đã cập nhật ngành thành công!");
    } else {
      onAddMajor({ id: "M" + Date.now(), ...mForm } as Major);
      showToast("Đã thêm ngành mới thành công!");
    }
    closeMajorForm();
  };

  const filteredMajors = majors.filter((m) => {
    const q = majorSearch.toLowerCase();
    const fac = faculties.find((f) => f.id === m.facultyId);
    return (
      (m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        (fac?.name ?? "").toLowerCase().includes(q)) &&
      (majorFacFilter === "all" || m.facultyId === majorFacFilter)
    );
  });

  // ── Class state ──
  const [classSearch, setClassSearch] = useState("");
  const [showClassForm, setShowClassForm] = useState(false);
  const [cForm, setCForm] = useState<Partial<ClassGroup>>({});
  const [editClass, setEditClass] = useState<ClassGroup | null>(null);
  const [confirmDelClass, setConfirmDelClass] = useState<ClassGroup | null>(
    null,
  );
  const [classFacFilter, setClassFacFilter] = useState("all");
  const resetClassFilters = () => {
    setClassSearch("");
    setClassFacFilter("all");
  };

  const openEditClass = (c: ClassGroup) => {
    setEditClass(c);
    setCForm({
      id: c.id,
      name: c.name,
      cohort: c.cohort,
      facultyId: c.facultyId,
      majorId: c.majorId,
      adviser: c.adviser,
      studentCount: c.studentCount,
    });
    setShowClassForm(true);
  };

  const saveClass = async () => {
    const maLop = String(cForm.id ?? "").trim();
    const tenLop = String(cForm.name ?? "").trim();
    const khoaHoc = String(cForm.cohort ?? "").trim();

    if (!maLop || !tenLop || !khoaHoc || !cForm.facultyId || !cForm.majorId) {
      showToast("Vui lòng nhập đầy đủ thông tin lớp.");
      return;
    }

    if (maLop.length > 10) {
      showToast("Mã lớp tối đa 10 ký tự.");
      return;
    }

    if (editClass) {
      const result = await onUpdateClassGroup({
        id: editClass.id,
        name: tenLop,
        cohort: khoaHoc,
        facultyId: String(cForm.facultyId),
        majorId: String(cForm.majorId),
        adviser: cForm.adviser ? String(cForm.adviser) : undefined,
        studentCount: editClass.studentCount ?? 0,
      } as ClassGroup);

      if (result?.success === false) {
        showToast(result.message || "Cập nhật lớp thất bại!");
        return;
      }

      showToast(result?.message || "Đã cập nhật lớp thành công!");
    } else {
      const result = await onAddClassGroup({
        id: maLop,
        name: tenLop,
        cohort: khoaHoc,
        facultyId: String(cForm.facultyId),
        majorId: String(cForm.majorId),
        adviser: cForm.adviser ? String(cForm.adviser) : undefined,
        studentCount: 0,
      } as ClassGroup);

      if (result?.success === false) {
        showToast(result.message || "Thêm lớp thất bại!");
        return;
      }

      showToast(result?.message || "Đã thêm lớp mới thành công!");
    }

    setCForm({});
    setEditClass(null);
    setShowClassForm(false);
  };

  const filteredClasses = classGroups.filter((c) => {
    const q = classSearch.toLowerCase();
    const fac = faculties.find((f) => f.id === c.facultyId);
    const maj = majors.find((m) => m.id === c.majorId);
    return (
      (c.name.toLowerCase().includes(q) ||
        c.cohort.toLowerCase().includes(q) ||
        (fac?.name ?? "").toLowerCase().includes(q) ||
        (maj?.name ?? "").toLowerCase().includes(q)) &&
      (classFacFilter === "all" || c.facultyId === classFacFilter)
    );
  });

  const majorBelongsToFaculty = (major: Major, facultyId: string) => {
    const selectedFaculty = faculties.find(
      (f) =>
        String(f.id ?? "").trim() === String(facultyId ?? "").trim() ||
        String(f.code ?? "").trim() === String(facultyId ?? "").trim(),
    );
    if (!selectedFaculty) return false;

    return (
      String(major.facultyId ?? "").trim() ===
        String(selectedFaculty.id ?? "").trim() ||
      String(major.facultyId ?? "").trim() ===
        String(selectedFaculty.code ?? "").trim()
    );
  };

  const majorsInFaculty = (facId: string) =>
    majors.filter((m) => majorBelongsToFaculty(m, facId));
  const classesInFaculty = (facId: string) =>
    classGroups.filter((c) => c.facultyId === facId);

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "faculties", label: "Quản lý Khoa" },
          { id: "majors", label: "Quản lý Ngành" },
          { id: "classes", label: "Quản lý Lớp" },
        ]}
        active={sub}
        onChange={(id) => setSub(id as "faculties" | "majors" | "classes")}
      />

      {sub === "faculties" && (
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">
              Danh sách Khoa ({filteredFaculties.length}/{faculties.length})
            </h3>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="ad-search"
                placeholder="Tìm tên hoặc mã khoa..."
                value={facSearch}
                onChange={(e) => setFacSearch(e.target.value)}
              />
              <button
                className="ad-btn-primary"
                onClick={() => setShowFacForm(true)}
              >
                + Thêm khoa
              </button>
            </div>
          </div>
          {filteredFaculties.length === 0 ? (
            <p
              style={{
                textAlign: "center",
                padding: "28px 0",
                color: "#94a3b8",
                fontSize: "0.85rem",
              }}
            >
              Chưa có khoa nào. Bấm "+ Thêm khoa" để tạo mới.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {filteredFaculties.map((f) => {
                const dean = (f.roles ?? []).find((r) => r.position === "dean");
                const vices = (f.roles ?? []).filter(
                  (r) => r.position === "vice_dean",
                );
                return (
                  <div
                    key={f.id}
                    style={{
                      background: "#f8f9ff",
                      borderRadius: 12,
                      padding: "16px 20px",
                      border: "1px solid #e8eaff",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            marginBottom: 6,
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: "0.92rem",
                              color: "#0f172a",
                            }}
                          >
                            {f.name}
                          </span>
                          <span
                            style={{
                              background: "#ede9fe",
                              color: "#4f46e5",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              borderRadius: 5,
                              padding: "2px 8px",
                            }}
                          >
                            {f.code}
                          </span>
                        </div>
                        {f.description && (
                          <p
                            style={{
                              fontSize: "0.78rem",
                              color: "#64748b",
                              margin: "0 0 8px",
                            }}
                          >
                            {f.description}
                          </p>
                        )}
                        <div
                          style={{
                            display: "flex",
                            gap: 16,
                            fontSize: "0.78rem",
                            color: "#94a3b8",
                            marginBottom: 8,
                          }}
                        >
                          <span>📚 {majorsInFaculty(f.id).length} ngành</span>
                          <span>🏫 {classesInFaculty(f.id).length} lớp</span>
                          <span>
                            🧑‍🎓{" "}
                            {classesInFaculty(f.id).reduce(
                              (a, c) => a + c.studentCount,
                              0,
                            )}{" "}
                            sinh viên
                          </span>
                          <span>Thành lập: {f.createdAt}</span>
                        </div>
                        {(dean || vices.length > 0) && (
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            {dean && (
                              <span
                                style={{
                                  fontSize: "0.73rem",
                                  background: "#fef3c7",
                                  color: "#92400e",
                                  borderRadius: 6,
                                  padding: "3px 10px",
                                  fontWeight: 700,
                                }}
                              >
                                👑 Trưởng khoa: {dean.teacherName}
                              </span>
                            )}
                            {vices.map((v, i) => (
                              <span
                                key={i}
                                style={{
                                  fontSize: "0.73rem",
                                  background: "#e0f2fe",
                                  color: "#0369a1",
                                  borderRadius: 6,
                                  padding: "3px 10px",
                                  fontWeight: 600,
                                }}
                              >
                                🎓 Phó khoa: {v.teacherName}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          className="ad-act-btn"
                          style={{
                            background: "#fef3c7",
                            color: "#92400e",
                            borderColor: "#fde68a",
                            fontWeight: 600,
                          }}
                          onClick={() => openRoleModal(f)}
                        >
                          Phân công
                        </button>
                        <button
                          className="ad-act-btn edit"
                          onClick={() => openFacEdit(f)}
                        >
                          Sửa
                        </button>
                        <button
                          className="ad-act-btn del"
                          onClick={() => setConfirmDelFac(f)}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {sub === "majors" && (
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">
              Danh sách Ngành ({filteredMajors.length}/{majors.length})
            </h3>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="ad-search"
                placeholder="Tìm tên, mã ngành, khoa..."
                value={majorSearch}
                onChange={(e) => setMajorSearch(e.target.value)}
              />
              <select
                className="ad-select-sm"
                value={majorFacFilter}
                onChange={(e) => setMajorFacFilter(e.target.value)}
              >
                <option value="all">Tất cả khoa</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={resetMajorFilters}
                style={{
                  height: 42,
                  padding: "0 16px",
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                  color: "#334155",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
                title="Xóa tìm kiếm và bộ lọc khoa"
              >
                ↻ Reset
              </button>
              <button
                className="ad-btn-primary"
                onClick={() => setShowMajorForm(true)}
              >
                + Thêm ngành
              </button>
            </div>
          </div>
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Mã ngành</th>
                  <th>Tên ngành</th>
                  <th>Thuộc khoa</th>
                  <th>Số TC tốt nghiệp</th>
                  <th>Thời gian</th>
                  <th>Số lớp</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredMajors.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: 28,
                        color: "#94a3b8",
                      }}
                    >
                      Không tìm thấy ngành nào
                    </td>
                  </tr>
                )}
                {filteredMajors.map((m) => {
                  const fac = faculties.find((f) => f.id === m.facultyId);
                  const clsCount = classGroups.filter(
                    (c) => c.majorId === m.id,
                  ).length;
                  return (
                    <tr key={m.id}>
                      <td>
                        <span className="ad-code">{m.code}</span>
                      </td>
                      <td
                        style={{
                          fontWeight: 600,
                          fontSize: "0.83rem",
                          color: "#0f172a",
                        }}
                      >
                        {m.name}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        {fac?.name ?? "—"}
                      </td>
                      <td style={{ fontWeight: 600, color: "#4f46e5" }}>
                        {m.credits} TC
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        {m.duration} năm
                      </td>
                      <td>{clsCount} lớp</td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="ad-act-btn edit"
                            onClick={() => openMajorEdit(m)}
                          >
                            Sửa
                          </button>
                          <button
                            className="ad-act-btn del"
                            onClick={() => setConfirmDelMajor(m)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {sub === "classes" && (
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">
              Danh sách Lớp ({filteredClasses.length}/{classGroups.length})
            </h3>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="ad-search"
                placeholder="Tìm tên lớp, khóa, ngành, khoa..."
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
              />
              <select
                className="ad-select-sm"
                value={classFacFilter}
                onChange={(e) => setClassFacFilter(e.target.value)}
              >
                <option value="all">Tất cả khoa</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                className="ad-btn-primary"
                onClick={() => setShowClassForm(true)}
              >
                + Thêm lớp
              </button>
            </div>
          </div>
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Tên lớp</th>
                  <th>Khóa</th>
                  <th>Ngành</th>
                  <th>Khoa</th>
                  <th>GVCN</th>
                  <th>SV</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredClasses.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: 28,
                        color: "#94a3b8",
                      }}
                    >
                      Không tìm thấy lớp nào
                    </td>
                  </tr>
                )}
                {filteredClasses.map((c) => {
                  const fac = faculties.find(
                    (f) =>
                      String(f.id ?? "").trim() ===
                        String(c.facultyId ?? "").trim() ||
                      String(f.code ?? "").trim() ===
                        String(c.facultyId ?? "").trim(),
                  );
                  const maj = majors.find(
                    (m) =>
                      String(m.id ?? "").trim() ===
                        String(c.majorId ?? "").trim() ||
                      String(m.code ?? "").trim() ===
                        String(c.majorId ?? "").trim(),
                  );
                  const majorName =
                    maj?.name ||
                    String(
                      (c as ClassGroup & { majorName?: string }).majorName ??
                        "",
                    ).trim() ||
                    String(c.majorId ?? "").trim();
                  return (
                    <tr key={c.id}>
                      <td
                        style={{
                          fontWeight: 700,
                          fontSize: "0.85rem",
                          color: "#0f172a",
                        }}
                      >
                        {c.name}
                      </td>
                      <td>
                        <span
                          style={{
                            background: "#ede9fe",
                            color: "#4f46e5",
                            borderRadius: 5,
                            padding: "2px 8px",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                          }}
                        >
                          {c.cohort}
                        </span>
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#374151" }}>
                        {majorName || "—"}
                      </td>
                      <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {fac?.name ?? "—"}
                      </td>
                      <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                        {c.adviser ?? "—"}
                      </td>
                      <td style={{ fontWeight: 600, color: "#0f172a" }}>
                        {c.studentCount}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="ad-act-btn edit"
                          onClick={() => openEditClass(c)}
                          title="Sửa lớp"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="ad-act-btn del"
                          onClick={() => setConfirmDelClass(c)}
                          title="Xóa lớp"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showFacForm && (
        <div className="ad-modal-bg" onClick={closeFacForm}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>{editFaculty ? "Chỉnh sửa khoa" : "Thêm khoa mới"}</h3>
              <button className="ad-modal-close" onClick={closeFacForm}>
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Tên khoa *</label>
                  <input
                    className="ad-form-input"
                    value={fForm.name || ""}
                    onChange={(e) =>
                      setFForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Khoa Công nghệ Thông tin"
                    autoFocus
                  />
                </div>
                <div className="ad-form-field">
                  <label>Mã khoa *</label>
                  <input
                    className="ad-form-input"
                    value={fForm.code || ""}
                    onChange={(e) =>
                      setFForm((f) => ({
                        ...f,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="CNTT"
                  />
                </div>
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Mô tả</label>
                  <input
                    className="ad-form-input"
                    value={fForm.description || ""}
                    onChange={(e) =>
                      setFForm((f) => ({ ...f, description: e.target.value }))
                    }
                    placeholder="Mô tả khoa..."
                  />
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button className="ad-btn-outline" onClick={closeFacForm}>
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                disabled={!fForm.name || !fForm.code}
                onClick={saveFaculty}
              >
                {editFaculty ? "Lưu thay đổi" : "Thêm khoa"}
              </button>
            </div>
          </div>
        </div>
      )}

      {roleModal && (
        <div className="ad-modal-bg" onClick={() => setRoleModal(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 520 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <div>
                <h3>Phân công chức vụ khoa</h3>
                <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: 0 }}>
                  {roleModal.name}
                </p>
              </div>
              <button
                className="ad-modal-close"
                onClick={() => setRoleModal(null)}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <div className="ad-form-field">
                  <label>👑 Trưởng khoa</label>
                  <select
                    className="ad-form-input"
                    value={roleForm.dean}
                    onChange={(e) =>
                      setRoleForm((f) => ({ ...f, dean: e.target.value }))
                    }
                  >
                    <option value="">-- Chưa phân công --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.title || t.faculty}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>🎓 Phó khoa (1)</label>
                  <select
                    className="ad-form-input"
                    value={roleForm.viceDean1}
                    onChange={(e) =>
                      setRoleForm((f) => ({ ...f, viceDean1: e.target.value }))
                    }
                  >
                    <option value="">-- Chưa phân công --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.title || t.faculty}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>🎓 Phó khoa (2)</label>
                  <select
                    className="ad-form-input"
                    value={roleForm.viceDean2}
                    onChange={(e) =>
                      setRoleForm((f) => ({ ...f, viceDean2: e.target.value }))
                    }
                  >
                    <option value="">-- Chưa phân công --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.title || t.faculty}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setRoleModal(null)}
              >
                Hủy
              </button>
              <button className="ad-btn-primary" onClick={saveRoles}>
                Lưu phân công
              </button>
            </div>
          </div>
        </div>
      )}

      {showMajorForm && (
        <div className="ad-modal-bg" onClick={closeMajorForm}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>{editMajor ? "Chỉnh sửa ngành" : "Thêm ngành mới"}</h3>
              <button className="ad-modal-close" onClick={closeMajorForm}>
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Tên ngành *</label>
                  <input
                    className="ad-form-input"
                    value={mForm.name || ""}
                    onChange={(e) =>
                      setMForm((m) => ({ ...m, name: e.target.value }))
                    }
                    placeholder="Công nghệ Thông tin"
                    autoFocus
                  />
                </div>
                <div className="ad-form-field">
                  <label>Mã ngành *</label>
                  <input
                    className="ad-form-input"
                    value={mForm.code || ""}
                    onChange={(e) =>
                      setMForm((m) => ({
                        ...m,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="CNTT"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Thuộc khoa *</label>
                  <select
                    className="ad-form-input"
                    value={mForm.facultyId || ""}
                    onChange={(e) =>
                      setMForm((m) => ({ ...m, facultyId: e.target.value }))
                    }
                  >
                    <option value="">-- Chọn khoa --</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Số tín chỉ tốt nghiệp</label>
                  <input
                    className="ad-form-input"
                    type="number"
                    min={100}
                    max={200}
                    value={mForm.credits ?? 140}
                    onChange={(e) =>
                      setMForm((m) => ({
                        ...m,
                        credits: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label>Thời gian đào tạo (năm)</label>
                  <input
                    className="ad-form-input"
                    list="duration-list"
                    value={mForm.duration ?? ""}
                    onChange={(e) =>
                      setMForm((m) => ({
                        ...m,
                        duration:
                          Number(e.target.value) ||
                          (e.target.value as unknown as number),
                      }))
                    }
                    placeholder="4, 4.5, 5..."
                  />
                  <datalist id="duration-list">
                    <option value="3" />
                    <option value="3.5" />
                    <option value="4" />
                    <option value="4.5" />
                    <option value="5" />
                    <option value="5.5" />
                    <option value="6" />
                  </datalist>
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button className="ad-btn-outline" onClick={closeMajorForm}>
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                disabled={!mForm.name || !mForm.code || !mForm.facultyId}
                onClick={saveMajor}
              >
                {editMajor ? "Lưu thay đổi" : "Thêm ngành"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showClassForm && (
        <div
          className="ad-modal-bg"
          onClick={() => {
            setShowClassForm(false);
            setCForm({});
            setEditClass(null);
          }}
        >
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>{editClass ? "Sửa lớp" : "Thêm lớp mới"}</h3>
              <button
                className="ad-modal-close"
                onClick={() => {
                  setShowClassForm(false);
                  setCForm({});
                  setEditClass(null);
                }}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field">
                  <label>Mã lớp *</label>
                  <input
                    className="ad-form-input"
                    value={cForm.id || ""}
                    disabled={!!editClass}
                    onChange={(e) =>
                      setCForm((c) => ({
                        ...c,
                        id: e.target.value.toUpperCase().slice(0, 10),
                      }))
                    }
                    placeholder="CTK48A"
                    maxLength={10}
                  />
                </div>
                <div className="ad-form-field">
                  <label>Tên lớp *</label>
                  <input
                    className="ad-form-input"
                    value={cForm.name || ""}
                    onChange={(e) =>
                      setCForm((c) => ({ ...c, name: e.target.value }))
                    }
                    placeholder="CNTT2024A"
                    autoFocus
                  />
                </div>
                <div className="ad-form-field">
                  <label>Khóa *</label>
                  <input
                    className="ad-form-input"
                    list="cohort-list"
                    value={cForm.cohort || ""}
                    onChange={(e) =>
                      setCForm((c) => ({ ...c, cohort: e.target.value }))
                    }
                    placeholder="VD: K22, K2024..."
                  />
                  <datalist id="cohort-list">
                    {[
                      "K18",
                      "K19",
                      "K20",
                      "K21",
                      "K22",
                      "K23",
                      "K24",
                      "K25",
                      "K26",
                      "K27",
                      "K2020",
                      "K2021",
                      "K2022",
                      "K2023",
                      "K2024",
                    ].map((k) => (
                      <option key={k} value={k} />
                    ))}
                  </datalist>
                </div>
                <div className="ad-form-field">
                  <label>Thuộc khoa *</label>
                  <select
                    className="ad-form-input"
                    value={cForm.facultyId || ""}
                    onChange={(e) =>
                      setCForm((c) => ({
                        ...c,
                        facultyId: e.target.value,
                        majorId: "",
                      }))
                    }
                  >
                    <option value="">-- Chọn khoa --</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Thuộc ngành *</label>
                  <select
                    className="ad-form-input"
                    value={cForm.majorId || ""}
                    onChange={(e) =>
                      setCForm((c) => ({ ...c, majorId: e.target.value }))
                    }
                    disabled={!cForm.facultyId}
                  >
                    <option value="">-- Chọn ngành --</option>
                    {majors
                      .filter((m) =>
                        majorBelongsToFaculty(m, String(cForm.facultyId ?? "")),
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Giáo viên chủ nhiệm</label>
                  <select
                    className="ad-form-input"
                    value={cForm.adviser || ""}
                    onChange={(e) =>
                      setCForm((c) => ({ ...c, adviser: e.target.value }))
                    }
                  >
                    <option value="">-- Chọn GVCN --</option>
                    {teachers
                      .filter((t) => t.status === "active")
                      .map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => {
                  setShowClassForm(false);
                  setCForm({});
                }}
              >
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                disabled={
                  !cForm.name ||
                  !cForm.cohort ||
                  !cForm.facultyId ||
                  !cForm.majorId
                }
                onClick={saveClass}
              >
                {editClass ? "Lưu thay đổi" : "Thêm lớp"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelFac && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa khoa "${confirmDelFac.name}"? Tất cả ngành và lớp thuộc khoa này cũng cần được xóa thủ công.`}
          onConfirm={() => {
            onDeleteFaculty(confirmDelFac.id);
            setConfirmDelFac(null);
            showToast("Đã xóa khoa thành công!");
          }}
          onCancel={() => setConfirmDelFac(null)}
        />
      )}
      {confirmDelMajor && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa ngành "${confirmDelMajor.name}"?`}
          onConfirm={() => {
            onDeleteMajor(confirmDelMajor.id);
            setConfirmDelMajor(null);
            showToast("Đã xóa ngành thành công!");
          }}
          onCancel={() => setConfirmDelMajor(null)}
        />
      )}
      {confirmDelClass && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa lớp "${confirmDelClass.name}"?`}
          onConfirm={async () => {
            const result = await onDeleteClassGroup(confirmDelClass.id);

            if (result?.success === false) {
              showToast(result.message || "Xóa lớp thất bại!");
              return;
            }

            setConfirmDelClass(null);
            showToast(result?.message || "Đã xóa lớp thành công!");
          }}
          onCancel={() => setConfirmDelClass(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}
/* ── GRADES PAGE ── */
function GradesPage({
  students,
  grades,
  onUpdate,
}: {
  students: StudentAccount[];
  courses: Course[];
  courseSections: CourseSection[];
  grades: StudentGrade[];
  onUpdate: (g: StudentGrade) => void;
}) {
  const [search, setSearch] = useState("");
  const [modalStudent, setModalStudent] = useState<StudentAccount | null>(null);
  // editMap: gradeId → {midterm, final} — tracks all editable rows in the modal
  const [editMap, setEditMap] = useState<
    Record<string, { midterm: number; final: number }>
  >({});
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.id.includes(search) ||
      s.email.toLowerCase().includes(search.toLowerCase()),
  );

  const scoreColor = (v: number) =>
    v >= 8.5
      ? "#10b981"
      : v >= 7.0
        ? "#4f46e5"
        : v >= 5.0
          ? "#f59e0b"
          : "#ef4444";
  const gradeLabel = (v: number) =>
    v >= 9.0
      ? "A+"
      : v >= 8.5
        ? "A"
        : v >= 8.0
          ? "B+"
          : v >= 7.0
            ? "B"
            : v >= 6.5
              ? "C+"
              : v >= 5.5
                ? "C"
                : v >= 5.0
                  ? "D+"
                  : v >= 4.0
                    ? "D"
                    : "F";

  const openModal = (s: StudentAccount) => {
    const sg = grades.filter((g) => g.studentId === s.id);
    const map: Record<string, { midterm: number; final: number }> = {};
    sg.forEach((g) => {
      map[g.id] = { midterm: g.midterm, final: g.final };
    });
    setEditMap(map);
    setModalStudent(s);
  };

  const closeModal = () => {
    setModalStudent(null);
    setEditMap({});
  };

  const saveAll = () => {
    if (!modalStudent) return;
    const sg = grades.filter((g) => g.studentId === modalStudent.id);
    sg.forEach((g) => {
      const e = editMap[g.id];
      if (!e) return;
      const total = Math.round((e.midterm * 0.4 + e.final * 0.6) * 10) / 10;
      onUpdate({ ...g, midterm: e.midterm, final: e.final, total });
    });
    showToast(`Đã lưu điểm cho ${modalStudent.name}!`);
    closeModal();
  };

  const modalGrades = modalStudent
    ? grades.filter((g) => g.studentId === modalStudent.id)
    : [];

  return (
    <div className="ad-page">
      <p style={{ fontSize: "0.8rem", color: "#94a3b8", marginBottom: 16 }}>
        Quản trị viên chỉ có quyền <strong>sửa điểm</strong> khi sinh viên khiếu
        nại. Giảng viên bộ môn là người nhập điểm ban đầu.
      </p>

      <div className="ad-card">
        <div className="ad-card-header">
          <h3 className="ad-card-title">
            Danh sách sinh viên ({filteredStudents.length}/{students.length})
          </h3>
          <input
            className="ad-search"
            placeholder="Tìm tên, MSSV, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Họ và tên</th>
                <th>MSSV</th>
                <th>Ngành</th>
                <th>GPA</th>
                <th>Số môn</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: "center",
                      padding: 28,
                      color: "#94a3b8",
                    }}
                  >
                    Không tìm thấy sinh viên nào
                  </td>
                </tr>
              )}
              {filteredStudents.map((s, i) => {
                const count = grades.filter((g) => g.studentId === s.id).length;
                return (
                  <tr key={s.id}>
                    <td style={{ color: "#94a3b8", fontSize: "0.78rem" }}>
                      {i + 1}
                    </td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: "#ede9fe",
                            color: "#4f46e5",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: "0.8rem",
                            flexShrink: 0,
                          }}
                        >
                          {s.name.split(" ").slice(-1)[0]?.charAt(0)}
                        </div>
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: "0.85rem",
                            color: "#0f172a",
                          }}
                        >
                          {s.name}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="ad-code">{s.id}</span>
                    </td>
                    <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                      {s.major || "—"}
                    </td>
                    <td>
                      <span
                        style={{
                          fontWeight: 700,
                          color: scoreColor(s.gpa * 2.5),
                        }}
                      >
                        {s.gpa}
                      </span>
                    </td>
                    <td>
                      <span
                        className="ad-badge"
                        style={{ background: "#f1f5f9", color: "#475569" }}
                      >
                        {count} môn
                      </span>
                    </td>
                    <td>
                      <button
                        className="ad-act-btn edit"
                        onClick={() => openModal(s)}
                      >
                        Sửa điểm
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalStudent && (
        <div className="ad-modal-bg" onClick={closeModal}>
          <div
            className="ad-modal"
            style={{ maxWidth: 780, width: "95vw" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <div>
                <h3>Sửa điểm — {modalStudent.name}</h3>
                <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: 0 }}>
                  {modalStudent.id} · {modalStudent.major}
                </p>
              </div>
              <button className="ad-modal-close" onClick={closeModal}>
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              {modalGrades.length === 0 ? (
                <p
                  style={{
                    color: "#94a3b8",
                    textAlign: "center",
                    padding: "24px 0",
                  }}
                >
                  Sinh viên này chưa có bản ghi điểm nào trong hệ thống.
                </p>
              ) : (
                <div
                  className="ad-table-wrap"
                  style={{ maxHeight: 420, overflowY: "auto" }}
                >
                  <table className="ad-table">
                    <thead>
                      <tr>
                        <th>Môn học</th>
                        <th>Học kỳ</th>
                        <th>GK (40%)</th>
                        <th>CK (60%)</th>
                        <th>Tổng kết</th>
                        <th>Xếp loại</th>
                        <th>TC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modalGrades.map((g) => {
                        const e = editMap[g.id] ?? {
                          midterm: g.midterm,
                          final: g.final,
                        };
                        const total =
                          Math.round((e.midterm * 0.4 + e.final * 0.6) * 10) /
                          10;
                        return (
                          <tr key={g.id}>
                            <td>
                              <span
                                style={{
                                  fontWeight: 600,
                                  fontSize: "0.82rem",
                                  color: "#0f172a",
                                  display: "block",
                                }}
                              >
                                {g.courseName}
                              </span>
                              <span className="ad-code">{g.courseCode}</span>
                            </td>
                            <td
                              style={{ fontSize: "0.78rem", color: "#64748b" }}
                            >
                              {g.semester}
                            </td>
                            <td>
                              <input
                                type="number"
                                min={0}
                                max={10}
                                step={0.1}
                                value={e.midterm}
                                onChange={(ev) =>
                                  setEditMap((prev) => ({
                                    ...prev,
                                    [g.id]: {
                                      ...prev[g.id],
                                      midterm: Number(ev.target.value),
                                    },
                                  }))
                                }
                                style={{
                                  width: 68,
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  border: "2px solid #4f46e5",
                                  fontSize: "0.85rem",
                                  outline: "none",
                                  fontWeight: 700,
                                  textAlign: "center",
                                }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min={0}
                                max={10}
                                step={0.1}
                                value={e.final}
                                onChange={(ev) =>
                                  setEditMap((prev) => ({
                                    ...prev,
                                    [g.id]: {
                                      ...prev[g.id],
                                      final: Number(ev.target.value),
                                    },
                                  }))
                                }
                                style={{
                                  width: 68,
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  border: "2px solid #4f46e5",
                                  fontSize: "0.85rem",
                                  outline: "none",
                                  fontWeight: 700,
                                  textAlign: "center",
                                }}
                              />
                            </td>
                            <td>
                              <span
                                style={{
                                  fontWeight: 800,
                                  fontSize: "1rem",
                                  color: scoreColor(total),
                                }}
                              >
                                {total}
                              </span>
                            </td>
                            <td>
                              <span
                                style={{
                                  fontWeight: 700,
                                  fontSize: "0.88rem",
                                  color: scoreColor(total),
                                }}
                              >
                                {gradeLabel(total)}
                              </span>
                            </td>
                            <td>{g.credits}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            {modalGrades.length > 0 && (
              <div className="ad-modal-footer">
                <button className="ad-btn-outline" onClick={closeModal}>
                  Hủy
                </button>
                <button className="ad-btn-primary" onClick={saveAll}>
                  Lưu tất cả thay đổi
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── STATS PAGE ── */
function StatsPage({
  students,
  teachers,
  courses,
}: Pick<Props, "students" | "teachers" | "courses">) {
  const n = students.length || 1;
  const avgGpa = +(students.reduce((a, s) => a + s.gpa, 0) / n).toFixed(2);
  const avgAttendance = Math.round(
    students.reduce((a, s) => a + (s.attendance ?? 80), 0) / n,
  );
  const warnCount = students.filter(
    (s) => s.status === "warning" || s.gpa < 2.5,
  ).length;
  const goodCount = students.filter((s) => s.gpa >= 3.2).length;
  const warnPct = Math.round((warnCount / n) * 100);
  const goodPct = Math.round((goodCount / n) * 100);

  /* ── Donut: học lực ── */
  const byGpa = [
    {
      name: "Xuất sắc ≥3.6",
      value: students.filter((s) => s.gpa >= 3.6).length,
      color: "#10b981",
    },
    {
      name: "Giỏi 3.2–3.6",
      value: students.filter((s) => s.gpa >= 3.2 && s.gpa < 3.6).length,
      color: "#4f46e5",
    },
    {
      name: "Khá 2.5–3.2",
      value: students.filter((s) => s.gpa >= 2.5 && s.gpa < 3.2).length,
      color: "#f59e0b",
    },
    {
      name: "Yếu < 2.5",
      value: students.filter((s) => s.gpa < 2.5).length,
      color: "#ef4444",
    },
  ];

  /* ── Donut: trạng thái ── */
  const byStatus = [
    {
      name: "Đang học",
      value: students.filter((s) => s.status === "active").length,
      color: "#4f46e5",
    },
    {
      name: "Cảnh báo",
      value: students.filter((s) => s.status === "warning").length,
      color: "#f59e0b",
    },
    {
      name: "Đình chỉ",
      value: students.filter((s) => s.status === "suspended").length,
      color: "#ef4444",
    },
  ];

  /* ── Bar: GPA by faculty ── */
  const uniqueFacs = Array.from(
    new Set(students.map((s) => s.faculty).filter(Boolean)),
  );
  const gpaByFac = uniqueFacs.map((f) => {
    const fs = students.filter((s) => s.faculty === f);
    return {
      name: f.length > 11 ? f.slice(0, 11) + "…" : f,
      GPA: +(fs.reduce((a, s) => a + s.gpa, 0) / (fs.length || 1)).toFixed(2),
    };
  });

  /* ── Line: GPA trend by semester (mock) ── */
  const gpaTrend = [
    { sem: "HK1/22", GPA: 3.1, "Điểm danh": 82 },
    { sem: "HK2/22", GPA: 3.22, "Điểm danh": 85 },
    { sem: "HK1/23", GPA: 3.3, "Điểm danh": 87 },
    { sem: "HK2/23", GPA: 3.35, "Điểm danh": 88 },
    { sem: "HK1/24", GPA: avgGpa, "Điểm danh": avgAttendance },
  ];

  const KPI_CARD = ({
    label,
    value,
    sub,
    color,
    icon,
  }: {
    label: string;
    value: string | number;
    sub: string;
    color: string;
    icon: string;
  }) => (
    <div
      style={{
        background: "#fff",
        borderRadius: 18,
        padding: "22px 22px 18px",
        boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
        border: "1px solid #f1f3fa",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <p
          style={{
            fontSize: "2rem",
            fontWeight: 800,
            color,
            margin: 0,
            lineHeight: 1,
          }}
        >
          {value}
        </p>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 9,
            background: color + "15",
            color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon path={icon} size={17} />
        </div>
      </div>
      <p
        style={{
          fontSize: "0.83rem",
          fontWeight: 700,
          color: "#0f172a",
          margin: 0,
        }}
      >
        {label}
      </p>
      <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: 0 }}>{sub}</p>
    </div>
  );

  const DonutChart = ({
    data,
    label,
  }: {
    data: { name: string; value: number; color: string }[];
    label: string;
  }) => {
    const total = data.reduce((a, d) => a + d.value, 0);
    return (
      <div className="ad-card">
        <div className="ad-card-header">
          <h3 className="ad-card-title">{label}</h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <ResponsiveContainer width={160} height={160}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={46}
                outerRadius={72}
                dataKey="value"
                paddingAngle={3}
                strokeWidth={0}
              >
                {data.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v) => [
                  `${v} SV (${total ? Math.round(((v as number) / total) * 100) : 0}%)`,
                  "",
                ]}
                contentStyle={{ borderRadius: 10, fontSize: "0.78rem" }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {data.map((d) => (
              <div
                key={d.name}
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: d.color,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{ fontSize: "0.78rem", color: "#374151", flex: 1 }}
                >
                  {d.name}
                </span>
                <span
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: d.color,
                  }}
                >
                  {d.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="ad-page">
      {/* ── 4 KPI cards ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <KPI_CARD
          label="GPA trung bình"
          value={avgGpa}
          sub="/ 4.0 toàn trường"
          color="#4f46e5"
          icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
        <KPI_CARD
          label="Điểm danh trung bình"
          value={`${avgAttendance}%`}
          sub="trung bình toàn sinh viên"
          color="#0891b2"
          icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
        />
        <KPI_CARD
          label="Tỷ lệ sinh viên cảnh báo"
          value={`${warnPct}%`}
          sub={`${warnCount} / ${students.length} sinh viên`}
          color="#ef4444"
          icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
        <KPI_CARD
          label="Tỷ lệ sinh viên khá–giỏi"
          value={`${goodPct}%`}
          sub={`${goodCount} / ${students.length} sinh viên`}
          color="#059669"
          icon="M5 3l14 9-14 9V3z"
        />
      </div>

      {/* ── Row 1: GPA by faculty bar + GPA trend line ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 20,
        }}
      >
        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">GPA trung bình theo khoa</h3>
          </div>
          {gpaByFac.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "32px 0",
                color: "#94a3b8",
                fontSize: "0.85rem",
              }}
            >
              Chưa có dữ liệu.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={gpaByFac}
                margin={{ top: 4, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#f0f0ff"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 4]}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #e8eaff",
                    fontSize: "0.8rem",
                  }}
                  cursor={{ fill: "#f5f3ff" }}
                />
                <Bar dataKey="GPA" radius={[6, 6, 0, 0]}>
                  {gpaByFac.map((_, i) => (
                    <Cell
                      key={i}
                      fill={FACULTY_COLORS[i % FACULTY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="ad-card">
          <div className="ad-card-header">
            <h3 className="ad-card-title">
              Xu hướng GPA & Điểm danh theo học kỳ
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart
              data={gpaTrend}
              margin={{ top: 4, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#f0f0ff"
                vertical={false}
              />
              <XAxis
                dataKey="sem"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="gpa"
                domain={[2.5, 4]}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="att"
                orientation="right"
                domain={[70, 100]}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #e8eaff",
                  fontSize: "0.8rem",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "0.78rem" }} />
              <Line
                yAxisId="gpa"
                type="monotone"
                dataKey="GPA"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#4f46e5" }}
                activeDot={{ r: 6 }}
              />
              <Line
                yAxisId="att"
                type="monotone"
                dataKey="Điểm danh"
                stroke="#0891b2"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#0891b2" }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Row 2: two donut charts ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <DonutChart data={byGpa} label="Phân loại học lực sinh viên" />
        <DonutChart data={byStatus} label="Phân bố trạng thái sinh viên" />
      </div>
    </div>
  );
}

/* ── MAIN EXPORT ── */
export default function AdminDashboard(props: Props) {
  const [nav, setNav] = useState<NavItem>("overview");
  const [sideOpen, setSideOpen] = useState(false);
  const currentAdmin = props.admins.find((a) => a.id === props.currentAdminId);
  const isMaster = currentAdmin?.role === "master";

  const pageTitle: Record<NavItem, string> = {
    overview: "Tổng quan hệ thống",
    students: "Quản lý sinh viên",
    teachers: "Quản lý giảng viên",
    courses: "Quản lý môn học",
    academia: "Khoa · Ngành · Lớp",
    grades: "Nhập & quản lý điểm",
    schedule: "Quản lý lịch học",
    stats: "Thống kê & Báo cáo",
    admins: "Quản lý quản trị viên",
  };

  return (
    <div className="ad-wrapper">
      <aside className={`ad-sidebar ${sideOpen ? "open" : ""}`}>
        <div className="ad-sidebar-logo">
          <div className="ad-sidebar-logo-icon">
            <svg
              width="20"
              height="20"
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
          <div>
            <span className="ad-sidebar-logo-text">StudentHub</span>
            <span className="ad-sidebar-logo-sub">Admin</span>
          </div>
        </div>

        <nav className="ad-nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`ad-nav-item ${nav === item.id ? "active" : ""}`}
              onClick={() => {
                setNav(item.id);
                setSideOpen(false);
              }}
            >
              <Icon path={item.icon} size={16} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="ad-sidebar-bottom">
          <button className="ad-logout" onClick={props.onLogout}>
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
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            Đăng xuất
          </button>
        </div>
      </aside>

      {sideOpen && (
        <div className="ad-overlay" onClick={() => setSideOpen(false)} />
      )}

      <div className="ad-main">
        <header className="ad-topbar">
          <div className="ad-topbar-left">
            <button className="ad-hamburger" onClick={() => setSideOpen(true)}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" x2="21" y1="6" y2="6" />
                <line x1="3" x2="21" y1="12" y2="12" />
                <line x1="3" x2="21" y1="18" y2="18" />
              </svg>
            </button>
            <div>
              <h1 className="ad-topbar-title">{pageTitle[nav]}</h1>
              <p className="ad-topbar-sub">
                HK1 2024–2025 · {props.students.length} SV ·{" "}
                {props.teachers.length} GV
              </p>
            </div>
          </div>
          <div className="ad-topbar-right">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ textAlign: "right" }}>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    color: "#0f172a",
                    margin: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {currentAdmin?.name ?? "Quản trị viên"}
                </p>
                <p
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 600,
                    color: isMaster ? "#4f46e5" : "#059669",
                    margin: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {isMaster ? "👑 System Master" : "🛠 Admin Staff"}
                </p>
              </div>
              <div
                className="ad-topbar-avatar"
                style={{
                  background: isMaster ? "#4f46e5" : "#059669",
                  flexShrink: 0,
                }}
              >
                {currentAdmin?.name.split(" ").slice(-1)[0]?.charAt(0) ?? "A"}
              </div>
            </div>
          </div>
        </header>

        <main className="ad-content">
          {nav === "overview" && (
            <OverviewPage
              students={props.students}
              teachers={props.teachers}
              courses={props.courses}
              faculties={props.faculties}
            />
          )}
          {nav === "students" && (
            <StudentsPage
              students={props.students}
              faculties={props.faculties}
              majors={props.majors}
              onAdd={props.onAddStudent}
              onUpdate={props.onUpdateStudent}
              onDelete={props.onDeleteStudent}
            />
          )}
          {nav === "teachers" && (
            <TeachersPage
              teachers={props.teachers}
              schedule={props.schedule}
              courseSections={props.courseSections}
              courses={props.courses}
              faculties={props.faculties}
              teachingAssignments={props.teachingAssignments}
              onAddAssignment={props.onAddAssignment}
              onDeleteAssignment={props.onDeleteAssignment}
              onAdd={props.onAddTeacher}
              onUpdate={props.onUpdateTeacher}
              onDelete={props.onDeleteTeacher}
              onAddSchedule={props.onAddSchedule}
            />
          )}
          {nav === "academia" && (
            <AcademiaPage
              faculties={props.faculties}
              majors={props.majors}
              classGroups={props.classGroups}
              teachers={props.teachers}
              onAddFaculty={props.onAddFaculty}
              onUpdateFaculty={props.onUpdateFaculty}
              onDeleteFaculty={props.onDeleteFaculty}
              onAddMajor={props.onAddMajor}
              onUpdateMajor={props.onUpdateMajor}
              onDeleteMajor={props.onDeleteMajor}
              onAddClassGroup={props.onAddClassGroup}
              onDeleteClassGroup={props.onDeleteClassGroup}
              onUpdateClassGroup={props.onUpdateClassGroup}
            />
          )}
          {nav === "courses" && (
            <CoursesPage
              courses={props.courses}
              teachers={props.teachers}
              faculties={props.faculties}
              courseSections={props.courseSections}
              onAdd={props.onAddCourse}
              onDelete={props.onDeleteCourse}
              onAddSection={props.onAddCourseSection}
              onUpdateSection={props.onUpdateCourseSection}
              onDeleteSection={props.onDeleteCourseSection}
            />
          )}
          {nav === "grades" && (
            <GradesPage
              students={props.students}
              courses={props.courses}
              courseSections={props.courseSections}
              grades={props.grades}
              onUpdate={props.onUpdateGrade}
            />
          )}
          {nav === "schedule" && (
            <SchedulePage
              schedule={props.schedule}
              exams={props.exams}
              courses={props.courses}
              teachers={props.teachers}
              onAdd={props.onAddSchedule}
              onDelete={props.onDeleteSchedule}
              onAddExam={props.onAddExam}
              onUpdateExam={props.onUpdateExam}
              onDeleteExam={props.onDeleteExam}
            />
          )}
          {nav === "stats" && (
            <StatsPage
              students={props.students}
              teachers={props.teachers}
              courses={props.courses}
            />
          )}
          {nav === "admins" && (
            <AdminsPage
              admins={props.admins}
              currentAdminId={props.currentAdminId}
              onAdd={props.onAddAdmin}
              onUpdate={props.onUpdateAdmin}
              onDelete={props.onDeleteAdmin}
            />
          )}
        </main>
      </div>
    </div>
  );
}
