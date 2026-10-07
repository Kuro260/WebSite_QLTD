import { useEffect, useState, type FormEvent } from "react";
import { strToU8, zipSync } from "fflate";
import "./teacher-dashboard.css";
import type { TeacherAccount, Faculty } from "./store";

type NavItem =
  | "overview"
  | "classes"
  | "schedule"
  | "warnings"
  | "reports"
  | "account"
  | "faculty-students"
  | "faculty-courses";

function makeAvatar(name: string) {
  const parts = name
    .replace(/^(GS|PGS|TS|ThS)\.\s*/i, "")
    .trim()
    .split(" ");
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function buildTeacher(account: TeacherAccount) {
  return {
    name: account.name,
    id: account.id,
    faculty: account.faculty,
    email: account.email,
    avatar: makeAvatar(account.name),
    courses: account.activeCourses,
    students: 0,
    semester: "HK1 2024–2025",
    dateOfBirth: account.dateOfBirth ?? "",
    phone: account.phone ?? "",
    title: account.title,
  };
}

const COURSE_COLORS: Record<
  string,
  { bg: string; text: string; border: string }
> = {
  IT3040: { bg: "#ede9fe", text: "#6d28d9", border: "#c4b5fd" },
  IT4080: { bg: "#d1fae5", text: "#065f46", border: "#6ee7b7" },
  IT4092: { bg: "#fef3c7", text: "#92400e", border: "#fcd34d" },
};

const COURSES = [
  {
    code: "IT3040",
    name: "Trí tuệ nhân tạo",
    credits: 3,
    class: "CNTT2022A",
    students: 38,
    status: "ongoing",
    room: "B1-301",
    midtermDone: true,
  },
  {
    code: "IT3040",
    name: "Trí tuệ nhân tạo",
    credits: 3,
    class: "CNTT2022B",
    students: 35,
    status: "ongoing",
    room: "B2-201",
    midtermDone: false,
  },
  {
    code: "IT4080",
    name: "Học máy",
    credits: 3,
    class: "CNTT2021A",
    students: 40,
    status: "ongoing",
    room: "Lab AI",
    midtermDone: true,
  },
  {
    code: "IT4092",
    name: "Xử lý ngôn ngữ tự nhiên",
    credits: 3,
    class: "CNTT2021B",
    students: 29,
    status: "completed",
    room: "B3-102",
    midtermDone: true,
  },
];

const STUDENTS_BY_CLASS: Record<
  string,
  {
    id: string;
    name: string;
    midterm: number;
    attendance: number;
    gpa: number;
    final: number | null;
  }[]
> = {
  CNTT2022A: [
    {
      id: "SV-MAU-001",
      name: "Sinh viên mẫu 01",
      midterm: 8.5,
      attendance: 95,
      gpa: 3.42,
      final: null,
    },
    {
      id: "SV-MAU-002",
      name: "Sinh viên mẫu 02",
      midterm: 6.0,
      attendance: 78,
      gpa: 2.85,
      final: null,
    },
    {
      id: "SV-MAU-003",
      name: "Sinh viên mẫu 03",
      midterm: 9.2,
      attendance: 100,
      gpa: 3.78,
      final: null,
    },
    {
      id: "SV-MAU-004",
      name: "Sinh viên mẫu 04",
      midterm: 5.0,
      attendance: 65,
      gpa: 2.1,
      final: null,
    },
    {
      id: "SV-MAU-005",
      name: "Sinh viên mẫu 05",
      midterm: 7.8,
      attendance: 88,
      gpa: 3.2,
      final: null,
    },
  ],
  CNTT2022B: [
    {
      id: "SV-MAU-006",
      name: "Sinh viên mẫu 06",
      midterm: 8.0,
      attendance: 92,
      gpa: 3.55,
      final: null,
    },
    {
      id: "SV-MAU-007",
      name: "Sinh viên mẫu 07",
      midterm: 4.5,
      attendance: 58,
      gpa: 1.9,
      final: null,
    },
    {
      id: "SV-MAU-008",
      name: "Sinh viên mẫu 08",
      midterm: 7.2,
      attendance: 85,
      gpa: 3.1,
      final: null,
    },
  ],
  CNTT2021A: [
    {
      id: "SV-MAU-009",
      name: "Sinh viên mẫu 09",
      midterm: 8.8,
      attendance: 97,
      gpa: 3.65,
      final: null,
    },
    {
      id: "SV-MAU-010",
      name: "Sinh viên mẫu 10",
      midterm: 7.5,
      attendance: 82,
      gpa: 3.22,
      final: null,
    },
    {
      id: "SV-MAU-011",
      name: "Sinh viên mẫu 11",
      midterm: 6.2,
      attendance: 75,
      gpa: 2.7,
      final: null,
    },
  ],
  CNTT2021B: [
    {
      id: "SV-MAU-012",
      name: "Sinh viên mẫu 12",
      midterm: 9.0,
      attendance: 98,
      gpa: 3.8,
      final: 8.5,
    },
    {
      id: "SV-MAU-013",
      name: "Sinh viên mẫu 13",
      midterm: 7.0,
      attendance: 80,
      gpa: 3.0,
      final: 7.0,
    },
  ],
};

const WARNINGS_DATA = [
  {
    id: "SV-MAU-002",
    name: "Sinh viên mẫu 02",
    class: "CNTT2022A",
    type: "attendance",
    detail: "Điểm danh dưới 80% (78%)",
    severity: "warning",
    course: "IT3040",
  },
  {
    id: "SV-MAU-004",
    name: "Sinh viên mẫu 04",
    class: "CNTT2022A",
    type: "grade",
    detail: "GPA tích lũy 2.10 — nguy cơ cảnh báo học vụ",
    severity: "danger",
    course: "IT3040",
  },
  {
    id: "SV-MAU-007",
    name: "Sinh viên mẫu 07",
    class: "CNTT2022B",
    type: "grade",
    detail: "Điểm giữa kỳ 4.5 / Điểm danh 58%",
    severity: "danger",
    course: "IT3040",
  },
];

const FACULTY_CLASSES = [
  {
    id: "CNTT2022A",
    name: "CNTT2022A",
    cohort: "K22",
    major: "Công nghệ Thông tin",
    studentCount: 45,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "CNTT2022B",
    name: "CNTT2022B",
    cohort: "K22",
    major: "Công nghệ Thông tin",
    studentCount: 43,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "KHMT2022A",
    name: "KHMT2022A",
    cohort: "K22",
    major: "Khoa học Máy tính",
    studentCount: 38,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "CNTT2021A",
    name: "CNTT2021A",
    cohort: "K21",
    major: "Công nghệ Thông tin",
    studentCount: 48,
    adviser: "Giảng viên mẫu",
  },
];

const API_BASE = `http://${window.location.hostname}:5000`;

type FacultyCourse = {
  code: string;
  name: string;
  credits: number;
  teacher: string;
  status: "ongoing" | "completed" | "no-sections" | "planned";
  sections: number;
};

type AssignedSection = {
  maLhp: number;
  code: string;
  name: string;
  class: string;
  semester: string;
  credits: number;
  students: number;
  status: "ongoing" | "completed";
  room: string;
};

type RegisteredStudent = {
  id: string;
  name: string;
  email: string;
  dateOfBirth: string;
  year: number | null;
  studentStatus: string;
  className: string;
  warningLevel: number;
  registrationId: number;
  midterm: number | null;
  attendance: number | null;
  gpa: number;
  final: number | null;
};

function Icon({ path, size = 20 }: { path: string; size?: number }) {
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
  percent,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
  percent?: number;
  icon?: string;
}) {
  return (
    <div className="td-stat-card">
      {icon && (
        <div
          className="td-stat-icon"
          style={{ background: color + "15", color }}
        >
          <Icon path={icon} size={18} />
        </div>
      )}
      <p className="td-stat-label">{label}</p>
      <p className="td-stat-value" style={{ color }}>
        {value}
      </p>
      <p className="td-stat-sub">{sub}</p>
      {percent !== undefined && (
        <div className="td-stat-bar">
          <div
            className="td-stat-bar-fill"
            style={{ width: `${percent}%`, background: color }}
          />
        </div>
      )}
    </div>
  );
}

const TODAY_DAY_NAME = [
  "CN",
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
][new Date().getDay()];

type TeachingScheduleItem = {
  id: string;
  courseCode: string;
  courseName: string;
  class: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  type: string;
  shift: string;
  semester: string;
};

function useTeacherSchedule(teacherId?: string) {
  const [sessions, setSessions] = useState<TeachingScheduleItem[]>([]);
  const [loading, setLoading] = useState(Boolean(teacherId));
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!teacherId) {
      setSessions([]);
      setError("Không xác định được mã giảng viên.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    fetch(
      `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/lichday`,
      { cache: "no-store" },
    )
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(
            data?.message ||
              `Không thể tải lịch giảng dạy (HTTP ${response.status}).`,
          );
        }
        return data as TeachingScheduleItem[];
      })
      .then((data) => {
        if (!cancelled) setSessions(data);
      })
      .catch((reason) => {
        console.error("Lỗi tải lịch giảng dạy:", reason);
        if (!cancelled) {
          setSessions([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải lịch giảng dạy.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [teacherId, reload]);

  return {
    sessions,
    loading,
    error,
    retry: () => setReload((value) => value + 1),
  };
}

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function scheduleDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function OverviewPage({
  onNavigate,
  teacherId,
}: {
  onNavigate: (nav: NavItem, classKey?: string) => void;
  teacherId?: string;
}) {
  const { sessions, loading, error, retry } = useTeacherSchedule(teacherId);
  const todaySessions = sessions.filter(
    (session) => session.date === localDateKey(new Date()),
  );

  return (
    <div className="td-page">
      <div className="td-stats-grid">
        <StatCard
          label="Môn đang dạy"
          value="4"
          sub="học kỳ này"
          color="#16a34a"
          icon="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
        <StatCard
          label="Tổng sinh viên"
          value="142"
          sub="tất cả lớp học"
          color="#3b4fd8"
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <StatCard
          label="Cảnh báo sinh viên"
          value="3"
          sub="cần xử lý"
          color="#ef4444"
          icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
        <StatCard
          label="Điểm TB lớp"
          value="7.6"
          sub="/ 10 — IT3040 A"
          color="#f59e0b"
          icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </div>

      {/* Today's schedule */}
      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">
            Lịch dạy hôm nay{" "}
            <span
              style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 400 }}
            >
              — {TODAY_DAY_NAME}
            </span>
          </h3>
          <button
            className="td-action-btn"
            onClick={() => onNavigate("schedule")}
          >
            Xem đầy đủ
          </button>
        </div>
        {loading ? (
          <p
            role="status"
            style={{
              fontSize: "0.83rem",
              color: "#64748b",
              padding: "12px 0 4px",
            }}
          >
            Đang tải lịch giảng dạy...
          </p>
        ) : error ? (
          <p
            role="alert"
            style={{
              fontSize: "0.83rem",
              color: "#b91c1c",
              padding: "12px 0 4px",
            }}
          >
            {error}{" "}
            <button className="td-action-btn" onClick={retry}>
              Thử lại
            </button>
          </p>
        ) : todaySessions.length === 0 ? (
          <p
            style={{
              fontSize: "0.83rem",
              color: "#94a3b8",
              padding: "12px 0 4px",
            }}
          >
            Hôm nay không có lịch giảng dạy.
          </p>
        ) : (
          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              padding: "4px 0 8px",
            }}
          >
            {todaySessions.map((s) => {
              const color = COURSE_COLORS[s.courseCode] ?? {
                bg: "#f1f5f9",
                text: "#334155",
                border: "#cbd5e1",
              };
              return (
                <div
                  key={s.id}
                  style={{
                    background: color.bg,
                    borderLeft: `3px solid ${color.border}`,
                    borderRadius: 8,
                    padding: "10px 14px",
                    minWidth: 180,
                  }}
                >
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      color: color.text,
                      margin: "0 0 3px",
                    }}
                  >
                    {s.courseName}
                  </p>
                  <p
                    style={{
                      fontSize: "0.72rem",
                      color: "#64748b",
                      margin: "0 0 2px",
                    }}
                  >
                    {s.startTime}–{s.endTime} · {s.room}
                    {s.shift ? ` · Ca ${s.shift.toLocaleLowerCase("vi-VN")}` : ""}
                  </p>
                  <p
                    style={{ fontSize: "0.72rem", color: "#64748b", margin: 0 }}
                  >
                    {s.class} ·{" "}
                    {s.type === "LT"
                      ? "Lý thuyết"
                      : s.type === "TH"
                        ? "Thực hành"
                        : "Bài tập"}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="td-two-col">
        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">Lớp học đang quản lý</h3>
            <span className="td-badge">HK1 2024–2025</span>
          </div>
          <div className="td-table-wrap">
            <table className="td-table">
              <thead>
                <tr>
                  <th>Môn học</th>
                  <th>Lớp</th>
                  <th>SV</th>
                  <th>Phòng</th>
                  <th>Giữa kỳ</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {COURSES.map((c, i) => (
                  <tr
                    key={i}
                    style={{ cursor: "pointer" }}
                    onClick={() =>
                      onNavigate("classes", c.class + "IT" + c.code)
                    }
                    className="td-row-hover"
                  >
                    <td>
                      <span className="td-course-name">{c.name}</span>
                      <span className="td-code-inline">
                        {c.code} · {c.credits}TC
                      </span>
                    </td>
                    <td>
                      <span className="td-code">{c.class}</span>
                    </td>
                    <td>{c.students}</td>
                    <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                      {c.room}
                    </td>
                    <td>
                      {c.midtermDone ? (
                        <span className="td-pill good">Đã chấm</span>
                      ) : (
                        <span className="td-pill warn">Chưa có</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`td-pill ${c.status === "ongoing" ? "active" : "done"}`}
                      >
                        {c.status === "ongoing" ? "Đang học" : "Kết thúc"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="td-col-right">
          <div
            className="td-card"
            style={{ cursor: "pointer" }}
            onClick={() => onNavigate("warnings")}
          >
            <div className="td-card-header">
              <h3 className="td-card-title">Cảnh báo sinh viên nổi bật</h3>
              <span className="td-badge td-badge-red">3</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {WARNINGS_DATA.map((w, i) => (
                <div key={i} className={`td-warn-row ${w.severity}`}>
                  <div className="td-warn-dot" />
                  <div>
                    <p className="td-warn-name">
                      {w.name}{" "}
                      <span style={{ fontWeight: 400, color: "#94a3b8" }}>
                        · {w.id}
                      </span>
                    </p>
                    <p className="td-warn-detail">{w.detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <p
              style={{
                fontSize: "0.75rem",
                color: "#6366f1",
                margin: "10px 0 0",
                textAlign: "right",
              }}
            >
              Xem tất cả →
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatDate(d: Date) {
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

function SchedulePage({ teacherId }: { teacherId?: string }) {
  const { sessions, loading, error, retry } = useTeacherSchedule(teacherId);
  const [weekOffset, setWeekOffset] = useState(0);
  const semesters = Array.from(
    new Set(sessions.map((session) => session.semester).filter(Boolean)),
  );
  const [semester, setSemester] = useState("");
  const activeSemester = semesters.includes(semester)
    ? semester
    : (semesters[0] ?? "");
  const today = new Date();
  const weekStart = addDays(
    today,
    -((today.getDay() + 6) % 7) + weekOffset * 7,
  );
  const weekEnd = addDays(weekStart, 6);
  const dayNames = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"];
  const displayData = dayNames.map((day, idx) => {
    const date = addDays(weekStart, idx);
    const key = localDateKey(date);
    const daySessions = sessions.filter(
      (session) => session.semester === activeSemester && session.date === key,
    );
    const isToday = key === localDateKey(today);
    return { day, date, sessions: daySessions, isToday };
  });

  const typeColor: Record<string, string> = {
    LT: "#4f46e5",
    TH: "#10b981",
    BT: "#f59e0b",
  };
  const typeLabel: Record<string, string> = {
    LT: "Lý thuyết",
    TH: "Thực hành",
    BT: "Bài tập",
  };

  return (
    <div className="td-page">
      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Lịch giảng dạy</h3>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <select
              className="td-select-sm"
              value={activeSemester}
              disabled={!semesters.length}
              onChange={(e) => {
                setSemester(e.target.value);
                setWeekOffset(0);
              }}
            >
              {semesters.length ? (
                semesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))
              ) : (
                <option value="">Chưa có học kỳ</option>
              )}
            </select>
            <>
              <button
                className="td-week-btn"
                onClick={() => setWeekOffset((o) => o - 1)}
              >
                ‹
              </button>
              <span
                className="td-badge"
                style={{
                  whiteSpace: "nowrap",
                  minWidth: 140,
                  textAlign: "center",
                }}
              >
                Tuần{" "}
                {weekOffset === 0
                  ? "hiện tại"
                  : weekOffset > 0
                    ? `+${weekOffset}`
                    : weekOffset}{" "}
                · {formatDate(weekStart)}–{formatDate(weekEnd)}
              </span>
              <button
                className="td-week-btn"
                onClick={() => setWeekOffset((o) => o + 1)}
              >
                ›
              </button>
              {weekOffset !== 0 && (
                <button
                  className="td-action-btn"
                  onClick={() => setWeekOffset(0)}
                >
                  Hôm nay
                </button>
              )}
            </>
          </div>
        </div>

        {loading && (
          <div
            role="status"
            style={{
              padding: "18px 20px",
              textAlign: "center",
              color: "#64748b",
              fontSize: "0.83rem",
            }}
          >
            Đang tải lịch giảng dạy...
          </div>
        )}
        {error && (
          <div
            role="alert"
            style={{
              padding: "18px 20px",
              textAlign: "center",
              color: "#b91c1c",
              fontSize: "0.83rem",
            }}
          >
            {error}{" "}
            <button className="td-action-btn" onClick={retry}>
              Thử lại
            </button>
          </div>
        )}
        {!loading && !error && sessions.length === 0 && (
          <div
            style={{
              padding: "18px 20px",
              textAlign: "center",
              color: "#94a3b8",
              fontSize: "0.83rem",
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            Chưa có lịch giảng dạy được phân công.
          </div>
        )}

        <div className="td-schedule-grid">
          {displayData.map(({ day, date, sessions, isToday }) => (
            <div
              key={day}
              className={`td-schedule-col${isToday ? " td-today" : ""}`}
            >
              <div className="td-sched-day-header">
                <span className="td-sched-day">{day}</span>
                <span className="td-sched-date">{formatDate(date)}</span>
                {isToday && (
                  <span className="td-sched-today-badge">Hôm nay</span>
                )}
              </div>
              <div className="td-sched-sessions">
                {sessions.length === 0 ? (
                  !loading && !error ? (
                    <div className="td-sched-no-class">Không có lịch</div>
                  ) : null
                ) : (
                  sessions.map((s) => {
                    const color = typeColor[s.type] ?? "#4f46e5";
                    return (
                      <div
                        key={s.id}
                        className="td-sched-session"
                        style={{
                          background: color + "11",
                          borderLeftColor: color,
                        }}
                      >
                        <p className="td-sched-session-time">
                          {s.startTime}–{s.endTime}
                        </p>
                        <p className="td-sched-session-name">{s.courseName}</p>
                        <div className="td-sched-session-meta">
                          <span className="td-sched-session-room">
                            📍 {s.room}
                          </span>
                          <span
                            className="td-sched-session-type"
                            style={{ background: color + "22", color }}
                          >
                            {typeLabel[s.type]}
                          </span>
                          {s.shift && (
                            <span
                              className="td-sched-session-type"
                              style={{ background: "#f1f5f9", color: "#475569" }}
                            >
                              Ca {s.shift.toLocaleLowerCase("vi-VN")}
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: "0.65rem",
                            color: "#94a3b8",
                            marginTop: 3,
                          }}
                        >
                          {s.class}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type AttStatus = "present" | "late" | "absent" | null;
type AttSession = { id: number; date: string; label: string; locked: boolean };
// Per-class attendance: sessions list + per-student status array + lock state
type AttState = {
  sessions: Record<string, AttSession[]>;
  records: Record<string, Record<string, AttStatus[]>>; // cKey -> studentId -> status[]
  locked: Record<string, boolean>;
};

type ClassGradeState = {
  students: Record<string, RegisteredStudent[]>;
  locked: Record<string, boolean>;
  formula: Record<string, { gkPct: number; ckPct: number }>;
};

// present=1, late=0.5, absent/null=0; % over total sessions
function attPct(statuses: AttStatus[]) {
  if (!statuses.length) return 0;
  const score = statuses.reduce(
    (a, s) => a + (s === "present" ? 1 : s === "late" ? 0.5 : 0),
    0,
  );
  return Math.round((score / statuses.length) * 100);
}

function cycleStatus(s: AttStatus): AttStatus {
  if (s === null) return "present";
  if (s === "present") return "late";
  if (s === "late") return "absent";
  return null;
}

function formatAttendanceDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length < 2) return digits;
  if (digits.length === 2) return `${digits}/`;
  if (digits.length < 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length === 4) return `${digits.slice(0, 2)}/${digits.slice(2)}/`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function attendanceDateToIso(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  return `${yearText}-${monthText}-${dayText}`;
}

function ClassesPage({
  initialTarget,
  teacherId,
}: {
  initialTarget?: string;
  teacherId?: string;
}) {
  const [expandedClass, setExpandedClass] = useState<string | null>(
    initialTarget ?? null,
  );
  const [classTab, setClassTab] = useState<
    Record<string, "grades" | "attendance">
  >({});
  const [state, setState] = useState<ClassGradeState>({
    students: {},
    locked: {
      CNTT2022AITIT3040: true,
      CNTT2022BITIT3040: true,
      CNTT2021AITIT4080: true,
      CNTT2021BITIT4092: true,
    },
    formula: {},
  });
  const [assignedCourses, setAssignedCourses] = useState<AssignedSection[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState("");
  const [coursesReload, setCoursesReload] = useState(0);
  const [savingGrades, setSavingGrades] = useState<Record<string, boolean>>({});
  const [gradeSaveErrors, setGradeSaveErrors] = useState<
    Record<string, string>
  >({});
  const [exportMenuFor, setExportMenuFor] = useState<string | null>(null);
  const [exportErrors, setExportErrors] = useState<Record<string, string>>({});
  const [rosters, setRosters] = useState<Record<number, RegisteredStudent[]>>(
    {},
  );
  const [rosterLoaded, setRosterLoaded] = useState<Record<number, boolean>>({});
  const [rosterLoading, setRosterLoading] = useState<Record<number, boolean>>(
    {},
  );
  const [rosterErrors, setRosterErrors] = useState<Record<number, string>>({});
  const [attendanceLoaded, setAttendanceLoaded] = useState<
    Record<number, boolean>
  >({});
  const [attendanceLoading, setAttendanceLoading] = useState<
    Record<number, boolean>
  >({});
  const [attendanceErrors, setAttendanceErrors] = useState<
    Record<string, string>
  >({});
  const [attendanceSaving, setAttendanceSaving] = useState<
    Record<string, boolean>
  >({});
  const [att, setAtt] = useState<AttState>({
    sessions: {},
    records: {},
    locked: {},
  });
  const [addSessionForm, setAddSessionForm] = useState<Record<string, string>>(
    {},
  );
  const [saved, setSaved] = useState<string | null>(null);
  const [attSaved, setAttSaved] = useState<string | null>(null);
  const [search, setSearch] = useState<Record<string, string>>({});
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    student: RegisteredStudent;
    course: AssignedSection;
    tab: "grades" | "attendance";
  } | null>(null);
  const [detail, setDetail] = useState<{
    student: RegisteredStudent;
    course: AssignedSection;
  } | null>(null);
  const [warningHistory, setWarningHistory] = useState<
    StudentWarningHistoryItem[]
  >([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [reminderToast, setReminderToast] = useState("");

  useEffect(() => {
    let cancelled = false;
    setAssignedCourses([]);
    setCoursesError("");
    setCoursesLoading(true);
    setState((prev) => ({ ...prev, students: {} }));
    setRosters({});
    setRosterLoaded({});
    setRosterErrors({});
    setAttendanceLoaded({});
    setAttendanceLoading({});
    setAttendanceErrors({});
    setAttendanceSaving({});
    setAtt({ sessions: {}, records: {}, locked: {} });

    if (!teacherId) {
      setCoursesError("Không xác định được mã giảng viên để tải lớp học phần.");
      setCoursesLoading(false);
      return;
    }

    const loadAssignedCourses = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/phancong?MaGV=${encodeURIComponent(teacherId)}`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(
            data?.message ||
              `Không thể tải phân công (HTTP ${response.status}).`,
          );
        }

        const courses = data
          .map((row: Record<string, unknown>): AssignedSection | null => {
            const maLhp = Number(row.MaLHP);
            const code = String(row.MaMon ?? "").trim();
            if (!Number.isInteger(maLhp) || maLhp <= 0 || !code) return null;
            return {
              maLhp,
              code,
              name: String(row.TenMonHoc ?? code).trim(),
              class: `LHP ${maLhp}`,
              semester: String(row.TenHocKy ?? row.MaHocKy ?? "").trim(),
              credits: Number(row.SoTinChi ?? 0),
              students: 0,
              status:
                String(row.TrangThai ?? "").trim() === "Đã kết thúc"
                  ? "completed"
                  : "ongoing",
              room: String(row.PhongHoc ?? "").trim(),
            };
          })
          .filter(
            (course: AssignedSection | null): course is AssignedSection =>
              course !== null,
          );

        if (!cancelled) setAssignedCourses(courses);
      } catch (error) {
        if (!cancelled) {
          console.error("Lỗi tải lớp học phần được phân công:", error);
          setCoursesError(
            error instanceof Error
              ? error.message
              : "Không thể tải lớp học phần được phân công.",
          );
        }
      } finally {
        if (!cancelled) setCoursesLoading(false);
      }
    };

    void loadAssignedCourses();
    return () => {
      cancelled = true;
    };
  }, [teacherId, coursesReload]);

  const loadRegisteredStudents = async (course: AssignedSection) => {
    if (!teacherId || rosterLoaded[course.maLhp] || rosterLoading[course.maLhp])
      return;
    setRosterLoading((prev) => ({ ...prev, [course.maLhp]: true }));
    setRosterErrors((prev) => ({ ...prev, [course.maLhp]: "" }));
    try {
      const response = await fetch(
        `${API_BASE}/api/lophocphan/${course.maLhp}/sinhvien?MaGV=${encodeURIComponent(teacherId)}`,
        { cache: "no-store" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(data)) {
        throw new Error(
          data?.message ||
            `Không thể tải danh sách sinh viên (HTTP ${response.status}).`,
        );
      }

      const students: RegisteredStudent[] = data
        .map((row: Record<string, unknown>) => ({
          id: String(row.MSSV ?? "").trim(),
          name: String(row.HoTen ?? "").trim(),
          email: String(row.Email ?? "").trim(),
          dateOfBirth: String(row.NgaySinh ?? "").trim(),
          year: row.NamHoc == null ? null : Number(row.NamHoc),
          studentStatus: String(row.TrangThaiSinhVien ?? "").trim(),
          className: String(row.TenLop ?? "").trim(),
          warningLevel: Number(row.MucDoCanhBao ?? 0),
          registrationId: Number(row.MaDK),
          midterm: row.DiemGiuaKy == null ? null : Number(row.DiemGiuaKy),
          attendance:
            row.DiemChuyenCan == null ? null : Number(row.DiemChuyenCan) * 10,
          gpa: 0,
          final: row.DiemCuoiKy == null ? null : Number(row.DiemCuoiKy),
        }))
        .filter(
          (student) =>
            student.id &&
            student.name &&
            Number.isInteger(student.registrationId),
        );
      setRosters((prev) => ({ ...prev, [course.maLhp]: students }));
      setState((prev) => ({
        ...prev,
        students: { ...prev.students, [course.class]: students },
      }));
      setRosterLoaded((prev) => ({ ...prev, [course.maLhp]: true }));
    } catch (error) {
      console.error(`Lỗi tải sinh viên lớp học phần ${course.maLhp}:`, error);
      setRosterErrors((prev) => ({
        ...prev,
        [course.maLhp]:
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách sinh viên.",
      }));
    } finally {
      setRosterLoading((prev) => ({ ...prev, [course.maLhp]: false }));
    }
  };

  const loadAttendance = async (course: AssignedSection, cKey: string) => {
    if (
      !teacherId ||
      attendanceLoaded[course.maLhp] ||
      attendanceLoading[course.maLhp]
    )
      return;
    setAttendanceLoading((prev) => ({ ...prev, [course.maLhp]: true }));
    setAttendanceErrors((prev) => ({ ...prev, [cKey]: "" }));
    try {
      const response = await fetch(
        `${API_BASE}/api/lophocphan/${course.maLhp}/diemdanh?MaGV=${encodeURIComponent(teacherId)}`,
        { cache: "no-store" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(data?.sessions)) {
        throw new Error(
          data?.message || `Không thể tải điểm danh (HTTP ${response.status}).`,
        );
      }

      const sessions: AttSession[] = data.sessions.map(
        (row: Record<string, unknown>, index: number) => ({
          id: Number(row.MaBuoi),
          date: String(row.NgayHoc ?? ""),
          label: `B${index + 1}`,
          locked: String(row.TrangThai ?? "") === "Đã khóa",
        }),
      );
      if (
        sessions.some(
          (session) =>
            !Number.isInteger(session.id) || session.id <= 0 || !session.date,
        )
      ) {
        throw new Error("Dữ liệu buổi điểm danh từ máy chủ không hợp lệ.");
      }

      const records: Record<string, AttStatus[]> = {};
      for (const student of state.students[course.class] ?? []) {
        records[student.id] = sessions.map(() => null);
      }
      data.sessions.forEach(
        (
          session: {
            students?: Array<{ MSSV?: unknown; TrangThai?: unknown }>;
          },
          index: number,
        ) => {
          for (const student of session.students ?? []) {
            const studentId = String(student.MSSV ?? "").trim();
            if (!studentId) continue;
            records[studentId] ??= sessions.map(() => null);
            records[studentId][index] =
              student.TrangThai === "P"
                ? "present"
                : student.TrangThai === "T"
                  ? "late"
                  : student.TrangThai === "V"
                    ? "absent"
                    : null;
          }
        },
      );

      const allLocked =
        sessions.length > 0 && sessions.every((session) => session.locked);
      setAtt((prev) => ({
        ...prev,
        sessions: { ...prev.sessions, [cKey]: sessions },
        records: { ...prev.records, [cKey]: records },
        locked: { ...prev.locked, [cKey]: allLocked },
      }));
      if (sessions.length > 0) {
        setState((prev) => ({
          ...prev,
          students: {
            ...prev.students,
            [course.class]: (prev.students[course.class] ?? []).map(
              (student) => ({
                ...student,
                attendance: attPct(records[student.id] ?? []),
              }),
            ),
          },
        }));
      }
      setAttendanceLoaded((prev) => ({ ...prev, [course.maLhp]: true }));
    } catch (error) {
      console.error(`Lỗi tải điểm danh lớp học phần ${course.maLhp}:`, error);
      setAttendanceErrors((prev) => ({
        ...prev,
        [cKey]:
          error instanceof Error
            ? error.message
            : "Không thể tải dữ liệu điểm danh.",
      }));
    } finally {
      setAttendanceLoading((prev) => ({ ...prev, [course.maLhp]: false }));
    }
  };

  const cycleAttStatus = async (
    cKey: string,
    studentId: string,
    sessionIdx: number,
  ) => {
    const course = assignedCourses.find(
      (item) => getKey(item.class, item.code) === cKey,
    );
    const session = att.sessions[cKey]?.[sessionIdx];
    if (
      !course ||
      !session ||
      session.locked ||
      attendanceSaving[cKey] ||
      !teacherId
    )
      return;

    const currentRow =
      att.records[cKey]?.[studentId] ??
      (att.sessions[cKey] ?? []).map(() => null);
    const next = cycleStatus(currentRow[sessionIdx] ?? null);
    const apiStatus =
      next === "present"
        ? "P"
        : next === "late"
          ? "T"
          : next === "absent"
            ? "V"
            : null;
    setAttendanceSaving((prev) => ({ ...prev, [cKey]: true }));
    setAttendanceErrors((prev) => ({ ...prev, [cKey]: "" }));
    try {
      const response = await fetch(
        `${API_BASE}/api/diemdanh-buoi/${session.id}/sinhvien/${encodeURIComponent(studentId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ MaGV: teacherId, TrangThai: apiStatus }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(
          data?.message || `Không thể lưu điểm danh (HTTP ${response.status}).`,
        );
      }

      const newRow = [...currentRow];
      newRow[sessionIdx] = next;
      setAtt((prev) => ({
        ...prev,
        records: {
          ...prev.records,
          [cKey]: { ...prev.records[cKey], [studentId]: newRow },
        },
      }));
      setState((prev) => ({
        ...prev,
        students: {
          ...prev.students,
          [course.class]: (prev.students[course.class] ?? []).map((student) =>
            student.id === studentId
              ? { ...student, attendance: attPct(newRow) }
              : student,
          ),
        },
      }));
    } catch (error) {
      console.error(`Lỗi lưu điểm danh sinh viên ${studentId}:`, error);
      setAttendanceErrors((prev) => ({
        ...prev,
        [cKey]:
          error instanceof Error
            ? error.message
            : "Không thể lưu trạng thái điểm danh.",
      }));
    } finally {
      setAttendanceSaving((prev) => ({ ...prev, [cKey]: false }));
    }
  };

  const addSession = async (cKey: string) => {
    const dateVal = attendanceDateToIso((addSessionForm[cKey] ?? "").trim());
    const course = assignedCourses.find(
      (item) => getKey(item.class, item.code) === cKey,
    );
    if (!dateVal) {
      setAttendanceErrors((prev) => ({
        ...prev,
        [cKey]: "Nhập ngày hợp lệ theo định dạng DD/MM/YYYY.",
      }));
      return;
    }
    if (
      !course ||
      !teacherId ||
      !attendanceLoaded[course.maLhp] ||
      attendanceSaving[cKey]
    )
      return;
    setAttendanceSaving((prev) => ({ ...prev, [cKey]: true }));
    setAttendanceErrors((prev) => ({ ...prev, [cKey]: "" }));
    try {
      const response = await fetch(
        `${API_BASE}/api/lophocphan/${course.maLhp}/diemdanh`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ MaGV: teacherId, NgayHoc: dateVal }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data.session) {
        throw new Error(
          data?.message ||
            `Không thể tạo buổi điểm danh (HTTP ${response.status}).`,
        );
      }

      const existing = att.sessions[cKey] ?? [];
      const newSession: AttSession = {
        id: Number(data.session.MaBuoi),
        date: String(data.session.NgayHoc ?? dateVal),
        label: `B${existing.length + 1}`,
        locked: false,
      };
      const rows = { ...att.records[cKey] };
      for (const student of state.students[course.class] ?? []) {
        rows[student.id] = [
          ...(rows[student.id] ?? existing.map(() => null)),
          null,
        ];
      }
      setAtt((prev) => ({
        ...prev,
        sessions: {
          ...prev.sessions,
          [cKey]: [...(prev.sessions[cKey] ?? []), newSession],
        },
        records: { ...prev.records, [cKey]: rows },
        locked: { ...prev.locked, [cKey]: false },
      }));
      setState((prev) => ({
        ...prev,
        students: {
          ...prev.students,
          [course.class]: (prev.students[course.class] ?? []).map(
            (student) => ({
              ...student,
              attendance: attPct([
                ...((att.records[cKey] ?? {})[student.id] ??
                  existing.map(() => null)),
                null,
              ]),
            }),
          ),
        },
      }));
      setAddSessionForm((prev) => ({ ...prev, [cKey]: "" }));
      setAttendanceLoaded((prev) => ({ ...prev, [course.maLhp]: true }));
    } catch (error) {
      console.error(
        `Lỗi tạo buổi điểm danh lớp học phần ${course.maLhp}:`,
        error,
      );
      setAttendanceErrors((prev) => ({
        ...prev,
        [cKey]:
          error instanceof Error
            ? error.message
            : "Không thể tạo buổi điểm danh.",
      }));
    } finally {
      setAttendanceSaving((prev) => ({ ...prev, [cKey]: false }));
    }
  };

  const setAttendanceLock = async (
    course: AssignedSection,
    cKey: string,
    locked: boolean,
  ) => {
    if (!teacherId || attendanceSaving[cKey]) return;
    setAttendanceSaving((prev) => ({ ...prev, [cKey]: true }));
    setAttendanceErrors((prev) => ({ ...prev, [cKey]: "" }));
    try {
      const response = await fetch(
        `${API_BASE}/api/lophocphan/${course.maLhp}/diemdanh/trangthai`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ MaGV: teacherId, Khoa: locked }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(
          data?.message ||
            `Không thể cập nhật khóa điểm danh (HTTP ${response.status}).`,
        );
      }
      setAtt((prev) => ({
        ...prev,
        sessions: {
          ...prev.sessions,
          [cKey]: (prev.sessions[cKey] ?? []).map((session) => ({
            ...session,
            locked,
          })),
        },
        locked: {
          ...prev.locked,
          [cKey]: locked && (prev.sessions[cKey]?.length ?? 0) > 0,
        },
      }));
      setAttSaved(cKey);
      setTimeout(
        () => setAttSaved((current) => (current === cKey ? null : current)),
        2200,
      );
    } catch (error) {
      console.error(`Lỗi khóa điểm danh lớp học phần ${course.maLhp}:`, error);
      setAttendanceErrors((prev) => ({
        ...prev,
        [cKey]:
          error instanceof Error
            ? error.message
            : "Không thể cập nhật trạng thái khóa điểm danh.",
      }));
    } finally {
      setAttendanceSaving((prev) => ({ ...prev, [cKey]: false }));
    }
  };

  const getKey = (cls: string, code: string) => cls + "IT" + code;
  const isLocked = (k: string) => state.locked[k] !== false;

  const updateFinal = (cls: string, id: string, val: string) => {
    const num = parseFloat(val);
    setState((prev) => ({
      ...prev,
      students: {
        ...prev.students,
        [cls]: (prev.students[cls] ?? []).map((s) =>
          s.id === id
            ? {
                ...s,
                final: isNaN(num) ? null : Math.min(10, Math.max(0, num)),
              }
            : s,
        ),
      },
    }));
    setSaved(null);
  };

  const updateMidterm = (cls: string, id: string, val: string) => {
    const num = parseFloat(val);
    setState((prev) => ({
      ...prev,
      students: {
        ...prev.students,
        [cls]: (prev.students[cls] ?? []).map((s) =>
          s.id === id
            ? {
                ...s,
                midterm: isNaN(num) ? null : Math.min(10, Math.max(0, num)),
              }
            : s,
        ),
      },
    }));
    setSaved(null);
  };

  const handleSave = async (course: AssignedSection, cKey: string) => {
    if (!teacherId || savingGrades[cKey]) return;
    const currentStudents = state.students[course.class] ?? [];
    setSavingGrades((prev) => ({ ...prev, [cKey]: true }));
    setGradeSaveErrors((prev) => ({ ...prev, [cKey]: "" }));
    try {
      const response = await fetch(
        `${API_BASE}/api/lophocphan/${course.maLhp}/diem`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            MaGV: teacherId,
            gkPct: state.formula[cKey]?.gkPct ?? 30,
            ckPct: state.formula[cKey]?.ckPct ?? 70,
            grades: currentStudents.map((student) => ({
              MaDK: student.registrationId,
              DiemGiuaKy: student.midterm,
              DiemCuoiKy: student.final,
            })),
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !Array.isArray(data.grades)) {
        throw new Error(
          data?.message || `Không thể lưu bảng điểm (HTTP ${response.status}).`,
        );
      }

      const savedById = new Map<
        number,
        { midterm: number | null; final: number | null }
      >(
        data.grades.map((grade: Record<string, unknown>) => [
          Number(grade.MaDK),
          {
            midterm: grade.DiemGiuaKy == null ? null : Number(grade.DiemGiuaKy),
            final: grade.DiemCuoiKy == null ? null : Number(grade.DiemCuoiKy),
          },
        ]),
      );
      setState((prev) => ({
        ...prev,
        locked: { ...prev.locked, [cKey]: true },
        students: {
          ...prev.students,
          [course.class]: (prev.students[course.class] ?? []).map((student) => {
            const savedGrade = savedById.get(student.registrationId);
            return savedGrade ? { ...student, ...savedGrade } : student;
          }),
        },
      }));
      setSaved(cKey);
      setTimeout(
        () => setSaved((current) => (current === cKey ? null : current)),
        2500,
      );
    } catch (error) {
      console.error(`Lỗi lưu bảng điểm lớp học phần ${course.maLhp}:`, error);
      setGradeSaveErrors((prev) => ({
        ...prev,
        [cKey]:
          error instanceof Error ? error.message : "Không thể lưu bảng điểm.",
      }));
    } finally {
      setSavingGrades((prev) => ({ ...prev, [cKey]: false }));
    }
  };

  const toggleLock = (k: string) => {
    setState((prev) => ({
      ...prev,
      locked: { ...prev.locked, [k]: !prev.locked[k] },
    }));
  };

  const sendStudentReminder = async (
    student: RegisteredStudent,
    course: AssignedSection,
    tab: "grades" | "attendance",
  ) => {
    const subject = tab === "grades" ? "điểm" : "điểm danh";
    setCtxMenu(null);
    if (!teacherId) {
      setReminderToast("Không xác định được mã giảng viên để gửi nhắc nhở.");
      return;
    }
    try {
      const response = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/nhacnho`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            MSSV: student.id,
            MaLHP: course.maLhp,
            LoaiNhacNho: tab === "grades" ? "Diem" : "DiemDanh",
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Không thể gửi nhắc nhở sinh viên.");
      }
      setReminderToast(`Đã gửi nhắc nhở ${subject} cho ${student.name}.`);
    } catch (error) {
      console.error("Lỗi gửi nhắc nhở sinh viên:", error);
      setReminderToast(
        error instanceof Error
          ? error.message
          : "Không thể gửi nhắc nhở sinh viên.",
      );
    }
    window.setTimeout(() => setReminderToast(""), 4000);
  };

  const openStudentDetails = async (
    student: RegisteredStudent,
    course: AssignedSection,
  ) => {
    setCtxMenu(null);
    setDetail({ student, course });
    setWarningHistory([]);
    setDetailError("");
    setDetailLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/sinhvien/${encodeURIComponent(student.id)}/canhbao`,
        { cache: "no-store" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(data)) {
        throw new Error(
          data?.message ||
            `Không thể tải lịch sử cảnh báo (HTTP ${response.status}).`,
        );
      }
      setWarningHistory(data as StudentWarningHistoryItem[]);
    } catch (error) {
      console.error("Lỗi tải chi tiết sinh viên:", error);
      setDetailError(
        error instanceof Error
          ? error.message
          : "Không thể tải lịch sử cảnh báo.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExport = async (
    course: AssignedSection,
    cKey: string,
    format: "excel" | "pdf",
  ) => {
    const gkPct = state.formula[cKey]?.gkPct ?? 30;
    const ckPct = state.formula[cKey]?.ckPct ?? 70;
    const students = state.students[course.class] ?? [];
    const rows = students.map((student) => {
      const total =
        student.midterm !== null && student.final !== null
          ? Math.round(
              ((student.midterm * gkPct) / 100 +
                (student.final * ckPct) / 100) *
                10,
            ) / 10
          : null;
      const letter =
        total === null
          ? "—"
          : total >= 9
            ? "A+"
            : total >= 8.5
              ? "A"
              : total >= 8
                ? "B+"
                : total >= 7
                  ? "B"
                  : total >= 6
                    ? "C+"
                    : total >= 5
                      ? "C"
                      : "F";
      return [
        student.id,
        student.name,
        student.attendance === null ? "—" : `${student.attendance}%`,
        student.midterm ?? "—",
        student.final ?? "—",
        total ?? "—",
        letter,
      ];
    });
    const headers = [
      "MSSV",
      "Họ và tên",
      "Điểm danh",
      `Điểm GK (${gkPct}%)`,
      `Điểm CK (${ckPct}%)`,
      "Điểm tổng",
      "Điểm chữ",
    ];
    const safeName = `${course.code}-LHP-${course.maLhp}-bang-diem`.replace(
      /[<>:"/\\|?*\u0000-\u001f]/g,
      "-",
    );
    setExportErrors((prev) => ({ ...prev, [cKey]: "" }));
    setExportMenuFor(null);

    try {
      if (format === "excel") {
        const exportRows: (string | number)[][] = [
          ["BẢNG ĐIỂM LỚP HỌC PHẦN"],
          ["Môn học", course.name],
          ["Mã môn", course.code],
          ["Lớp học phần", `LHP ${course.maLhp}`],
          ["Học kỳ", course.semester || ""],
          [],
          headers,
          ...rows,
        ];
        const xmlEscape = (value: string) =>
          value.replace(
            /[&<>"']/g,
            (char) =>
              ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&apos;",
              })[char]!,
          );
        const columnName = (index: number) => String.fromCharCode(65 + index);
        const sheetData = exportRows
          .map((row, rowIndex) => {
            const cells = row
              .map((value, columnIndex) => {
                if (typeof value === "number" && Number.isFinite(value)) {
                  return `<c r="${columnName(columnIndex)}${rowIndex + 1}"><v>${value}</v></c>`;
                }
                if (value === "") return "";
                return `<c r="${columnName(columnIndex)}${rowIndex + 1}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is></c>`;
              })
              .join("");
            return `<row r="${rowIndex + 1}">${cells}</row>`;
          })
          .join("");
        const files = {
          "[Content_Types].xml": strToU8(
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
          ),
          "_rels/.rels": strToU8(
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
          ),
          "xl/workbook.xml": strToU8(
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Bảng điểm" sheetId="1" r:id="rId1"/></sheets></workbook>',
          ),
          "xl/_rels/workbook.xml.rels": strToU8(
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
          ),
          "xl/worksheets/sheet1.xml": strToU8(
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="7" topLeftCell="A8" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="16" customWidth="1"/><col min="2" max="2" width="28" customWidth="1"/><col min="3" max="5" width="18" customWidth="1"/><col min="6" max="7" width="14" customWidth="1"/></cols><sheetData>${sheetData}</sheetData><autoFilter ref="A7:G${Math.max(7, exportRows.length)}"/></worksheet>`,
          ),
        };
        const blob = new Blob([zipSync(files)], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${safeName}.xlsx`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }

      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        throw new Error(
          "Trình duyệt đã chặn cửa sổ xuất PDF. Hãy cho phép cửa sổ bật lên rồi thử lại.",
        );
      }
      const escapeHtml = (value: unknown) =>
        String(value).replace(
          /[&<>"']/g,
          (char) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[char]!,
        );
      const tableRows = rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
        )
        .join("");
      printWindow.document.open();
      printWindow.document.write(`<!doctype html>
        <html lang="vi">
          <head>
            <meta charset="utf-8">
            <title>${escapeHtml(safeName)}</title>
            <style>
              @page { size: A4 landscape; margin: 16mm; }
              body { font-family: Arial, sans-serif; color: #172033; }
              h1 { margin: 0 0 16px; text-align: center; font-size: 20px; }
              .meta { margin: 4px 0; font-size: 12px; }
              table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 11px; }
              th, td { border: 1px solid #94a3b8; padding: 7px 8px; text-align: left; }
              th { background: #e8eef6; }
              tbody tr:nth-child(even) { background: #f8fafc; }
              .count { margin-top: 10px; font-size: 11px; }
              @media screen { body { max-width: 1100px; margin: 30px auto; } }
            </style>
          </head>
          <body>
            <h1>BẢNG ĐIỂM LỚP HỌC PHẦN</h1>
            <p class="meta"><strong>Môn học:</strong> ${escapeHtml(course.name)} (${escapeHtml(course.code)})</p>
            <p class="meta"><strong>Lớp:</strong> LHP ${course.maLhp} &nbsp; <strong>Học kỳ:</strong> ${escapeHtml(course.semester || "—")}</p>
            <table>
              <thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
              <tbody>${tableRows}</tbody>
            </table>
            <p class="count">Tổng số sinh viên: ${students.length}</p>
            <script>window.addEventListener('load', () => window.print());</script>
          </body>
        </html>`);
      printWindow.document.close();
    } catch (error) {
      console.error(`Lỗi xuất bảng điểm lớp học phần ${course.maLhp}:`, error);
      setExportErrors((prev) => ({
        ...prev,
        [cKey]:
          error instanceof Error ? error.message : "Không thể xuất bảng điểm.",
      }));
    }
  };

  return (
    <div className="td-page" onClick={() => setCtxMenu(null)}>
      {reminderToast && (
        <div
        role="status"
        style={{
          position: "fixed",
          right: 28,
          bottom: 28,
          zIndex: 1200,
            borderRadius: 10,
          padding: "10px 18px",
          background: "#0f172a",
          color: "#fff",
          fontSize: "0.83rem",
          boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
        }}
        >
        {reminderToast}
        </div>
      )}
      {ctxMenu && (
        <div
        style={{ position: "fixed", inset: 0, zIndex: 1000 }}
        onClick={() => setCtxMenu(null)}
        onContextMenu={(event) => {
          event.preventDefault();
          setCtxMenu(null);
        }}
        >
        <div
          role="menu"
          aria-label={`Thao tác với sinh viên ${ctxMenu.student.name}`}
        style={{
          position: "fixed",
          top: ctxMenu.y,
          left: ctxMenu.x,
          minWidth: 230,
          padding: "8px 0",
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
        }}
          onClick={(event) => event.stopPropagation()}
        >
          <div
            style={{
              padding: "3px 14px 8px",
              color: "#64748b",
              fontSize: "0.75rem",
              borderBottom: "1px solid #f1f5f9",
              marginBottom: 4,
            }}
          >
            {ctxMenu.student.name} · {ctxMenu.student.id}
          </div>
          <button
            role="menuitem"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              width: "100%",
              padding: "9px 14px",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.84rem",
              color: "#374151",
              textAlign: "left",
            }}
            onClick={() =>
              void sendStudentReminder(
                ctxMenu.student,
                ctxMenu.course,
                ctxMenu.tab,
              )
            }
          >
            {ctxMenu.tab === "grades"
              ? "📊 Gửi nhắc nhở điểm"
              : "📋 Gửi nhắc nhở điểm danh"}
          </button>
          <button
            role="menuitem"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              width: "100%",
              padding: "9px 14px",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.84rem",
              color: "#374151",
              textAlign: "left",
            }}
            onClick={() =>
              void openStudentDetails(ctxMenu.student, ctxMenu.course)
            }
          >
            👤 Xem thông tin chi tiết
          </button>
        </div>
        </div>
      )}

      {detail && (
        <div
        role="presentation"
        onClick={() => setDetail(null)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          background: "rgba(15, 23, 42, 0.48)",
        }}
        >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="class-student-detail-title"
          className="td-card"
          onClick={(event) => event.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: 560,
            maxHeight: "90vh",
            overflowY: "auto",
            boxShadow: "0 20px 60px rgba(15, 23, 42, 0.25)",
          }}
        >
          <div className="td-card-header">
            <h3 className="td-card-title" id="class-student-detail-title">
              Chi tiết sinh viên
            </h3>
            <button
              className="td-action-btn"
              aria-label="Đóng chi tiết"
              onClick={() => setDetail(null)}
            >
              ✕
            </button>
          </div>
          <div style={{ padding: 20 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 13,
                  background: "#4f46e520",
                  color: "#4f46e5",
                  fontWeight: 700,
                  fontSize: "1.1rem",
                }}
              >
                {makeAvatar(detail.student.name)}
              </div>
              <div>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>
                  {detail.student.name}
                </div>
                <div style={{ color: "#64748b", fontSize: "0.82rem" }}>
                  {detail.student.id} ·{" "}
                  {detail.student.className || detail.course.class}
                </div>
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px 20px",
                fontSize: "0.85rem",
              }}
            >
              {[
                ["Email", detail.student.email || "—"],
                ["Ngày sinh", detail.student.dateOfBirth || "—"],
                [
                  "Năm học",
                  detail.student.year ? `Năm ${detail.student.year}` : "—",
                ],
                ["Trạng thái", detail.student.studentStatus || "—"],
                ["Học phần", `${detail.course.code} - ${detail.course.name}`],
                ["Học kỳ", detail.course.semester || "—"],
                ["Điểm giữa kỳ", detail.student.midterm ?? "—"],
                ["Điểm cuối kỳ", detail.student.final ?? "—"],
                [
                  "Tỉ lệ điểm danh",
                  detail.student.attendance === null
                    ? "—"
                    : `${detail.student.attendance}%`,
                ],
                ["Mức cảnh báo", detail.student.warningLevel],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <span
                    style={{
                      display: "block",
                      marginBottom: 2,
                      color: "#94a3b8",
                      fontSize: "0.75rem",
                    }}
                  >
                    {label}
                  </span>
                  <span style={{ fontWeight: 600, color: "#374151" }}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 18 }}>
              <div
                style={{
                  marginBottom: 8,
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  color: "#374151",
                }}
              >
                Lịch sử cảnh báo học vụ
              </div>
              {detailLoading && (
                <div role="status" style={{ color: "#64748b" }}>
                  Đang tải lịch sử cảnh báo...
                </div>
              )}
              {detailError && (
                <div role="alert" style={{ color: "#b91c1c" }}>
                  {detailError}
                </div>
              )}
              {!detailLoading && !detailError && warningHistory.length === 0 && (
                <div style={{ color: "#94a3b8", fontSize: "0.82rem" }}>
                  Chưa có lịch sử cảnh báo.
                </div>
              )}
              <div style={{ display: "grid", gap: 7 }}>
                {warningHistory.map((item) => (
                  <div
                    key={item.MaCanhBao}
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
                        color:
                          Number(item.MucDo) >= 3 ? "#dc2626" : "#b45309",
                        fontSize: "0.76rem",
                        fontWeight: 700,
                      }}
                    >
                      Mức độ {item.MucDo}
                    </span>
                    <div>
                      <div
                        style={{
                          marginBottom: 2,
                          color: "#94a3b8",
                          fontSize: "0.72rem",
                        }}
                      >
                        {item.NgayCanhBao
                          ? new Date(item.NgayCanhBao).toLocaleString("vi-VN")
                          : "—"}
                      </div>
                      <div style={{ color: "#475569", fontSize: "0.78rem" }}>
                        {item.GhiChu || "Không có ghi chú"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              padding: "12px 20px",
              borderTop: "1px solid #f1f5f9",
            }}
          >
            <button
              className="td-btn-outline"
              onClick={() => setDetail(null)}
            >
              Đóng
            </button>
          </div>
        </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Course search bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <input
            className="td-search"
            style={{ maxWidth: 340, fontSize: "0.85rem" }}
            placeholder="🔍 Tìm môn học, mã môn, lớp..."
            value={search["__course__"] ?? ""}
            onChange={(e) =>
              setSearch((prev) => ({ ...prev, __course__: e.target.value }))
            }
          />
          {(search["__course__"] ?? "") && (
            <button
              style={{
                fontSize: "0.75rem",
                color: "#94a3b8",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
              onClick={() => setSearch((prev) => ({ ...prev, __course__: "" }))}
            >
              ✕ Xóa
            </button>
          )}
        </div>
        {coursesLoading && (
          <div
            className="td-card"
            role="status"
            style={{ padding: 20, color: "#64748b" }}
          >
            Đang tải lớp học phần được phân công...
          </div>
        )}
        {coursesError && (
          <div
            className="td-card"
            role="alert"
            style={{ padding: 20, color: "#b91c1c" }}
          >
            {coursesError}
            {teacherId && (
              <button
                className="td-btn-outline"
                style={{
                  marginLeft: 10,
                  fontSize: "0.75rem",
                  padding: "4px 9px",
                }}
                onClick={() => setCoursesReload((value) => value + 1)}
              >
                Thử tải lại
              </button>
            )}
          </div>
        )}
        {!coursesLoading && !coursesError && assignedCourses.length === 0 && (
          <div
            className="td-card"
            style={{ padding: 20, color: "#64748b", textAlign: "center" }}
          >
            Bạn chưa được phân công lớp học phần nào.
          </div>
        )}
        {assignedCourses
          .filter((course) => {
            const q = (search["__course__"] ?? "").toLowerCase();
            return (
              !q ||
              course.name.toLowerCase().includes(q) ||
              course.code.toLowerCase().includes(q) ||
              course.class.toLowerCase().includes(q)
            );
          })
          .map((course, i) => {
            const key = course.class;
            const cKey = getKey(key, course.code);
            const isOpen = expandedClass === cKey;
            const activeTab = classTab[cKey] ?? "grades";
            const locked = isLocked(cKey);
            const gkPct = state.formula[cKey]?.gkPct ?? 30;
            const ckPct = state.formula[cKey]?.ckPct ?? 70;
            const students = (state.students[key] ?? []).filter((s) => {
              const q = (search[cKey] ?? "").toLowerCase();
              return !q || s.name.toLowerCase().includes(q) || s.id.includes(q);
            });
            const attSessions = att.sessions[cKey] ?? [];
            const attLocked = att.locked[cKey] === true;

            return (
              <div
                key={course.maLhp}
                className="td-card"
                style={{ overflow: "visible" }}
              >
                <div
                  className="td-card-header"
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setExpandedClass(isOpen ? null : cKey);
                    if (!isOpen) void loadRegisteredStudents(course);
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 12 }}
                  >
                    <div>
                      <span
                        className="td-course-name"
                        style={{ fontSize: "0.9rem" }}
                      >
                        {course.name}
                      </span>
                      <span
                        className="td-code-inline"
                        style={{ display: "block" }}
                      >
                        {course.code} · {course.class} · {course.credits} TC
                        {course.semester ? ` · ${course.semester}` : ""}
                      </span>
                    </div>
                    <span
                      className={`td-pill ${course.status === "ongoing" ? "active" : "done"}`}
                    >
                      {course.status === "ongoing" ? "Đang học" : "Kết thúc"}
                    </span>
                    {locked && (
                      <span
                        className="td-pill warn"
                        style={{ fontSize: "0.7rem" }}
                      >
                        🔒 Đã khóa
                      </span>
                    )}
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                      {rosterLoaded[course.maLhp]
                        ? `${rosters[course.maLhp]?.length ?? 0} SV`
                        : rosterLoading[course.maLhp]
                          ? "Đang tải SV..."
                          : "Chưa tải SV"}
                      {course.room ? ` · ${course.room}` : ""}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </div>
                </div>

                {isOpen && (
                  <div
                    style={{ borderTop: "1px solid #f1f5f9", paddingBottom: 4 }}
                  >
                    {/* Tab switcher */}
                    <div
                      style={{
                        display: "flex",
                        gap: 0,
                        borderBottom: "1px solid #f1f5f9",
                        paddingLeft: 16,
                      }}
                    >
                      {(["grades", "attendance"] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={(e) => {
                            e.stopPropagation();
                            setClassTab((prev) => ({ ...prev, [cKey]: tab }));
                            if (tab === "attendance")
                              void loadAttendance(course, cKey);
                          }}
                          style={{
                            padding: "9px 18px",
                            fontSize: "0.8rem",
                            fontWeight: activeTab === tab ? 700 : 500,
                            color: activeTab === tab ? "#6366f1" : "#64748b",
                            background: "none",
                            border: "none",
                            borderBottom:
                              activeTab === tab
                                ? "2px solid #6366f1"
                                : "2px solid transparent",
                            cursor: "pointer",
                            transition: "color 0.15s",
                          }}
                        >
                          {tab === "grades" ? "📋 Bảng điểm" : "✅ Điểm danh"}
                        </button>
                      ))}
                    </div>

                    {rosterLoading[course.maLhp] && (
                      <div
                        role="status"
                        style={{
                          padding: "14px 20px",
                          color: "#64748b",
                          fontSize: "0.82rem",
                        }}
                      >
                        Đang tải danh sách sinh viên đã đăng ký...
                      </div>
                    )}
                    {rosterErrors[course.maLhp] && (
                      <div
                        role="alert"
                        style={{
                          padding: "14px 20px",
                          color: "#b91c1c",
                          fontSize: "0.82rem",
                        }}
                      >
                        {rosterErrors[course.maLhp]}
                        <button
                          className="td-btn-outline"
                          style={{
                            marginLeft: 10,
                            fontSize: "0.75rem",
                            padding: "4px 9px",
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            void loadRegisteredStudents(course);
                          }}
                        >
                          Thử lại
                        </button>
                      </div>
                    )}
                    {rosterLoaded[course.maLhp] &&
                      !rosterLoading[course.maLhp] &&
                      !rosterErrors[course.maLhp] &&
                      rosters[course.maLhp]?.length === 0 && (
                        <div
                          style={{
                            padding: "14px 20px",
                            color: "#64748b",
                            fontSize: "0.82rem",
                          }}
                        >
                          Chưa có sinh viên đăng ký lớp học phần này.
                        </div>
                      )}

                    {/* Attendance view */}
                    {activeTab === "attendance" && (
                      <div style={{ padding: "8px 4px 4px" }}>
                        {attendanceLoading[course.maLhp] && (
                          <div
                            role="status"
                            style={{
                              padding: "10px 16px",
                              color: "#64748b",
                              fontSize: "0.82rem",
                            }}
                          >
                            Đang tải dữ liệu điểm danh...
                          </div>
                        )}
                        {attendanceErrors[cKey] && (
                          <div
                            role="alert"
                            style={{
                              padding: "10px 16px",
                              color: "#b91c1c",
                              fontSize: "0.82rem",
                            }}
                          >
                            {attendanceErrors[cKey]}
                            {!attendanceLoaded[course.maLhp] && (
                              <button
                                className="td-btn-outline"
                                style={{
                                  marginLeft: 10,
                                  fontSize: "0.75rem",
                                  padding: "4px 9px",
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void loadAttendance(course, cKey);
                                }}
                              >
                                Thử lại
                              </button>
                            )}
                          </div>
                        )}
                        {/* Attendance toolbar */}
                        <div
                          style={{
                            padding: "6px 16px 10px",
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            flexWrap: "wrap",
                            borderBottom: "1px solid #f1f5f9",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              fontSize: "0.75rem",
                              color: "#475569",
                              flexWrap: "wrap",
                            }}
                          >
                            {(
                              [
                                {
                                  bg: "#f1f5f9",
                                  color: "#94a3b8",
                                  label: "—",
                                  text: "Chưa điểm",
                                },
                                {
                                  bg: "#dcfce7",
                                  color: "#16a34a",
                                  label: "✓",
                                  text: "Có mặt",
                                },
                                {
                                  bg: "#fef3c7",
                                  color: "#d97706",
                                  label: "T",
                                  text: "Đi trễ",
                                },
                                {
                                  bg: "#fee2e2",
                                  color: "#dc2626",
                                  label: "✗",
                                  text: "Vắng",
                                },
                              ] as const
                            ).map((item) => (
                              <span
                                key={item.text}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                }}
                              >
                                <span
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: 6,
                                    border: "1px solid #e2e8f0",
                                    background: item.bg,
                                    color: item.color,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: "0.74rem",
                                    fontWeight: 700,
                                  }}
                                >
                                  {item.label}
                                </span>
                                {item.text}
                              </span>
                            ))}
                            <span style={{ color: "#cbd5e1" }}>·</span>
                            <span style={{ color: "#94a3b8" }}>
                              Click ô để thay đổi
                            </span>
                          </div>
                          <div
                            style={{
                              marginLeft: "auto",
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                            }}
                          >
                            {!attLocked && (
                              <div
                                style={{
                                  display: "flex",
                                  gap: 6,
                                  alignItems: "center",
                                }}
                              >
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="DD/MM/YYYY"
                                  maxLength={10}
                                  value={addSessionForm[cKey] ?? ""}
                                  onChange={(e) => {
                                    setAddSessionForm((p) => ({
                                      ...p,
                                      [cKey]: formatAttendanceDateInput(
                                        e.target.value,
                                      ),
                                    }));
                                    setAttendanceErrors((prev) => ({
                                      ...prev,
                                      [cKey]: "",
                                    }));
                                  }}
                                  style={{
                                    width: 112,
                                    border: "1px solid #c7d2fe",
                                    borderRadius: 7,
                                    padding: "4px 8px",
                                    fontSize: "0.78rem",
                                    outline: "none",
                                  }}
                                />
                                <button
                                  className="td-btn-primary"
                                  disabled={
                                    !attendanceLoaded[course.maLhp] ||
                                    !rosterLoaded[course.maLhp] ||
                                    attendanceSaving[cKey] ||
                                    !attendanceDateToIso(
                                      addSessionForm[cKey] ?? "",
                                    )
                                  }
                                  style={{
                                    fontSize: "0.75rem",
                                    padding: "5px 10px",
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addSession(cKey);
                                  }}
                                >
                                  + Thêm buổi
                                </button>
                              </div>
                            )}
                            <button
                              className={
                                attLocked ? "td-btn-outline" : "td-btn-primary"
                              }
                              disabled={
                                !attendanceLoaded[course.maLhp] ||
                                !attSessions.length ||
                                attendanceSaving[cKey]
                              }
                              style={{
                                fontSize: "0.75rem",
                                padding: "5px 12px",
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                void setAttendanceLock(
                                  course,
                                  cKey,
                                  !attLocked,
                                );
                              }}
                            >
                              {attLocked
                                ? "🔓 Mở khóa"
                                : attSaved === cKey
                                  ? "✓ Đã lưu"
                                  : "🔒 Khóa điểm danh"}
                            </button>
                          </div>
                        </div>

                        {attSessions.length === 0 ? (
                          <div
                            style={{
                              textAlign: "center",
                              padding: 24,
                              color: "#94a3b8",
                              fontSize: "0.83rem",
                            }}
                          >
                            Chưa có buổi học nào. Nhập ngày và nhấn "+ Thêm
                            buổi".
                          </div>
                        ) : (
                          <div className="td-table-wrap">
                            <table className="td-table">
                              <thead>
                                <tr>
                                  <th>MSSV</th>
                                  <th>Họ và tên</th>
                                  {attSessions.map((sess) => (
                                    <th
                                      key={sess.id}
                                      style={{
                                        textAlign: "center",
                                        fontSize: "0.7rem",
                                        minWidth: 42,
                                      }}
                                    >
                                      {sess.label}
                                      <br />
                                      <span
                                        style={{
                                          fontWeight: 400,
                                          color: "#94a3b8",
                                        }}
                                      >
                                        {sess.date
                                          .split("-")
                                          .reverse()
                                          .join("/")}
                                      </span>
                                    </th>
                                  ))}
                                  <th
                                    style={{
                                      textAlign: "center",
                                      minWidth: 90,
                                    }}
                                  >
                                    Tỉ lệ
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {(state.students[key] ?? []).map((s) => {
                                  const row: AttStatus[] =
                                    att.records[cKey]?.[s.id] ??
                                    attSessions.map(() => null);
                                  const pct = attPct(row);
                                  return (
                                    <tr
                                      key={s.id}
                                      onContextMenu={(event) => {
                                        event.preventDefault();
                                        event.stopPropagation();
                                        setCtxMenu({
                                          x: Math.min(
                                            event.clientX,
                                            window.innerWidth - 250,
                                          ),
                                          y: Math.min(
                                            event.clientY,
                                            window.innerHeight - 150,
                                          ),
                                          student: s,
                                          course,
                                          tab: "attendance",
                                        });
                                      }}
                                      style={{ cursor: "context-menu" }}
                                    >
                                      <td>
                                        <span className="td-code">{s.id}</span>
                                      </td>
                                      <td
                                        style={{
                                          fontWeight: 600,
                                          color: "#0f172a",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {s.name}
                                      </td>
                                      {row.map((status, idx) => {
                                        const cfg =
                                          status === "present"
                                            ? {
                                                bg: "#dcfce7",
                                                color: "#16a34a",
                                                label: "✓",
                                              }
                                            : status === "late"
                                              ? {
                                                  bg: "#fef3c7",
                                                  color: "#d97706",
                                                  label: "T",
                                                }
                                              : status === "absent"
                                                ? {
                                                    bg: "#fee2e2",
                                                    color: "#dc2626",
                                                    label: "✗",
                                                  }
                                                : {
                                                    bg: "#f1f5f9",
                                                    color: "#94a3b8",
                                                    label: "—",
                                                  };
                                        return (
                                          <td
                                            key={idx}
                                            style={{
                                              textAlign: "center",
                                              padding: "6px 4px",
                                            }}
                                          >
                                            <button
                                              disabled={
                                                attSessions[idx]?.locked ||
                                                attendanceSaving[cKey] ||
                                                attendanceLoading[course.maLhp]
                                              }
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                cycleAttStatus(cKey, s.id, idx);
                                              }}
                                              style={{
                                                width: 28,
                                                height: 28,
                                                borderRadius: 6,
                                                border: "1px solid #e2e8f0",
                                                cursor:
                                                  attSessions[idx]?.locked ||
                                                  attendanceSaving[cKey]
                                                    ? "default"
                                                    : "pointer",
                                                fontSize: "0.75rem",
                                                fontWeight: 700,
                                                background: cfg.bg,
                                                color: cfg.color,
                                                transition: "background 0.12s",
                                                opacity: attSessions[idx]
                                                  ?.locked
                                                  ? 0.75
                                                  : 1,
                                              }}
                                              title="Click để điểm danh: — → Có mặt → Đi trễ → Vắng → —"
                                            >
                                              {cfg.label}
                                            </button>
                                          </td>
                                        );
                                      })}
                                      <td style={{ textAlign: "center" }}>
                                        <div
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 5,
                                            justifyContent: "center",
                                          }}
                                        >
                                          <div
                                            style={{
                                              width: 52,
                                              height: 6,
                                              background: "#f1f5f9",
                                              borderRadius: 4,
                                              overflow: "hidden",
                                            }}
                                          >
                                            <div
                                              style={{
                                                height: "100%",
                                                width: `${s.attendance === null ? 0 : pct}%`,
                                                background:
                                                  pct >= 80
                                                    ? "#10b981"
                                                    : pct >= 60
                                                      ? "#f59e0b"
                                                      : "#ef4444",
                                                borderRadius: 4,
                                                transition: "width 0.2s",
                                              }}
                                            />
                                          </div>
                                          <span
                                            style={{
                                              fontSize: "0.75rem",
                                              fontWeight: 700,
                                              color:
                                                pct >= 80
                                                  ? "#10b981"
                                                  : pct >= 60
                                                    ? "#f59e0b"
                                                    : "#ef4444",
                                              minWidth: 32,
                                            }}
                                          >
                                            {s.attendance === null
                                              ? "—"
                                              : `${pct}%`}
                                          </span>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Grades view */}
                    {activeTab === "grades" && (
                      <div>
                        {/* Toolbar */}
                        <div
                          style={{
                            padding: "10px 20px 8px",
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            flexWrap: "wrap",
                          }}
                        >
                          {/* Formula editor */}
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              fontSize: "0.8rem",
                              color: "#475569",
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: 8,
                              padding: "5px 10px",
                            }}
                          >
                            <span>Điểm tổng = GK ×</span>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              disabled={locked}
                              value={gkPct}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  formula: {
                                    ...prev.formula,
                                    [cKey]: {
                                      gkPct: +e.target.value,
                                      ckPct: 100 - +e.target.value,
                                    },
                                  },
                                }))
                              }
                              style={{
                                width: 44,
                                border: locked ? "none" : "1px solid #c7d2fe",
                                borderRadius: 6,
                                padding: "2px 6px",
                                fontSize: "0.8rem",
                                background: locked ? "transparent" : "#fff",
                                textAlign: "center",
                              }}
                            />
                            <span>% + CK ×</span>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              disabled={locked}
                              value={ckPct}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  formula: {
                                    ...prev.formula,
                                    [cKey]: {
                                      gkPct: 100 - +e.target.value,
                                      ckPct: +e.target.value,
                                    },
                                  },
                                }))
                              }
                              style={{
                                width: 44,
                                border: locked ? "none" : "1px solid #c7d2fe",
                                borderRadius: 6,
                                padding: "2px 6px",
                                fontSize: "0.8rem",
                                background: locked ? "transparent" : "#fff",
                                textAlign: "center",
                              }}
                            />
                            <span>%</span>
                          </div>

                          <input
                            className="td-search"
                            placeholder="Tìm tên, MSSV..."
                            value={search[cKey] ?? ""}
                            onChange={(e) =>
                              setSearch((prev) => ({
                                ...prev,
                                [cKey]: e.target.value,
                              }))
                            }
                            onClick={(e) => e.stopPropagation()}
                            style={{ maxWidth: 200 }}
                          />

                          <div
                            className="td-grade-actions"
                            style={{
                              marginLeft: "auto",
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <div style={{ position: "relative" }}>
                              <button
                                className="td-btn-outline"
                                aria-haspopup="menu"
                                aria-expanded={exportMenuFor === cKey}
                                style={{
                                  fontSize: "0.78rem",
                                  padding: "6px 12px",
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExportMenuFor((current) =>
                                    current === cKey ? null : cKey,
                                  );
                                }}
                              >
                                ↓ Xuất file
                              </button>
                              {exportMenuFor === cKey && (
                                <div
                                  role="menu"
                                  aria-label="Chọn định dạng xuất"
                                  style={{
                                    position: "absolute",
                                    top: "calc(100% + 5px)",
                                    left: 0,
                                    zIndex: 20,
                                    minWidth: 150,
                                    padding: 5,
                                    border: "1px solid #e2e8f0",
                                    borderRadius: 9,
                                    background: "#fff",
                                    boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {(
                                    [
                                      {
                                        format: "excel",
                                        label: "Xuất Excel (.xlsx)",
                                      },
                                      { format: "pdf", label: "Xuất PDF" },
                                    ] as const
                                  ).map((option) => (
                                    <button
                                      key={option.format}
                                      role="menuitem"
                                      style={{
                                        display: "block",
                                        width: "100%",
                                        padding: "8px 10px",
                                        border: 0,
                                        borderRadius: 6,
                                        background: "transparent",
                                        color: "#334155",
                                        textAlign: "left",
                                        fontSize: "0.78rem",
                                        cursor: "pointer",
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.background =
                                          "#f1f5f9";
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.background =
                                          "transparent";
                                      }}
                                      onClick={() => {
                                        void handleExport(
                                          course,
                                          cKey,
                                          option.format,
                                        );
                                      }}
                                    >
                                      {option.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <button
                              className={
                                locked ? "td-btn-outline" : "td-btn-primary"
                              }
                              style={{
                                fontSize: "0.78rem",
                                padding: "6px 14px",
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLock(cKey);
                              }}
                            >
                              {locked ? "🔓 Mở khóa" : "🔒 Khóa điểm"}
                            </button>
                            {!locked && (
                              <button
                                className="td-btn-primary"
                                disabled={savingGrades[cKey]}
                                style={{
                                  background:
                                    saved === cKey ? "#10b981" : undefined,
                                  fontSize: "0.78rem",
                                  padding: "6px 14px",
                                  opacity: savingGrades[cKey] ? 0.65 : 1,
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleSave(course, cKey);
                                }}
                              >
                                {savingGrades[cKey]
                                  ? "Đang lưu..."
                                  : saved === cKey
                                    ? "✓ Đã lưu"
                                    : "Lưu điểm"}
                              </button>
                            )}
                          </div>
                        </div>
                        {exportErrors[cKey] && (
                          <div
                            role="alert"
                            style={{
                              margin: "0 20px 10px",
                              color: "#b91c1c",
                              fontSize: "0.8rem",
                            }}
                          >
                            {exportErrors[cKey]}
                          </div>
                        )}
                        {gradeSaveErrors[cKey] && (
                          <div
                            role="alert"
                            style={{
                              margin: "0 20px 10px",
                              color: "#b91c1c",
                              fontSize: "0.8rem",
                            }}
                          >
                            {gradeSaveErrors[cKey]}
                          </div>
                        )}

                        <div
                          className="td-table-wrap"
                          style={{ padding: "0 4px" }}
                        >
                          <table className="td-table">
                            <thead>
                              <tr>
                                <th>MSSV</th>
                                <th>Họ và tên</th>
                                <th>Điểm danh</th>
                                <th>Điểm GK ({gkPct}%)</th>
                                <th>Điểm CK ({ckPct}%)</th>
                                <th>Điểm tổng</th>
                                <th>Điểm chữ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {students.map((s) => {
                                const total =
                                  s.midterm !== null && s.final !== null
                                    ? (s.midterm * gkPct) / 100 +
                                      (s.final * ckPct) / 100
                                    : null;
                                const letter =
                                  total !== null
                                    ? total >= 9
                                      ? "A+"
                                      : total >= 8.5
                                        ? "A"
                                        : total >= 8
                                          ? "B+"
                                          : total >= 7
                                            ? "B"
                                            : total >= 6
                                              ? "C+"
                                              : total >= 5
                                                ? "C"
                                                : "F"
                                    : "—";
                                const scoreClass =
                                  total !== null
                                    ? total >= 8
                                      ? "good"
                                      : total >= 5
                                        ? "ok"
                                        : "bad"
                                    : "na";
                                return (
                                  <tr
                                    key={s.id}
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setCtxMenu({
                                        x: Math.min(
                                          e.clientX,
                                          window.innerWidth - 250,
                                        ),
                                        y: Math.min(
                                          e.clientY,
                                          window.innerHeight - 150,
                                        ),
                                        student: s,
                                        course,
                                        tab: "grades",
                                      });
                                    }}
                                    style={{ cursor: "context-menu" }}
                                  >
                                    <td>
                                      <span className="td-code">{s.id}</span>
                                    </td>
                                    <td
                                      style={{
                                        fontWeight: 600,
                                        color: "#0f172a",
                                      }}
                                    >
                                      {s.name}
                                    </td>
                                    <td>
                                      {s.attendance === null ? (
                                        <span className="td-score na">—</span>
                                      ) : (
                                        <div className="td-prog-wrap">
                                          <div className="td-prog-bar">
                                            <div
                                              className="td-prog-fill"
                                              style={{
                                                width: `${s.attendance ?? 0}%`,
                                                background:
                                                  (s.attendance ?? 0) >= 80
                                                    ? "#10b981"
                                                    : "#ef4444",
                                              }}
                                            />
                                          </div>
                                          <span className="td-prog-pct">
                                            {s.attendance == null ? "—" : `${s.attendance}%`}
                                          </span>
                                        </div>
                                      )}
                                    </td>
                                    <td>
                                      {locked ? (
                                        s.midterm === null ? (
                                          <span className="td-score na">—</span>
                                        ) : (
                                          <span
                                            className={`td-score ${s.midterm >= 8 ? "good" : s.midterm >= 5 ? "ok" : "bad"}`}
                                          >
                                            {s.midterm}
                                          </span>
                                        )
                                      ) : (
                                        <input
                                          disabled={savingGrades[cKey]}
                                          className="td-grade-input"
                                          type="number"
                                          min="0"
                                          max="10"
                                          step="0.1"
                                          value={s.midterm ?? ""}
                                          onChange={(e) =>
                                            updateMidterm(
                                              key,
                                              s.id,
                                              e.target.value,
                                            )
                                          }
                                        />
                                      )}
                                    </td>
                                    <td>
                                      {locked ? (
                                        <span
                                          className={
                                            s.final !== null
                                              ? `td-score ${s.final >= 8 ? "good" : s.final >= 5 ? "ok" : "bad"}`
                                              : "td-score na"
                                          }
                                        >
                                          {s.final ?? "—"}
                                        </span>
                                      ) : (
                                        <input
                                          disabled={savingGrades[cKey]}
                                          className="td-grade-input"
                                          type="number"
                                          min="0"
                                          max="10"
                                          step="0.1"
                                          placeholder="—"
                                          value={s.final ?? ""}
                                          onChange={(e) =>
                                            updateFinal(
                                              key,
                                              s.id,
                                              e.target.value,
                                            )
                                          }
                                        />
                                      )}
                                    </td>
                                    <td>
                                      {total !== null ? (
                                        <span
                                          className={`td-score ${scoreClass}`}
                                        >
                                          {total.toFixed(1)}
                                        </span>
                                      ) : (
                                        <span className="td-score na">—</span>
                                      )}
                                    </td>
                                    <td>
                                      <span
                                        className={`td-score ${scoreClass}`}
                                      >
                                        {letter}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

const WARN_TYPES = [
  { value: "all", label: "Tất cả loại" },
  { value: "attendance", label: "📋 Điểm danh" },
  { value: "grade", label: "📉 Điểm thấp" },
  { value: "academic", label: "⚠ Cảnh báo học vụ" },
];

type TeacherAcademicWarning = {
  id: string;
  name: string;
  email: string;
  dateOfBirth: string;
  year: number | null;
  studentStatus: string;
  class: string;
  type: "academic" | "attendance" | "grade";
  detail: string;
  severity: "warning" | "danger";
  course: string;
  maLhp: number;
  mucDo: number;
  ghiChu: string;
  ngayCanhBao: string;
  semester: string;
  maCanhBao: number;
  reminderId?: number;
  reminderCount?: number;
  followUpRound?: number;
};

type StudentWarningHistoryItem = {
  MaCanhBao: number;
  MucDo: number;
  GhiChu: string | null;
  NgayCanhBao: string;
};

function consolidateStudentReminders(
  warnings: TeacherAcademicWarning[],
): TeacherAcademicWarning[] {
  const consolidated = new Map<string, TeacherAcademicWarning>();
  const reminderOccurrences = new Map<string, number>();
  const otherWarnings: TeacherAcademicWarning[] = [];

  for (const warning of warnings) {
    if (warning.type !== "grade" && warning.type !== "attendance") {
      otherWarnings.push(warning);
      continue;
    }

    const key = `${warning.id}-${warning.type}-${warning.maLhp}`;
    reminderOccurrences.set(key, (reminderOccurrences.get(key) ?? 0) + 1);
    const existing = consolidated.get(key);
    const warningTime = new Date(warning.ngayCanhBao).getTime();
    const existingTime = existing
      ? new Date(existing.ngayCanhBao).getTime()
      : Number.NEGATIVE_INFINITY;

    if (!existing || warningTime >= existingTime) {
      consolidated.set(key, {
        ...warning,
        reminderCount: Math.max(
          warning.reminderCount ?? 1,
          existing?.reminderCount ?? 1,
        ),
      });
    } else if (existing) {
      consolidated.set(key, {
        ...existing,
        reminderCount: Math.max(
          existing.reminderCount ?? 1,
          warning.reminderCount ?? 1,
        ),
      });
    }
  }

  const reminders = Array.from(consolidated.entries()).map(([key, warning]) => ({
    ...warning,
    reminderCount: Math.max(
      warning.reminderCount ?? 1,
      reminderOccurrences.get(key) ?? 1,
    ),
  }));

  return [...otherWarnings, ...reminders].sort(
    (a, b) =>
      new Date(b.ngayCanhBao).getTime() - new Date(a.ngayCanhBao).getTime(),
  );
}

function WarningsPage({ teacherId }: { teacherId: string }) {
  const [warnList, setWarnList] = useState<TeacherAcademicWarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    warning: TeacherAcademicWarning;
  } | null>(null);
  const [detail, setDetail] = useState<TeacherAcademicWarning | null>(null);
  const [sendingFollowUp, setSendingFollowUp] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const loadWarnings = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/canhbao`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(
            data?.message ||
              `Không thể tải cảnh báo sinh viên (HTTP ${response.status}).`,
          );
        }
        if (!cancelled) {
          setWarnList(
            consolidateStudentReminders(data as TeacherAcademicWarning[]),
          );
          setError("");
        }
      } catch (reason) {
        console.error("Lỗi tải cảnh báo sinh viên:", reason);
        if (!cancelled) {
          setWarnList([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải cảnh báo sinh viên.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadWarnings();
    const intervalId = window.setInterval(() => {
      void loadWarnings();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [teacherId, reload]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const sendReminder = async (
    warning: TeacherAcademicWarning,
    reminderType: "attendance" | "participation",
  ) => {
    if (sendingReminder) return;
    const label =
      reminderType === "attendance" ? "điểm danh" : "điểm chuyên cần";
    setCtxMenu(null);
    setSendingReminder(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/nhacnho`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            MSSV: warning.id,
            MaLHP: warning.maLhp,
            LoaiNhacNho: reminderType === "attendance" ? "DiemDanh" : "Diem",
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data.notification) {
        throw new Error(data?.message || "Không thể gửi nhắc nhở sinh viên.");
      }

      const notification = data.notification;
      const reminder: TeacherAcademicWarning = {
        ...warning,
        type: reminderType === "attendance" ? "attendance" : "grade",
        detail: String(notification.text ?? ""),
        severity: "warning",
        ngayCanhBao: notification.happenedAt,
        maCanhBao: 0,
        reminderId: Number(notification.id),
      };
      setWarnList((current) => {
        const matchingReminder = current.find(
          (item) =>
            item.id === reminder.id &&
            item.maLhp === reminder.maLhp &&
            item.type === reminder.type,
        );
        return consolidateStudentReminders([
          {
            ...reminder,
            reminderCount: (matchingReminder?.reminderCount ?? 0) + 1,
          },
          ...current.filter(
            (item) =>
              !(
                item.id === reminder.id &&
                item.maLhp === reminder.maLhp &&
                item.type === reminder.type
              ),
          ),
        ]);
      });
      showToast(`Đã gửi nhắc nhở ${label} cho ${warning.name}.`);
    } catch (reason) {
      console.error("Lỗi gửi nhắc nhở từ mục cảnh báo:", reason);
      showToast(
        reason instanceof Error
          ? reason.message
          : "Không thể gửi nhắc nhở sinh viên.",
      );
    } finally {
      setSendingReminder(false);
    }
  };

  const sendAcademicFollowUp = async (warning: TeacherAcademicWarning) => {
    setCtxMenu(null);
    if (sendingFollowUp) return;
    setSendingFollowUp(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/canhbao/gui-tiep`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            MSSV: warning.id,
            MaLHP: warning.maLhp,
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Không thể gửi cảnh báo tiếp theo.");
      }
      setWarnList((current) =>
        current.map((item) =>
          item.id === warning.id && item.maLhp === warning.maLhp
            ? { ...item, followUpRound: Number(data.round) }
            : item,
        ),
      );
      showToast(`Đã gửi cảnh báo đợt ${data.round} cho ${warning.name}.`);
    } catch (reason) {
      console.error("Lỗi gửi cảnh báo tiếp theo:", reason);
      showToast(
        reason instanceof Error
          ? reason.message
          : "Không thể gửi cảnh báo tiếp theo.",
      );
    } finally {
      setSendingFollowUp(false);
    }
  };

  const openStudentDetail = (warning: TeacherAcademicWarning) => {
    setCtxMenu(null);
    setDetail(warning);
  };

  const filtered = warnList.filter((w) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      w.name.toLowerCase().includes(q) ||
      w.id.includes(q) ||
      w.class.toLowerCase().includes(q);
    const matchType = typeFilter === "all" || w.type === typeFilter;
    return matchSearch && matchType;
  });
  return (
    <div className="td-page" onClick={() => setCtxMenu(null)}>
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 28,
            right: 28,
            background: "#0f172a",
            color: "#fff",
            borderRadius: 10,
            padding: "10px 18px",
            fontSize: "0.83rem",
            zIndex: 9999,
            boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
          }}
        >
          {toast}
        </div>
      )}

      {ctxMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 1000 }}
          onClick={() => setCtxMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            setCtxMenu(null);
          }}
        >
          <div
            style={{
              position: "fixed",
              top: ctxMenu.y,
              left: ctxMenu.x,
              minWidth: 230,
              padding: "8px 0",
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                padding: "3px 14px 8px",
                color: "#64748b",
                fontSize: "0.75rem",
                borderBottom: "1px solid #f1f5f9",
                marginBottom: 4,
              }}
            >
              {ctxMenu.warning.name}
            </div>
            <button
              className="td-action-btn"
              style={{ width: "100%", textAlign: "left", padding: "9px 14px" }}
              onClick={() => sendReminder(ctxMenu.warning, "attendance")}
            >
              📋 Gửi nhắc nhở điểm danh
            </button>
            <button
              className="td-action-btn"
              style={{ width: "100%", textAlign: "left", padding: "9px 14px" }}
              onClick={() => sendReminder(ctxMenu.warning, "participation")}
            >
              📈 Gửi nhắc nhở điểm chuyên cần
            </button>
            {ctxMenu.warning.type === "academic" && (
              <button
                className="td-action-btn"
                disabled={sendingFollowUp}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "9px 14px",
                  opacity: sendingFollowUp ? 0.6 : 1,
                }}
                onClick={() => void sendAcademicFollowUp(ctxMenu.warning)}
              >
                ⚠ Gửi cảnh báo đợt{" "}
                {(ctxMenu.warning.followUpRound ?? 1) + 1}
              </button>
            )}
            <div
              style={{ height: 1, background: "#f1f5f9", margin: "4px 0" }}
            />
            <button
              className="td-action-btn"
              style={{ width: "100%", textAlign: "left", padding: "9px 14px" }}
              onClick={() => openStudentDetail(ctxMenu.warning)}
            >
              👤 Xem thông tin chi tiết
            </button>
          </div>
        </div>
      )}

      {detail && (
        <div
          role="presentation"
          onClick={() => setDetail(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(15, 23, 42, 0.48)",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="teacher-warning-detail-title"
            className="td-card"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 560,
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 60px rgba(15, 23, 42, 0.25)",
            }}
          >
            <div className="td-card-header">
              <h3 className="td-card-title" id="teacher-warning-detail-title">
                Chi tiết sinh viên
              </h3>
              <button
                className="td-action-btn"
                aria-label="Đóng chi tiết"
                onClick={() => setDetail(null)}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: 20 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginBottom: 18,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 13,
                    background: "#4f46e520",
                    color: "#4f46e5",
                    fontWeight: 700,
                    fontSize: "1.1rem",
                  }}
                >
                  {makeAvatar(detail.name)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: "#0f172a" }}>
                    {detail.name}
                  </div>
                  <div style={{ color: "#64748b", fontSize: "0.82rem" }}>
                    {detail.id} · {detail.class}
                  </div>
                </div>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "12px 20px",
                  fontSize: "0.85rem",
                }}
              >
                {[
                  ["Email", detail.email || "—"],
                  ["Ngày sinh", detail.dateOfBirth || "—"],
                  ["Lớp", detail.class || "—"],
                  ["Năm học", detail.year ? `Năm ${detail.year}` : "—"],
                  ["Trạng thái", detail.studentStatus || "—"],
                  ["Học phần", detail.course || "—"],
                  ["Học kỳ", detail.semester || "—"],
                  ["Ngày cảnh báo", detail.ngayCanhBao
                    ? new Date(detail.ngayCanhBao).toLocaleString("vi-VN")
                    : "—"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span
                      style={{
                        display: "block",
                        marginBottom: 2,
                        color: "#94a3b8",
                        fontSize: "0.75rem",
                      }}
                    >
                      {label}
                    </span>
                    <span style={{ fontWeight: 600, color: "#374151" }}>
                      {value}
                    </span>
                  </div>
                ))}
              </div>
              {detail.type === "academic" && (
                <div
                  style={{
                    marginTop: 16,
                    padding: "11px 14px",
                    borderRadius: 10,
                    background: "#fef3c7",
                    border: "1px solid #fde68a",
                  }}
                >
                  <div
                    style={{
                      marginBottom: 4,
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      color: "#92400e",
                    }}
                  >
                    Cảnh báo học vụ mức {detail.mucDo}
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "#475569" }}>
                    {detail.ghiChu || "Không có ghi chú"}
                  </div>
                </div>
              )}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                padding: "12px 20px",
                borderTop: "1px solid #f1f5f9",
              }}
            >
              <button
                className="td-btn-outline"
                onClick={() => setDetail(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">
            Cảnh báo sinh viên{" "}
            <span className="td-badge td-badge-red">{warnList.length}</span>
          </h3>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <input
              className="td-search"
              placeholder="Tìm tên, MSSV, lớp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="td-select-sm"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              {WARN_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {loading && (
            <div role="status" style={{ padding: 20, color: "#64748b" }}>
              Đang tải cảnh báo sinh viên...
            </div>
          )}
          {error && (
            <div role="alert" style={{ padding: 20, color: "#b91c1c" }}>
              {error}
              <button
                className="td-btn-outline"
                style={{
                  marginLeft: 10,
                  fontSize: "0.75rem",
                  padding: "4px 9px",
                }}
                onClick={() => setReload((value) => value + 1)}
              >
                Thử tải lại
              </button>
            </div>
          )}
          {filtered.map((w) => {
            const count = w.followUpRound ?? 1;
            const reminderCount = w.reminderCount ?? 1;
            return (
              <div
                key={`${w.id}-${w.type}-${w.maLhp}`}
                className={`td-warning-full ${w.severity}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setCtxMenu({
                    x: Math.min(e.clientX, window.innerWidth - 250),
                    y: Math.min(e.clientY, window.innerHeight - 190),
                    warning: w,
                  });
                }}
                style={{ cursor: "context-menu" }}
              >
                <div className="td-wf-icon">
                  {w.type === "grade"
                    ? "📊"
                    : w.type === "attendance"
                      ? "📋"
                      : w.severity === "danger"
                        ? "⚠"
                        : "📋"}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 4,
                      flexWrap: "wrap",
                    }}
                  >
                    <p
                      className="td-warn-name"
                      style={{ fontSize: "0.9rem", margin: 0 }}
                    >
                      {w.name}
                    </p>
                    <span className="td-code">{w.id}</span>
                    <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                      {w.class}
                    </span>
                    {count > 1 && (
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          background: "#fef3c7",
                          color: "#92400e",
                          borderRadius: 6,
                          padding: "1px 7px",
                        }}
                      >
                        Đợt {count} đã gửi
                      </span>
                    )}
                    {reminderCount > 1 && (
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          background: "#dbeafe",
                          color: "#1d4ed8",
                          borderRadius: 6,
                          padding: "1px 7px",
                        }}
                      >
                        Lần {reminderCount}
                      </span>
                    )}
                  </div>
                  <p
                    style={{ fontSize: "0.82rem", color: "#64748b", margin: 0 }}
                  >
                    {w.detail}
                  </p>
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "#94a3b8",
                      margin: "4px 0 0",
                    }}
                  >
                    Môn: {w.course}
                  </p>
                </div>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <span className={`td-pill ${w.severity}`}>
                    {w.type === "grade"
                      ? "Nhắc điểm"
                      : w.type === "attendance"
                        ? "Nhắc điểm danh"
                        : w.severity === "danger"
                          ? "Nguy cơ"
                          : "Chú ý"}
                  </span>
                </div>
              </div>
            );
          })}
          {!loading && !error && filtered.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: 32,
                color: "#94a3b8",
                fontSize: "0.85rem",
              }}
            >
              Không có sinh viên nào trong danh sách cảnh báo
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CircleRing({
  value,
  label,
  color,
  pct,
  unit = "",
}: {
  value: string | number;
  label: string;
  color: string;
  pct: number;
  unit?: string;
}) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dash = circ * Math.min(pct / 100, 1);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
        />
        <text
          x="50"
          y="50"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="16"
          fontWeight="700"
          fill={color}
        >
          {value}
          {unit}
        </text>
      </svg>
      <span
        style={{
          fontSize: "0.78rem",
          color: "#64748b",
          fontWeight: 600,
          textAlign: "center",
        }}
      >
        {label}
      </span>
    </div>
  );
}

type TeacherSectionStatistics = {
  maLhp: number;
  maMon: string;
  tenMonHoc: string;
  maHocKy: string;
  tenHocKy: string;
  trangThai: string;
  totalStudents: number;
  gradedStudents: number;
  passedStudents: number;
  averageScore: number | null;
  gradeBands: { a: number; b: number; c: number; d: number; f: number };
  attendanceUnits: number;
  attendanceRecords: number;
};

function ReportsPage({ teacherId }: { teacherId: string }) {
  const [sections, setSections] = useState<TeacherSectionStatistics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [semFilter, setSemFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [exportError, setExportError] = useState("");
  const [exportMenuFor, setExportMenuFor] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadStatistics = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/thongke`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(
            data?.message ||
              `Không thể tải thống kê (HTTP ${response.status}).`,
          );
        }
        if (!cancelled) setSections(data as TeacherSectionStatistics[]);
      } catch (reason) {
        console.error("Lỗi tải thống kê lớp học phần:", reason);
        if (!cancelled) {
          setSections([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải thống kê lớp học phần.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadStatistics();
    return () => {
      cancelled = true;
    };
  }, [teacherId, reload]);

  const semesters = Array.from(
    new Map(
      sections
        .filter((section) => section.maHocKy)
        .map((section) => [section.maHocKy, section.tenHocKy]),
    ),
  );
  const semesterSections =
    semFilter === "all"
      ? sections
      : sections.filter((section) => section.maHocKy === semFilter);
  const filteredSections =
    classFilter === "all"
      ? semesterSections
      : semesterSections.filter(
          (section) => String(section.maLhp) === classFilter,
        );
  const totals = filteredSections.reduce(
    (summary, section) => ({
      students: summary.students + section.totalStudents,
      graded: summary.graded + section.gradedStudents,
      passed: summary.passed + section.passedStudents,
      scoreTotal:
        summary.scoreTotal +
        (section.averageScore ?? 0) * section.gradedStudents,
      attendanceUnits: summary.attendanceUnits + section.attendanceUnits,
      attendanceRecords: summary.attendanceRecords + section.attendanceRecords,
      bands: {
        a: summary.bands.a + section.gradeBands.a,
        b: summary.bands.b + section.gradeBands.b,
        c: summary.bands.c + section.gradeBands.c,
        d: summary.bands.d + section.gradeBands.d,
        f: summary.bands.f + section.gradeBands.f,
      },
    }),
    {
      students: 0,
      graded: 0,
      passed: 0,
      scoreTotal: 0,
      attendanceUnits: 0,
      attendanceRecords: 0,
      bands: { a: 0, b: 0, c: 0, d: 0, f: 0 },
    },
  );
  const averageScore = totals.graded
    ? totals.scoreTotal / totals.graded
    : null;
  const passRate = totals.graded
    ? Math.round((totals.passed / totals.graded) * 100)
    : null;
  const attendanceRate = totals.attendanceRecords
    ? Math.round(
        (totals.attendanceUnits / totals.attendanceRecords) * 100,
      )
    : null;
  const bars = [
    { label: "A / A+", count: totals.bands.a, color: "#10b981" },
    { label: "B / B+", count: totals.bands.b, color: "#3b4fd8" },
    { label: "C / C+", count: totals.bands.c, color: "#f59e0b" },
    { label: "D / D+", count: totals.bands.d, color: "#fb923c" },
    { label: "F", count: totals.bands.f, color: "#ef4444" },
  ];
  const makeReportRows = (
    reportSections: TeacherSectionStatistics[],
  ): (string | number)[][] => [
    ["Mã môn", "Tên môn học", "Mã lớp học phần", "Học kỳ", "Sinh viên đăng ký", "Sinh viên có điểm", "Điểm trung bình", "Số đạt", "Tỉ lệ đạt (%)", "Tỉ lệ điểm danh (%)", "A/A+", "B/B+", "C/C+", "D/D+", "F"],
    ...reportSections.map((section) => [
      section.maMon,
      section.tenMonHoc,
      section.maLhp,
      section.tenHocKy,
      section.totalStudents,
      section.gradedStudents,
      section.averageScore == null ? "" : Number(section.averageScore.toFixed(2)),
      section.passedStudents,
      section.gradedStudents
        ? Math.round((section.passedStudents / section.gradedStudents) * 100)
        : "",
      section.attendanceRecords
        ? Math.round((section.attendanceUnits / section.attendanceRecords) * 100)
        : "",
      section.gradeBands.a,
      section.gradeBands.b,
      section.gradeBands.c,
      section.gradeBands.d,
      section.gradeBands.f,
    ]),
  ];

  const exportExcel = (section: TeacherSectionStatistics) => {
    try {
      setExportError("");
      const reportRows = makeReportRows([section]);
      const xmlEscape = (value: string) =>
        value.replace(/[&<>"']/g, (char) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&apos;",
          })[char]!,
        );
      const columnName = (index: number) => {
        let name = "";
        let value = index + 1;
        while (value > 0) {
          const remainder = (value - 1) % 26;
          name = String.fromCharCode(65 + remainder) + name;
          value = Math.floor((value - 1) / 26);
        }
        return name;
      };
      const sheetData = reportRows
        .map((row, rowIndex) => {
          const cells = row
            .map((value, columnIndex) => {
              const reference = `${columnName(columnIndex)}${rowIndex + 1}`;
              if (typeof value === "number" && Number.isFinite(value)) {
                return `<c r="${reference}"><v>${value}</v></c>`;
              }
              if (value === "") return "";
              return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is></c>`;
            })
            .join("");
          return `<row r="${rowIndex + 1}">${cells}</row>`;
        })
        .join("");
      const files = {
        "[Content_Types].xml": strToU8(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
        ),
        "_rels/.rels": strToU8(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        ),
        "xl/workbook.xml": strToU8(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Thống kê lớp" sheetId="1" r:id="rId1"/></sheets></workbook>',
        ),
        "xl/_rels/workbook.xml.rels": strToU8(
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
        ),
        "xl/worksheets/sheet1.xml": strToU8(
          `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>${sheetData}</sheetData><autoFilter ref="A1:O${reportRows.length}"/></worksheet>`,
        ),
      };
      const blob = new Blob([zipSync(files)], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `thong-ke-${section.maMon}-LHP-${section.maLhp}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      console.error("Lỗi xuất Excel thống kê:", reason);
      setExportError("Không thể tạo file Excel thống kê.");
    }
  };

  const exportPdf = (section: TeacherSectionStatistics) => {
    setExportError("");
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setExportError(
        "Trình duyệt đã chặn cửa sổ xuất PDF. Hãy cho phép cửa sổ bật lên rồi thử lại.",
      );
      return;
    }
    const escapeHtml = (value: unknown) =>
      String(value).replace(
        /[&<>"']/g,
        (char) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[char]!,
      );
    const rows = `<tr>
          <td>${escapeHtml(section.maMon)} - ${escapeHtml(section.tenMonHoc)}<br/>LHP ${section.maLhp}</td>
          <td>${section.tenHocKy ? escapeHtml(section.tenHocKy) : "—"}</td>
          <td>${section.totalStudents}</td>
          <td>${section.averageScore == null ? "—" : section.averageScore.toFixed(1)}</td>
          <td>${section.gradedStudents ? `${Math.round((section.passedStudents / section.gradedStudents) * 100)}%` : "—"}</td>
          <td>${section.attendanceRecords ? `${Math.round((section.attendanceUnits / section.attendanceRecords) * 100)}%` : "—"}</td>
          <td>${section.gradeBands.a} / ${section.gradeBands.b} / ${section.gradeBands.c} / ${section.gradeBands.d} / ${section.gradeBands.f}</td>
        </tr>`;
    printWindow.document.write(`<!doctype html>
      <html lang="vi"><head><meta charset="utf-8"/><title>Thống kê ${escapeHtml(section.maMon)} - LHP ${section.maLhp}</title>
      <style>
        body{font-family:Arial,sans-serif;color:#172033;padding:28px}
        h1{font-size:20px;margin:0 0 8px}p{color:#475569;font-size:12px;margin:0 0 18px}
        table{width:100%;border-collapse:collapse;font-size:11px}
        th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}
        th{background:#f1f5f9}tfoot{font-weight:bold}
        @media print{body{padding:0}}
      </style></head><body>
      <h1>Thống kê ${escapeHtml(section.maMon)} - ${escapeHtml(section.tenMonHoc)} · LHP ${section.maLhp}</h1>
      <p>${escapeHtml(section.tenHocKy)} · ${section.totalStudents} lượt đăng ký · Điểm danh: có mặt 100%, đi trễ 50%</p>
      <table><thead><tr><th>Lớp học phần</th><th>Học kỳ</th><th>Số SV</th><th>Điểm TB</th><th>Tỉ lệ đạt</th><th>Điểm danh</th><th>A/B/C/D/F</th></tr></thead>
      <tbody>${rows}</tbody></table></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  return (
    <div className="td-page">
      <div
        className="td-card"
        style={{ padding: "14px 20px", marginBottom: 0 }}
      >
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: 600 }}
          >
            Lọc:
          </span>
          <select
            className="td-select-sm"
            value={semFilter}
            onChange={(event) => {
              setSemFilter(event.target.value);
              setClassFilter("all");
            }}
            disabled={!semesters.length}
          >
            <option value="all">Tất cả học kỳ</option>
            {semesters.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            className="td-select-sm"
            value={classFilter}
            onChange={(event) => setClassFilter(event.target.value)}
            disabled={!semesterSections.length}
          >
            <option value="all">Tất cả lớp học phần</option>
            {semesterSections.map((section) => (
              <option key={section.maLhp} value={section.maLhp}>
                {section.maMon} — LHP {section.maLhp}
              </option>
            ))}
          </select>
          <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
            {filteredSections.length} lớp học phần · {totals.students} lượt đăng
            ký
          </span>
        </div>
      </div>
      {exportError && (
        <div className="td-card" role="alert" style={{ color: "#b91c1c" }}>
          {exportError}
        </div>
      )}

      {loading ? (
        <div className="td-card" role="status">
          Đang tải thống kê lớp học phần...
        </div>
      ) : error ? (
        <div className="td-card" role="alert" style={{ color: "#b91c1c" }}>
          {error}{" "}
          <button
            className="td-action-btn"
            onClick={() => setReload((value) => value + 1)}
          >
            Thử lại
          </button>
        </div>
      ) : !sections.length ? (
        <div className="td-card">
          Giảng viên chưa được phân công lớp học phần nào.
        </div>
      ) : !filteredSections.length ? (
        <div className="td-card">
          Không có lớp học phần trong bộ lọc đã chọn.
        </div>
      ) : (
        <>
          <div className="td-card">
            <div className="td-card-header">
              <h3 className="td-card-title">Tổng quan lớp học</h3>
              <span className="td-badge">
                {totals.graded} sinh viên đã có điểm
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-around",
                padding: "16px 0 8px",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <CircleRing
                value={averageScore == null ? "—" : averageScore.toFixed(1)}
                label="Điểm trung bình"
                color="#3b4fd8"
                pct={averageScore == null ? 0 : averageScore * 10}
              />
              <CircleRing
                value={passRate == null ? "—" : `${passRate}%`}
                label="Tỉ lệ đạt (điểm ≥ 4)"
                color="#10b981"
                pct={passRate ?? 0}
              />
              <CircleRing
                value={attendanceRate == null ? "—" : `${attendanceRate}%`}
                label="Điểm danh"
                color="#f59e0b"
                pct={attendanceRate ?? 0}
              />
              <CircleRing
                value={totals.students}
                label="Lượt đăng ký"
                color="#8b5cf6"
                pct={Math.min((totals.students / 50) * 100, 100)}
              />
            </div>
          </div>

          <div className="td-two-col td-report-layout">
            <div className="td-card">
              <div className="td-card-header">
                <h3 className="td-card-title">Phân phối điểm</h3>
                <span className="td-badge">{totals.graded} sinh viên có điểm</span>
              </div>
              <div className="td-report-bars">
                {bars.map((bar) => (
                  <div key={bar.label} className="td-report-bar-row">
                    <span className="td-report-bar-label">{bar.label}</span>
                    <div className="td-report-bar-bg">
                      <div
                        className="td-report-bar-fill"
                        style={{
                          width: `${totals.graded ? (bar.count / totals.graded) * 100 : 0}%`,
                          background: bar.color,
                        }}
                      />
                    </div>
                    <span className="td-report-bar-val">{bar.count}</span>
                    <span className="td-report-bar-pct" style={{ color: bar.color }}>
                      {totals.graded
                        ? `${Math.round((bar.count / totals.graded) * 100)}%`
                        : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="td-card">
              <div className="td-card-header">
                <h3 className="td-card-title">Thống kê theo lớp học phần</h3>
              </div>
              <div className="td-table-wrap">
                <table className="td-table">
                  <thead>
                    <tr>
                      <th>Lớp học phần</th>
                      <th>SV</th>
                      <th>Điểm TB</th>
                      <th>Tỉ lệ đạt</th>
                      <th>Điểm danh</th>
                      <th>Xuất file</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSections.map((section) => (
                      <tr key={section.maLhp}>
                        <td>
                          <span className="td-course-name">{section.tenMonHoc}</span>
                          <span className="td-code-inline">
                            {section.maMon} · LHP {section.maLhp} · {section.tenHocKy}
                          </span>
                        </td>
                        <td>{section.totalStudents}</td>
                        <td>
                          {section.averageScore == null
                            ? "—"
                            : section.averageScore.toFixed(1)}
                        </td>
                        <td>
                          {section.gradedStudents
                            ? `${Math.round((section.passedStudents / section.gradedStudents) * 100)}%`
                            : "—"}
                        </td>
                        <td>
                          {section.attendanceRecords
                            ? `${Math.round((section.attendanceUnits / section.attendanceRecords) * 100)}%`
                            : "—"}
                        </td>
                        <td>
                          <div style={{ position: "relative", display: "inline-block" }}>
                            <button
                              className="td-btn-outline"
                              aria-haspopup="menu"
                              aria-expanded={exportMenuFor === section.maLhp}
                              style={{ fontSize: "0.75rem", padding: "5px 9px" }}
                              onClick={() =>
                                setExportMenuFor((current) =>
                                  current === section.maLhp
                                    ? null
                                    : section.maLhp,
                                )
                              }
                            >
                              ↓ Xuất file
                            </button>
                            {exportMenuFor === section.maLhp && (
                              <div
                                role="menu"
                                aria-label={`Xuất thống kê lớp học phần ${section.maLhp}`}
                                style={{
                                  position: "absolute",
                                  top: "calc(100% + 5px)",
                                  right: 0,
                                  zIndex: 20,
                                  minWidth: 170,
                                  padding: 5,
                                  border: "1px solid #e2e8f0",
                                  borderRadius: 9,
                                  background: "#fff",
                                  boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
                                }}
                              >
                                {[
                                  {
                                    label: "Xuất Excel (.xlsx)",
                                    onClick: () => exportExcel(section),
                                  },
                                  {
                                    label: "Xuất PDF",
                                    onClick: () => exportPdf(section),
                                  },
                                ].map((option) => (
                                  <button
                                    key={option.label}
                                    role="menuitem"
                                    style={{
                                      display: "block",
                                      width: "100%",
                                      padding: "8px 10px",
                                      border: 0,
                                      borderRadius: 6,
                                      background: "transparent",
                                      color: "#334155",
                                      textAlign: "left",
                                      fontSize: "0.78rem",
                                      cursor: "pointer",
                                    }}
                                    onMouseEnter={(event) => {
                                      event.currentTarget.style.background =
                                        "#f1f5f9";
                                    }}
                                    onMouseLeave={(event) => {
                                      event.currentTarget.style.background =
                                        "transparent";
                                    }}
                                    onClick={() => {
                                      setExportMenuFor(null);
                                      option.onClick();
                                    }}
                                  >
                                    {option.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

type FacultyStudent = {
  id: string;
  name: string;
  email: string;
  gpa: number;
  hasGrades: boolean;
  attendance: number | null;
  status: string;
};

type FacultyStudentClass = {
  id: string;
  name: string;
  cohort: string;
  major: string;
  majorCode: string;
  studentCount: number;
  adviser: string;
  students: FacultyStudent[];
};

function FacultyStudentsPage({ teacherId }: { teacherId: string }) {
  const [expandedClass, setExpandedClass] = useState<string | null>(null);
  const [classSearch, setClassSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("all");
  const [gpaFilter, setGpaFilter] = useState("all");
  const [globalSearch, setGlobalSearch] = useState("");
  const [classes, setClasses] = useState<FacultyStudentClass[]>([]);
  const [facultyName, setFacultyName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    id: string;
    name: string;
  } | null>(null);
  const [detail, setDetail] = useState<
    (FacultyStudent & { cls: string; major: string }) | null
  >(null);
  const [warnSent, setWarnSent] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState("");
  const [sendingReminder, setSendingReminder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadFacultyStudents = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/sinhvien-khoa`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data?.classes)) {
          throw new Error(
            data?.message ||
              `Không thể tải danh sách sinh viên khoa (HTTP ${response.status}).`,
          );
        }
        if (!cancelled) {
          setClasses(data.classes as FacultyStudentClass[]);
          setFacultyName(String(data.faculty?.name ?? "").trim());
        }
      } catch (reason) {
        console.error("Lỗi tải danh sách sinh viên khoa:", reason);
        if (!cancelled) {
          setClasses([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải danh sách sinh viên khoa.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadFacultyStudents();
    return () => {
      cancelled = true;
    };
  }, [teacherId, reload]);

  const allFacultyStudents = classes.flatMap((classGroup) =>
    classGroup.students.map((student) => ({
      ...student,
      cls: classGroup.name,
      major: classGroup.major,
      cohort: classGroup.cohort,
    })),
  );
  const cohorts = Array.from(
    new Set(classes.map((classGroup) => classGroup.cohort).filter(Boolean)),
  );
  const matchesGpaFilter = (student: FacultyStudent) => {
    if (gpaFilter === "ungraded") return !student.hasGrades;
    if (!student.hasGrades) return gpaFilter === "all";
    if (gpaFilter === "under-2") return student.gpa < 2;
    if (gpaFilter === "2-to-2.49")
      return student.gpa >= 2 && student.gpa < 2.5;
    if (gpaFilter === "2.5-to-3.19")
      return student.gpa >= 2.5 && student.gpa < 3.2;
    if (gpaFilter === "3.2-plus") return student.gpa >= 3.2;
    return true;
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const sendWarn = (id: string, name: string) => {
    setWarnSent((prev) => new Set([...prev, id]));
    showToast(`Đã gửi cảnh báo đến sinh viên ${name}`);
    setCtxMenu(null);
  };

  const sendFacultyReminder = async (
    id: string,
    name: string,
    type: "Diem" | "DiemDanh",
  ) => {
    setCtxMenu(null);
    setSendingReminder(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/sinhvien-khoa/${encodeURIComponent(id)}/nhacnho`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ LoaiNhacNho: type }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Không thể gửi nhắc nhở sinh viên.");
      }
      showToast(
        `Đã gửi nhắc nhở ${type === "Diem" ? "điểm" : "điểm danh"} cho ${name}.`,
      );
    } catch (reason) {
      console.error("Lỗi gửi nhắc nhở sinh viên khoa:", reason);
      showToast(
        reason instanceof Error
          ? reason.message
          : "Không thể gửi nhắc nhở sinh viên.",
      );
    } finally {
      setSendingReminder(false);
    }
  };

  const reminderActionStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    padding: "8px 12px",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: "0.82rem",
    color: "#334155",
    borderRadius: 8,
    textAlign: "left",
  };

  const openStudentDetail = (studentId: string) => {
    const student = allFacultyStudents.find((item) => item.id === studentId);
    if (student) setDetail(student);
    setCtxMenu(null);
  };

  const renderStudentDetail = () =>
    detail && (
      <div
        role="presentation"
        onClick={() => setDetail(null)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          background: "rgba(15, 23, 42, 0.48)",
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="faculty-student-detail-title"
          className="td-card"
          onClick={(event) => event.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: 560,
            maxHeight: "90vh",
            overflowY: "auto",
            boxShadow: "0 20px 60px rgba(15, 23, 42, 0.25)",
          }}
        >
          <div className="td-card-header">
            <h3 className="td-card-title" id="faculty-student-detail-title">
              Chi tiết sinh viên
            </h3>
            <button
              className="td-action-btn"
              aria-label="Đóng chi tiết"
              onClick={() => setDetail(null)}
            >
              ✕
            </button>
          </div>
          <div style={{ padding: 20 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 13,
                  background: "#4f46e520",
                  color: "#4f46e5",
                  fontWeight: 700,
                  fontSize: "1.1rem",
                }}
              >
                {makeAvatar(detail.name)}
              </div>
              <div>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>
                  {detail.name}
                </div>
                <div style={{ color: "#64748b", fontSize: "0.82rem" }}>
                  {detail.id} · {detail.cls}
                </div>
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px 20px",
                fontSize: "0.85rem",
              }}
            >
              {[
                ["Email", detail.email || "—"],
                ["Khoa", facultyName || "—"],
                ["Lớp", detail.cls || "—"],
                ["Ngành", detail.major || "—"],
                ["GPA", detail.hasGrades ? detail.gpa.toFixed(2) : "Chưa có điểm"],
                [
                  "Tỉ lệ điểm danh",
                  detail.attendance == null ? "—" : `${detail.attendance}%`,
                ],
                ["Trạng thái", detail.status || "—"],
              ].map(([label, value]) => (
                <div key={label}>
                  <span
                    style={{
                      display: "block",
                      marginBottom: 2,
                      color: "#94a3b8",
                      fontSize: "0.75rem",
                    }}
                  >
                    {label}
                  </span>
                  <span style={{ fontWeight: 600, color: "#374151" }}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              padding: "12px 20px",
              borderTop: "1px solid #f1f5f9",
            }}
          >
            <button
              className="td-btn-outline"
              onClick={() => setDetail(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    );

  // Global search mode
  if (globalSearch.trim()) {
    const q = globalSearch.toLowerCase();
    const results = allFacultyStudents.filter(
      (s) =>
        (s.name.toLowerCase().includes(q) || s.id.includes(q)) &&
        (cohortFilter === "all" || s.cohort === cohortFilter) &&
        matchesGpaFilter(s),
    );
    return (
      <div className="td-page" onClick={() => setCtxMenu(null)}>
        {renderStudentDetail()}
        {toast && (
          <div
            style={{
              position: "fixed",
              bottom: 28,
              right: 28,
              background: "#0f172a",
              color: "#fff",
              borderRadius: 10,
              padding: "10px 18px",
              fontSize: "0.83rem",
              zIndex: 9999,
              boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
            }}
          >
            {toast}
          </div>
        )}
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
              minWidth: 200,
              padding: 6,
            }}
          >
            <button
              style={reminderActionStyle}
              disabled={sendingReminder}
              onClick={() => sendFacultyReminder(ctxMenu.id, ctxMenu.name, "Diem")}
            >
              📊 Gửi nhắc nhở điểm
            </button>
            <button
              style={reminderActionStyle}
              disabled={sendingReminder}
              onClick={() =>
                sendFacultyReminder(ctxMenu.id, ctxMenu.name, "DiemDanh")
              }
            >
              📋 Gửi nhắc nhở điểm danh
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
                color: warnSent.has(ctxMenu.id) ? "#10b981" : "#ef4444",
                borderRadius: 8,
              }}
              onClick={() => sendWarn(ctxMenu.id, ctxMenu.name)}
            >
              {warnSent.has(ctxMenu.id)
                ? "✓ Đã gửi cảnh báo"
                : "⚠ Gửi cảnh báo học vụ"}
            </button>
            <button
              style={reminderActionStyle}
              onClick={() => openStudentDetail(ctxMenu.id)}
            >
              👤 Xem thông tin chi tiết
            </button>
          </div>
        )}
        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">
              Kết quả tìm kiếm "{globalSearch}"{facultyName ? ` · ${facultyName}` : ""}{" "}
              <span className="td-badge">{results.length} SV</span>
            </h3>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                className="td-search"
                placeholder="Tìm sinh viên toàn khoa..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                autoFocus
              />
              <select
                className="td-select-sm"
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value)}
                aria-label="Lọc theo khóa"
              >
                <option value="all">Tất cả khóa</option>
                {cohorts.map((cohort) => (
                  <option key={cohort} value={cohort}>
                    Khóa {cohort}
                  </option>
                ))}
              </select>
              <select
                className="td-select-sm"
                value={gpaFilter}
                onChange={(e) => setGpaFilter(e.target.value)}
                aria-label="Lọc theo GPA"
              >
                <option value="all">Tất cả GPA</option>
                <option value="under-2">GPA dưới 2.0</option>
                <option value="2-to-2.49">GPA 2.0–2.49</option>
                <option value="2.5-to-3.19">GPA 2.5–3.19</option>
                <option value="3.2-plus">GPA từ 3.2</option>
                <option value="ungraded">Chưa có điểm</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div role="status" style={{ padding: 24, color: "#64748b" }}>
              Đang tải danh sách sinh viên...
            </div>
          ) : error ? (
            <div role="alert" style={{ padding: 24, color: "#b91c1c" }}>
              {error}
            </div>
          ) : results.length > 0 ? (
            <div className="td-table-wrap">
              <table className="td-table">
                <thead>
                  <tr>
                    <th>MSSV</th>
                    <th>Họ và tên</th>
                    <th>Lớp</th>
                    <th>Điểm danh</th>
                    <th>GPA</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((s) => (
                    <tr
                      key={s.id}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setCtxMenu({
                          x: e.clientX,
                          y: e.clientY,
                          id: s.id,
                          name: s.name,
                        });
                      }}
                      style={{ cursor: "context-menu" }}
                    >
                      <td>
                        <span className="td-code">{s.id}</span>
                      </td>
                      <td style={{ fontWeight: 600, color: "#0f172a" }}>
                        {s.name}
                        {warnSent.has(s.id) && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontSize: "0.68rem",
                              color: "#f59e0b",
                              background: "#fef3c7",
                              borderRadius: 4,
                              padding: "1px 5px",
                            }}
                          >
                            ⚠ Đã cảnh báo
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="td-code">{s.cls}</span>
                      </td>
                      <td>
                        <div className="td-prog-wrap">
                          <div className="td-prog-bar">
                            <div
                              className="td-prog-fill"
                              style={{
                                width: `${s.attendance ?? 0}%`,
                                background:
                                  (s.attendance ?? 0) >= 80 ? "#10b981" : "#ef4444",
                              }}
                            />
                          </div>
                          <span className="td-prog-pct">
                            {s.attendance == null ? "—" : `${s.attendance}%`}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`td-score ${!s.hasGrades ? "ok" : s.gpa >= 3.2 ? "good" : s.gpa >= 2.5 ? "ok" : "bad"}`}
                        >
                          {s.hasGrades ? s.gpa.toFixed(2) : "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`td-pill ${s.hasGrades && s.gpa < 2.0 ? "danger" : (s.hasGrades && s.gpa < 2.5) || (s.attendance != null && s.attendance < 80) ? "warning" : "good"}`}
                        >
                          {!s.hasGrades
                            ? "Chưa có điểm"
                            : s.gpa < 2.0
                            ? "Nguy cơ"
                            : s.gpa < 2.5 || (s.attendance != null && s.attendance < 80)
                              ? "Chú ý"
                              : "Bình thường"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              style={{
                padding: 32,
                textAlign: "center",
                color: "#94a3b8",
                fontSize: "0.85rem",
              }}
            >
              Không tìm thấy sinh viên nào
            </div>
          )}
        </div>
      </div>
    );
  }

  const filteredClasses = classes.filter(
    (classGroup) =>
      (cohortFilter === "all" || classGroup.cohort === cohortFilter) &&
      (classGroup.name.toLowerCase().includes(classSearch.toLowerCase()) ||
        classGroup.major.toLowerCase().includes(classSearch.toLowerCase())) &&
      classGroup.students.some(matchesGpaFilter),
  );

  return (
    <div className="td-page" onClick={() => setCtxMenu(null)}>
      {renderStudentDetail()}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 28,
            right: 28,
            background: "#0f172a",
            color: "#fff",
            borderRadius: 10,
            padding: "10px 18px",
            fontSize: "0.83rem",
            zIndex: 9999,
            boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
          }}
        >
          {toast}
        </div>
      )}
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
            minWidth: 200,
            padding: 6,
          }}
        >
          <button
            style={reminderActionStyle}
            disabled={sendingReminder}
            onClick={() => sendFacultyReminder(ctxMenu.id, ctxMenu.name, "Diem")}
          >
            📊 Gửi nhắc nhở điểm
          </button>
          <button
            style={reminderActionStyle}
            disabled={sendingReminder}
            onClick={() =>
              sendFacultyReminder(ctxMenu.id, ctxMenu.name, "DiemDanh")
            }
          >
            📋 Gửi nhắc nhở điểm danh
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
              color: warnSent.has(ctxMenu.id) ? "#10b981" : "#ef4444",
              borderRadius: 8,
            }}
            onClick={() => sendWarn(ctxMenu.id, ctxMenu.name)}
          >
            {warnSent.has(ctxMenu.id)
              ? "✓ Đã gửi cảnh báo"
              : "⚠ Gửi cảnh báo học vụ"}
          </button>
          <button
            style={reminderActionStyle}
            onClick={() => openStudentDetail(ctxMenu.id)}
          >
            👤 Xem thông tin chi tiết
          </button>
        </div>
      )}

      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">
            Sinh viên khoa{facultyName ? ` — ${facultyName}` : " — theo lớp"}
            <span className="td-badge" style={{ marginLeft: 8 }}>
              {classes.length} lớp · {classes.reduce((total, cls) => total + cls.studentCount, 0)} SV
            </span>
          </h3>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              className="td-search"
              placeholder="🔍 Tìm sinh viên trong khoa..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              style={{ minWidth: 220 }}
            />
            <input
              className="td-search"
              placeholder="Lọc lớp, ngành..."
              value={classSearch}
              onChange={(e) => setClassSearch(e.target.value)}
              style={{ maxWidth: 180 }}
            />
            <select
              className="td-select-sm"
              value={cohortFilter}
              onChange={(e) => setCohortFilter(e.target.value)}
              aria-label="Lọc theo khóa"
            >
              <option value="all">Tất cả khóa</option>
              {cohorts.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              className="td-select-sm"
              value={gpaFilter}
              onChange={(e) => setGpaFilter(e.target.value)}
              aria-label="Lọc theo GPA"
            >
              <option value="all">Tất cả GPA</option>
              <option value="under-2">GPA dưới 2.0</option>
              <option value="2-to-2.49">GPA 2.0–2.49</option>
              <option value="2.5-to-3.19">GPA 2.5–3.19</option>
              <option value="3.2-plus">GPA từ 3.2</option>
              <option value="ungraded">Chưa có điểm</option>
            </select>
          </div>
        </div>
        {loading ? (
          <div role="status" style={{ padding: 24, color: "#64748b" }}>
            Đang tải lớp và sinh viên trong khoa...
          </div>
        ) : error ? (
          <div role="alert" style={{ padding: 24, color: "#b91c1c" }}>
            {error}{" "}
            <button
              className="td-action-btn"
              onClick={() => setReload((value) => value + 1)}
            >
              Thử lại
            </button>
          </div>
        ) : filteredClasses.length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredClasses.map((cls) => {
            const isOpen = expandedClass === cls.id;
            const students = cls.students.filter(matchesGpaFilter);
            return (
              <div
                key={cls.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 20px",
                    cursor: "pointer",
                    background: isOpen ? "#f8faff" : "#fff",
                  }}
                  onClick={() => setExpandedClass(isOpen ? null : cls.id)}
                >
                  <div
                    style={{ display: "flex", gap: 14, alignItems: "center" }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: "#ede9fe",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: "0.78rem",
                        color: "#6d28d9",
                      }}
                    >
                        {cls.cohort || "—"}
                    </div>
                    <div>
                      <p
                        style={{
                          fontWeight: 700,
                          fontSize: "0.9rem",
                          color: "#0f172a",
                          margin: 0,
                        }}
                      >
                        {cls.name}
                      </p>
                      <p
                        style={{
                          fontSize: "0.75rem",
                          color: "#64748b",
                          margin: 0,
                        }}
                      >
                        {cls.major} · GVCN: {cls.adviser ?? "Chưa có"}
                      </p>
                    </div>
                  </div>
                  <div
                    style={{ display: "flex", gap: 10, alignItems: "center" }}
                  >
                    <span className="td-badge">{students.length} SV</span>
                    <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </div>
                </div>
                {isOpen && (
                  <div style={{ borderTop: "1px solid #f1f5f9" }}>
                    {students.length > 0 ? (
                      <div className="td-table-wrap">
                        <table className="td-table">
                          <thead>
                            <tr>
                              <th>MSSV</th>
                              <th>Họ và tên</th>
                              <th>Điểm danh</th>
                              <th>GPA</th>
                              <th>Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody>
                            {students.map((s) => (
                              <tr
                                key={s.id}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  setCtxMenu({
                                    x: e.clientX,
                                    y: e.clientY,
                                    id: s.id,
                                    name: s.name,
                                  });
                                }}
                                style={{ cursor: "context-menu" }}
                              >
                                <td>
                                  <span className="td-code">{s.id}</span>
                                </td>
                                <td
                                  style={{ fontWeight: 600, color: "#0f172a" }}
                                >
                                  {s.name}
                                  {warnSent.has(s.id) && (
                                    <span
                                      style={{
                                        marginLeft: 6,
                                        fontSize: "0.68rem",
                                        color: "#f59e0b",
                                        background: "#fef3c7",
                                        borderRadius: 4,
                                        padding: "1px 5px",
                                      }}
                                    >
                                      ⚠ Đã cảnh báo
                                    </span>
                                  )}
                                </td>
                                <td>
                                  <div className="td-prog-wrap">
                                    <div className="td-prog-bar">
                                      <div
                                        className="td-prog-fill"
                                        style={{
                                          width: `${s.attendance ?? 0}%`,
                                          background:
                                            (s.attendance ?? 0) >= 80
                                              ? "#10b981"
                                              : "#ef4444",
                                        }}
                                      />
                                    </div>
                                    <span className="td-prog-pct">
                                      {s.attendance == null
                                        ? "—"
                                        : `${s.attendance}%`}
                                    </span>
                                  </div>
                                </td>
                                <td>
                                  <span
                                    className={`td-score ${!s.hasGrades ? "ok" : s.gpa >= 3.2 ? "good" : s.gpa >= 2.5 ? "ok" : "bad"}`}
                                  >
                                    {s.hasGrades ? s.gpa.toFixed(2) : "—"}
                                  </span>
                                </td>
                                <td>
                                  <span
                                    className={`td-pill ${s.hasGrades && s.gpa < 2.0 ? "danger" : (s.hasGrades && s.gpa < 2.5) || (s.attendance != null && s.attendance < 80) ? "warning" : "good"}`}
                                  >
                                    {!s.hasGrades
                                      ? "Chưa có điểm"
                                      : s.gpa < 2.0
                                      ? "Nguy cơ"
                                      : s.gpa < 2.5 || (s.attendance != null && s.attendance < 80)
                                        ? "Chú ý"
                                        : "Bình thường"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: "20px",
                          textAlign: "center",
                          color: "#94a3b8",
                          fontSize: "0.83rem",
                        }}
                      >
                        Chưa có dữ liệu sinh viên cho lớp này
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        ) : (
          <div
            style={{
              padding: 32,
              textAlign: "center",
              color: "#94a3b8",
              fontSize: "0.85rem",
            }}
          >
            {classes.length
              ? "Không có lớp phù hợp với bộ lọc."
              : "Khoa chưa có lớp nào."}
          </div>
        )}
      </div>
    </div>
  );
}

function FacultyCoursesPage({ teacherId }: { teacherId: string }) {
  const [search, setSearch] = useState("");
  const [courses, setCourses] = useState<FacultyCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<FacultyCourse | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadCourses = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `${API_BASE}/api/giangvien/${encodeURIComponent(teacherId)}/monhoc-khoa`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data?.courses)) {
          throw new Error(
            data?.message ||
              `Không thể tải danh sách môn học (HTTP ${response.status}).`,
          );
        }
        if (!cancelled) {
          setCourses(
            data.courses.map((course: Record<string, unknown>) => {
              const sections = Number(course.SoLop ?? 0);
              const activeSections = Number(course.SoLopDangHoc ?? 0);
              return {
                code: String(course.MaMon ?? "").trim(),
                name: String(course.TenMonHoc ?? "").trim(),
                credits: Number(course.SoTinChi ?? 0),
                teacher:
                  String(course.GiangVienPhuTrach ?? "").trim() ||
                  "Chưa phân công",
                status:
                  sections === 0
                    ? "no-sections"
                    : activeSections > 0
                      ? "ongoing"
                      : "completed",
                sections,
              };
            }),
          );
        }
      } catch (reason) {
        console.error("Lỗi tải môn học của khoa:", reason);
        if (!cancelled) {
          setCourses([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải danh sách môn học.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCourses();
    return () => {
      cancelled = true;
    };
  }, [teacherId, reload]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const filtered = courses
    .map((c, i) => ({ ...c, _idx: i }))
    .filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.teacher.toLowerCase().includes(search.toLowerCase()),
    );

  const handleEdit = (idx: number) => {
    setEditIdx(idx);
    setEditForm({ ...courses[idx] });
  };

  const handleSave = () => {
    if (editForm === null || editIdx === null) return;
    setCourses((prev) => prev.map((c, i) => (i === editIdx ? editForm : c)));
    showToast(
      `Đã cập nhật môn "${editForm.name}" — thông báo đã gửi đến Admin hệ thống`,
    );
    setEditIdx(null);
    setEditForm(null);
  };

  return (
    <div className="td-page">
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 28,
            right: 28,
            background: "#0f172a",
            color: "#fff",
            borderRadius: 10,
            padding: "10px 18px",
            fontSize: "0.83rem",
            zIndex: 9999,
            boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
          }}
        >
          {toast}
        </div>
      )}

      {editForm !== null && editIdx !== null && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 200,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              width: 480,
              boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "18px 24px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700 }}>
                Chỉnh sửa thông tin môn học
              </h3>
              <button
                onClick={() => {
                  setEditIdx(null);
                  setEditForm(null);
                }}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  color: "#94a3b8",
                }}
              >
                ×
              </button>
            </div>
            <div
              style={{
                padding: "20px 24px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 14,
                }}
              >
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 5 }}
                >
                  <label
                    style={{
                      fontSize: "0.77rem",
                      fontWeight: 700,
                      color: "#374151",
                    }}
                  >
                    Mã môn
                  </label>
                  <input
                    className="td-search"
                    value={editForm.code}
                    disabled
                    style={{ background: "#f8fafc", color: "#94a3b8" }}
                  />
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 5 }}
                >
                  <label
                    style={{
                      fontSize: "0.77rem",
                      fontWeight: 700,
                      color: "#374151",
                    }}
                  >
                    Số tín chỉ
                  </label>
                  <input
                    className="td-search"
                    type="number"
                    min="1"
                    max="10"
                    value={editForm.credits}
                    onChange={(e) =>
                      setEditForm((f) =>
                        f ? { ...f, credits: +e.target.value } : f,
                      )
                    }
                  />
                </div>
                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  <label
                    style={{
                      fontSize: "0.77rem",
                      fontWeight: 700,
                      color: "#374151",
                    }}
                  >
                    Tên môn học
                  </label>
                  <input
                    className="td-search"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((f) =>
                        f ? { ...f, name: e.target.value } : f,
                      )
                    }
                    style={{ width: "100%" }}
                  />
                </div>
                <div
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                  }}
                >
                  <label
                    style={{
                      fontSize: "0.77rem",
                      fontWeight: 700,
                      color: "#374151",
                    }}
                  >
                    Giảng viên phụ trách
                  </label>
                  <input
                    className="td-search"
                    value={editForm.teacher}
                    onChange={(e) =>
                      setEditForm((f) =>
                        f ? { ...f, teacher: e.target.value } : f,
                      )
                    }
                    style={{ width: "100%" }}
                  />
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 5 }}
                >
                  <label
                    style={{
                      fontSize: "0.77rem",
                      fontWeight: 700,
                      color: "#374151",
                    }}
                  >
                    Số lớp
                  </label>
                  <input
                    className="td-search"
                    type="number"
                    min="0"
                    value={editForm.sections}
                    onChange={(e) =>
                      setEditForm((f) =>
                        f ? { ...f, sections: +e.target.value } : f,
                      )
                    }
                  />
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 5 }}
                >
                  <label
                    style={{
                      fontSize: "0.77rem",
                      fontWeight: 700,
                      color: "#374151",
                    }}
                  >
                    Trạng thái
                  </label>
                  <select
                    className="td-select-sm"
                    value={editForm.status}
                    onChange={(e) => {
                      const status = e.target.value;
                      if (
                        status === "ongoing" ||
                        status === "completed" ||
                        status === "no-sections" ||
                        status === "planned"
                      ) {
                        setEditForm((form) =>
                          form ? { ...form, status } : form,
                        );
                      }
                    }}
                    style={{ width: "100%" }}
                  >
                    <option value="ongoing">Đang học</option>
                    <option value="completed">Kết thúc</option>
                    <option value="planned">Lên kế hoạch</option>
                  </select>
                </div>
              </div>
              <div
                style={{
                  background: "#fef3c7",
                  border: "1px solid #fcd34d",
                  borderRadius: 8,
                  padding: "8px 12px",
                  fontSize: "0.77rem",
                  color: "#92400e",
                }}
              >
                ⚠ Sau khi lưu, thông báo thay đổi sẽ được gửi tự động đến Admin
                hệ thống để xét duyệt.
              </div>
            </div>
            <div
              style={{
                padding: "12px 24px",
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
              }}
            >
              <button
                className="td-btn-outline"
                onClick={() => {
                  setEditIdx(null);
                  setEditForm(null);
                }}
              >
                Hủy
              </button>
              <button className="td-btn-primary" onClick={handleSave}>
                Lưu & gửi thông báo
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Môn học của khoa</h3>
          <input
            className="td-search"
            placeholder="Tìm môn học, giảng viên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {loading && (
          <div role="status" style={{ padding: 20, color: "#64748b" }}>
            Đang tải danh sách môn học...
          </div>
        )}
        {error && (
          <div role="alert" style={{ padding: 20, color: "#b91c1c" }}>
            {error}{" "}
            <button
              className="td-btn-outline"
              onClick={() => setReload((value) => value + 1)}
            >
              Thử tải lại
            </button>
          </div>
        )}
        <div className="td-table-wrap">
          <table className="td-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn học</th>
                <th>Số TC</th>
                <th>Giảng viên phụ trách</th>
                <th>Số lớp</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                !error &&
                filtered.map((c) => (
                <tr key={c.code + c._idx}>
                  <td>
                    <span className="td-code">{c.code}</span>
                  </td>
                  <td style={{ fontWeight: 600, color: "#0f172a" }}>
                    {c.name}
                  </td>
                  <td>{c.credits}</td>
                  <td style={{ fontSize: "0.82rem", color: "#475569" }}>
                    {c.teacher}
                  </td>
                  <td>{c.sections}</td>
                  <td>
                    <span
                      className={`td-pill ${c.status === "ongoing" ? "active" : "done"}`}
                    >
                      {c.status === "ongoing"
                        ? "Đang học"
                        : c.status === "completed"
                          ? "Kết thúc"
                          : c.status === "planned"
                            ? "Lên kế hoạch"
                            : "Chưa mở lớp"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="td-action-btn"
                      onClick={() => handleEdit(c._idx)}
                    >
                      Sửa
                    </button>
                  </td>
                </tr>
                ))}
              {!loading && !error && filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: 24,
                      textAlign: "center",
                      color: "#94a3b8",
                    }}
                  >
                    {courses.length
                      ? "Không tìm thấy môn học phù hợp."
                      : "Khoa chưa có môn học nào."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

type TeacherInfo = ReturnType<typeof buildTeacher>;
function AccountPage({
  TEACHER,
  onProfileUpdated,
}: {
  TEACHER: TeacherInfo;
  onProfileUpdated: (profile: {
    name: string;
    email: string;
    dateOfBirth: string;
    phone: string;
  }) => void;
}) {
  const [toggles, setToggles] = useState({
    grade: true,
    attendance: true,
    email: false,
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [profile, setProfile] = useState({
    name: TEACHER.name,
    email: TEACHER.email,
    dateOfBirth: TEACHER.dateOfBirth,
    phone: TEACHER.phone,
  });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const toggle = (k: keyof typeof toggles) =>
    setToggles((prev) => ({ ...prev, [k]: !prev[k] }));

  const dateForInput = (value: string) => {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : value.slice(0, 10);
  };

  const updateProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(TEACHER.id)}/hoso`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            HoTen: profile.name,
            Email: profile.email,
            NgaySinh: profile.dateOfBirth,
            DienThoai: profile.phone,
            CurrentPassword: currentPassword,
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data.teacher) {
        throw new Error(
          data?.message || "Không thể cập nhật thông tin cá nhân.",
        );
      }
      const teacher = data.teacher;
      const isoDate = String(teacher.NgaySinh ?? "").slice(0, 10);
      const [year, month, day] = isoDate.split("-");
      const updatedProfile = {
        name: String(teacher.HoTen ?? "").trim(),
        email: String(teacher.Email ?? "").trim(),
        dateOfBirth: year && month && day ? `${day}/${month}/${year}` : "",
        phone: String(teacher.DienThoai ?? "").trim(),
      };
      setProfile(updatedProfile);
      onProfileUpdated(updatedProfile);
      setCurrentPassword("");
      setEditingProfile(false);
      setFeedback({ type: "success", message: data.message });
    } catch (reason) {
      console.error("Lỗi cập nhật hồ sơ giảng viên:", reason);
      setFeedback({
        type: "error",
        message:
          reason instanceof Error
            ? reason.message
            : "Không thể cập nhật thông tin cá nhân.",
      });
    } finally {
      setBusy(false);
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(
        `${API_BASE}/api/giangvien/${encodeURIComponent(TEACHER.id)}/matkhau`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            CurrentPassword: currentPassword,
            NewPassword: newPassword,
            ConfirmPassword: confirmPassword,
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Không thể đổi mật khẩu.");
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setChangingPassword(false);
      setFeedback({ type: "success", message: data.message });
    } catch (reason) {
      console.error("Lỗi đổi mật khẩu giảng viên:", reason);
      setFeedback({
        type: "error",
        message:
          reason instanceof Error ? reason.message : "Không thể đổi mật khẩu.",
      });
    } finally {
      setBusy(false);
    }
  };

  const fieldStyle = {
    width: "100%",
    padding: "8px 10px",
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    color: "#0f172a",
    fontSize: "0.82rem",
    boxSizing: "border-box" as const,
  };

  return (
    <div className="td-page">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className="td-card"
          style={{
            color: feedback.type === "error" ? "#b91c1c" : "#166534",
            marginBottom: 0,
          }}
        >
          {feedback.message}
        </div>
      )}
      <div className="td-two-col">
        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">Thông tin cá nhân</h3>
          </div>
          <div className="td-profile-avatar-wrap">
            <div className="td-profile-avatar">{makeAvatar(profile.name)}</div>
            <div>
              <p
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: "#0f172a",
                  margin: "0 0 3px",
                }}
              >
                {profile.name}
              </p>
              <p style={{ fontSize: "0.78rem", color: "#94a3b8", margin: 0 }}>
                Mã GV: {TEACHER.id}
              </p>
            </div>
          </div>
          <form onSubmit={updateProfile}>
            <div className="td-profile-fields">
              {[
                ["Họ và tên", profile.name],
                ["Ngày sinh", profile.dateOfBirth],
                ["Mã giảng viên", TEACHER.id],
                ["Học hàm/Học vị", TEACHER.title],
                ["Khoa", TEACHER.faculty],
                ["Email", profile.email],
                ["Điện thoại", profile.phone || "Chưa cập nhật"],
                ["Học kỳ hiện tại", TEACHER.semester],
                ["Số lớp đang dạy", `${TEACHER.courses} lớp`],
                ["Tổng sinh viên", `${TEACHER.students} SV`],
              ].map(([label, value]) => {
                const editable = ["Họ và tên", "Ngày sinh", "Email", "Điện thoại"].includes(label);
                return (
                  <div key={label} className="td-profile-row">
                    <span className="td-profile-label">{label}</span>
                    {editingProfile && editable ? (
                      <input
                        aria-label={label}
                        required={label === "Họ và tên" || label === "Email"}
                        type={
                          label === "Ngày sinh"
                            ? "date"
                            : label === "Email"
                              ? "email"
                              : label === "Điện thoại"
                                ? "tel"
                                : "text"
                        }
                        value={
                          label === "Họ và tên"
                            ? profile.name
                            : label === "Ngày sinh"
                              ? dateForInput(profile.dateOfBirth)
                              : label === "Email"
                                ? profile.email
                                : profile.phone
                        }
                        onChange={(event) =>
                          setProfile((previous) => ({
                            ...previous,
                            [label === "Họ và tên"
                              ? "name"
                              : label === "Ngày sinh"
                                ? "dateOfBirth"
                                : label === "Email"
                                  ? "email"
                                  : "phone"]: event.target.value,
                          }))
                        }
                        style={{ ...fieldStyle, maxWidth: 300 }}
                      />
                    ) : (
                      <span className="td-profile-value">{value}</span>
                    )}
                  </div>
                );
              })}
            </div>
            {editingProfile && (
              <div
                style={{
                  display: "flex",
                  alignItems: "end",
                  gap: 10,
                  flexWrap: "wrap",
                  marginTop: 16,
                }}
              >
                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 5,
                    flex: "1 1 220px",
                    color: "#475569",
                    fontSize: "0.76rem",
                    fontWeight: 600,
                  }}
                >
                  Mật khẩu hiện tại để xác nhận
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    style={fieldStyle}
                  />
                </label>
                <button
                  className="td-btn-primary"
                  type="submit"
                  disabled={busy}
                  style={{ opacity: busy ? 0.65 : 1 }}
                >
                  {busy ? "Đang lưu..." : "Lưu thông tin"}
                </button>
              </div>
            )}
          </form>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="td-card">
            <div className="td-card-header">
              <h3 className="td-card-title">Bảo mật tài khoản</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                className="td-btn-primary"
                type="button"
                onClick={() => {
                  setEditingProfile((editing) => !editing);
                  setCurrentPassword("");
                  setFeedback(null);
                }}
              >
                {editingProfile
                  ? "Đóng chỉnh sửa thông tin"
                  : "Cập nhật thông tin cá nhân"}
              </button>
            {!changingPassword ? (
              <button
                className="td-btn-outline"
                onClick={() => {
                  setChangingPassword(true);
                  setCurrentPassword("");
                  setFeedback(null);
                }}
              >
                Đổi mật khẩu
              </button>
            ) : (
              <form
                onSubmit={updatePassword}
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                {[
                  {
                    label: "Mật khẩu hiện tại",
                    value: currentPassword,
                    setValue: setCurrentPassword,
                    autoComplete: "current-password",
                  },
                  {
                    label: "Mật khẩu mới",
                    value: newPassword,
                    setValue: setNewPassword,
                    autoComplete: "new-password",
                  },
                  {
                    label: "Xác nhận mật khẩu mới",
                    value: confirmPassword,
                    setValue: setConfirmPassword,
                    autoComplete: "new-password",
                  },
                ].map((field) => (
                  <label
                    key={field.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 5,
                      color: "#475569",
                      fontSize: "0.76rem",
                      fontWeight: 600,
                    }}
                  >
                    {field.label}
                    <input
                      required
                      type="password"
                      autoComplete={field.autoComplete}
                      minLength={field.label === "Mật khẩu hiện tại" ? undefined : 8}
                      value={field.value}
                      onChange={(event) => field.setValue(event.target.value)}
                      style={fieldStyle}
                    />
                  </label>
                ))}
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="td-btn-primary"
                    type="submit"
                    disabled={busy}
                    style={{ opacity: busy ? 0.65 : 1 }}
                  >
                    {busy ? "Đang lưu..." : "Lưu mật khẩu"}
                  </button>
                  <button
                    className="td-btn-outline"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setChangingPassword(false);
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                    }}
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}
            </div>
          </div>
          <div className="td-card">
            <div className="td-card-header">
              <h3 className="td-card-title">Thông báo hệ thống</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { key: "grade" as const, label: "Nhắc nhập điểm cuối kỳ" },
                { key: "attendance" as const, label: "Cảnh báo điểm danh" },
                { key: "email" as const, label: "Thông báo qua email" },
              ].map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: "0.83rem", color: "#374151" }}>
                    {item.label}
                  </span>
                  <div
                    className={`td-toggle ${toggles[item.key] ? "on" : ""}`}
                    onClick={() => toggle(item.key)}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="td-toggle-knob" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const NAV_REGULAR: {
  id: NavItem;
  label: string;
  icon: string;
  badge?: number;
}[] = [
  {
    id: "overview",
    label: "Tổng quan",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    id: "classes",
    label: "Lớp học phần",
    icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
  },
  {
    id: "schedule",
    label: "Lịch giảng dạy",
    icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
  {
    id: "warnings",
    label: "Cảnh báo sinh viên",
    icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  },
  {
    id: "reports",
    label: "Thống kê",
    icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
  {
    id: "account",
    label: "Hồ sơ cá nhân",
    icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  },
];

const NAV_DEAN_EXTRA: { id: NavItem; label: string; icon: string }[] = [
  {
    id: "faculty-students",
    label: "Sinh viên khoa",
    icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
  },
  {
    id: "faculty-courses",
    label: "Môn học",
    icon: "M4 6h16M4 10h16M4 14h16M4 18h16",
  },
];

const PAGE_TITLE: Record<NavItem, string> = {
  overview: "Tổng quan",
  classes: "Lớp học phần",
  schedule: "Lịch giảng dạy",
  warnings: "Cảnh báo sinh viên",
  reports: "Thống kê",
  account: "Hồ sơ cá nhân",
  "faculty-students": "Sinh viên khoa",
  "faculty-courses": "Môn học",
};

const TEACHER_NOTIFICATIONS = [
  {
    icon: "📋",
    color: "#ede9fe",
    message:
      "SV-MAU-014 submits a grade review request for IT3040",
    time: "10 phút trước",
    unread: true,
  },
  {
    icon: "⚠️",
    color: "#fef3c7",
    message:
      "Có 3 sinh viên lớp CNTT2022A có nguy cơ cảnh báo học vụ học kỳ này",
    time: "1 giờ trước",
    unread: true,
  },
  {
    icon: "✅",
    color: "#dcfce7",
    message: "Điểm học kỳ lớp CNTT2021A đã được phê duyệt bởi phòng đào tạo",
    time: "3 giờ trước",
    unread: false,
  },
  {
    icon: "📅",
    color: "#e0f2fe",
    message: "Nhắc nhở: Hạn nộp điểm học phần IT4080 là 15/09/2026",
    time: "Hôm qua",
    unread: false,
  },
  {
    icon: "📢",
    color: "#fce7f3",
    message:
      "Thông báo từ phòng đào tạo: Lịch thi HK1 2024-2025 đã được cập nhật",
    time: "2 ngày trước",
    unread: false,
  },
];

export default function TeacherDashboard({
  onLogout,
  backLabel,
  account,
  faculties = [],
}: {
  onLogout: () => void;
  backLabel?: string;
  account: TeacherAccount;
  faculties?: Faculty[];
}) {
  const [teacherAccount, setTeacherAccount] = useState(account);
  useEffect(() => {
    setTeacherAccount(account);
  }, [account]);
  const TEACHER = buildTeacher(teacherAccount);
  const [nav, setNav] = useState<NavItem>("overview");
  const [sideOpen, setSideOpen] = useState(false);
  const [targetClass, setTargetClass] = useState<string | undefined>(undefined);
  const [showNotif, setShowNotif] = useState(false);

  const onNavigate = (page: NavItem, classKey?: string) => {
    setTargetClass(classKey);
    setNav(page);
    setSideOpen(false);
  };

  const myRole = faculties
    .flatMap((f) => f.roles ?? [])
    .find((r) => r.teacherId === TEACHER.id);
  const isDean =
    myRole?.position === "dean" || myRole?.position === "vice_dean";
  const roleLabel =
    myRole?.position === "dean"
      ? "Trưởng khoa"
      : myRole?.position === "vice_dean"
        ? "Phó khoa"
        : "Giảng viên";

  const navItems = isDean
    ? [...NAV_REGULAR.slice(0, 5), ...NAV_DEAN_EXTRA, NAV_REGULAR[5]]
    : NAV_REGULAR;

  return (
    <div className="td-wrapper">
      <aside className={`td-sidebar ${sideOpen ? "open" : ""}`}>
        <div className="td-sidebar-logo">
          <div className="td-sidebar-logo-icon">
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
          <span className="td-sidebar-logo-text">Hệ thống quản lý</span>
        </div>

        <div className="td-sidebar-user">
          <div className="td-sidebar-avatar">{TEACHER.avatar}</div>
          <div className="td-sidebar-user-info">
            <p className="td-sidebar-user-name">{TEACHER.name}</p>
            <p className="td-sidebar-user-role">{roleLabel}</p>
          </div>
        </div>

        <nav className="td-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`td-nav-item ${nav === item.id ? "active" : ""}`}
              onClick={() => {
                setNav(item.id);
                setSideOpen(false);
              }}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={item.icon} />
              </svg>
              <span>{item.label}</span>
              {"badge" in item && (item as { badge?: number }).badge ? (
                <span className="td-nav-badge">
                  {(item as { badge?: number }).badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <button className="td-logout" onClick={onLogout}>
          <svg
            width="17"
            height="17"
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
          {backLabel ?? "Đăng xuất"}
        </button>
      </aside>

      {sideOpen && (
        <div className="td-overlay" onClick={() => setSideOpen(false)} />
      )}

      <div className="td-main">
        <header className="td-topbar">
          <div className="td-topbar-left">
            <button className="td-hamburger" onClick={() => setSideOpen(true)}>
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
              <h1 className="td-topbar-title">{PAGE_TITLE[nav]}</h1>
              <p className="td-topbar-sub">
                {TEACHER.faculty} · {TEACHER.semester}
              </p>
            </div>
          </div>
          <div className="td-topbar-right">
            <div className="td-topbar-role-badge">{roleLabel}</div>
            <div style={{ position: "relative" }}>
              <button
                className="td-icon-btn"
                onClick={() => setShowNotif((v) => !v)}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className="td-notif-dot" />
              </button>
              {showNotif && (
                <div
                  style={{
                    position: "absolute",
                    top: 44,
                    right: 0,
                    width: 320,
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 14,
                    boxShadow: "0 8px 32px rgba(0,0,0,0.14)",
                    zIndex: 500,
                    overflow: "hidden",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    style={{
                      padding: "14px 18px 10px",
                      borderBottom: "1px solid #f1f5f9",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: "0.88rem",
                        color: "#0f172a",
                      }}
                    >
                      Thông báo
                    </span>
                    <button
                      style={{
                        fontSize: "0.72rem",
                        color: "#6366f1",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                      onClick={() => setShowNotif(false)}
                    >
                      Đóng
                    </button>
                  </div>
                  <div style={{ maxHeight: 320, overflowY: "auto" }}>
                    {TEACHER_NOTIFICATIONS.map((n, i) => (
                      <div
                        key={i}
                        style={{
                          padding: "12px 18px",
                          borderBottom: "1px solid #f8fafc",
                          display: "flex",
                          gap: 12,
                          alignItems: "flex-start",
                          background: n.unread ? "#f8faff" : "#fff",
                        }}
                      >
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 10,
                            background: n.color,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.85rem",
                            flexShrink: 0,
                          }}
                        >
                          {n.icon}
                        </div>
                        <div>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "0.81rem",
                              fontWeight: n.unread ? 700 : 500,
                              color: "#0f172a",
                              lineHeight: 1.4,
                            }}
                          >
                            {n.message}
                          </p>
                          <p
                            style={{
                              margin: "3px 0 0",
                              fontSize: "0.7rem",
                              color: "#94a3b8",
                            }}
                          >
                            {n.time}
                          </p>
                        </div>
                        {n.unread && (
                          <div
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: "#6366f1",
                              marginLeft: "auto",
                              marginTop: 6,
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="td-topbar-avatar">{TEACHER.avatar}</div>
          </div>
        </header>

        <main className="td-content" onClick={() => setShowNotif(false)}>
          {nav === "overview" && (
            <OverviewPage onNavigate={onNavigate} teacherId={account.id} />
          )}
          {nav === "classes" && (
            <ClassesPage initialTarget={targetClass} teacherId={account?.id} />
          )}
          {nav === "schedule" && <SchedulePage teacherId={account.id} />}
          {nav === "warnings" && <WarningsPage teacherId={account.id} />}
          {nav === "reports" && <ReportsPage teacherId={account.id} />}
          {nav === "account" && (
            <AccountPage
              TEACHER={TEACHER}
              onProfileUpdated={(profile) => {
                setTeacherAccount((current) => {
                  const updated = {
                    ...current,
                    name: profile.name,
                    email: profile.email,
                    dateOfBirth: profile.dateOfBirth,
                    phone: profile.phone,
                  };
                  try {
                    sessionStorage.setItem(
                      "et_teacher_session",
                      JSON.stringify({ ...updated, password: undefined }),
                    );
                  } catch (error) {
                    console.error(
                      "Không thể cập nhật hồ sơ giảng viên trong phiên trình duyệt:",
                      error,
                    );
                  }
                  return updated;
                });
              }}
            />
          )}
          {nav === "faculty-students" && (
            <FacultyStudentsPage teacherId={teacherAccount.id} />
          )}
          {nav === "faculty-courses" && (
            <FacultyCoursesPage teacherId={teacherAccount.id} />
          )}
        </main>
      </div>
    </div>
  );
}
