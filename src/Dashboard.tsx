import { useEffect, useState } from "react";
import "./dashboard.css";
import "./admin-dashboard.css";
import "./dashboard-theme.css";
import {
  DashboardThemeToggle,
  useDashboardTheme,
} from "./dashboardTheme";
import type { ExamEntry, StudentAccount } from "./store";

type NavItem =
  | "study"
  | "schedule"
  | "grades"
  | "warnings"
  | "profile"
  | "exam"
  | "register";

function makeAvatar(name: string) {
  const parts = name
    .replace(/^(GS|PGS|TS|ThS)\.\s*/i, "")
    .trim()
    .split(" ");
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

type StudentWarningItem = {
  id: string;
  type: "danger" | "warning" | "info";
  icon: string;
  title: string;
  desc: string;
  course: string | null;
  note?: string | null;
  time?: string;
  isRead?: boolean;
};

type ReminderNotification = {
  id: number;
  title: string;
  text: string;
  isRead: boolean;
  happenedAt: string;
};

type StudentNotification = {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  target: NavItem;
};

const NAV_ITEMS: { id: NavItem; label: string; icon: string }[] = [
  {
    id: "study",
    label: "Học tập",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    id: "schedule",
    label: "Lịch học",
    icon: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
  {
    id: "exam",
    label: "Lịch thi",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  },
  {
    id: "register",
    label: "Đăng ký học phần",
    icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
  },
  {
    id: "grades",
    label: "Kết quả học tập",
    icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
  {
    id: "warnings",
    label: "Cảnh báo học vụ",
    icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  },
  {
    id: "profile",
    label: "Hồ sơ sinh viên",
    icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  },
];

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

function CircleRing({
  value,
  label,
  color,
  pct,
  unit,
}: {
  value: string | number;
  label: string;
  color: string;
  pct: number;
  unit?: string;
}) {
  const r = 38,
    circ = 2 * Math.PI * r;
  const dash = circ * Math.min(pct / 100, 1);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <div style={{ position: "relative", width: 100, height: 100 }}>
        <svg width="100" height="100" style={{ transform: "rotate(-90deg)" }}>
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#e8eaff"
            strokeWidth="9"
          />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dasharray 1s ease" }}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 1,
          }}
        >
          <span
            style={{
              fontWeight: 800,
              fontSize: "1.25rem",
              color,
              lineHeight: 1,
            }}
          >
            {value}
          </span>
          {unit && (
            <span
              style={{
                fontSize: "0.62rem",
                fontWeight: 600,
                color: "#94a3b8",
                lineHeight: 1,
              }}
            >
              {unit}
            </span>
          )}
        </div>
      </div>
      <p
        style={{
          fontSize: "0.8rem",
          fontWeight: 600,
          color: "#374151",
          textAlign: "center",
          margin: 0,
        }}
      >
        {label}
      </p>
    </div>
  );
}

type StudentInfo = ReturnType<typeof buildStudent>;
type StudentScheduleSession = {
  id: number;
  maLhp: number;
  courseCode: string;
  courseName: string;
  class: string;
  teacher: string;
  day: string;
  date: string;
  startTime: string;
  endTime: string;
  shift: string;
  room: string;
  type: "LT" | "TH" | "BT";
  semester: string;
};

type StudentGradeCourse = {
  id: number;
  sectionId: number;
  code: string;
  name: string;
  credits: number;
  teacher: string;
  attendance: number | null;
  midterm: number | null;
  final: number | null;
  total: number | null;
  letter: string | null;
  gradePoint: number | null;
};

type StudentGradeSemester = {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  courses: StudentGradeCourse[];
  credits: number;
  gradedCredits: number;
  earnedCredits: number;
  gpa: number | null;
  cumulativeGpa: number | null;
};

type StudentGradeData = {
  studentId: string;
  currentSemesterCode: string | null;
  cumulativeGpa: number | null;
  semesters: StudentGradeSemester[];
};

type StudentProfileData = {
  id: string;
  name: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  status: string;
  year: number;
  cohort: string;
  classCode: string;
  className: string;
  major: string;
  faculty: string;
  academic: {
    gpa: number;
    earnedCredits: number;
    gradedCredits: number;
    attendance: number | null;
  };
};

function buildStudent(account?: StudentAccount) {
  return {
    name: account?.name ?? "Sinh viên",
    id: account?.id ?? "SV-MAU-001",
    major: account?.major ?? "Công nghệ Thông tin",
    faculty: account?.faculty ?? "Khoa CNTT",
    year: `Năm ${account?.year ?? 3} — Học kỳ 1 (2024–2025)`,
    avatar: makeAvatar(account?.name ?? "Sinh viên"),
    gpa: account?.gpa ?? 3.42,
    gpaMax: 4.0,
    credits: account?.credits ?? 87,
    creditsTotal: 130,
    attendance: account?.attendance ?? 94,
    activeCourses: 6,
    email: account?.email ?? "student@example.invalid",
    status: account?.status ?? ("active" as string),
  };
}

function StudyPage({
  STUDENT,
  sessions,
  loading,
  error,
  onRetry,
}: {
  STUDENT: StudentInfo;
  sessions: StudentScheduleSession[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const DAY_NAMES = [
    "Chủ nhật",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
  ];
  const todayName = DAY_NAMES[new Date().getDay()];
  const todayDate = dateKey(new Date());
  const todaySessions = sessions
    .filter((session) => session.date === todayDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const typeColor: Record<string, string> = {
    LT: "#3b4fd8",
    TH: "#10b981",
    BT: "#f59e0b",
  };
  const typeLabel: Record<string, string> = {
    LT: "Lý thuyết",
    TH: "Thực hành",
    BT: "Bài tập",
  };

  return (
    <div className="db-page">
      {/* Circular stats */}
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">Tổng quan học tập — HK1 2024–2025</h3>
          <span className="db-badge">{STUDENT.year}</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-around",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 24,
            padding: "12px 0 4px",
          }}
        >
          <CircleRing
            value={STUDENT.gpa.toFixed(2)}
            label="GPA tích lũy"
            color="#3b4fd8"
            pct={(STUDENT.gpa / STUDENT.gpaMax) * 100}
            unit={`/ ${STUDENT.gpaMax}`}
          />
          <CircleRing
            value={`${STUDENT.credits}`}
            label="Tín chỉ tích lũy"
            color="#06b6d4"
            pct={(STUDENT.credits / STUDENT.creditsTotal) * 100}
            unit={`/ ${STUDENT.creditsTotal} TC`}
          />
          <CircleRing
            value={`${STUDENT.activeCourses}`}
            label="Môn đang học"
            color="#8b5cf6"
            pct={(STUDENT.activeCourses / 8) * 100}
            unit="môn"
          />
          <CircleRing
            value={`${STUDENT.attendance}`}
            label="Tỉ lệ điểm danh"
            color="#10b981"
            pct={STUDENT.attendance}
            unit="%"
          />
        </div>
      </div>

      {/* Today's schedule */}
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">Lịch học hôm nay</h3>
          <span
            className="db-badge"
            style={{ background: "#ede9fe", color: "#4f46e5" }}
          >
            {todayName}
          </span>
        </div>
        {loading ? (
          <p style={{ textAlign: "center", padding: "28px 0", color: "#64748b" }}>
            Đang tải lịch học...
          </p>
        ) : error ? (
          <div style={{ textAlign: "center", padding: "20px 0", color: "#b91c1c" }}>
            <p>{error}</p>
            <button className="db-badge" onClick={onRetry}>Thử lại</button>
          </div>
        ) : todaySessions.length === 0 ? (
          <div
            style={{ textAlign: "center", padding: "28px 0", color: "#94a3b8" }}
          >
            <div style={{ fontSize: "2rem", marginBottom: 8 }}>🎉</div>
            <p style={{ fontSize: "0.88rem" }}>Không có lịch học hôm nay.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {todaySessions.map((s) => (
              <div
                key={s.id}
                className="db-today-session"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "12px 16px",
                  borderRadius: 10,
                  borderLeft: `4px solid ${typeColor[s.type] ?? "#3b4fd8"}`,
                }}
              >
                <div
                  style={{
                    minWidth: 90,
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    color: typeColor[s.type] ?? "#3b4fd8",
                  }}
                >
                  {s.startTime}–{s.endTime}
                </div>
                <div style={{ flex: 1 }}>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "0.88rem",
                      color: "#0f172a",
                      margin: 0,
                    }}
                  >
                    {s.courseName}
                  </p>
                  <p
                    style={{ fontSize: "0.75rem", color: "#64748b", margin: 0 }}
                  >
                    📍 {s.room} · {s.class}
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: (typeColor[s.type] ?? "#3b4fd8") + "20",
                    color: typeColor[s.type] ?? "#3b4fd8",
                    borderRadius: 6,
                    padding: "3px 10px",
                  }}
                >
                  {typeLabel[s.type]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function SchedulePage({
  sessions,
  availableSemesters,
  loading,
  error,
  onRetry,
}: {
  sessions: StudentScheduleSession[];
  availableSemesters: string[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [semester, setSemester] = useState("");
  const semesterOptions = availableSemesters;
  const selectedSemester = semesterOptions.includes(semester)
    ? semester
    : semesterOptions[0] ?? "";
  const typeColor: Record<string, string> = {
    LT: "#3b4fd8",
    TH: "#10b981",
    BT: "#f59e0b",
  };
  const typeLabel: Record<string, string> = {
    LT: "Lý thuyết",
    TH: "Thực hành",
    BT: "Bài tập",
  };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const semesterDates = sessions
    .filter((session) => session.semester === selectedSemester)
    .map((session) => new Date(`${session.date}T00:00:00`))
    .filter((date) => !Number.isNaN(date.getTime()));
  const anchorDate = semesterDates.length
    ? semesterDates.reduce((closest, date) =>
        Math.abs(date.getTime() - today.getTime()) <
        Math.abs(closest.getTime() - today.getTime())
          ? date
          : closest,
      )
    : today;
  const weekStart = new Date(anchorDate);
  weekStart.setHours(0, 0, 0, 0);
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - daysSinceMonday + weekOffset * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const fmt = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
  const weekLabel = `${fmt(weekStart)} đến ${fmt(weekEnd)}/${weekEnd.getFullYear()}`;
  const dayColumns = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    const dayNames = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    const key = dateKey(date);
    return {
      date: key,
      day: dayNames[date.getDay()],
      sessions: sessions
        .filter(
          (session) =>
            session.semester === selectedSemester && session.date === key,
        )
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    };
  });

  return (
    <div className="db-page">
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">Thời khóa biểu</h3>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <select
              value={selectedSemester}
              onChange={(e) => {
                setSemester(e.target.value);
                setWeekOffset(0);
              }}
              style={{
                fontSize: "0.78rem",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: "5px 10px",
                color: "#374151",
                background: "#fff",
                cursor: "pointer",
              }}
            >
              {semesterOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {semesterOptions.length > 0 && (
              <>
                <button
                  onClick={() => setWeekOffset((o) => o - 1)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    border: "1px solid #e2e8f0",
                    background: "#fff",
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    color: "#374151",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  ‹
                </button>
                <span className="db-badge" style={{ whiteSpace: "nowrap" }}>
                  {weekLabel}
                </span>
                <button
                  onClick={() => setWeekOffset((o) => o + 1)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    border: "1px solid #e2e8f0",
                    background: "#fff",
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    color: "#374151",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  ›
                </button>
                {weekOffset !== 0 && (
                  <button
                    onClick={() => setWeekOffset(0)}
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      color: "#4f46e5",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "0 4px",
                    }}
                  >
                    Hôm nay
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {loading ? (
          <p style={{ textAlign: "center", padding: "28px 0", color: "#64748b" }}>
            Đang tải thời khóa biểu...
          </p>
        ) : error ? (
          <div style={{ textAlign: "center", padding: "20px 0", color: "#b91c1c" }}>
            <p>{error}</p>
            <button className="db-badge" onClick={onRetry}>Thử lại</button>
          </div>
        ) : semesterOptions.length === 0 ? (
          <p style={{ textAlign: "center", padding: "28px 0", color: "#64748b" }}>
            Chưa có lịch học cho các học phần đã đăng ký.
          </p>
        ) : (
          <div className="db-schedule-grid">
            {dayColumns.map((day) => {
              const isToday =
                weekOffset === 0 && day.date === dateKey(new Date());
              return (
                <div
                  key={day.date}
                  className={`db-day-col ${isToday ? "today" : ""}`}
                >
                  <div className="db-day-header">
                    <span className="db-day-name">{day.day}</span>
                    <span className="db-day-name">
                      {day.date.slice(8)}/{day.date.slice(5, 7)}
                    </span>
                    {isToday && <span className="db-today-badge">Hôm nay</span>}
                  </div>
                  <div className="db-sessions">
                    {day.sessions.length === 0 ? (
                      <div className="db-no-class">Không có lịch</div>
                    ) : (
                      day.sessions.map((s) => {
                        const col = typeColor[s.type] ?? "#3b4fd8";
                        return (
                          <div
                            key={s.id}
                            className="db-session"
                            style={{
                              borderLeftColor: col,
                              background: col + "11",
                            }}
                          >
                            <p
                              className="db-session-time"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 6,
                              }}
                            >
                              <span>
                                {s.startTime}–{s.endTime}
                              </span>
                              <span
                                style={{
                                  padding: "2px 6px",
                                  borderRadius: 999,
                                  background:
                                    s.shift === "Tối"
                                      ? "#ede9fe"
                                      : s.shift === "Chiều"
                                        ? "#ffedd5"
                                        : "#dbeafe",
                                  color:
                                    s.shift === "Tối"
                                      ? "#6d28d9"
                                      : s.shift === "Chiều"
                                        ? "#c2410c"
                                        : "#1d4ed8",
                                  fontSize: "0.65rem",
                                  fontWeight: 700,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {s.shift}
                              </span>
                            </p>
                            <p className="db-session-name">{s.courseName}</p>
                            <div className="db-session-meta">
                              <span className="db-session-room">
                                📍 {s.room} · {s.class}
                              </span>
                              <span
                                className="db-session-type"
                                style={{ background: col + "22", color: col }}
                              >
                                {typeLabel[s.type]}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const scoreClass = (v: number) => (v >= 8 ? "good" : v >= 5 ? "ok" : "bad");
function downloadCSV(filename: string, rows: string[][], headers: string[]) {
  const bom = "﻿";
  const content = [headers, ...rows]
    .map((r) => r.map((c) => `"${c}"`).join(","))
    .join("\n");
  const blob = new Blob([bom + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function GradesResultsPage({
  data,
  loading,
  error,
  onRetry,
}: {
  data: StudentGradeData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [expandedSemester, setExpandedSemester] = useState<string | null>(null);
  const semesters = data?.semesters ?? [];
  const selectedSemester =
    semesters.find((semester) => semester.code === selectedCode) ??
    semesters.find((semester) => semester.code === data?.currentSemesterCode) ??
    semesters[semesters.length - 1];
  const history = semesters.filter(
    (semester) => semester.code !== selectedSemester?.code,
  );

  const downloadSemester = (semester: StudentGradeSemester) => {
    const rows = semester.courses.map((course) => [
      course.code,
      course.name,
      String(course.credits),
      course.midterm == null ? "—" : String(course.midterm),
      course.final == null ? "—" : String(course.final),
      course.total == null ? "—" : String(course.total),
      course.letter ?? "—",
    ]);
    downloadCSV(
      `KetQua_${semester.name.replace(/[^\w-]+/g, "_")}.csv`,
      rows,
      ["Mã môn", "Tên môn", "TC", "Giữa kỳ", "Cuối kỳ", "Tổng kết", "Điểm chữ"],
    );
  };

  const renderCourseRows = (courses: StudentGradeCourse[]) =>
    courses.map((course) => {
      const failed = course.total != null && course.total < 4;
      return (
        <tr
          key={course.id}
          style={failed ? { background: "#fff5f5" } : undefined}
        >
          <td>
            <span className="db-code">{course.code}</span>
          </td>
          <td>
            <span
              className="db-course-name"
              style={failed ? { color: "#ef4444" } : undefined}
            >
              {course.name}
            </span>
            {course.teacher && (
              <span className="db-teacher">{course.teacher}</span>
            )}
            {failed && (
              <span
                style={{
                  marginLeft: 6,
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  background: "#fee2e2",
                  color: "#dc2626",
                  borderRadius: 4,
                  padding: "1px 6px",
                }}
              >
                Chưa đạt
              </span>
            )}
          </td>
          <td>{course.credits}</td>
          <td>
            {course.midterm == null ? (
              <span className="db-score na">Chưa có</span>
            ) : (
              <span className={`db-score ${scoreClass(course.midterm)}`}>
                {course.midterm}
              </span>
            )}
          </td>
          <td>
            {course.final == null ? (
              <span className="db-score na">Chưa có</span>
            ) : (
              <span className={`db-score ${scoreClass(course.final)}`}>
                {course.final}
              </span>
            )}
          </td>
          <td>
            {course.total == null ? (
              <span className="db-score na">Chưa có</span>
            ) : (
              <span className={`db-score ${scoreClass(course.total)}`}>
                {course.total.toFixed(1)}
              </span>
            )}
          </td>
          <td>
            {course.letter == null ? (
              <span className="db-score na">—</span>
            ) : (
              <span
                style={{
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  color: failed
                    ? "#ef4444"
                    : course.total != null && course.total >= 8.5
                      ? "#10b981"
                      : course.total != null && course.total >= 7
                        ? "#3b4fd8"
                        : "#f59e0b",
                }}
              >
                {course.letter}
              </span>
            )}
          </td>
        </tr>
      );
    });

  if (loading) {
    return (
      <div className="db-page">
        <div className="db-card">
          <p style={{ textAlign: "center", padding: "28px 0", color: "#64748b" }}>
            Đang tải kết quả học tập...
          </p>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="db-page">
        <div className="db-card" style={{ textAlign: "center", padding: 24 }}>
          <p style={{ color: "#b91c1c" }}>{error}</p>
          <button className="db-badge" onClick={onRetry}>Thử lại</button>
        </div>
      </div>
    );
  }
  if (!selectedSemester) {
    return (
      <div className="db-page">
        <div className="db-card">
          <p style={{ textAlign: "center", padding: "28px 0", color: "#64748b" }}>
            Chưa có dữ liệu đăng ký học phần và kết quả học tập.
          </p>
        </div>
      </div>
    );
  }

  const today = dateKey(new Date());
  const isInProgress =
    selectedSemester.startDate &&
    selectedSemester.endDate &&
    selectedSemester.startDate <= today &&
    today <= selectedSemester.endDate;
  const failedCourses = selectedSemester.courses.filter(
    (course) => course.total != null && course.total < 4,
  );

  return (
    <div className="db-page">
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">
            Kết quả học tập — {selectedSemester.name}
          </h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select
              value={selectedSemester.code}
              onChange={(event) => setSelectedCode(event.target.value)}
              aria-label="Chọn học kỳ xem kết quả"
              style={{
                fontSize: "0.78rem",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: "5px 10px",
                color: "#374151",
                background: "#fff",
              }}
            >
              {[...semesters].reverse().map((semester) => (
                <option key={semester.code} value={semester.code}>
                  {semester.name}
                </option>
              ))}
            </select>
            <span className="db-badge">
              {isInProgress ? "Đang diễn ra" : "Kết quả học kỳ"}
            </span>
            <button
              onClick={() => downloadSemester(selectedSemester)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 12px",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                background: "#fff",
                cursor: "pointer",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "#374151",
              }}
            >
              ↓ Tải file điểm
            </button>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            padding: "0 16px 14px",
          }}
        >
          <span className="db-badge">
            GPA học kỳ: {selectedSemester.gpa?.toFixed(2) ?? "Chưa có"}
          </span>
          <span className="db-badge">
            GPA tích lũy: {selectedSemester.cumulativeGpa?.toFixed(2) ?? "Chưa có"}
          </span>
          <span className="db-badge">
            Tín chỉ đạt: {selectedSemester.earnedCredits}/{selectedSemester.credits}
          </span>
          <span className="db-badge">
            {selectedSemester.courses.length} học phần
          </span>
        </div>
        <div className="db-table-wrap">
          <table className="db-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn học</th>
                <th>TC</th>
                <th>Giữa kỳ</th>
                <th>Cuối kỳ</th>
                <th>Tổng kết</th>
                <th>Điểm chữ</th>
              </tr>
            </thead>
            <tbody>
              {selectedSemester.courses.length ? (
                renderCourseRows(selectedSemester.courses)
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: 24,
                      textAlign: "center",
                      color: "#64748b",
                    }}
                  >
                    Chưa có học phần hoặc kết quả trong học kỳ này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {failedCourses.length > 0 && (
          <div
            style={{
              margin: "0 16px 12px",
              padding: "8px 14px",
              background: "#fff5f5",
              border: "1px solid #fecaca",
              borderRadius: 8,
              fontSize: "0.78rem",
              color: "#dc2626",
              fontWeight: 600,
            }}
          >
            ⚠ Có {failedCourses.length} học phần chưa đạt (điểm tổng kết dưới 4.0).
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="db-card" style={{ marginTop: 20 }}>
          <div className="db-card-header">
            <h3 className="db-card-title">Lịch sử kết quả các học kỳ</h3>
            <span className="db-badge" style={{ fontSize: "0.72rem" }}>
              Bấm vào học kỳ để xem chi tiết
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: "0 16px 16px",
            }}
          >
            {[...history].reverse().map((semester) => {
              const isOpen = expandedSemester === semester.code;
              const rank =
                semester.gpa == null
                  ? "Chưa có điểm"
                  : semester.gpa >= 3.6
                    ? "Xuất sắc"
                    : semester.gpa >= 3.2
                      ? "Giỏi"
                      : semester.gpa >= 2.5
                        ? "Khá"
                        : "Trung bình";
              return (
                <div
                  key={semester.code}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    overflow: "hidden",
                  }}
                >
                  <button
                    onClick={() =>
                      setExpandedSemester(isOpen ? null : semester.code)
                    }
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      padding: "13px 18px",
                      background: isOpen ? "#f5f3ff" : "#f8fafc",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 700,
                        color: "#0f172a",
                        flex: 1,
                      }}
                    >
                      {semester.name}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                      {semester.earnedCredits}/{semester.credits} TC đạt ·{" "}
                      {semester.courses.length} học phần
                    </span>
                    <span className={`db-score ${semester.gpa != null && semester.gpa >= 3.5 ? "good" : "ok"}`}>
                      {semester.gpa?.toFixed(2) ?? "—"}
                    </span>
                    <span className="db-status-pill ongoing">{rank}</span>
                    <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                      {isOpen ? "▲" : "▼"}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="db-table-wrap">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          padding: "8px 16px 0",
                        }}
                      >
                        <button
                          onClick={() => downloadSemester(semester)}
                          style={{
                            padding: "4px 11px",
                            borderRadius: 7,
                            border: "1px solid #e2e8f0",
                            background: "#fff",
                            cursor: "pointer",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            color: "#374151",
                          }}
                        >
                          ↓ Tải file điểm
                        </button>
                      </div>
                      <table className="db-table">
                        <thead>
                          <tr>
                            <th>Mã môn</th>
                            <th>Tên môn học</th>
                            <th>TC</th>
                            <th>Giữa kỳ</th>
                            <th>Cuối kỳ</th>
                            <th>Tổng kết</th>
                            <th>Điểm chữ</th>
                          </tr>
                        </thead>
                        <tbody>{renderCourseRows(semester.courses)}</tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function WarningsPage({
  studentId,
  onCountChange,
}: {
  studentId: string;
  onCountChange: (count: number) => void;
}) {
  const [read, setRead] = useState<Set<string>>(new Set());
  const [markedUnread, setMarkedUnread] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [warnings, setWarnings] = useState<StudentWarningItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const unread = warnings.filter(
    (warning) =>
      markedUnread.has(warning.id) ||
      (warning.isRead !== true && !read.has(warning.id)),
  );
  const displayed = filter === "unread" ? unread : warnings;

  useEffect(() => {
    let cancelled = false;
    const loadWarnings = async () => {
      setLoading(true);
      setError("");
      try {
        const baseUrl = `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(studentId)}`;
        const [warningResponse, reminderResponse] = await Promise.all([
          fetch(`${baseUrl}/canhbao`, { cache: "no-store" }),
          fetch(`${baseUrl}/nhacnho`, { cache: "no-store" }),
        ]);
        const [warningData, reminderData] = await Promise.all([
          warningResponse.json().catch(() => null),
          reminderResponse.json().catch(() => null),
        ]);
        if (!warningResponse.ok || !Array.isArray(warningData)) {
          throw new Error(
            warningData?.message ||
              `Không thể tải cảnh báo học vụ (HTTP ${warningResponse.status}).`,
          );
        }
        if (!reminderResponse.ok || !Array.isArray(reminderData)) {
          throw new Error(
            reminderData?.message ||
              `Không thể tải thông báo học vụ (HTTP ${reminderResponse.status}).`,
          );
        }
        const warningItems: StudentWarningItem[] = warningData.map(
          (item: {
            MaCanhBao: number;
            MucDo: number;
            GhiChu: string | null;
            NgayCanhBao: string;
          }) => {
            const level = Number(item.MucDo);
            return {
              id: `academic-warning-${item.MaCanhBao}`,
              type: "danger",
              icon: "⚠️",
              title: `Cảnh báo học vụ mức ${level}`,
              desc: "Vui lòng liên hệ cố vấn học tập để được hỗ trợ.",
              note: String(item.GhiChu ?? "").trim() || null,
              course: null,
              time: item.NgayCanhBao
                ? new Date(item.NgayCanhBao).toLocaleString("vi-VN")
                : "",
            };
          },
        );
        const reminderItems = (reminderData as ReminderNotification[]).map((item) => ({
          id: `reminder-${item.id}`,
          type: "warning" as const,
          icon:
            item.title === "Nhắc nhở điểm danh"
              ? "📋"
              : item.title.startsWith("Cảnh báo học vụ")
                ? "⚠️"
                : "📊",
          title: item.title,
          desc: item.text,
          course: null,
          time: item.happenedAt
            ? new Date(item.happenedAt).toLocaleString("vi-VN")
            : "",
          isRead: item.isRead,
        }));
        const items = [...warningItems, ...reminderItems].sort((a, b) =>
          (b.time ?? "").localeCompare(a.time ?? ""),
        );
        if (!cancelled) {
          setWarnings(items);
          onCountChange(items.length);
        }
      } catch (reason) {
        console.error("Lỗi tải cảnh báo học vụ sinh viên:", reason);
        if (!cancelled) {
          setWarnings([]);
          onCountChange(0);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải cảnh báo học vụ sinh viên.",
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
  }, [studentId, reload]);

  return (
    <div className="db-page">
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">Cảnh báo & thông báo học vụ</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {unread.length > 0 && (
              <span className="db-badge db-badge-red">
                {unread.length} chưa đọc
              </span>
            )}
            <div
              style={{
                display: "flex",
                gap: 3,
                background: "#f0f0ff",
                borderRadius: 8,
                padding: 3,
              }}
            >
              {(
                [
                  ["all", "Tất cả"],
                  ["unread", "Chưa đọc"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setFilter(v)}
                  style={{
                    padding: "4px 12px",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    borderRadius: 5,
                    border: "none",
                    cursor: "pointer",
                    background: filter === v ? "#4f46e5" : "transparent",
                    color: filter === v ? "#fff" : "#64748b",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {(read.size > 0 || markedUnread.size > 0) && (
              <button
                onClick={() => {
                  setRead(new Set());
                  setMarkedUnread(new Set());
                }}
                style={{
                  fontSize: "0.72rem",
                  color: "#94a3b8",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Đặt lại
              </button>
            )}
          </div>
        </div>
        {loading && warnings.length === 0 && (
          <div role="status" style={{ padding: "18px 0", color: "#64748b" }}>
            Đang tải cảnh báo học vụ...
          </div>
        )}
        {error && (
          <div role="alert" style={{ padding: "8px 0", color: "#b91c1c" }}>
            {error}{" "}
            <button
              onClick={() => setReload((value) => value + 1)}
              style={{
                color: "#4f46e5",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              Thử lại
            </button>
          </div>
        )}
        {!loading && displayed.length === 0 ? (
          <div
            style={{ textAlign: "center", padding: "32px 0", color: "#94a3b8" }}
          >
            <div style={{ fontSize: "2rem", marginBottom: 8 }}>✅</div>
            <p style={{ fontSize: "0.88rem" }}>
              {filter === "unread"
                ? "Không có cảnh báo chưa đọc."
                : "Sinh viên hiện chưa có cảnh báo học vụ."}
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {displayed.map((w) => {
              const isRead = markedUnread.has(w.id)
                ? false
                : w.isRead === true || read.has(w.id);
              return (
                <div
                  key={w.id}
                  className={`db-warning-full ${w.type}`}
                  style={{
                    opacity: isRead ? 0.55 : 1,
                    transition: "opacity 0.2s",
                  }}
                >
                  <div className="db-warn-full-icon">{w.icon}</div>
                  <div className="db-warn-full-body">
                    <p
                      className="db-warn-title"
                      style={{ fontSize: "0.95rem", marginBottom: 4 }}
                    >
                      {w.title}
                    </p>
                    <p
                      className="db-warn-desc"
                      style={{ marginBottom: w.course || w.note ? 8 : 0 }}
                    >
                      {w.desc}
                    </p>
                    {w.note && (
                      <p
                        className="db-warn-desc"
                        style={{
                          margin: "0 0 8px",
                          whiteSpace: "pre-wrap",
                          overflowWrap: "anywhere",
                        }}
                      >
                        <strong>Ghi chú:</strong> {w.note}
                      </p>
                    )}
                    {w.time && (
                      <p
                        style={{
                          margin: "0 0 7px",
                          color: "#94a3b8",
                          fontSize: "0.7rem",
                        }}
                      >
                        {w.time}
                      </p>
                    )}
                    {w.course && (
                      <span className="db-code" style={{ fontSize: "0.75rem" }}>
                        📚 {w.course}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-end",
                      gap: 8,
                      flexShrink: 0,
                    }}
                  >
                    <span
                      className={`db-status-pill ${w.type === "danger" ? "bad" : w.type === "warning" ? "warning" : "ongoing"}`}
                    >
                      {w.type === "danger"
                        ? "Cảnh báo"
                        : w.type === "warning"
                          ? "Chú ý"
                          : "Thông tin"}
                    </span>
                    <button
                      onClick={() => {
                        if (isRead) {
                          setRead((prev) => {
                            const next = new Set(prev);
                            next.delete(w.id);
                            return next;
                          });
                          setMarkedUnread((prev) => new Set(prev).add(w.id));
                        } else {
                          setMarkedUnread((prev) => {
                            const next = new Set(prev);
                            next.delete(w.id);
                            return next;
                          });
                          setRead((prev) => new Set(prev).add(w.id));
                        }
                      }}
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        color: isRead ? "#94a3b8" : "#4f46e5",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 0,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {isRead ? "↩ Đánh dấu chưa đọc" : "✓ Đánh dấu đã đọc"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {unread.length > 0 && (
          <div style={{ marginTop: 14, textAlign: "right" }}>
            <button
              onClick={() => {
                setRead(new Set(warnings.map((warning) => warning.id)));
                setMarkedUnread(new Set());
              }}
              style={{
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "#4f46e5",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              Đánh dấu tất cả đã đọc
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function formatVietnameseDate(value: string) {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  return /^\d{2}\/\d{2}\/\d{4}$/.test(value) ? value : "";
}

function dateValueForInput(value: string) {
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  if (isoMatch) return isoMatch[1];
  const vietnameseMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  return vietnameseMatch
    ? `${vietnameseMatch[3]}-${vietnameseMatch[2]}-${vietnameseMatch[1]}`
    : "";
}

function ProfilePage({ STUDENT }: { STUDENT: StudentInfo }) {
  const [modal, setModal] = useState<"none" | "pw" | "info">("none");
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [editInfo, setEditInfo] = useState({
    name: "",
    email: "",
    dob: "",
    gender: "Nam",
    currentPassword: "",
  });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadProfile = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(STUDENT.id)}/ho-so`,
          { cache: "no-store", signal: controller.signal },
        );
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          profile?: StudentProfileData;
        };
        if (!response.ok || result.success !== true || !result.profile) {
          throw new Error(result.message || "Không thể tải hồ sơ sinh viên.");
        }
        setProfile(result.profile);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setProfile(null);
          setError(
            reason instanceof Error
              ? reason.message
              : "Đã xảy ra lỗi khi tải hồ sơ sinh viên.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    if (STUDENT.id) {
      void loadProfile();
    } else {
      setError("Không xác định được mã sinh viên.");
      setLoading(false);
    }
    return () => controller.abort();
  }, [STUDENT.id, reload]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleSaveInfo = async () => {
    if (!profile || savingInfo) return;
    setSavingInfo(true);
    setPwErr("");
    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(STUDENT.id)}/ho-so`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            HoTen: editInfo.name,
            Email: editInfo.email,
            NgaySinh: editInfo.dob,
            GioiTinh: editInfo.gender,
            MatKhauHienTai: editInfo.currentPassword,
          }),
        },
      );
      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
      };
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Không thể cập nhật hồ sơ.");
      }
      setModal("none");
      showToast(result.message || "Cập nhật hồ sơ thành công.");
      setReload((value) => value + 1);
    } catch (reason) {
      setPwErr(
        reason instanceof Error
          ? reason.message
          : "Đã xảy ra lỗi khi cập nhật hồ sơ.",
      );
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePw = async () => {
    if (savingPassword) return;
    if (pw.next.length < 6) {
      setPwErr("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwErr("Xác nhận mật khẩu không khớp.");
      return;
    }
    setSavingPassword(true);
    setPwErr("");
    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(STUDENT.id)}/matkhau`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            MatKhauHienTai: pw.current,
            MatKhauMoi: pw.next,
          }),
        },
      );
      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
      };
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Không thể đổi mật khẩu.");
      }
      setPw({ current: "", next: "", confirm: "" });
      setPwErr("");
      setModal("none");
      showToast(result.message || "Đã đổi mật khẩu thành công.");
    } catch (reason) {
      setPwErr(
        reason instanceof Error
          ? reason.message
          : "Đã xảy ra lỗi khi đổi mật khẩu.",
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const fields: [string, string][] = [
    ["Họ và tên", profile?.name ?? ""],
    ["MSSV", STUDENT.id],
    [
      "Ngày sinh",
      profile ? formatVietnameseDate(profile.dateOfBirth) : "",
    ],
    ["Giới tính", profile?.gender ?? ""],
    ["Lớp", profile?.className || profile?.classCode || ""],
    ["Khoa", profile?.faculty ?? ""],
    ["Ngành", profile?.major ?? ""],
    ["Khóa học", profile?.cohort ?? ""],
    ["Năm học", profile ? `Năm ${profile.year}` : ""],
    ["Email", profile?.email ?? ""],
    ["Trạng thái", profile?.status ?? ""],
  ];

  if (loading) {
    return (
      <div className="db-page">
        <div className="db-card">
          <p style={{ textAlign: "center", padding: "28px 0", color: "#64748b" }}>
            Đang tải hồ sơ sinh viên...
          </p>
        </div>
      </div>
    );
  }
  if (error || !profile) {
    return (
      <div className="db-page">
        <div className="db-card" style={{ textAlign: "center", padding: 24 }}>
          <p style={{ color: "#b91c1c" }}>
            {error || "Không có dữ liệu hồ sơ sinh viên."}
          </p>
          <button
            className="db-badge"
            onClick={() => setReload((value) => value + 1)}
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const academicStanding =
    profile.academic.gpa >= 3.6
      ? "Xuất sắc"
      : profile.academic.gpa >= 3.2
        ? "Giỏi"
        : profile.academic.gpa >= 2.5
          ? "Khá"
          : profile.academic.gpa > 0
            ? "Trung bình"
            : "Chưa có điểm";

  return (
    <div className="db-page">
      <div className="db-two-col">
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">Thông tin cá nhân</h3>
          </div>
          <div className="db-profile-avatar-wrap">
            <div className="db-profile-avatar">{makeAvatar(profile.name)}</div>
            <div>
              <p className="db-profile-name">{profile.name}</p>
              <p className="db-profile-id">MSSV: {STUDENT.id}</p>
            </div>
          </div>
          <div className="db-profile-fields">
            {fields.map(([label, value]) => (
              <div key={label} className="db-profile-row">
                <span className="db-profile-label">{label}</span>
                <span className="db-profile-value">{value || "—"}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="db-card">
            <div className="db-card-header">
              <h3 className="db-card-title">Thành tích học tập</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                {
                  label: "GPA hiện tại",
                  value: `${profile.academic.gpa.toFixed(2)} / 4.0`,
                  color: "#3b4fd8",
                },
                {
                  label: "Tín chỉ tích lũy",
                  value: `${profile.academic.earnedCredits} TC`,
                  color: "#06b6d4",
                },
                {
                  label: "Xếp loại học lực",
                  value: academicStanding,
                  color: "#10b981",
                },
                {
                  label: "Điểm danh",
                  value:
                    profile.academic.attendance == null
                      ? "Chưa có dữ liệu"
                      : `${profile.academic.attendance.toFixed(1)}%`,
                  color: "#8b5cf6",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                    {item.label}
                  </span>
                  <span
                    style={{
                      fontSize: "0.9rem",
                      fontWeight: 700,
                      color: item.color,
                    }}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="db-card">
            <div className="db-card-header">
              <h3 className="db-card-title">Bảo mật tài khoản</h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                className="db-btn-outline"
                onClick={() => {
                  setPw({ current: "", next: "", confirm: "" });
                  setPwErr("");
                  setModal("pw");
                }}
              >
                🔒 Đổi mật khẩu
              </button>
              <button
                className="db-btn-outline"
                onClick={() => {
                  setEditInfo({
                    name: profile.name,
                    email: profile.email,
                    dob: dateValueForInput(profile.dateOfBirth),
                    gender: profile.gender || "Nam",
                    currentPassword: "",
                  });
                  setPwErr("");
                  setModal("info");
                }}
              >
                ✏️ Cập nhật thông tin
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Password modal ── */}
      {modal === "pw" && (
        <div className="ad-modal-bg" onClick={() => setModal("none")}>
          <div
            className="ad-modal ad-modal-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Đổi mật khẩu</h3>
              <button
                className="ad-modal-close"
                onClick={() => setModal("none")}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div
                className="ad-form-grid"
                style={{ gridTemplateColumns: "1fr" }}
              >
                {(
                  [
                    ["current", "Mật khẩu hiện tại"],
                    ["next", "Mật khẩu mới"],
                    ["confirm", "Xác nhận mật khẩu mới"],
                  ] as const
                ).map(([k, label]) => (
                  <div key={k} className="ad-form-field">
                    <label>
                      {label} <span style={{ color: "#ef4444" }}>*</span>
                    </label>
                    <input
                      type="password"
                      value={pw[k]}
                      onChange={(e) => {
                        setPwErr("");
                        setPw((p) => ({ ...p, [k]: e.target.value }));
                      }}
                      className="ad-form-input"
                      style={pwErr ? { borderColor: "#ef4444" } : undefined}
                    />
                  </div>
                ))}
                {pwErr && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.78rem",
                      color: "#ef4444",
                      fontWeight: 600,
                    }}
                  >
                    {pwErr}
                  </p>
                )}
              </div>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setModal("none")}
              >
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                onClick={handleChangePw}
                disabled={savingPassword}
              >
                {savingPassword ? "Đang lưu..." : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Info modal ── */}
      {modal === "info" && (
        <div className="ad-modal-bg" onClick={() => setModal("none")}>
          <div
            className="ad-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 580 }}
          >
            <div className="ad-modal-header">
              <h3>Cập nhật thông tin cá nhân</h3>
              <button
                className="ad-modal-close"
                onClick={() => setModal("none")}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field">
                  <label>
                    Họ và tên <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={editInfo.name}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, name: e.target.value }))
                    }
                    className="ad-form-input"
                  />
                </div>
                <div className="ad-form-field">
                  <label>
                    Email <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="email"
                    value={editInfo.email}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, email: e.target.value }))
                    }
                    className="ad-form-input"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Ngày sinh</label>
                  <input
                    type="date"
                    value={editInfo.dob}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, dob: e.target.value }))
                    }
                    autoComplete="bday"
                    className="ad-form-input"
                  />
                  <span style={{ color: "#64748b", fontSize: "0.72rem" }}>
                    Chọn ngày sinh; ngày hiển thị theo định dạng ngày/tháng/năm.
                  </span>
                </div>
                <div className="ad-form-field">
                  <label>Giới tính</label>
                  <select
                    value={editInfo.gender ?? "Nam"}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, gender: e.target.value }))
                    }
                    className="ad-form-input"
                  >
                    <option>Nam</option>
                    <option>Nữ</option>
                    <option>Khác</option>
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>MSSV</label>
                  <input
                    type="text"
                    value={STUDENT.id}
                    readOnly
                    className="ad-form-input"
                    disabled
                  />
                </div>
                <div className="ad-form-field">
                  <label>Khoa</label>
                  <input
                    type="text"
                    value={profile.faculty}
                    readOnly
                    className="ad-form-input"
                    disabled
                  />
                </div>
                <div className="ad-form-field">
                  <label>Ngành</label>
                  <input
                    type="text"
                    value={profile.major}
                    readOnly
                    className="ad-form-input"
                    disabled
                  />
                </div>
                <div className="ad-form-field">
                  <label>
                    Mật khẩu hiện tại{" "}
                    <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={editInfo.currentPassword}
                    onChange={(e) => {
                      setPwErr("");
                      setEditInfo((p) => ({
                        ...p,
                        currentPassword: e.target.value,
                      }));
                    }}
                    className="ad-form-input"
                  />
                </div>
                {pwErr && (
                  <p
                    role="alert"
                    style={{
                      margin: 0,
                      gridColumn: "1 / -1",
                      fontSize: "0.78rem",
                      color: "#ef4444",
                      fontWeight: 600,
                    }}
                  >
                    {pwErr}
                  </p>
                )}
              </div>
              <p
                style={{
                  margin: "14px 0 0",
                  fontSize: "0.74rem",
                  color: "#94a3b8",
                }}
              >
                MSSV, lớp, khoa và ngành do bộ phận hành chính quản lý. Việc
                cập nhật thông tin cần xác nhận mật khẩu hiện tại.
              </p>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setModal("none")}
              >
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                onClick={handleSaveInfo}
                disabled={savingInfo}
              >
                {savingInfo ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            background: "#1e293b",
            color: "#fff",
            padding: "12px 20px",
            borderRadius: 10,
            fontSize: "0.85rem",
            fontWeight: 600,
            zIndex: 9999,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function ExamPage({ studentId }: { studentId: string }) {
  const [exams, setExams] = useState<ExamEntry[]>([]);
  const [semesters, setSemesters] = useState<[string, string][]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [semTab, setSemTab] = useState("all");
  const [search, setSearch] = useState("");
  const formatColor: Record<string, string> = {
    "Tự luận": "#4f46e5",
    "Trắc nghiệm": "#0891b2",
    "Thực hành": "#10b981",
  };

  useEffect(() => {
    const controller = new AbortController();
    const loadExams = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(studentId)}/lichthi`,
          { cache: "no-store", signal: controller.signal },
        );
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          exams?: Record<string, unknown>[];
          semesters?: { code: string; name: string }[];
        };
        if (
          !response.ok ||
          result.success !== true ||
          !Array.isArray(result.exams) ||
          !Array.isArray(result.semesters)
        ) {
          throw new Error(result.message || "Không thể tải lịch thi.");
        }
        setSemesters(
          result.semesters
            .map((semester) => [
              String(semester.code ?? "").trim(),
              String(semester.name ?? "").trim(),
            ] as [string, string])
            .filter(([code, name]) => code && name),
        );
        setExams(
          result.exams.map((row) => ({
            id: String(row.id ?? ""),
            maLhp: row.maLhp == null ? undefined : Number(row.maLhp),
            semesterCode: String(row.semesterCode ?? "").trim(),
            courseCode: String(row.courseCode ?? "").trim(),
            courseName: String(row.courseName ?? "").trim(),
            class: String(row.class ?? "").trim(),
            date: String(row.date ?? "").trim(),
            day: String(row.day ?? "").trim(),
            startTime: String(row.startTime ?? "").trim(),
            endTime: String(row.endTime ?? "").trim(),
            room: String(row.room ?? "").trim(),
            format:
              row.format === "trac_nghiem" ||
              row.format === "thuc_hanh" ||
              row.format === "tu_luan"
                ? row.format
                : "tu_luan",
            semester: String(row.semester ?? "").trim(),
            note: String(row.note ?? "").trim(),
          })),
        );
      } catch (reason) {
        if (!controller.signal.aborted) {
          console.error("Lỗi tải lịch thi của sinh viên:", reason);
          setExams([]);
          setSemesters([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải lịch thi của sinh viên.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    if (!studentId) {
      setExams([]);
      setSemesters([]);
      setError("Không xác định được mã sinh viên để tải lịch thi.");
      setLoading(false);
    } else {
      void loadExams();
    }
    return () => controller.abort();
  }, [studentId, reload]);

  const filtered = exams.filter(
    (e) =>
      (semTab === "all" ||
        (e.semesterCode || e.semester) === semTab) &&
      `${e.courseName} ${e.courseCode} ${e.room}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const formatLabel: Record<ExamEntry["format"], string> = {
    trac_nghiem: "Trắc nghiệm",
    tu_luan: "Tự luận",
    thuc_hanh: "Thực hành",
  };
  const formatDate = (date: string) => {
    const [year, month, day] = date.split("-");
    return year && month && day ? `${day}/${month}/${year}` : date;
  };

  return (
    <div className="db-page">
      <div style={{ marginBottom: 16 }}>
        <select
          aria-label="Lọc lịch thi theo học kỳ"
          value={semTab}
          onChange={(event) => {
            setSemTab(event.target.value);
            setSearch("");
          }}
          style={{
            minWidth: 190,
            padding: "9px 12px",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            background: "#fff",
            color: "#334155",
            fontSize: "0.85rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <option value="all">Tất cả học kỳ</option>
          {semesters.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">
            Lịch thi
            {semTab !== "all"
              ? ` — ${semesters.find(([id]) => id === semTab)?.[1] ?? ""}`
              : ""}
          </h3>
          <span className="db-badge">{filtered.length} môn</span>
        </div>
        <div style={{ marginBottom: 14 }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Tìm theo tên môn, mã môn, phòng thi..."
            style={{
              width: "100%",
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              fontSize: "0.83rem",
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>
        {loading ? (
          <div
            role="status"
            style={{
              textAlign: "center",
              padding: "28px 0",
              color: "#94a3b8",
              fontSize: "0.88rem",
            }}
          >
            Đang tải lịch thi...
          </div>
        ) : error ? (
          <div
            role="alert"
            style={{
              textAlign: "center",
              padding: "28px 0",
              color: "#b91c1c",
              fontSize: "0.88rem",
            }}
          >
            <p>{error}</p>
            <button
              type="button"
              className="ad-btn-outline"
              onClick={() => setReload((value) => value + 1)}
            >
              Thử tải lại
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "28px 0",
              color: "#94a3b8",
              fontSize: "0.88rem",
            }}
          >
            {exams.length === 0
              ? "Chưa có lịch thi cho các lớp học phần bạn đã đăng ký."
              : "Không tìm thấy lịch thi phù hợp."}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((e, i) => {
              const label = formatLabel[e.format];
              const color = formatColor[label];
              return (
              <div
                key={e.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 18px",
                  borderRadius: 12,
                  background: "#f8f9ff",
                  border: "1px solid #e8eaff",
                  borderLeft: `4px solid ${color}`,
                }}
              >
                <div
                  style={{
                    minWidth: 36,
                    height: 36,
                    borderRadius: 9,
                    background: color + "18",
                    color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "0.82rem",
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "0.88rem",
                      color: "#0f172a",
                      margin: "0 0 3px",
                    }}
                  >
                    {e.courseName}
                  </p>
                  <p
                    style={{ fontSize: "0.74rem", color: "#64748b", margin: 0 }}
                  >
                    <span className="db-code" style={{ fontSize: "0.72rem" }}>
                      {e.courseCode}
                    </span>{" "}
                    · {e.class} · 📍 {e.room}
                  </p>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      color: "#0f172a",
                      margin: "0 0 2px",
                    }}
                  >
                    {e.day}, {formatDate(e.date)}
                  </p>
                  <p
                    style={{ fontSize: "0.78rem", color: "#64748b", margin: 0 }}
                  >
                    🕐 {e.startTime}–{e.endTime}
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: color + "20",
                    color,
                    borderRadius: 6,
                    padding: "4px 10px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {label}
                </span>
              </div>
            )})}
          </div>
        )}
      </div>
    </div>
  );
}

type RegistrationCourse = {
  maLhp: number;
  courseCode: string;
  courseName: string;
  credits: number;
  semesterCode: string;
  semester: string;
  note: string;
  slots: number;
  enrolled: number;
  teacher: string;
  time: string;
  room: string;
};

type ImprovementCourse = StudentGradeCourse & {
  semesterName: string;
  nextSemesterCode: string;
  nextSemesterName: string;
};

function RegisterPage({ studentId }: { studentId: string }) {
  const [tab, setTab] = useState<"register" | "improvement" | "result">(
    "register",
  );
  const [availableCourses, setAvailableCourses] = useState<RegistrationCourse[]>([]);
  const [registeredCourses, setRegisteredCourses] = useState<RegistrationCourse[]>([]);
  const [improvementCourses, setImprovementCourses] = useState<ImprovementCourse[]>([]);
  const [improvementLoading, setImprovementLoading] = useState(true);
  const [improvementError, setImprovementError] = useState("");
  const [warningLevel, setWarningLevel] = useState<number | null>(null);
  const [warningError, setWarningError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busyCourseId, setBusyCourseId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  useEffect(() => {
    const controller = new AbortController();
    const loadRegistrationData = async () => {
      setLoading(true);
      setError("");
      try {
        const baseUrl = `http://${window.location.hostname}:5000`;
        const [availableResponse, registeredResponse] = await Promise.all([
          fetch(
            `${baseUrl}/api/sinhvien/${encodeURIComponent(studentId)}/hocphan-mo`,
            { cache: "no-store", signal: controller.signal },
          ),
          fetch(`${baseUrl}/api/dangky/${encodeURIComponent(studentId)}`, {
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);
        const availableData = await availableResponse.json();
        const registeredData = await registeredResponse.json();
        if (
          !availableResponse.ok ||
          availableData.success !== true ||
          !Array.isArray(availableData.courses)
        ) {
          throw new Error(
            availableData.message || "Không thể tải học phần đang mở.",
          );
        }
        if (!registeredResponse.ok || !Array.isArray(registeredData)) {
          throw new Error(
            registeredData.message || "Không thể tải kết quả đăng ký.",
          );
        }
        const mapCourse = (row: Record<string, unknown>): RegistrationCourse => ({
          maLhp: Number(row.maLhp ?? row.MaLHP),
          courseCode: String(row.courseCode ?? row.MaMon ?? "").trim(),
          courseName: String(row.courseName ?? row.TenMonHoc ?? "").trim(),
          credits: Number(row.credits ?? row.SoTinChi ?? 0),
          semesterCode: String(row.semesterCode ?? row.MaHocKy ?? "").trim(),
          semester: String(row.semester ?? row.TenHocKy ?? row.MaHocKy ?? "").trim(),
          note: String(row.note ?? row.GhiChu ?? "").trim(),
          slots: Number(row.slots ?? row.SoSVToiDa ?? 0),
          enrolled: Number(row.enrolled ?? 0),
          teacher: String(row.teacher ?? row.TenGV ?? "").trim() || "Chưa phân công",
          time: String(row.time ?? row.LichHoc ?? "").trim() || "Chưa xếp lịch",
          room: String(row.room ?? row.PhongHoc ?? "").trim() || "Chưa xếp phòng",
        });
        setAvailableCourses(availableData.courses.map(mapCourse));
        setRegisteredCourses(registeredData.map(mapCourse));
      } catch (reason) {
        if (!controller.signal.aborted) {
          console.error("Lỗi tải đăng ký học phần:", reason);
          setAvailableCourses([]);
          setRegisteredCourses([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải dữ liệu đăng ký học phần.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    if (!studentId) {
      setAvailableCourses([]);
      setRegisteredCourses([]);
      setError("Không xác định được mã sinh viên.");
      setLoading(false);
    } else {
      void loadRegistrationData();
    }
    return () => controller.abort();
  }, [studentId, reload]);

  useEffect(() => {
    const controller = new AbortController();
    const loadImprovementCourses = async () => {
      setImprovementLoading(true);
      setImprovementError("");
      if (!studentId) {
        setImprovementCourses([]);
        setImprovementError("Không xác định được mã sinh viên.");
        setImprovementLoading(false);
        return;
      }

      try {
        const baseUrl = `http://${window.location.hostname}:5000`;
        const response = await fetch(
          `${baseUrl}/api/sinhvien/${encodeURIComponent(studentId)}/ketqua-hoc-tap`,
          { cache: "no-store", signal: controller.signal },
        );
        const result = await response.json().catch(() => null);
        if (
          !response.ok ||
          result?.success !== true ||
          !Array.isArray(result.semesters)
        ) {
          throw new Error(
            result?.message ||
              `Không thể tải kết quả học tập (HTTP ${response.status}).`,
          );
        }

        const semesters = result.semesters as StudentGradeSemester[];
        const currentSemesterCode = String(
          result.currentSemesterCode ?? "",
        ).trim();
        const currentSemesterIndex = semesters.findIndex(
          (semester) => semester.code === currentSemesterCode,
        );
        const nextSemester =
          currentSemesterIndex >= 0
            ? semesters[currentSemesterIndex + 1]
            : undefined;
        const latestAttemptByCourse = new Map<
          string,
          { course: StudentGradeCourse; semesterIndex: number }
        >();
        semesters.forEach((semester, semesterIndex) => {
          for (const course of semester.courses) {
            const letter = course.letter?.trim().toUpperCase() ?? "";
            const hasFinalGrade = course.total !== null || Boolean(letter);
            if (hasFinalGrade) {
              const needsImprovement =
                (course.total !== null && course.total < 4) ||
                ["C+", "C", "D+", "D", "F"].includes(letter);
              if (needsImprovement) {
                latestAttemptByCourse.set(course.code, {
                  course,
                  semesterIndex,
                });
              } else {
                latestAttemptByCourse.delete(course.code);
              }
            }
          }
        });
        setImprovementCourses(
          nextSemester
            ? Array.from(latestAttemptByCourse.values())
                .filter(
                  ({ semesterIndex }) =>
                    semesterIndex < currentSemesterIndex + 1,
                )
                .map(({ course, semesterIndex }) => ({
                  ...course,
                  semesterName: semesters[semesterIndex].name,
                  nextSemesterCode: nextSemester.code,
                  nextSemesterName: nextSemester.name,
                }))
            : [],
        );
      } catch (reason) {
        if (!controller.signal.aborted) {
          console.error("Lỗi tải danh sách học phần cải thiện:", reason);
          setImprovementCourses([]);
          setImprovementError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải danh sách học phần cải thiện.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setImprovementLoading(false);
      }
    };

    void loadImprovementCourses();
    return () => controller.abort();
  }, [studentId, reload]);

  useEffect(() => {
    const controller = new AbortController();
    const loadWarningLevel = async () => {
      setWarningLevel(null);
      setWarningError("");
      if (!studentId) {
        setWarningLevel(null);
        return;
      }

      try {
        const baseUrl = `http://${window.location.hostname}:5000`;
        const response = await fetch(
          `${baseUrl}/api/sinhvien/${encodeURIComponent(studentId)}/canhbao`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(
            data?.message ||
              `Không thể tải mức cảnh báo học vụ (HTTP ${response.status}).`,
          );
        }
        const currentLevel = data.reduce(
          (highest: number, item: { MucDo?: unknown }) =>
            Math.max(highest, Number(item.MucDo) || 0),
          0,
        );
        setWarningLevel(currentLevel);
      } catch (reason) {
        if (!controller.signal.aborted) {
          console.error("Lỗi tải mức cảnh báo khi đăng ký học phần:", reason);
          setWarningLevel(null);
          setWarningError(
            reason instanceof Error
              ? reason.message
              : "Không thể kiểm tra mức cảnh báo học vụ.",
          );
        }
      }
    };

    void loadWarningLevel();
    return () => controller.abort();
  }, [studentId, reload]);

  const registeredIds = new Set(registeredCourses.map((course) => course.maLhp));
  const studiedCourseCodes = new Set(
    registeredCourses.map((course) => course.courseCode),
  );
  const registeredCoursesBySemester = Array.from(
    registeredCourses.reduce((groups, course) => {
      const semesterCode = course.semesterCode || course.semester;
      const semesterName = course.semester || "Chưa xác định học kỳ";
      const key = semesterCode || semesterName;
      const group = groups.get(key) ?? {
        name: semesterName,
        courses: [] as RegistrationCourse[],
      };
      group.courses.push(course);
      groups.set(key, group);
      return groups;
    }, new Map<string, { name: string; courses: RegistrationCourse[] }>()),
  );
  const availableImprovementCourses = improvementCourses.filter((course) =>
    availableCourses.some(
      (section) =>
        section.courseCode === course.code &&
        section.semesterCode === course.nextSemesterCode,
    ),
  );
  const totalCredits = registeredCourses.reduce(
    (sum, course) => sum + course.credits,
    0,
  );

  const toggle = async (course: RegistrationCourse, isRegistered: boolean) => {
    if (!isRegistered && course.enrolled >= course.slots) {
      showToast("Lớp học phần này đã đầy, không thể đăng ký.");
      return;
    }
    setBusyCourseId(course.maLhp);
    try {
      const baseUrl = `http://${window.location.hostname}:5000`;
      const response = await fetch(
        isRegistered
          ? `${baseUrl}/api/dangky/${encodeURIComponent(studentId)}/${course.maLhp}`
          : `${baseUrl}/api/dangky`,
        isRegistered
          ? { method: "DELETE" }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ MSSV: studentId, MaLHP: course.maLhp }),
            },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 409) {
          setReload((value) => value + 1);
        }
        throw new Error(
          result.message || "Không thể cập nhật đăng ký học phần.",
        );
      }
      showToast(
        result.message ||
          (isRegistered ? "Đã hủy đăng ký học phần." : "Đăng ký thành công."),
      );
      setReload((value) => value + 1);
    } catch (reason) {
      console.error("Lỗi cập nhật đăng ký học phần:", reason);
      showToast(
        reason instanceof Error
          ? reason.message
          : "Không thể cập nhật đăng ký học phần.",
      );
    } finally {
      setBusyCourseId(null);
    }
  };

  const registrationCourses = availableCourses.filter(
    (course) => !studiedCourseCodes.has(course.courseCode),
  );
  const filtered = registrationCourses.filter(
    (course) =>
      course.courseName.toLowerCase().includes(search.toLowerCase()) ||
      course.courseCode.toLowerCase().includes(search.toLowerCase()) ||
      course.teacher.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="db-page">
      {/* SubTabs */}
      <div
        style={{
          display: "flex",
          gap: 4,
          background: "#f0f0ff",
          borderRadius: 10,
          padding: 4,
          width: "fit-content",
          marginBottom: 20,
        }}
      >
        {(
          [
            ["register", "Đăng ký học phần"],
            ["improvement", "Học phần cải thiện"],
            ["result", "Xem kết quả đăng ký"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "7px 18px",
              fontSize: "0.82rem",
              fontWeight: 600,
              borderRadius: 7,
              border: "none",
              cursor: "pointer",
              background: tab === id ? "#4f46e5" : "transparent",
              color: tab === id ? "#fff" : "#64748b",
              transition: "all 0.15s",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "register" && warningLevel === 2 && (
        <div
          role="alert"
          style={{
            marginBottom: 16,
            padding: "12px 16px",
            border: "1px solid #fecaca",
            borderLeft: "4px solid #dc2626",
            borderRadius: 10,
            background: "#fef2f2",
            color: "#b91c1c",
            fontSize: "0.86rem",
            fontWeight: 600,
          }}
        >
          Bạn đang ở mức cảnh báo học vụ 2. Bạn chỉ được đăng ký tối đa 2 học
          phần trong mỗi học kỳ.
        </div>
      )}
      {tab === "register" && warningError && (
        <div
          role="alert"
          style={{
            marginBottom: 16,
            padding: "12px 16px",
            border: "1px solid #fecaca",
            borderLeft: "4px solid #dc2626",
            borderRadius: 10,
            background: "#fef2f2",
            color: "#b91c1c",
            fontSize: "0.86rem",
          }}
        >
          Không thể kiểm tra giới hạn đăng ký theo mức cảnh báo: {warningError}{" "}
          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            style={{
              marginLeft: 6,
              border: "none",
              background: "none",
              color: "#991b1b",
              fontWeight: 700,
              textDecoration: "underline",
              cursor: "pointer",
            }}
          >
            Thử lại
          </button>
        </div>
      )}

      {tab === "register" && (
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">
              Danh sách học phần đang mở thuộc khoa của bạn
            </h3>
            <span
              className="db-badge"
              style={{ background: "#ede9fe", color: "#4f46e5" }}
            >
              Đã đăng ký: {registeredCourses.length} lớp · {totalCredits} TC
            </span>
          </div>
          <div style={{ marginBottom: 12 }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Tìm theo tên môn, mã môn, giảng viên..."
              style={{
                width: "100%",
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                fontSize: "0.83rem",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>
          {loading ? (
            <p role="status" style={{ padding: 24, textAlign: "center", color: "#64748b" }}>
              Đang tải học phần từ cơ sở dữ liệu...
            </p>
          ) : error ? (
            <div role="alert" style={{ padding: 24, textAlign: "center", color: "#b91c1c" }}>
              <p>{error}</p>
              <button
                type="button"
                className="ad-btn-outline"
                onClick={() => setReload((value) => value + 1)}
              >
                Thử tải lại
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <p style={{ padding: 24, textAlign: "center", color: "#64748b" }}>
              {registrationCourses.length
                ? "Không tìm thấy học phần phù hợp."
                : availableCourses.length
                  ? "Các học phần đang mở đều là môn bạn đã từng học."
                  : "Hiện không có học phần nào đang mở thuộc khoa của bạn."}
            </p>
          ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((c) => {
              const full = c.enrolled >= c.slots;
              const isReg = registeredIds.has(c.maLhp);
              return (
                <div
                  key={c.maLhp}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 14,
                    padding: "14px 18px",
                    borderRadius: 12,
                    background: isReg ? "#f5f3ff" : "#f8fafc",
                    border: `1px solid ${isReg ? "#c4b5fd" : "#e2e8f0"}`,
                    minWidth: 0,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 3,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: "0.88rem",
                          color: "#0f172a",
                        }}
                      >
                        {c.courseName}
                      </span>
                      <span className="db-code" style={{ fontSize: "0.72rem" }}>
                        {c.courseCode}
                      </span>
                      <span style={{ fontSize: "0.72rem", color: "#64748b" }}>
                        LHP {c.maLhp} · {c.semester}
                      </span>
                      <span
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: "#ede9fe",
                          color: "#4f46e5",
                          borderRadius: 5,
                          padding: "1px 7px",
                        }}
                      >
                        {c.credits} TC
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: "0.74rem",
                        color: "#64748b",
                        margin: "6px 0 0",
                      }}
                    >
                      👤 {c.teacher} · 📍 {c.room}
                    </p>
                    {c.note && (
                      <p
                        style={{
                          fontSize: "0.74rem",
                          color: "#64748b",
                          margin: "5px 0 0",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        <strong>Ghi chú:</strong> {c.note}
                      </p>
                    )}
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <p
                      style={{
                        fontSize: "0.75rem",
                        color: full ? "#ef4444" : "#10b981",
                        fontWeight: 700,
                        margin: "0 0 6px",
                      }}
                    >
                      {c.enrolled}/{c.slots} {full ? "(Đầy)" : "chỗ"}
                    </p>
                    <button
                      onClick={() => void toggle(c, isReg)}
                      disabled={busyCourseId === c.maLhp || (full && !isReg)}
                      style={{
                        padding: "5px 14px",
                        borderRadius: 7,
                        border: "none",
                        cursor: full && !isReg ? "not-allowed" : "pointer",
                        fontWeight: 700,
                        fontSize: "0.78rem",
                        background: isReg
                          ? "#ef444415"
                          : full
                            ? "#f1f5f9"
                            : "#4f46e5",
                        color: isReg ? "#ef4444" : full ? "#94a3b8" : "#fff",
                      }}
                    >
                      {busyCourseId === c.maLhp
                        ? "Đang xử lý..."
                        : isReg
                          ? "Hủy đăng ký"
                          : "Đăng ký"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {tab === "improvement" && (
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">
              Học phần chưa đạt / cần cải thiện trong học kỳ kế tiếp
            </h3>
            <span className="db-badge">
              {availableImprovementCourses.length} môn
            </span>
          </div>
          <p style={{ margin: "-6px 0 16px", color: "#64748b", fontSize: "0.8rem" }}>
            Hiển thị môn chưa đạt hoặc có điểm C/D với lớp đang mở trong học kỳ
            kế tiếp để bạn đăng ký học lại hoặc cải thiện điểm.
          </p>
          {loading || improvementLoading ? (
            <p role="status" style={{ padding: 24, textAlign: "center", color: "#64748b" }}>
              Đang tải danh sách học phần cải thiện...
            </p>
          ) : improvementError || error ? (
            <div role="alert" style={{ padding: 24, textAlign: "center", color: "#b91c1c" }}>
              <p>{improvementError || error}</p>
              <button
                type="button"
                className="ad-btn-outline"
                onClick={() => setReload((value) => value + 1)}
              >
                Thử tải lại
              </button>
            </div>
          ) : availableImprovementCourses.length === 0 ? (
            <p style={{ padding: 24, textAlign: "center", color: "#64748b" }}>
              Hiện không có môn chưa đạt nào được mở trong học kỳ kế tiếp.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {availableImprovementCourses.map((course) => {
                const openSections = availableCourses.filter(
                  (section) =>
                    section.courseCode === course.code &&
                    section.semesterCode === course.nextSemesterCode,
                );
                return (
                  <div
                    key={course.code}
                    style={{
                      padding: "14px 18px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 12,
                      background: "#f8fafc",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <strong style={{ color: "#0f172a", fontSize: "0.88rem" }}>
                        {course.name}
                      </strong>
                      <span className="db-code" style={{ fontSize: "0.72rem" }}>
                        {course.code}
                      </span>
                      <span className="db-badge db-badge-red">
                        Điểm {course.letter ?? course.total ?? "chưa đạt"}
                      </span>
                      <span style={{ color: "#64748b", fontSize: "0.74rem" }}>
                        Chưa đạt ở {course.semesterName} · Có thể học lại ở{" "}
                        {course.nextSemesterName}
                      </span>
                    </div>
                    <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
                      {openSections.map((section) => {
                          const isRegistered = registeredIds.has(section.maLhp);
                          const isFull = section.enrolled >= section.slots;
                          return (
                            <div
                              key={section.maLhp}
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 10,
                                padding: "10px 12px",
                                borderRadius: 8,
                                background: "#fff",
                                border: "1px solid #e2e8f0",
                              }}
                            >
                              <span style={{ color: "#475569", fontSize: "0.78rem" }}>
                                LHP {section.maLhp} · {section.semester} ·{" "}
                                {section.enrolled}/{section.slots} chỗ ·{" "}
                                {section.teacher}
                              </span>
                              <button
                                type="button"
                                onClick={() => void toggle(section, isRegistered)}
                                disabled={
                                  busyCourseId === section.maLhp ||
                                  (isFull && !isRegistered)
                                }
                                style={{
                                  padding: "5px 14px",
                                  borderRadius: 7,
                                  border: "none",
                                  cursor:
                                    isFull && !isRegistered
                                      ? "not-allowed"
                                      : "pointer",
                                  fontWeight: 700,
                                  fontSize: "0.78rem",
                                  background: isRegistered
                                    ? "#ef444415"
                                    : isFull
                                      ? "#f1f5f9"
                                      : "#4f46e5",
                                  color: isRegistered
                                    ? "#ef4444"
                                    : isFull
                                      ? "#94a3b8"
                                      : "#fff",
                                }}
                              >
                                {busyCourseId === section.maLhp
                                  ? "Đang xử lý..."
                                  : isRegistered
                                    ? "Hủy đăng ký"
                                    : isFull
                                      ? "Lớp đã đầy"
                                      : "Đăng ký"}
                              </button>
                            </div>
                          );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "result" && (
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">Kết quả đăng ký học phần</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span
                className="db-badge"
                style={{
                  background: registeredCourses.length > 0 ? "#d1fae5" : "#f1f5f9",
                  color: registeredCourses.length > 0 ? "#059669" : "#94a3b8",
                }}
              >
                {registeredCourses.length} lớp · {totalCredits} tín chỉ
              </span>
              {registeredCourses.length > 0 && (
                <button
                  onClick={() => {
                    const rows = registeredCourses.map((c, i) => [
                      String(i + 1),
                      c.semester,
                      String(c.maLhp),
                      c.courseCode,
                      c.courseName,
                      String(c.credits),
                      c.teacher,
                      c.room,
                      "Đã đăng ký",
                    ]);
                    downloadCSV("DangKyHocPhan.csv", rows, [
                      "#",
                      "Học kỳ",
                      "Mã lớp học phần",
                      "Mã môn",
                      "Tên môn học",
                      "TC",
                      "Giảng viên",
                      "Phòng",
                      "Trạng thái",
                    ]);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "5px 12px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#fff",
                    cursor: "pointer",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    color: "#374151",
                  }}
                >
                  ↓ Tải file
                </button>
              )}
            </div>
          </div>
          {loading ? (
            <p role="status" style={{ padding: 24, textAlign: "center", color: "#64748b" }}>
              Đang tải kết quả đăng ký...
            </p>
          ) : error ? (
            <p role="alert" style={{ padding: 24, textAlign: "center", color: "#b91c1c" }}>
              {error}
            </p>
          ) : registeredCourses.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "36px 0",
                color: "#94a3b8",
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: 8 }}>📋</div>
              <p style={{ fontSize: "0.88rem" }}>
                Bạn chưa đăng ký học phần nào. Vào tab "Đăng ký học phần" để
                đăng ký.
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 20 }}>
              {registeredCoursesBySemester.map(([semesterKey, semester]) => (
                <section key={semesterKey}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      marginBottom: 8,
                    }}
                  >
                    <h4
                      style={{
                        margin: 0,
                        color: "#334155",
                        fontSize: "0.88rem",
                        fontWeight: 700,
                      }}
                    >
                      {semester.name}
                    </h4>
                    <span className="db-badge">
                      {semester.courses.length} lớp ·{" "}
                      {semester.courses.reduce(
                        (sum, course) => sum + course.credits,
                        0,
                      )}{" "}
                      tín chỉ
                    </span>
                  </div>
                  <div className="db-table-wrap">
                    <table className="db-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Mã lớp HP</th>
                          <th>Mã môn</th>
                          <th>Tên môn học</th>
                          <th>TC</th>
                          <th>Giảng viên</th>
                          <th>Phòng</th>
                          <th>Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody>
                        {semester.courses.map((course, index) => (
                          <tr key={course.maLhp}>
                            <td style={{ color: "#94a3b8" }}>{index + 1}</td>
                            <td>
                              <span className="db-code">{course.maLhp}</span>
                            </td>
                            <td>
                              <span className="db-code">
                                {course.courseCode}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600, color: "#0f172a" }}>
                              {course.courseName}
                            </td>
                            <td
                              style={{ fontWeight: 700, color: "#4f46e5" }}
                            >
                              {course.credits}
                            </td>
                            <td
                              style={{ fontSize: "0.8rem", color: "#64748b" }}
                            >
                              {course.teacher}
                            </td>
                            <td>
                              <span
                                className="db-code"
                                style={{ background: "#f0f0ff" }}
                              >
                                {course.room}
                              </span>
                            </td>
                            <td>
                              <span className="db-status-pill ongoing">
                                Đã đăng ký
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            background: "#1e293b",
            color: "#fff",
            padding: "12px 20px",
            borderRadius: 10,
            fontSize: "0.85rem",
            fontWeight: 600,
            zIndex: 9999,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function Dashboard({
  onLogout,
  backLabel,
  account,
}: {
  onLogout: () => void;
  backLabel?: string;
  account?: StudentAccount;
}) {
  const { theme, toggleTheme } = useDashboardTheme();
  const [nav, setNav] = useState<NavItem>("study");
  const [sideOpen, setSideOpen] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [scheduleSessions, setScheduleSessions] = useState<
    StudentScheduleSession[]
  >([]);
  const [scheduleSemesters, setScheduleSemesters] = useState<string[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(Boolean(account?.id));
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleReload, setScheduleReload] = useState(0);
  const [gradeData, setGradeData] = useState<StudentGradeData | null>(null);
  const [gradeLoading, setGradeLoading] = useState(Boolean(account?.id));
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeReload, setGradeReload] = useState(0);
  const [warningCount, setWarningCount] = useState(0);
  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(
    Boolean(account?.id),
  );
  const [notificationsError, setNotificationsError] = useState("");
  const [notificationsReload, setNotificationsReload] = useState(0);

  const STUDENT = buildStudent(account);
  const unreadNotificationCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  useEffect(() => {
    if (!account?.id) {
      setNotifications([]);
      setNotificationsLoading(false);
      setNotificationsError("Không xác định được mã sinh viên để tải thông báo.");
      return;
    }

    const controller = new AbortController();
    const loadNotifications = async () => {
      setNotificationsLoading(true);
      setNotificationsError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(account.id)}/thongbao`,
          { cache: "no-store", signal: controller.signal },
        );
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          notifications?: StudentNotification[];
        };
        if (
          !response.ok ||
          result.success !== true ||
          !Array.isArray(result.notifications)
        ) {
          throw new Error(result.message || "Không thể tải thông báo.");
        }
        setNotifications(result.notifications);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Lỗi tải thông báo sinh viên:", error);
          setNotificationsError(
            error instanceof Error ? error.message : "Không thể tải thông báo.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setNotificationsLoading(false);
      }
    };

    void loadNotifications();
    const intervalId = window.setInterval(() => {
      void loadNotifications();
    }, 15000);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [account?.id, notificationsReload]);

  const openNotification = async (notification: StudentNotification) => {
    setNav(notification.target);
    setShowNotif(false);
    if (notification.isRead) return;

    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(STUDENT.id)}/thongbao/${notification.id}/doc`,
        { method: "PATCH" },
      );
      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
      };
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Không thể đánh dấu thông báo đã đọc.");
      }
      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
      );
      setNotificationsError("");
    } catch (error) {
      console.error("Lỗi đánh dấu thông báo đã đọc:", error);
      setNotificationsError(
        error instanceof Error
          ? error.message
          : "Không thể đánh dấu thông báo đã đọc.",
      );
    }
  };

  useEffect(() => {
    if (!account?.id) {
      setScheduleSessions([]);
      setScheduleSemesters([]);
      setScheduleLoading(false);
      setScheduleError("Không xác định được mã sinh viên để tải lịch học.");
      return;
    }

    const controller = new AbortController();
    setScheduleLoading(true);
    setScheduleError(null);

    const loadSchedule = async () => {
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(account.id)}/lichhoc`,
          { signal: controller.signal },
        );
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          sessions?: StudentScheduleSession[];
          semesters?: string[];
        };
        if (
          !response.ok ||
          result.success !== true ||
          !result.sessions ||
          !Array.isArray(result.semesters)
        ) {
          throw new Error(result.message || "Không thể tải lịch học.");
        }
        setScheduleSessions(result.sessions);
        setScheduleSemesters(result.semesters);
      } catch (error) {
        if (!controller.signal.aborted) {
          setScheduleSessions([]);
          setScheduleSemesters([]);
          setScheduleError(
            error instanceof Error
              ? error.message
              : "Đã xảy ra lỗi khi tải lịch học.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setScheduleLoading(false);
        }
      }
    };

    void loadSchedule();
    return () => controller.abort();
  }, [account?.id, scheduleReload]);

  useEffect(() => {
    if (!account?.id) {
      setGradeData(null);
      setGradeLoading(false);
      setGradeError("Không xác định được mã sinh viên để tải kết quả học tập.");
      return;
    }

    const controller = new AbortController();
    setGradeLoading(true);
    setGradeError(null);

    const loadGrades = async () => {
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(account.id)}/ketqua-hoc-tap`,
          { signal: controller.signal },
        );
        const result = (await response.json()) as {
          success?: boolean;
          message?: string;
          studentId?: string;
          currentSemesterCode?: string | null;
          cumulativeGpa?: number | null;
          semesters?: StudentGradeSemester[];
        };
        if (
          !response.ok ||
          result.success !== true ||
          !Array.isArray(result.semesters)
        ) {
          throw new Error(result.message || "Không thể tải kết quả học tập.");
        }
        setGradeData({
          studentId: result.studentId ?? account.id,
          currentSemesterCode: result.currentSemesterCode ?? null,
          cumulativeGpa: result.cumulativeGpa ?? null,
          semesters: result.semesters,
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          setGradeData(null);
          setGradeError(
            error instanceof Error
              ? error.message
              : "Đã xảy ra lỗi khi tải kết quả học tập.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setGradeLoading(false);
        }
      }
    };

    void loadGrades();
    return () => controller.abort();
  }, [account?.id, gradeReload]);

  const pageTitle: Record<NavItem, string> = {
    study: "Học tập",
    exam: "Lịch thi",
    register: "Đăng ký học phần",
    schedule: "Lịch học",
    grades: "Kết quả học tập",
    warnings: "Cảnh báo học vụ",
    profile: "Hồ sơ sinh viên",
  };

  return (
    <div className="db-wrapper" data-dashboard-theme={theme}>
      {/* ── SIDEBAR ── */}
      <aside className={`db-sidebar ${sideOpen ? "open" : ""}`}>
        {/* Logo */}
        <div className="db-sidebar-logo">
          <div className="db-sidebar-logo-icon">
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
          <span className="db-sidebar-logo-text">
            Hệ thống theo dõi tiến độ
          </span>
        </div>

        {/* Student info */}
        <div className="db-sidebar-user">
          <div className="db-sidebar-avatar">{STUDENT.avatar}</div>
          <div className="db-sidebar-user-info">
            <p className="db-sidebar-user-name">{STUDENT.name}</p>
            <p className="db-sidebar-user-id">{STUDENT.id}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="db-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`db-nav-item ${nav === item.id ? "active" : ""}`}
              onClick={() => {
                setNav(item.id);
                setSideOpen(false);
              }}
            >
              <Icon path={item.icon} size={18} />
              <span>{item.label}</span>
              {item.id === "warnings" && warningCount > 0 && (
                <span className="db-nav-badge">{warningCount}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Logout / back */}
        <button className="db-logout" onClick={onLogout}>
          <svg
            width="18"
            height="18"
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

      {/* Overlay mobile */}
      {sideOpen && (
        <div className="db-overlay" onClick={() => setSideOpen(false)} />
      )}

      {/* ── MAIN ── */}
      <div className="db-main">
        {/* Topbar */}
        <header className="db-topbar">
          <div className="db-topbar-left">
            <button className="db-hamburger" onClick={() => setSideOpen(true)}>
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
              <h1 className="db-topbar-title">{pageTitle[nav]}</h1>
              <p className="db-topbar-sub">{STUDENT.year}</p>
            </div>
          </div>
          <div className="db-topbar-right" style={{ position: "relative" }}>
            <DashboardThemeToggle theme={theme} onToggle={toggleTheme} />
            <button
              className="db-icon-btn"
              onClick={() => setShowNotif((v) => !v)}
            >
              <svg
                width="18"
                height="18"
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
              {unreadNotificationCount > 0 && (
                <span className="db-notif-dot" />
              )}
            </button>
            {showNotif && (
              <>
                <div
                  onClick={() => setShowNotif(false)}
                  style={{ position: "fixed", inset: 0, zIndex: 998 }}
                />
                <div
                  className="db-notification-menu"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 10px)",
                    right: 0,
                    width: 340,
                    borderRadius: 14,
                    boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                    border: "1px solid #e2e8f0",
                    zIndex: 999,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      padding: "14px 18px",
                      borderBottom: "1px solid #f1f5f9",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: "0.9rem",
                        color: "#0f172a",
                      }}
                    >
                      Thông báo
                    </span>
                    {unreadNotificationCount > 0 && (
                      <span
                        style={{
                          fontSize: "0.72rem",
                          background: "#fee2e2",
                          color: "#dc2626",
                          fontWeight: 700,
                          borderRadius: 6,
                          padding: "2px 8px",
                        }}
                      >
                        {unreadNotificationCount} mới
                      </span>
                    )}
                  </div>
                  <div style={{ maxHeight: 360, overflowY: "auto" }}>
                    {notificationsLoading && notifications.length === 0 ? (
                      <p style={{ padding: 18, color: "#64748b", fontSize: "0.8rem" }}>
                        Đang tải thông báo...
                      </p>
                    ) : notificationsError ? (
                      <div style={{ padding: 18, color: "#b91c1c", fontSize: "0.8rem" }}>
                        <p style={{ margin: "0 0 8px" }}>{notificationsError}</p>
                        <button
                          type="button"
                          onClick={() =>
                            setNotificationsReload((value) => value + 1)
                          }
                          style={{
                            color: "#4f46e5",
                            border: "none",
                            background: "none",
                            padding: 0,
                            cursor: "pointer",
                          }}
                        >
                          Thử tải lại
                        </button>
                      </div>
                    ) : notifications.length === 0 ? (
                      <p style={{ padding: 18, color: "#64748b", fontSize: "0.8rem" }}>
                        Bạn chưa có thông báo mới.
                      </p>
                    ) : (
                      notifications.map((notification, index) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => void openNotification(notification)}
                          style={{
                            width: "100%",
                            padding: "12px 18px",
                            border: "none",
                            borderBottom:
                              index < notifications.length - 1
                                ? "1px solid #f8fafc"
                                : "none",
                            display: "flex",
                            gap: 10,
                            cursor: "pointer",
                            textAlign: "left",
                            background: notification.isRead ? "#fff" : "#fffbeb",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "1.1rem",
                              flexShrink: 0,
                              marginTop: 1,
                            }}
                          >
                            {notification.type === "Diem"
                              ? "🎓"
                              : notification.type === "CanhBao"
                                ? "⚠️"
                                : notification.type === "LichHoc"
                                  ? "🗓️"
                                  : notification.type === "LichThi"
                                    ? "📝"
                                    : "📢"}
                          </span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span
                              style={{
                                display: "block",
                                fontWeight: notification.isRead ? 500 : 700,
                                fontSize: "0.8rem",
                                color: "#0f172a",
                                marginBottom: 3,
                              }}
                            >
                              {notification.title}
                            </span>
                            <span
                              style={{
                                display: "block",
                                fontSize: "0.74rem",
                                color: "#64748b",
                                marginBottom: 4,
                                lineHeight: 1.4,
                              }}
                            >
                              {notification.message}
                            </span>
                            <span
                              style={{
                                display: "block",
                                fontSize: "0.68rem",
                                color: "#94a3b8",
                              }}
                            >
                              {new Date(notification.createdAt).toLocaleString(
                                "vi-VN",
                              )}
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
            <div className="db-topbar-avatar">{STUDENT.avatar}</div>
          </div>
        </header>

        {/* Page content */}
        <main className="db-content">
          {nav === "study" && (
            <StudyPage
              STUDENT={STUDENT}
              sessions={scheduleSessions}
              loading={scheduleLoading}
              error={scheduleError}
              onRetry={() => setScheduleReload((value) => value + 1)}
            />
          )}
          {nav === "schedule" && (
            <SchedulePage
              sessions={scheduleSessions}
              availableSemesters={scheduleSemesters}
              loading={scheduleLoading}
              error={scheduleError}
              onRetry={() => setScheduleReload((value) => value + 1)}
            />
          )}
          {nav === "grades" && (
            <GradesResultsPage
              data={gradeData}
              loading={gradeLoading}
              error={gradeError}
              onRetry={() => setGradeReload((value) => value + 1)}
            />
          )}
          {nav === "warnings" && (
            <WarningsPage
              studentId={STUDENT.id}
              onCountChange={setWarningCount}
            />
          )}
          {nav === "profile" && <ProfilePage STUDENT={STUDENT} />}
          {nav === "exam" && <ExamPage studentId={STUDENT.id} />}
          {nav === "register" && (
            <RegisterPage studentId={account?.id ?? ""} />
          )}
        </main>
      </div>
    </div>
  );
}
