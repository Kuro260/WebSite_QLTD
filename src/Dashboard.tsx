import { useEffect, useState } from "react";
import "./dashboard.css";
import "./admin-dashboard.css";
import type { StudentAccount } from "./store";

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

const COURSES = [
  {
    code: "IT3040",
    name: "Trí tuệ nhân tạo",
    credits: 3,
    teacher: "Giảng viên mẫu",
    midterm: 8.5,
    final: 8.0 as number | null,
    progress: 60,
    status: "ongoing",
  },
  {
    code: "IT3055",
    name: "Mạng máy tính",
    credits: 3,
    teacher: "Giảng viên mẫu",
    midterm: 7.0,
    final: 6.5 as number | null,
    progress: 55,
    status: "ongoing",
  },
  {
    code: "IT3062",
    name: "Cơ sở dữ liệu nâng cao",
    credits: 3,
    teacher: "Giảng viên mẫu",
    midterm: 9.0,
    final: null,
    progress: 70,
    status: "ongoing",
  },
  {
    code: "IT3071",
    name: "Phát triển ứng dụng Web",
    credits: 3,
    teacher: "Giảng viên mẫu",
    midterm: 8.0,
    final: null,
    progress: 65,
    status: "ongoing",
  },
  {
    code: "MA2021",
    name: "Xác suất thống kê",
    credits: 3,
    teacher: "Giảng viên mẫu",
    midterm: 6.5,
    final: 3.5 as number | null,
    progress: 50,
    status: "warning",
  },
  {
    code: "EN2010",
    name: "Tiếng Anh chuyên ngành",
    credits: 2,
    teacher: "Giảng viên mẫu",
    midterm: 7.5,
    final: null,
    progress: 75,
    status: "ongoing",
  },
];

const SCHEDULE_WEEK = [
  {
    day: "Thứ 2",
    sessions: [
      {
        time: "7:00–9:30",
        subject: "Trí tuệ nhân tạo",
        room: "B1-301",
        type: "LT",
      },
      {
        time: "13:00–15:30",
        subject: "Mạng máy tính",
        room: "A2-205",
        type: "BT",
      },
    ],
  },
  {
    day: "Thứ 3",
    sessions: [
      {
        time: "9:45–12:15",
        subject: "Cơ sở dữ liệu nâng cao",
        room: "C3-102",
        type: "LT",
      },
    ],
  },
  {
    day: "Thứ 4",
    sessions: [
      {
        time: "7:00–9:30",
        subject: "Phát triển ứng dụng Web",
        room: "Lab CNTT",
        type: "TH",
      },
      {
        time: "13:00–15:30",
        subject: "Xác suất thống kê",
        room: "B2-401",
        type: "LT",
      },
    ],
  },
  {
    day: "Thứ 5",
    sessions: [
      {
        time: "9:45–12:15",
        subject: "Tiếng Anh chuyên ngành",
        room: "A1-108",
        type: "LT",
      },
      {
        time: "13:00–15:30",
        subject: "Trí tuệ nhân tạo",
        room: "Lab AI",
        type: "TH",
      },
    ],
  },
  {
    day: "Thứ 6",
    sessions: [
      {
        time: "7:00–9:30",
        subject: "Cơ sở dữ liệu nâng cao",
        room: "Lab DB",
        type: "TH",
      },
      {
        time: "9:45–12:15",
        subject: "Phát triển ứng dụng Web",
        room: "B1-302",
        type: "BT",
      },
    ],
  },
  {
    day: "Thứ 7",
    sessions: [
      {
        time: "7:00–9:30",
        subject: "Phát triển ứng dụng Web",
        room: "B1-302",
        type: "BT",
      },
    ],
  },
  {
    day: "Chủ nhật",
    sessions: [
      {
        time: "7:00–9:30",
        subject: "Xác suất thống kê",
        room: "B2-401",
        type: "BT",
      },
    ],
  },
];

type StudentWarningItem = {
  id: string;
  type: "danger" | "warning" | "info";
  icon: string;
  title: string;
  desc: string;
  course: string | null;
  time?: string;
  isRead?: boolean;
};

const WARNINGS: StudentWarningItem[] = [
  {
    id: "sample-gpa-warning",
    type: "danger",
    icon: "⚠",
    title: "Nguy cơ cảnh báo học vụ",
    desc: "GPA tích lũy đang tiếp cận ngưỡng 2.0. Cần cải thiện điểm số học kỳ này.",
    course: "Xác suất thống kê",
  },
  {
    id: "sample-assignment-warning",
    type: "warning",
    icon: "📋",
    title: "Thiếu bài tập lớn",
    desc: "Chưa nộp bài tập lớn tuần 8. Hạn nộp: 20/11/2024.",
    course: "Mạng máy tính",
  },
  {
    id: "sample-exam-notice",
    type: "info",
    icon: "📅",
    title: "Lịch thi giữa kỳ",
    desc: "Thi giữa kỳ Trí tuệ nhân tạo vào 25/11/2024 tại phòng B1-301.",
    course: null,
  },
];

const PAST_GRADES = [
  {
    semester: "HK2 2023–2024",
    gpa: 3.55,
    credits: 17,
    courses: 6,
    cumulative: 3.42,
  },
  {
    semester: "HK1 2023–2024",
    gpa: 3.3,
    credits: 18,
    courses: 6,
    cumulative: 3.34,
  },
  {
    semester: "HK2 2022–2023",
    gpa: 3.48,
    credits: 17,
    courses: 6,
    cumulative: 3.36,
  },
  {
    semester: "HK1 2022–2023",
    gpa: 3.2,
    credits: 18,
    courses: 6,
    cumulative: 3.2,
  },
];

const PAST_COURSES_BY_SEM: Record<
  string,
  {
    code: string;
    name: string;
    credits: number;
    midterm: number;
    final: number;
    total: number;
    letter: string;
  }[]
> = {
  "HK2 2023–2024": [
    {
      code: "IT2085",
      name: "Lập trình hướng đối tượng",
      credits: 3,
      midterm: 8.5,
      final: 9.0,
      total: 8.85,
      letter: "A",
    },
    {
      code: "IT2090",
      name: "Cấu trúc dữ liệu & Giải thuật",
      credits: 3,
      midterm: 7.5,
      final: 8.5,
      total: 8.15,
      letter: "B+",
    },
    {
      code: "IT2095",
      name: "Hệ điều hành",
      credits: 3,
      midterm: 8.0,
      final: 7.5,
      total: 7.7,
      letter: "B",
    },
    {
      code: "IT2100",
      name: "Mạng máy tính cơ bản",
      credits: 3,
      midterm: 9.0,
      final: 8.5,
      total: 8.7,
      letter: "A",
    },
    {
      code: "MA1021",
      name: "Giải tích",
      credits: 3,
      midterm: 6.5,
      final: 7.5,
      total: 7.1,
      letter: "B",
    },
    {
      code: "EN2005",
      name: "Tiếng Anh B1",
      credits: 2,
      midterm: 8.0,
      final: 8.5,
      total: 8.3,
      letter: "B+",
    },
  ],
  "HK1 2023–2024": [
    {
      code: "IT1050",
      name: "Lập trình cơ bản",
      credits: 3,
      midterm: 7.0,
      final: 8.0,
      total: 7.6,
      letter: "B",
    },
    {
      code: "IT1060",
      name: "Nhập môn CNTT",
      credits: 3,
      midterm: 8.5,
      final: 9.0,
      total: 8.85,
      letter: "A",
    },
    {
      code: "MA1010",
      name: "Đại số tuyến tính",
      credits: 3,
      midterm: 6.0,
      final: 7.0,
      total: 6.6,
      letter: "C+",
    },
    {
      code: "MA1015",
      name: "Giải tích 1",
      credits: 3,
      midterm: 7.5,
      final: 7.5,
      total: 7.5,
      letter: "B",
    },
    {
      code: "PH1010",
      name: "Vật lý đại cương",
      credits: 3,
      midterm: 7.0,
      final: 7.5,
      total: 7.3,
      letter: "B",
    },
    {
      code: "EN1010",
      name: "Tiếng Anh A2",
      credits: 3,
      midterm: 8.0,
      final: 8.0,
      total: 8.0,
      letter: "B+",
    },
  ],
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

function StudyPage({ STUDENT }: { STUDENT: StudentInfo }) {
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
  const todaySessions =
    SCHEDULE_WEEK.find((d) => d.day === todayName)?.sessions ?? [];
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
            value={STUDENT.gpa}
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
        {todaySessions.length === 0 ? (
          <div
            style={{ textAlign: "center", padding: "28px 0", color: "#94a3b8" }}
          >
            <div style={{ fontSize: "2rem", marginBottom: 8 }}>🎉</div>
            <p style={{ fontSize: "0.88rem" }}>Không có lịch học hôm nay.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {todaySessions.map((s, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "12px 16px",
                  borderRadius: 10,
                  background: "#f8f9ff",
                  borderLeft: `4px solid ${typeColor[s.type]}`,
                }}
              >
                <div
                  style={{
                    minWidth: 90,
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    color: typeColor[s.type],
                  }}
                >
                  {s.time}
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
                    {s.subject}
                  </p>
                  <p
                    style={{ fontSize: "0.75rem", color: "#64748b", margin: 0 }}
                  >
                    📍 {s.room}
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: typeColor[s.type] + "20",
                    color: typeColor[s.type],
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

const DB_SEMESTERS = [
  "HK1 2024–2025",
  "HK2 2023–2024",
  "HK1 2023–2024",
  "HK2 2022–2023",
];

function SchedulePage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [semester, setSemester] = useState(DB_SEMESTERS[0]);
  const today = new Date().getDay();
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

  const BASE_WEEK_START = new Date("2024-11-11");
  const weekStart = new Date(BASE_WEEK_START);
  weekStart.setDate(weekStart.getDate() + weekOffset * 7);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 5);
  const fmt = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
  const weekLabel = `Tuần ${10 + weekOffset} — ${fmt(weekStart)} đến ${fmt(weekEnd)}/${weekEnd.getFullYear()}`;

  const isCurrent = semester === DB_SEMESTERS[0];
  const displayData =
    isCurrent && weekOffset === 0
      ? SCHEDULE_WEEK
      : SCHEDULE_WEEK.map((d) => ({ ...d, sessions: [] as typeof d.sessions }));
  // Map day name → JS getDay() index for today highlight
  const DB_DAY_JS: Record<string, number> = {
    "Thứ 2": 1,
    "Thứ 3": 2,
    "Thứ 4": 3,
    "Thứ 5": 4,
    "Thứ 6": 5,
    "Thứ 7": 6,
    "Chủ nhật": 0,
  };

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
              value={semester}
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
              {DB_SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {isCurrent && (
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
                    Tuần này
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {!isCurrent && (
          <div
            style={{
              padding: "18px 20px",
              textAlign: "center",
              color: "#94a3b8",
              fontSize: "0.83rem",
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            Không có dữ liệu thời khóa biểu cho {semester}
          </div>
        )}
        <div className="db-schedule-grid">
          {displayData.map((day, di) => {
            const isToday =
              isCurrent && weekOffset === 0 && DB_DAY_JS[day.day] === today;
            return (
              <div key={di} className={`db-day-col ${isToday ? "today" : ""}`}>
                <div className="db-day-header">
                  <span className="db-day-name">{day.day}</span>
                  {isToday && <span className="db-today-badge">Hôm nay</span>}
                </div>
                <div className="db-sessions">
                  {day.sessions.length === 0 ? (
                    isCurrent && weekOffset === 0 ? (
                      <div className="db-no-class">Không có lịch</div>
                    ) : null
                  ) : (
                    day.sessions.map((s, si) => {
                      const col = typeColor[s.type];
                      return (
                        <div
                          key={si}
                          className="db-session"
                          style={{
                            borderLeftColor: col,
                            background: col + "11",
                          }}
                        >
                          <p className="db-session-time">{s.time}</p>
                          <p className="db-session-name">{s.subject}</p>
                          <div className="db-session-meta">
                            <span className="db-session-room">📍 {s.room}</span>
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
      </div>
    </div>
  );
}

const scoreClass = (v: number) => (v >= 8 ? "good" : v >= 5 ? "ok" : "bad");
const toLetter = (v: number) =>
  v >= 9
    ? "A+"
    : v >= 8.5
      ? "A"
      : v >= 8
        ? "B+"
        : v >= 7
          ? "B"
          : v >= 6
            ? "C+"
            : v >= 5
              ? "C"
              : "F";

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

function GradesPage() {
  const [expandedSem, setExpandedSem] = useState<string | null>(null);

  const handleDownloadCurrent = () => {
    const rows = COURSES.map((c) => {
      const total =
        c.final !== null ? (c.midterm * 0.3 + c.final * 0.7).toFixed(1) : "—";
      const letter =
        c.final !== null ? toLetter(c.midterm * 0.3 + c.final * 0.7) : "—";
      return [
        c.code,
        c.name,
        String(c.credits),
        String(c.midterm),
        c.final !== null ? String(c.final) : "—",
        total,
        letter,
      ];
    });
    downloadCSV("KetQua_HK1_2024-2025.csv", rows, [
      "Mã môn",
      "Tên môn",
      "TC",
      "Giữa kỳ",
      "Cuối kỳ",
      "Tổng kết",
      "Điểm chữ",
    ]);
  };

  return (
    <div className="db-page">
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">Kết quả học tập — HK1 2024–2025</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="db-badge">Đang học</span>
            <button
              onClick={handleDownloadCurrent}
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
        <div className="db-table-wrap">
          <table className="db-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn học</th>
                <th>TC</th>
                <th>Giữa kỳ (30%)</th>
                <th>Cuối kỳ (70%)</th>
                <th>Điểm tổng</th>
                <th>Điểm chữ</th>
              </tr>
            </thead>
            <tbody>
              {COURSES.map((c) => {
                const total =
                  c.final !== null ? c.midterm * 0.3 + c.final * 0.7 : null;
                const failing = total !== null && total < 5;
                const letter = total !== null ? toLetter(total) : null;
                return (
                  <tr
                    key={c.code}
                    style={failing ? { background: "#fff5f5" } : undefined}
                  >
                    <td>
                      <span className="db-code">{c.code}</span>
                    </td>
                    <td>
                      <span
                        className="db-course-name"
                        style={failing ? { color: "#ef4444" } : undefined}
                      >
                        {c.name}
                      </span>
                      <span className="db-teacher">{c.teacher}</span>
                      {failing && (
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
                    <td>{c.credits}</td>
                    <td>
                      <span className={`db-score ${scoreClass(c.midterm)}`}>
                        {c.midterm}
                      </span>
                    </td>
                    <td>
                      {c.final !== null ? (
                        <span className={`db-score ${scoreClass(c.final)}`}>
                          {c.final}
                        </span>
                      ) : (
                        <span className="db-score na">Chưa có</span>
                      )}
                    </td>
                    <td>
                      {total !== null ? (
                        <span className={`db-score ${scoreClass(total)}`}>
                          {total.toFixed(1)}
                        </span>
                      ) : (
                        <span className="db-score na">—</span>
                      )}
                    </td>
                    <td>
                      {letter !== null ? (
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: "0.82rem",
                            color: failing
                              ? "#ef4444"
                              : total! >= 8.5
                                ? "#10b981"
                                : total! >= 7
                                  ? "#3b4fd8"
                                  : "#f59e0b",
                          }}
                        >
                          {letter}
                        </span>
                      ) : (
                        <span className="db-score na">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {COURSES.some(
          (c) => c.final !== null && c.midterm * 0.3 + c.final * 0.7 < 5,
        ) && (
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
            ⚠ Có môn học chưa đạt (điểm tổng dưới 5.0). Sinh viên cần liên hệ
            phòng đào tạo để được tư vấn.
          </div>
        )}
      </div>

      <div className="db-card" style={{ marginTop: 20 }}>
        <div className="db-card-header">
          <h3 className="db-card-title">Lịch sử kết quả các học kỳ trước</h3>
          <span className="db-badge" style={{ fontSize: "0.72rem" }}>
            Bấm vào học kỳ để xem chi tiết
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {PAST_GRADES.map((g) => {
            const rank =
              g.gpa >= 3.6
                ? "Xuất sắc"
                : g.gpa >= 3.2
                  ? "Giỏi"
                  : g.gpa >= 2.5
                    ? "Khá"
                    : "Trung bình";
            const isOpen = expandedSem === g.semester;
            const detail = PAST_COURSES_BY_SEM[g.semester];
            return (
              <div
                key={g.semester}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <button
                  onClick={() => setExpandedSem(isOpen ? null : g.semester)}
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
                    {g.semester}
                  </span>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>
                    {g.credits} TC · {g.courses} môn
                  </span>
                  <span
                    className={`db-score ${g.gpa >= 3.5 ? "good" : "ok"}`}
                    style={{ fontSize: "0.85rem" }}
                  >
                    {g.gpa}
                  </span>
                  <span
                    className={`db-status-pill ${g.gpa >= 3.5 ? "good" : "ongoing"}`}
                  >
                    {rank}
                  </span>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#94a3b8",
                      marginLeft: 4,
                    }}
                  >
                    {isOpen ? "▲" : "▼"}
                  </span>
                </button>
                {isOpen && detail && (
                  <div
                    className="db-table-wrap"
                    style={{
                      borderTop: "1px solid #e8eaff",
                      background: "#fff",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        padding: "8px 16px 0",
                      }}
                    >
                      <button
                        onClick={() => {
                          const rows = detail.map((c) => [
                            c.code,
                            c.name,
                            String(c.credits),
                            String(c.midterm),
                            String(c.final),
                            String(c.total),
                            c.letter,
                          ]);
                          downloadCSV(
                            `KetQua_${g.semester.replace(/\s/g, "_")}.csv`,
                            rows,
                            [
                              "Mã môn",
                              "Tên môn",
                              "TC",
                              "Giữa kỳ",
                              "Cuối kỳ",
                              "Tổng kết",
                              "Điểm chữ",
                            ],
                          );
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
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
                      <tbody>
                        {detail.map((c) => {
                          const fail = c.total < 5;
                          return (
                            <tr
                              key={c.code}
                              style={
                                fail ? { background: "#fff5f5" } : undefined
                              }
                            >
                              <td>
                                <span className="db-code">{c.code}</span>
                              </td>
                              <td
                                style={{
                                  fontWeight: 600,
                                  color: fail ? "#ef4444" : "#0f172a",
                                }}
                              >
                                {c.name}
                                {fail && (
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
                              <td>{c.credits}</td>
                              <td>
                                <span
                                  className={`db-score ${scoreClass(c.midterm)}`}
                                >
                                  {c.midterm}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`db-score ${scoreClass(c.final)}`}
                                >
                                  {c.final}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`db-score ${scoreClass(c.total)}`}
                                >
                                  {c.total}
                                </span>
                              </td>
                              <td>
                                <span
                                  style={{
                                    fontWeight: 700,
                                    fontSize: "0.82rem",
                                    color: fail
                                      ? "#ef4444"
                                      : c.total >= 8.5
                                        ? "#10b981"
                                        : c.total >= 7
                                          ? "#3b4fd8"
                                          : "#f59e0b",
                                  }}
                                >
                                  {c.letter}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {isOpen && !detail && (
                  <div
                    style={{
                      padding: "16px 18px",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                      textAlign: "center",
                      background: "#fff",
                    }}
                  >
                    Chưa có dữ liệu chi tiết.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CreditsPage() {
  const groups = [
    { name: "Kiến thức đại cương", required: 32, done: 32, color: "#10b981" },
    {
      name: "Toán – Khoa học cơ bản",
      required: 20,
      done: 20,
      color: "#10b981",
    },
    { name: "Cơ sở ngành", required: 30, done: 24, color: "#3b4fd8" },
    { name: "Chuyên ngành bắt buộc", required: 30, done: 11, color: "#f59e0b" },
    { name: "Chuyên ngành tự chọn", required: 12, done: 0, color: "#e5e7eb" },
    { name: "Thực tập — Đồ án", required: 6, done: 0, color: "#e5e7eb" },
  ];

  return (
    <div className="db-page">
      <div className="db-stats-grid">
        {[
          {
            label: "Đã tích lũy",
            value: "87 TC",
            sub: "/ 130 tín chỉ yêu cầu",
            color: "#3b4fd8",
          },
          {
            label: "Còn thiếu",
            value: "43 TC",
            sub: "cần hoàn thành",
            color: "#f59e0b",
          },
          {
            label: "HK hiện tại",
            value: "17 TC",
            sub: "đang đăng ký",
            color: "#06b6d4",
          },
          {
            label: "Dự kiến tốt nghiệp",
            value: "HK2/2026",
            sub: "nếu duy trì tiến độ",
            color: "#10b981",
          },
        ].map((s) => (
          <div key={s.label} className="db-stat-card">
            <p className="db-stat-label">{s.label}</p>
            <p className="db-stat-value" style={{ color: s.color }}>
              {s.value}
            </p>
            <p className="db-stat-sub">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">
            Tiến độ hoàn thành theo khối kiến thức
          </h3>
        </div>
        <div className="db-credit-groups">
          {groups.map((g, i) => (
            <div key={i} className="db-credit-row">
              <div className="db-credit-info">
                <span className="db-credit-name">{g.name}</span>
                <span className="db-credit-nums">
                  {g.done} / {g.required} TC
                </span>
              </div>
              <div className="db-credit-bar-bg">
                <div
                  className="db-credit-bar-fill"
                  style={{
                    width: `${(g.done / g.required) * 100}%`,
                    background: g.color,
                  }}
                />
              </div>
              <span
                className="db-credit-pct"
                style={{ color: g.color === "#e5e7eb" ? "#94a3b8" : g.color }}
              >
                {Math.round((g.done / g.required) * 100)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type ReminderNotification = {
  id: number;
  title: string;
  text: string;
  isRead: boolean;
  happenedAt: string;
};

function WarningsPage({ studentId }: { studentId: string }) {
  const [read, setRead] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [reminders, setReminders] = useState<StudentWarningItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const warnings = [...reminders, ...WARNINGS];
  const unread = warnings.filter((warning) => !read.has(warning.id));
  const displayed =
    filter === "unread" ? unread : warnings;

  useEffect(() => {
    let cancelled = false;
    const loadReminders = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(studentId)}/nhacnho`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(
            data?.message ||
              `Không thể tải nhắc nhở (HTTP ${response.status}).`,
          );
        }
        const items = (data as ReminderNotification[]).map((item) => ({
          id: `reminder-${item.id}`,
          type: "warning" as const,
          icon: item.title === "Nhắc nhở điểm danh" ? "📋" : "📊",
          title: item.title,
          desc: item.text,
          course: null,
          time: item.happenedAt
            ? new Date(item.happenedAt).toLocaleString("vi-VN")
            : "",
          isRead: item.isRead,
        }));
        if (!cancelled) setReminders(items);
      } catch (reason) {
        console.error("Lỗi tải nhắc nhở sinh viên:", reason);
        if (!cancelled) {
          setReminders([]);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải nhắc nhở sinh viên.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadReminders();
    const intervalId = window.setInterval(() => {
      void loadReminders();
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
            {read.size > 0 && (
              <button
                onClick={() => setRead(new Set())}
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
        {loading && reminders.length === 0 && (
          <div role="status" style={{ padding: "18px 0", color: "#64748b" }}>
            Đang tải nhắc nhở...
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
            <p style={{ fontSize: "0.88rem" }}>Không có cảnh báo chưa đọc.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {displayed.map((w) => {
              const isRead = w.isRead === true || read.has(w.id);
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
                      style={{ marginBottom: w.course ? 8 : 0 }}
                    >
                      {w.desc}
                    </p>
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
                        ? "Khẩn cấp"
                        : w.type === "warning"
                          ? "Chú ý"
                          : "Thông tin"}
                    </span>
                    <button
                      onClick={() =>
                        setRead((prev) => {
                          const next = new Set(prev);
                          if (next.has(w.id)) next.delete(w.id);
                          else next.add(w.id);
                          return next;
                        })
                      }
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
        {read.size > 0 && read.size < warnings.length && (
          <div style={{ marginTop: 14, textAlign: "right" }}>
            <button
              onClick={() => setRead(new Set(warnings.map((warning) => warning.id)))}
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

function ProfilePage({ STUDENT }: { STUDENT: StudentInfo }) {
  const [modal, setModal] = useState<"none" | "pw" | "info">("none");
  const [info, setInfo] = useState({
    name: STUDENT.name,
    phone: "0912 345 678",
    email: STUDENT.email,
    dob: "01/01/2003",
    gender: "Nam",
    address: "TP. Hồ Chí Minh",
  });
  const [editInfo, setEditInfo] = useState(info);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const [toast, setToast] = useState("");
  const MOCK_PW = "abc123";

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleSaveInfo = () => {
    if (!editInfo.name.trim()) return;
    setInfo(editInfo);
    setModal("none");
    showToast("Đã cập nhật thông tin thành công!");
  };

  const handleChangePw = () => {
    if (pw.current !== MOCK_PW) {
      setPwErr("Mật khẩu hiện tại không đúng.");
      return;
    }
    if (pw.next.length < 6) {
      setPwErr("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwErr("Xác nhận mật khẩu không khớp.");
      return;
    }
    setPw({ current: "", next: "", confirm: "" });
    setPwErr("");
    setModal("none");
    showToast("Đã đổi mật khẩu thành công!");
  };

  const fields: [string, string][] = [
    ["Họ và tên", info.name],
    ["MSSV", STUDENT.id],
    ["Ngày sinh", info.dob],
    ["Giới tính", info.gender],
    ["Khoa", STUDENT.faculty],
    ["Ngành", STUDENT.major],
    ["Năm học", STUDENT.year],
    ["Email", info.email],
    ["Số điện thoại", info.phone],
    ["Địa chỉ", info.address],
    ["Trạng thái", "Đang học"],
  ];

  return (
    <div className="db-page">
      <div className="db-two-col">
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">Thông tin cá nhân</h3>
          </div>
          <div className="db-profile-avatar-wrap">
            <div className="db-profile-avatar">{STUDENT.avatar}</div>
            <div>
              <p className="db-profile-name">{info.name}</p>
              <p className="db-profile-id">MSSV: {STUDENT.id}</p>
            </div>
          </div>
          <div className="db-profile-fields">
            {fields.map(([label, value]) => (
              <div key={label} className="db-profile-row">
                <span className="db-profile-label">{label}</span>
                <span className="db-profile-value">{value}</span>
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
                  value: `${STUDENT.gpa} / 4.0`,
                  color: "#3b4fd8",
                },
                {
                  label: "Tín chỉ tích lũy",
                  value: `${STUDENT.credits} / ${STUDENT.creditsTotal} TC`,
                  color: "#06b6d4",
                },
                { label: "Xếp loại học lực", value: "Giỏi", color: "#10b981" },
                {
                  label: "Điểm danh",
                  value: `${STUDENT.attendance}%`,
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
                  setEditInfo(info);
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
              <button className="ad-btn-primary" onClick={handleChangePw}>
                Xác nhận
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
                {/* Editable fields — 2 col grid */}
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
                    Số điện thoại <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="tel"
                    value={editInfo.phone}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, phone: e.target.value }))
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
                    type="text"
                    value={editInfo.dob ?? ""}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, dob: e.target.value }))
                    }
                    placeholder="dd/mm/yyyy"
                    className="ad-form-input"
                  />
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
                  <label>Địa chỉ</label>
                  <input
                    type="text"
                    value={editInfo.address ?? ""}
                    onChange={(e) =>
                      setEditInfo((p) => ({ ...p, address: e.target.value }))
                    }
                    className="ad-form-input"
                  />
                </div>
                {/* Read-only fields */}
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
                    value={STUDENT.faculty}
                    readOnly
                    className="ad-form-input"
                    disabled
                  />
                </div>
                <div className="ad-form-field">
                  <label>Ngành</label>
                  <input
                    type="text"
                    value={STUDENT.major}
                    readOnly
                    className="ad-form-input"
                    disabled
                  />
                </div>
              </div>
              <p
                style={{
                  margin: "14px 0 0",
                  fontSize: "0.74rem",
                  color: "#94a3b8",
                }}
              >
                Lưu ý: MSSV, Khoa, Ngành chỉ có thể thay đổi qua bộ phận hành
                chính.
              </p>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setModal("none")}
              >
                Hủy
              </button>
              <button className="ad-btn-primary" onClick={handleSaveInfo}>
                Lưu thay đổi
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

const EXAM_SCHEDULE = [
  {
    subject: "Trí tuệ nhân tạo",
    code: "IT3040",
    date: "25/11/2024",
    day: "Thứ 2",
    time: "7:30–9:30",
    room: "B1-301",
    format: "Tự luận",
    semester: "HK1 2024–2025",
  },
  {
    subject: "Mạng máy tính",
    code: "IT3055",
    date: "27/11/2024",
    day: "Thứ 4",
    time: "9:45–11:45",
    room: "A2-205",
    format: "Trắc nghiệm",
    semester: "HK1 2024–2025",
  },
  {
    subject: "Cơ sở dữ liệu nâng cao",
    code: "IT3062",
    date: "29/11/2024",
    day: "Thứ 6",
    time: "7:30–9:30",
    room: "C3-102",
    format: "Tự luận",
    semester: "HK1 2024–2025",
  },
  {
    subject: "Phát triển ứng dụng Web",
    code: "IT3071",
    date: "02/12/2024",
    day: "Thứ 2",
    time: "13:00–15:00",
    room: "Lab CNTT",
    format: "Thực hành",
    semester: "HK1 2024–2025",
  },
  {
    subject: "Xác suất thống kê",
    code: "MA2021",
    date: "04/12/2024",
    day: "Thứ 4",
    time: "7:30–9:30",
    room: "B2-401",
    format: "Tự luận",
    semester: "HK1 2024–2025",
  },
  {
    subject: "Tiếng Anh chuyên ngành",
    code: "EN2010",
    date: "06/12/2024",
    day: "Thứ 6",
    time: "9:45–11:45",
    room: "A1-108",
    format: "Trắc nghiệm",
    semester: "HK1 2024–2025",
  },
];

const AVAILABLE_COURSES = [
  {
    code: "IT4010",
    name: "Học máy",
    credits: 3,
    teacher: "Giảng viên mẫu",
    slots: 40,
    enrolled: 32,
    time: "Thứ 2, 7:00–9:30",
    room: "B1-401",
  },
  {
    code: "IT4025",
    name: "Điện toán đám mây",
    credits: 3,
    teacher: "Giảng viên mẫu",
    slots: 35,
    enrolled: 35,
    time: "Thứ 3, 13:00–15:30",
    room: "Lab Cloud",
  },
  {
    code: "IT4031",
    name: "Bảo mật thông tin",
    credits: 3,
    teacher: "Giảng viên mẫu",
    slots: 45,
    enrolled: 28,
    time: "Thứ 5, 9:45–12:15",
    room: "C2-305",
  },
  {
    code: "IT4044",
    name: "Kiến trúc phần mềm",
    credits: 3,
    teacher: "Giảng viên mẫu",
    slots: 40,
    enrolled: 19,
    time: "Thứ 6, 7:00–9:30",
    room: "B2-202",
  },
  {
    code: "IT4058",
    name: "IoT & Hệ thống nhúng",
    credits: 3,
    teacher: "Giảng viên mẫu",
    slots: 30,
    enrolled: 30,
    time: "Thứ 4, 13:00–15:30",
    room: "Lab IoT",
  },
  {
    code: "EN3015",
    name: "Tiếng Anh học thuật",
    credits: 2,
    teacher: "Giảng viên mẫu",
    slots: 50,
    enrolled: 41,
    time: "Thứ 2, 13:00–14:30",
    room: "A1-205",
  },
];

const PAST_EXAM_SCHEDULE = [
  {
    subject: "Lập trình hướng đối tượng",
    code: "IT2040",
    date: "15/06/2024",
    day: "Thứ 7",
    time: "7:30–9:30",
    room: "B1-201",
    format: "Tự luận",
    semester: "HK2 2023–2024",
  },
  {
    subject: "Cấu trúc dữ liệu & Giải thuật",
    code: "IT2055",
    date: "17/06/2024",
    day: "Thứ 2",
    time: "9:45–11:45",
    room: "A2-305",
    format: "Tự luận",
    semester: "HK2 2023–2024",
  },
  {
    subject: "Hệ điều hành",
    code: "IT2062",
    date: "19/06/2024",
    day: "Thứ 4",
    time: "7:30–9:30",
    room: "C1-102",
    format: "Trắc nghiệm",
    semester: "HK2 2023–2024",
  },
  {
    subject: "Mạng máy tính cơ bản",
    code: "IT2071",
    date: "21/06/2024",
    day: "Thứ 6",
    time: "13:00–15:00",
    room: "B2-401",
    format: "Trắc nghiệm",
    semester: "HK2 2023–2024",
  },
  {
    subject: "Giải tích",
    code: "MA1021",
    date: "24/06/2024",
    day: "Thứ 2",
    time: "7:30–9:30",
    room: "A1-108",
    format: "Tự luận",
    semester: "HK2 2023–2024",
  },
];

function ExamPage() {
  const [semTab, setSemTab] = useState<"current" | "past">("current");
  const [search, setSearch] = useState("");
  const formatColor: Record<string, string> = {
    "Tự luận": "#4f46e5",
    "Trắc nghiệm": "#0891b2",
    "Thực hành": "#10b981",
  };

  const data = semTab === "current" ? EXAM_SCHEDULE : PAST_EXAM_SCHEDULE;
  const filtered = data.filter(
    (e) =>
      e.subject.toLowerCase().includes(search.toLowerCase()) ||
      e.code.toLowerCase().includes(search.toLowerCase()) ||
      e.room.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="db-page">
      {/* Semester tabs */}
      <div
        style={{
          display: "flex",
          gap: 4,
          background: "#f0f0ff",
          borderRadius: 10,
          padding: 4,
          width: "fit-content",
          marginBottom: 16,
        }}
      >
        {(
          [
            ["current", "HK1 2024–2025 (hiện tại)"],
            ["past", "HK2 2023–2024 (trước)"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => {
              setSemTab(id);
              setSearch("");
            }}
            style={{
              padding: "7px 16px",
              fontSize: "0.8rem",
              fontWeight: 600,
              borderRadius: 7,
              border: "none",
              cursor: "pointer",
              background: semTab === id ? "#4f46e5" : "transparent",
              color: semTab === id ? "#fff" : "#64748b",
              transition: "all 0.15s",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">
            Lịch thi —{" "}
            {semTab === "current" ? "HK1 2024–2025" : "HK2 2023–2024"}
          </h3>
          <span className="db-badge">{filtered.length} môn</span>
        </div>
        {/* Search */}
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
        {filtered.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "28px 0",
              color: "#94a3b8",
              fontSize: "0.88rem",
            }}
          >
            Không tìm thấy kết quả.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((e, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 18px",
                  borderRadius: 12,
                  background: "#f8f9ff",
                  border: "1px solid #e8eaff",
                  borderLeft: `4px solid ${formatColor[e.format]}`,
                }}
              >
                <div
                  style={{
                    minWidth: 36,
                    height: 36,
                    borderRadius: 9,
                    background: formatColor[e.format] + "18",
                    color: formatColor[e.format],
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
                    {e.subject}
                  </p>
                  <p
                    style={{ fontSize: "0.74rem", color: "#64748b", margin: 0 }}
                  >
                    <span className="db-code" style={{ fontSize: "0.72rem" }}>
                      {e.code}
                    </span>{" "}
                    · 📍 {e.room}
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
                    {e.day}, {e.date}
                  </p>
                  <p
                    style={{ fontSize: "0.78rem", color: "#64748b", margin: 0 }}
                  >
                    🕐 {e.time}
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: formatColor[e.format] + "20",
                    color: formatColor[e.format],
                    borderRadius: 6,
                    padding: "4px 10px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {e.format}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RegisterPage() {
  const [tab, setTab] = useState<"register" | "result">("register");
  const [registered, setRegistered] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const toggle = (code: string, full: boolean) => {
    if (full && !registered.has(code)) {
      showToast("Lớp học phần này đã đầy, không thể đăng ký.");
      return;
    }
    setRegistered((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const registeredCourses = AVAILABLE_COURSES.filter((c) =>
    registered.has(c.code),
  );
  const totalCredits = registeredCourses.reduce((a, c) => a + c.credits, 0);
  const filtered = AVAILABLE_COURSES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.teacher.toLowerCase().includes(search.toLowerCase()),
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

      {tab === "register" && (
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">
              Danh sách học phần mở — HK2 2024–2025
            </h3>
            <span
              className="db-badge"
              style={{ background: "#ede9fe", color: "#4f46e5" }}
            >
              Đã chọn: {registered.size} môn · {totalCredits} TC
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
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((c) => {
              const full = c.enrolled >= c.slots;
              const isReg = registered.has(c.code);
              return (
                <div
                  key={c.code}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "14px 18px",
                    borderRadius: 12,
                    background: isReg ? "#f5f3ff" : "#f8fafc",
                    border: `1px solid ${isReg ? "#c4b5fd" : "#e2e8f0"}`,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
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
                        {c.name}
                      </span>
                      <span className="db-code" style={{ fontSize: "0.72rem" }}>
                        {c.code}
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
                        margin: 0,
                      }}
                    >
                      👤 {c.teacher} · 🕐 {c.time} · 📍 {c.room}
                    </p>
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
                      onClick={() => toggle(c.code, full)}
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
                      {isReg ? "Hủy đăng ký" : "Đăng ký"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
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
                  background: registered.size > 0 ? "#d1fae5" : "#f1f5f9",
                  color: registered.size > 0 ? "#059669" : "#94a3b8",
                }}
              >
                {registered.size} môn · {totalCredits} tín chỉ
              </span>
              {registered.size > 0 && (
                <button
                  onClick={() => {
                    const rows = registeredCourses.map((c, i) => [
                      String(i + 1),
                      c.code,
                      c.name,
                      String(c.credits),
                      c.teacher,
                      c.time,
                      c.room,
                      "Đã đăng ký",
                    ]);
                    downloadCSV("DangKyHocPhan_HK2_2024-2025.csv", rows, [
                      "#",
                      "Mã môn",
                      "Tên môn học",
                      "TC",
                      "Giảng viên",
                      "Lịch học",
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
          {registered.size === 0 ? (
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
            <div className="db-table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Mã môn</th>
                    <th>Tên môn học</th>
                    <th>TC</th>
                    <th>Giảng viên</th>
                    <th>Lịch học</th>
                    <th>Phòng</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredCourses.map((c, i) => (
                    <tr key={c.code}>
                      <td style={{ color: "#94a3b8" }}>{i + 1}</td>
                      <td>
                        <span className="db-code">{c.code}</span>
                      </td>
                      <td style={{ fontWeight: 600, color: "#0f172a" }}>
                        {c.name}
                      </td>
                      <td style={{ fontWeight: 700, color: "#4f46e5" }}>
                        {c.credits}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        {c.teacher}
                      </td>
                      <td style={{ fontSize: "0.8rem", color: "#374151" }}>
                        {c.time}
                      </td>
                      <td>
                        <span
                          className="db-code"
                          style={{ background: "#f0f0ff" }}
                        >
                          {c.room}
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

const NOTIFICATIONS = [
  {
    type: "warning",
    icon: "⚠️",
    title: "Nguy cơ cảnh báo học vụ",
    body: "GPA tích lũy đang tiếp cận ngưỡng 2.0. Cần cải thiện điểm số.",
    time: "2 giờ trước",
  },
  {
    type: "info",
    icon: "📢",
    title: "Thông báo từ Khoa CNTT",
    body: "Lịch bảo vệ đồ án cuối kỳ sẽ diễn ra vào 20/12/2024. Sinh viên đăng ký trước 10/12.",
    time: "5 giờ trước",
  },
  {
    type: "warning",
    icon: "📋",
    title: "Thiếu bài tập lớn",
    body: "Chưa nộp bài tập lớn tuần 8 môn Mạng máy tính. Hạn nộp: 20/11/2024.",
    time: "Hôm qua",
  },
  {
    type: "info",
    icon: "🗓️",
    title: "Lịch đăng ký học phần HK2",
    body: "Thời gian đăng ký học phần học kỳ 2 bắt đầu từ 01/12/2024.",
    time: "Hôm qua",
  },
  {
    type: "info",
    icon: "🎓",
    title: "Học bổng khuyến học",
    body: "Khoa CNTT thông báo danh sách sinh viên nhận học bổng HK1 2024–2025.",
    time: "3 ngày trước",
  },
];

export default function Dashboard({
  onLogout,
  backLabel,
  account,
}: {
  onLogout: () => void;
  backLabel?: string;
  account?: StudentAccount;
}) {
  const [nav, setNav] = useState<NavItem>("study");
  const [sideOpen, setSideOpen] = useState(false);
  const [showNotif, setShowNotif] = useState(false);

  const STUDENT = buildStudent(account);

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
    <div className="db-wrapper">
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
          <span className="db-sidebar-logo-text">StudentHub</span>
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
              {item.id === "warnings" && (
                <span className="db-nav-badge">{WARNINGS.length}</span>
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
              <span className="db-notif-dot" />
            </button>
            {showNotif && (
              <>
                <div
                  onClick={() => setShowNotif(false)}
                  style={{ position: "fixed", inset: 0, zIndex: 998 }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "calc(100% + 10px)",
                    right: 0,
                    width: 340,
                    background: "#fff",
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
                      {NOTIFICATIONS.length} mới
                    </span>
                  </div>
                  <div style={{ maxHeight: 360, overflowY: "auto" }}>
                    {NOTIFICATIONS.map((n, i) => (
                      <div
                        key={i}
                        style={{
                          padding: "12px 18px",
                          borderBottom:
                            i < NOTIFICATIONS.length - 1
                              ? "1px solid #f8fafc"
                              : "none",
                          display: "flex",
                          gap: 10,
                          cursor: "pointer",
                          background: n.type === "warning" ? "#fffbeb" : "#fff",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "1.1rem",
                            flexShrink: 0,
                            marginTop: 1,
                          }}
                        >
                          {n.icon}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p
                            style={{
                              fontWeight: 700,
                              fontSize: "0.8rem",
                              color: "#0f172a",
                              margin: "0 0 3px",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {n.title}
                          </p>
                          <p
                            style={{
                              fontSize: "0.74rem",
                              color: "#64748b",
                              margin: "0 0 4px",
                              lineHeight: 1.4,
                            }}
                          >
                            {n.body}
                          </p>
                          <p
                            style={{
                              fontSize: "0.68rem",
                              color: "#94a3b8",
                              margin: 0,
                            }}
                          >
                            {n.time}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            <div className="db-topbar-avatar">{STUDENT.avatar}</div>
          </div>
        </header>

        {/* Page content */}
        <main className="db-content">
          {nav === "study" && <StudyPage STUDENT={STUDENT} />}
          {nav === "schedule" && <SchedulePage />}
          {nav === "grades" && <GradesPage />}
          {nav === "warnings" && <WarningsPage studentId={STUDENT.id} />}
          {nav === "profile" && <ProfilePage STUDENT={STUDENT} />}
          {nav === "exam" && <ExamPage />}
          {nav === "register" && <RegisterPage />}
        </main>
      </div>
    </div>
  );
}
