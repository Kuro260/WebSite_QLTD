import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import "./dashboard.css";
import "./admin-dashboard.css";
import "./dashboard-theme.css";
import {
  DashboardThemeToggle,
  useDashboardTheme,
} from "./dashboardTheme";
import type { StudentAccount } from "./store";

type NavItem =
  | "study"
  | "progress"
  | "notifications"
  | "grades"
  | "warnings"
  | "advisor"
  | "profile";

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
  level?: number;
  academicWarning?: boolean;
  activeWarning?: boolean;
  icon: string;
  title: string;
  desc: string;
  course: string | null;
  note?: string | null;
  time?: string;
  sortAt?: string;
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
  id: number | string;
  source?: "activity" | "admin" | "local-warning";
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  target: string;
};

const NAV_ITEMS: { id: NavItem; label: string; icon: string }[] = [
  {
    id: "study",
    label: "Học tập",
    icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  },
  {
    id: "progress",
    label: "Tiến độ chương trình",
    icon: "M4 5h16M4 10h16M4 15h10M4 20h10m4-5 2 2 4-4",
  },
  {
    id: "notifications",
    label: "Thông báo",
    icon: "M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4",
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
    id: "advisor",
    label: "Mục tiêu học tập",
    icon: "M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3zm7 12 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z",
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
  passed?: boolean | null;
  letter: string | null;
  gradePoint: number | null;
};

function coursePassed(course: StudentGradeCourse) {
  return course.passed ?? (course.total != null && course.total >= 4);
}

function courseFailed(course: StudentGradeCourse) {
  return course.passed === false || (course.passed == null && course.total != null && course.total < 4);
}

function scoreClass(score: number) {
  if (score >= 8) return "good";
  if (score >= 5.5) return "ok";
  return "bad";
}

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
    email: account?.email ?? "student@example.invalid",
    status: account?.status ?? ("active" as string),
  };
}

function StudyPage({ STUDENT, data, loading, error, notifications, onOpenNotifications, onOpenGrades }: {
  STUDENT: StudentInfo;
  data: StudentGradeData | null;
  loading: boolean;
  error: string | null;
  notifications: StudentNotification[];
  onOpenNotifications: () => void;
  onOpenGrades: () => void;
}) {
  const getVietnamSkyMode = (): "day" | "night" => {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
    return hour >= 6 && hour < 18 ? "day" : "night";
  };
  const [skyMode, setSkyMode] = useState<"day" | "night">(getVietnamSkyMode);
  useEffect(() => {
    const timer = window.setInterval(() => setSkyMode(getVietnamSkyMode()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const latestSemester = data?.semesters.find((semester) => semester.code === data.currentSemesterCode) ?? data?.semesters[data.semesters.length - 1];
  const latestSemesterIndex = latestSemester ? data?.semesters.findIndex((semester) => semester.code === latestSemester.code) ?? -1 : -1;
  const previousSemester = latestSemesterIndex > 0 ? data?.semesters[latestSemesterIndex - 1] : undefined;
  const passedAttempts = new Map<string, StudentGradeCourse>();
  data?.semesters.forEach((semester) => semester.courses.forEach((course) => {
    if (!coursePassed(course) || !course.code) return;
    const previous = passedAttempts.get(course.code);
    if (!previous || course.credits > previous.credits) passedAttempts.set(course.code, course);
  }));
  const earnedCredits = Array.from(passedAttempts.values()).reduce((sum, course) => sum + course.credits, 0);
  const deltaLabel = (current: number | null | undefined, previous: number | null | undefined, unit = "") => current == null || previous == null ? "Chưa đủ dữ liệu so sánh" : `${current - previous > 0 ? "▲" : current - previous < 0 ? "▼" : "•"} ${Math.abs(current - previous).toFixed(2)}${unit} so với kỳ trước`;
  const failedCourses = latestSemester?.courses.filter(courseFailed).length ?? 0;
  const metrics = [
    { label: "GPA tích lũy", value: data?.cumulativeGpa?.toFixed(2) ?? "—", compare: deltaLabel(latestSemester?.cumulativeGpa, previousSemester?.cumulativeGpa), color: (latestSemester?.cumulativeGpa ?? 0) >= 2 ? "#059669" : "#d97706" },
    { label: "Tín chỉ đã tích lũy", value: data ? `${earnedCredits}` : "—", compare: latestSemester ? `+${latestSemester.earnedCredits} TC trong ${latestSemester.name}` : "Chưa có dữ liệu kỳ học", color: "#0891b2" },
    { label: "Môn trong học kỳ gần nhất", value: latestSemester?.courses.length ?? "—", compare: latestSemester?.name ?? "Chưa có dữ liệu kỳ học", color: "#7c3aed" },
    { label: "Môn chưa đạt kỳ gần nhất", value: latestSemester ? failedCourses : "—", compare: latestSemester?.name ?? "Chưa có dữ liệu kỳ học", color: failedCourses ? "#dc2626" : "#059669" },
  ];
  const courseStatus = (course: StudentGradeCourse) => coursePassed(course) ? "Đạt" : courseFailed(course) ? "Chưa đạt" : "Chờ điểm";
  const courseList = latestSemester?.courses ?? [];
  const firstName = STUDENT.name.trim().split(/\s+/).slice(-1)[0] ?? STUDENT.name;
  const weekday = new Intl.DateTimeFormat("vi-VN", { weekday: "long" }).format(new Date());
  const importantNotifications = notifications.filter((notification) => !notification.isRead && (notification.type === "CanhBao" || /hạn|học phí|đóng phí/i.test(`${notification.title} ${notification.message}`))).slice(0, 2);
  const latestNotifications = notifications.slice(0, 5);

  return (
    <div className="db-page db-overview">
      <section className="db-overview-greeting" data-sky-mode={skyMode}>
        <div className="db-overview-sky" aria-hidden="true">
          <div className="db-sky-stars"><i /><i /><i /><i /><i /><i /></div>
          <div className="db-sky-sun"><span /></div>
          <svg className="db-sky-moon" viewBox="0 0 72 72" focusable="false"><path d="M52.5 49.8A27 27 0 0 1 22.2 19.5a27 27 0 1 0 30.3 30.3Z" /></svg>
          <span className="db-sky-cloud db-sky-cloud-one" />
          <span className="db-sky-cloud db-sky-cloud-two" />
          <span className="db-sky-horizon" />
        </div>
        <div className="db-overview-welcome"><span className="db-overview-kicker">KHÔNG GIAN HỌC TẬP</span><h2>Chào {firstName} <span aria-hidden="true">👋</span></h2><p>{weekday}, {new Date().toLocaleDateString("vi-VN")} · Đây là tình hình học tập của bạn.</p></div>
      </section>

      {importantNotifications.length > 0 && <section className="db-overview-important" aria-label="Thông báo quan trọng">{importantNotifications.map((item) => <button key={item.id} type="button" onClick={onOpenNotifications}><strong>{item.type === "CanhBao" ? "Cảnh báo học vụ" : item.title}</strong><span>{item.message}</span></button>)}</section>}

      <section className="db-overview-metrics" aria-label="Chỉ số học tập">{metrics.map((metric) => <article className="db-overview-metric" key={metric.label}><span className="db-overview-metric-label">{metric.label}</span><strong style={{ color: metric.color }}>{metric.value}</strong><small>{metric.compare}</small></article>)}</section>

      <div className="db-overview-columns">
        <div className="db-overview-left">
          <section className="db-card db-overview-panel db-overview-notifications"><div className="db-card-header"><div><span className="db-overview-section-kicker">CẬP NHẬT</span><h3 className="db-card-title">Thông báo mới</h3></div><button className="db-overview-link" onClick={onOpenNotifications}>Xem tất cả <span aria-hidden="true">→</span></button></div>
            {latestNotifications.length ? latestNotifications.map((item) => <button className={`db-overview-notice ${item.isRead ? "read" : "unread"}`} key={item.id} onClick={onOpenNotifications}><strong>{item.title}</strong><span>{item.message}</span></button>) : <p className="db-overview-muted">Chưa có thông báo từ nhà trường.</p>}
          </section>
        </div>

        <div className="db-overview-right">
          <section className="db-card db-overview-panel db-overview-course-panel"><div className="db-card-header"><div><span className="db-overview-section-kicker">TỔNG QUAN KẾT QUẢ</span><h3 className="db-card-title">Môn học của bạn</h3><small>{latestSemester?.name ?? "Chưa có học kỳ"}</small></div><button className="db-overview-link" onClick={onOpenGrades}>Tất cả kết quả <span aria-hidden="true">→</span></button></div>
            {loading ? <p className="db-overview-muted">Đang tải kết quả học tập…</p> : error ? <p className="db-overview-error" role="alert">{error}</p> : courseList.length ? <div className="db-table-wrap"><table className="db-table db-overview-courses"><thead><tr><th>Môn học</th><th>Tín chỉ</th><th>Điểm hệ 10</th><th>Điểm hệ 4</th><th>Kết quả</th></tr></thead><tbody>{courseList.slice(0, 6).map((course) => <tr key={course.id}><td><strong>{course.name}</strong><small>{course.code}</small></td><td>{course.credits || "—"}</td><td>{course.total == null ? "—" : course.total.toFixed(1)}</td><td>{course.gradePoint == null ? "—" : course.gradePoint.toFixed(1)}</td><td>{courseStatus(course)}</td></tr>)}</tbody></table></div> : <p className="db-overview-muted">Chưa có môn học trong học kỳ gần nhất.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
type CurriculumCourse = {
  MaHP?: string;
  TenHP?: string;
  STC?: number | string;
  HocKy?: string;
  BatBuoc?: string;
  HPHocTruoc?: string;
  HPTienQuyet?: string;
};

const normalizeVietnamese = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("vi-VN");

function plainApiText(value: unknown) {
  const markup = String(value ?? "");
  const parsed = new DOMParser().parseFromString(markup, "text/html").body.textContent ?? markup;
  const decoded = /<[a-z][\s\S]*>/i.test(parsed)
    ? new DOMParser().parseFromString(parsed, "text/html").body.textContent ?? parsed
    : parsed;
  return decoded.replace(/\s+/g, " ").trim();
}

const CURRICULUM_API_CLASS_IDS = [
  "ITK46A", "ITK46B", "ITK47A", "ITK47B", "ITK47C",
  "ITK48A", "ITK48B", "ITK49A", "ITK49B", "ITK49C",
];

function curriculumClassCandidates(account: StudentAccount) {
  const accountClass = String(account.classCode ?? account.class ?? "").trim().toUpperCase();
  const exactClass = CURRICULUM_API_CLASS_IDS.find((classId) => accountClass.includes(classId));
  if (exactClass) return [exactClass];
  const classCohort = /ITK(\d{2})/.exec(accountClass)?.[1];
  const idCohort = /^(?:\d{2})(46|47|48|49)/.exec(account.id.trim())?.[1];
  const cohort = classCohort ?? idCohort;
  return cohort
    ? CURRICULUM_API_CLASS_IDS.filter((classId) => classId.startsWith(`ITK${cohort}`))
    : CURRICULUM_API_CLASS_IDS;
}

function CurriculumProgressPage({ account }: { account?: StudentAccount }) {
  const [programId, setProgramId] = useState("");
  const [courses, setCourses] = useState<CurriculumCourse[]>([]);
  const [courseResults, setCourseResults] = useState<Map<string, "passed" | "failed" | "pending">>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadProgress = async () => {
      setLoading(true);
      setError("");
      setProgramId("");
      try {
        if (!account?.id) throw new Error("Không xác định được mã sinh viên để tra cứu chương trình đào tạo.");
        const base = `http://${window.location.hostname}:5000`;
        const classIds = curriculumClassCandidates(account);
        const rosterResults = await Promise.allSettled(classIds.map(async (classCode) => {
          const response = await fetch(`${base}/api/academia/sinhvien-theo-lop`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ Id: classCode }), signal: controller.signal,
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.message || `API lớp ${classCode} trả mã lỗi ${response.status}.`);
          const rows = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          const student = rows.find((row: any) => String(row.StudentID ?? row.StudentId ?? row.MSSV ?? "").trim() === account.id.trim());
          return student ? { classCode, student } : null;
        }));
        const matchedRoster = rosterResults.find((outcome): outcome is PromiseFulfilledResult<{ classCode: string; student: any } | null> => outcome.status === "fulfilled" && outcome.value !== null);
        const match = matchedRoster?.value ?? null;
        if (!match) {
          const failedRoster = rosterResults.find((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected");
          throw new Error(failedRoster?.reason instanceof Error ? failedRoster.reason.message : "Không tìm thấy MSSV trong các lớp API đào tạo.");
        }
        const cohort = Number(/ITK(\d{2})/.exec(match.classCode)?.[1] ?? 0);
        const resolvedProgramId = String(match.student.StudyProgramID ?? match.student.StudyProgramId ?? (cohort ? `CQ${cohort - 24}CT` : "")).trim();
        if (!resolvedProgramId) throw new Error("API không xác định được chương trình đào tạo của sinh viên.");
        setProgramId(resolvedProgramId);

        const [programResponse, transcriptResponse] = await Promise.all([
          fetch(`http://${window.location.hostname}:5000/api/academia/hoc-phan-theo-chuong-trinh`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ p1: resolvedProgramId }), signal: controller.signal,
          }),
          fetch(`http://${window.location.hostname}:5000/api/academia/bang-diem-sinh-vien`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ p1: account.id, p2: resolvedProgramId }), signal: controller.signal,
          }),
        ]);
        const [programResult, transcriptResult] = await Promise.all([
          programResponse.json().catch(() => ({})), transcriptResponse.json().catch(() => ({})),
        ]);
        if (!programResponse.ok) throw new Error(programResult.message || "Không tải được chương trình đào tạo.");
        if (!transcriptResponse.ok) throw new Error(transcriptResult.message || "Không tải được bảng điểm để đối chiếu tiến độ.");
        const programCourses = programResult.body?.tbStudyPrograms;
        if (!Array.isArray(programCourses)) throw new Error("API chưa trả danh sách học phần của chương trình.");
        if (!Array.isArray(transcriptResult.body)) throw new Error("API bảng điểm không trả dữ liệu đúng định dạng.");
        const years = transcriptResult.body;
        const transcriptCourses = years.flatMap((year: any) => Array.isArray(year.DanhSachDiem)
          ? year.DanhSachDiem.flatMap((term: any) => Array.isArray(term.DanhSachDiemHK) ? term.DanhSachDiemHK : [])
          : []);
        const resultsByCourse = new Map<string, "passed" | "failed" | "pending">();
        for (const row of transcriptCourses) {
          const code = String(row.CurriculumID ?? row.MaHP ?? row.StudyUnitID ?? "").trim().toLocaleUpperCase("vi-VN");
          if (!code) continue;
          const hasGrade = [row.DiemTK_10, row.TB_HK_10, row.DiemTK_4, row.TB_HK_4].some((value) => value != null && String(value).trim() !== "");
          const passValue = String(row.IsPass ?? "").trim().toLocaleLowerCase("vi-VN");
          const didPass = ["x", "1", "true", "yes", "đạt", "dat"].includes(passValue);
          const score10 = Number(row.DiemTK_10 ?? row.TB_HK_10);
          const passedByScore = !passValue && Number.isFinite(score10) && score10 >= 4;
          const status = didPass || passedByScore ? "passed" : hasGrade ? "failed" : "pending";
          if (status === "passed" || !resultsByCourse.has(code)) resultsByCourse.set(code, status);
        }
        if (!controller.signal.aborted) {
          setCourses(programCourses);
          setCourseResults(resultsByCourse);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setCourses([]);
          setCourseResults(new Map());
          setError(cause instanceof Error ? cause.message : "Không tải được tiến độ chương trình.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void loadProgress();
    return () => controller.abort();
  }, [account?.id, account?.class, account?.classCode, reload]);

  const courseCode = (course: CurriculumCourse) => String(course.MaHP ?? "").trim().toLocaleUpperCase("vi-VN");
  const resultForCourse = (course: CurriculumCourse) => courseResults.get(courseCode(course)) ?? "pending";
  const uniqueCourses = Array.from(new Map(courses.map((course) => [courseCode(course), course])).values()).filter((course) => courseCode(course));
  const completed = uniqueCourses.filter((course) => resultForCourse(course) === "passed");
  const failed = uniqueCourses.filter((course) => resultForCourse(course) === "failed");
  const pending = uniqueCourses.filter((course) => resultForCourse(course) === "pending");
  const totalCredits = uniqueCourses.reduce((sum, course) => sum + (Number(course.STC) || 0), 0);
  const completedCredits = completed.reduce((sum, course) => sum + (Number(course.STC) || 0), 0);
  const percent = totalCredits ? Math.round((completedCredits / totalCredits) * 100) : 0;
  const semesters = Array.from(new Set(uniqueCourses.map((course) => String(course.HocKy ?? "Chưa phân kỳ").trim() || "Chưa phân kỳ")));
  const filteredCourses = uniqueCourses.filter((course) => {
    const query = normalizeVietnamese(search.trim());
    const matchesSearch = !query || normalizeVietnamese(`${course.MaHP ?? ""} ${plainApiText(course.TenHP)}`).includes(query);
    const matchesStatus = statusFilter === "all" || resultForCourse(course) === statusFilter;
    const semester = String(course.HocKy ?? "Chưa phân kỳ").trim() || "Chưa phân kỳ";
    return matchesSearch && matchesStatus && (semesterFilter === "all" || semester === semesterFilter);
  });
  const semesterGroups = Array.from(filteredCourses.reduce((map, course) => {
    const semester = String(course.HocKy ?? "Chưa phân kỳ").trim() || "Chưa phân kỳ";
    const items = map.get(semester) ?? [];
    items.push(course);
    map.set(semester, items);
    return map;
  }, new Map<string, CurriculumCourse[]>()));

  return (
    <div className="db-page db-curriculum-page">
      <section className="db-curriculum-heading"><div><span className="db-overview-kicker">LỘ TRÌNH HỌC TẬP</span><h2>Tiến độ chương trình</h2><p>Theo dõi học phần đã hoàn thành và số tín chỉ còn lại.</p></div><button className="db-btn-outline db-curriculum-refresh" type="button" onClick={() => setReload((value) => value + 1)} disabled={loading}><span aria-hidden="true">↻</span> Tải lại dữ liệu</button></section>
      {loading ? <section className="db-card db-curriculum-state" role="status"><span className="db-curriculum-spinner"/><div><strong>Đang tải tiến độ học tập</strong><p>Đang đối chiếu chương trình đào tạo với bảng điểm của bạn…</p></div></section> : error ? <section className="db-card db-curriculum-state db-curriculum-error" role="alert"><div><strong>Chưa tải được tiến độ</strong><p>{error}</p><button className="db-btn-outline" type="button" onClick={() => setReload((value) => value + 1)}>Thử lại</button></div></section> : uniqueCourses.length === 0 ? <section className="db-card db-curriculum-state"><div><strong>API chưa có học phần cho chương trình này</strong><p>Kiểm tra lại chương trình đào tạo hoặc thử tải dữ liệu sau.</p></div></section> : <>
        <section className="db-curriculum-summary">
          <article className="db-curriculum-total"><div><span className="db-overview-section-kicker">CHƯƠNG TRÌNH {programId}</span><strong>{percent}%</strong><small>hoàn thành theo tín chỉ</small></div><div className="db-curriculum-ring" style={{ "--progress": `${percent}%` } as CSSProperties}><span>{completedCredits}<small>/{totalCredits} TC</small></span></div></article>
          <article className="db-curriculum-stat"><span>Học phần đạt</span><strong>{completed.length}<small> / {uniqueCourses.length}</small></strong><i className="db-curriculum-stat-icon passed">✓</i></article>
          <article className="db-curriculum-stat"><span>Đã học · chưa đạt</span><strong>{failed.length}<small> học phần</small></strong><i className="db-curriculum-stat-icon failed">!</i></article>
          <article className="db-curriculum-stat"><span>Chưa có điểm</span><strong>{pending.length}<small> học phần</small></strong><i className="db-curriculum-stat-icon pending">○</i></article>
        </section>
        <section className="db-card db-curriculum-card">
          <div className="db-curriculum-progress-head"><div><h3>Tiến độ tín chỉ</h3><p>Đã tích lũy {completedCredits} trên tổng {totalCredits} tín chỉ của chương trình.</p></div><strong>{percent}%</strong></div>
          <div className="db-curriculum-progress-track" role="progressbar" aria-label="Tiến độ tín chỉ" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }}/></div>
          <div className="db-curriculum-filters"><label className="db-curriculum-search"><span className="sr-only">Tìm học phần</span><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên hoặc mã học phần"/></label><label><span className="sr-only">Lọc theo học kỳ</span><select value={semesterFilter} onChange={(event) => setSemesterFilter(event.target.value)}><option value="all">Tất cả học kỳ</option>{semesters.map((semester) => <option key={semester} value={semester}>Học kỳ {semester}</option>)}</select></label><label><span className="sr-only">Lọc theo trạng thái</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Tất cả trạng thái</option><option value="passed">Đã đạt</option><option value="failed">Đã học · chưa đạt</option><option value="pending">Chưa có điểm</option></select></label></div>
          <div className="db-curriculum-results">Hiển thị <strong>{filteredCourses.length}</strong> / {uniqueCourses.length} học phần</div>
          {filteredCourses.length === 0 ? <div className="db-curriculum-empty">Không tìm thấy học phần phù hợp với bộ lọc.</div> : semesterGroups.map(([semester, semesterCourses]) => <section className="db-curriculum-semester" key={semester}><header><h3>Học kỳ {semester}</h3><span>{semesterCourses.length} học phần</span></header><div className="db-table-wrap"><table className="db-table db-curriculum-table"><thead><tr><th>Mã học phần</th><th>Tên học phần</th><th>Tín chỉ</th><th>Phân loại</th><th>Trạng thái</th></tr></thead><tbody>{semesterCourses.map((course) => { const code = courseCode(course); const result = resultForCourse(course); const label = result === "passed" ? "Đã đạt" : result === "failed" ? "Đã học · chưa đạt" : "Chưa có điểm"; const fullName = plainApiText(course.TenHP); const hasRequiredMarker = fullName.endsWith("*"); const courseName = hasRequiredMarker ? fullName.slice(0, -1).trim() : fullName; return <tr key={code}><td><code>{code}</code></td><td><strong>{courseName || "Chưa có tên học phần"}{hasRequiredMarker && <span className="db-curriculum-required-mark" title="Học phần bắt buộc"> *</span>}</strong></td><td>{Number(course.STC) || 0}</td><td>{course.BatBuoc || "—"}</td><td><span className={`db-curriculum-status ${result}`}>{label}</span></td></tr>; })}</tbody></table></div></section>)}
          <p className="db-curriculum-note">Trạng thái được đối chiếu theo mã học phần trong chương trình và bảng điểm API. Học phần chưa có điểm không được tính vào tín chỉ đã tích lũy.</p>
        </section>
      </>}
    </div>
  );
}

function NotificationsPage({
  notifications, loading, error, onOpen, onRetry, onMarkAllRead, markingAll,
}: {
  notifications: StudentNotification[];
  loading: boolean;
  error: string;
  onOpen: (notification: StudentNotification) => void;
  onRetry: () => void;
  onMarkAllRead: () => void;
  markingAll: boolean;
}) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [selectedNotification, setSelectedNotification] = useState<StudentNotification | null>(null);
  const visibleNotifications = filter === "unread"
    ? notifications.filter((notification) => !notification.isRead)
    : notifications;
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;
  const activeNotification = selectedNotification
    ? notifications.find((notification) => notification.id === selectedNotification.id && notification.source === selectedNotification.source) ?? selectedNotification
    : null;

  return <div className="db-page db-notifications-page"><section className="db-notifications-heading"><div><span className="db-overview-kicker">TRUNG TÂM CẬP NHẬT</span><h2>Thông báo</h2><p>Theo dõi điểm số, cảnh báo học vụ và các cập nhật liên quan.</p></div><button className="db-btn-outline" type="button" onClick={onRetry} disabled={loading}>↻ Tải lại</button></section>
    <section className="db-card db-notifications-card"><div className="db-notifications-toolbar"><div className="db-notifications-tabs" role="group" aria-label="Lọc thông báo"><button type="button" aria-pressed={filter === "all"} className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Tất cả <span>{notifications.length}</span></button><button type="button" aria-pressed={filter === "unread"} className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>Chưa đọc <span>{unreadCount}</span></button></div><button className="db-overview-link" type="button" onClick={onMarkAllRead} disabled={markingAll || unreadCount === 0}>{markingAll ? "Đang cập nhật…" : "Đánh dấu tất cả đã đọc"}</button></div>
      {error && <div className="db-notifications-error" role="alert">{error}</div>}
      {loading && notifications.length === 0 ? <div className="db-notifications-state" role="status"><span className="db-curriculum-spinner"/>Đang tải thông báo…</div> : visibleNotifications.length === 0 ? <div className="db-notifications-state"><span className="db-notifications-empty-icon">✓</span><strong>{filter === "unread" ? "Bạn đã xem hết thông báo mới" : "Chưa có thông báo"}</strong><p>{filter === "unread" ? "Các thông báo mới sẽ xuất hiện tại đây." : "Khi có cập nhật học tập, thông báo sẽ hiển thị tại đây."}</p></div> : <div className="db-notifications-list">{visibleNotifications.map((notification) => <button className={`db-notification-item ${notification.isRead ? "read" : "unread"}`} type="button" key={`${notification.source ?? "activity"}:${notification.id}`} onClick={() => { setSelectedNotification(notification); onOpen(notification); }}><span className={`db-notification-type ${notification.type.toLowerCase()}`} aria-hidden="true">{notification.type === "Diem" ? "✓" : notification.type === "CanhBao" ? "!" : notification.type === "LichHoc" ? "◷" : notification.type === "LichThi" ? "▣" : "•"}</span><span className="db-notification-copy"><strong>{notification.title || "Thông báo mới"}</strong><span>{notification.message}</span><small>{Number.isNaN(new Date(notification.createdAt).getTime()) ? "" : new Date(notification.createdAt).toLocaleString("vi-VN")}</small></span><span className={`db-notification-read-state ${notification.isRead ? "" : "new"}`}>{notification.isRead ? "Đã đọc" : "Chưa đọc"}</span></button>)}</div>}
    </section>
    {activeNotification && <div className="db-notification-detail-backdrop" onClick={() => setSelectedNotification(null)}><section className="db-notification-detail" role="dialog" aria-modal="true" aria-labelledby="db-notification-detail-title" onClick={(event) => event.stopPropagation()}><header><div><span className={`db-notification-type ${activeNotification.type.toLowerCase()}`} aria-hidden="true">{activeNotification.type === "CanhBao" ? "!" : activeNotification.type === "Diem" ? "✓" : "•"}</span><div><span className="db-notification-detail-kicker">CHI TIẾT THÔNG BÁO</span><h3 id="db-notification-detail-title">{activeNotification.title || "Thông báo mới"}</h3></div></div><button type="button" aria-label="Đóng chi tiết thông báo" onClick={() => setSelectedNotification(null)}>×</button></header><div className="db-notification-detail-meta"><span>{Number.isNaN(new Date(activeNotification.createdAt).getTime()) ? "" : new Date(activeNotification.createdAt).toLocaleString("vi-VN")}</span><span className={activeNotification.isRead ? "read" : "unread"}>{activeNotification.isRead ? "Đã đọc" : "Chưa đọc"}</span></div><p className="db-notification-detail-message">{activeNotification.message || "Thông báo không có nội dung chi tiết."}</p><footer><button type="button" className="db-btn-outline" onClick={() => setSelectedNotification(null)}>Đóng</button></footer></section></div>}
  </div>;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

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
  const [yearFilter, setYearFilter] = useState("all");
  const [courseSearch, setCourseSearch] = useState("");
  const [resultFilter, setResultFilter] = useState<"all" | "passed" | "failed" | "pending">("all");
  const semesters = data?.semesters ?? [];
  const academicYearOf = (semester: StudentGradeSemester) => semester.code.match(/^(\d{4}-\d{4})/)?.[1] ?? semester.code.split("-").slice(0, 2).join("-");
  const years = Array.from(new Set(semesters.map(academicYearOf))).filter(Boolean);
  const yearSemesters = yearFilter === "all" ? semesters : semesters.filter((semester) => academicYearOf(semester) === yearFilter);
  const selectedSemester =
    yearSemesters.find((semester) => semester.code === selectedCode) ??
    yearSemesters.find((semester) => semester.code === data?.currentSemesterCode) ??
    yearSemesters[yearSemesters.length - 1];
  const visibleCourses = selectedSemester?.courses.filter((course) => {
    const query = courseSearch.trim().toLocaleLowerCase("vi-VN");
    const matchesSearch = !query || `${course.code} ${course.name}`.toLocaleLowerCase("vi-VN").includes(query);
    const matchesResult = resultFilter === "all" || (resultFilter === "pending" ? !coursePassed(course) && !courseFailed(course) : resultFilter === "passed" ? coursePassed(course) : courseFailed(course));
    return matchesSearch && matchesResult;
  }) ?? [];
  const history = semesters.filter(
    (semester) => semester.code !== selectedSemester?.code && (yearFilter === "all" || academicYearOf(semester) === yearFilter),
  );

  const downloadSemester = (semester: StudentGradeSemester, courses = semester.courses) => {
    const rows = courses.map((course) => [
      course.code,
      course.name,
      String(course.credits),
      course.total == null ? "—" : String(course.total),
      course.gradePoint == null ? "—" : String(course.gradePoint),
      coursePassed(course) ? "Đạt" : courseFailed(course) ? "Chưa đạt" : "Chưa có điểm",
    ]);
    downloadCSV(
      `KetQua_${semester.name.replace(/[^\w-]+/g, "_")}.csv`,
      rows,
      ["Mã môn", "Tên môn", "Tín chỉ", "Tổng kết hệ 10", "Điểm hệ 4", "Kết quả"],
    );
  };

  const renderCourseRows = (courses: StudentGradeCourse[]) =>
    courses.map((course) => {
      const failed = courseFailed(course);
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
            {course.total == null ? (
              <span className="db-score na">Chưa có</span>
            ) : (
              <span className={`db-score ${scoreClass(course.total)}`}>
                {course.total.toFixed(1)}
              </span>
            )}
          </td>
          <td>{course.gradePoint == null ? <span className="db-score na">—</span> : <span className={`db-score ${course.gradePoint >= 2 ? "good" : "ok"}`}>{course.gradePoint.toFixed(1)}</span>}</td>
          <td><span className={`db-status-pill ${!coursePassed(course) && !failed ? "ongoing" : failed ? "danger" : "good"}`}>{!coursePassed(course) && !failed ? "Chưa có điểm" : failed ? "Chưa đạt" : "Đạt"}</span></td>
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
            Chưa có kết quả học tập để hiển thị.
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
  const failedCourses = selectedSemester.courses.filter(courseFailed);

  return (
    <div className="db-page">
      <div className="db-card">
        <div className="db-card-header">
          <h3 className="db-card-title">
            Kết quả học tập — {selectedSemester.name}
          </h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select aria-label="Lọc theo năm học" value={yearFilter} onChange={(event) => { setYearFilter(event.target.value); setSelectedCode(null); }} style={{ fontSize: "0.78rem", border: "1px solid #e2e8f0", borderRadius: 8, padding: "5px 10px", color: "#374151", background: "#fff" }}>
              <option value="all">Tất cả năm học</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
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
              {[...yearSemesters].reverse().map((semester) => (
                <option key={semester.code} value={semester.code}>
                  {semester.name}
                </option>
              ))}
            </select>
            <span className="db-badge">
              {isInProgress ? "Đang diễn ra" : "Kết quả học kỳ"}
            </span>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              aria-label="Tải lại kết quả học tập từ API"
              style={{ padding: "5px 10px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", cursor: loading ? "wait" : "pointer", fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}
            >
              {loading ? "Đang tải…" : "↻ Làm mới"}
            </button>
            <button
              onClick={() => downloadSemester(selectedSemester, visibleCourses)}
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
              ↓ Xuất kết quả đang lọc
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
            {selectedSemester.courses.length} học phần · đang hiển thị {visibleCourses.length}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: "0 16px 14px" }}>
          <input aria-label="Tìm môn học" value={courseSearch} onChange={(event) => setCourseSearch(event.target.value)} placeholder="Tìm theo mã hoặc tên môn" style={{ minHeight: 36, minWidth: 220, border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontFamily: "Inter, sans-serif", fontSize: "0.82rem" }} />
          <select aria-label="Lọc trạng thái kết quả" value={resultFilter} onChange={(event) => setResultFilter(event.target.value as typeof resultFilter)} style={{ minHeight: 36, border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", background: "#fff", fontFamily: "Inter, sans-serif", fontSize: "0.82rem" }}>
            <option value="all">Tất cả kết quả</option><option value="passed">Đã đạt</option><option value="failed">Chưa đạt</option><option value="pending">Chưa có điểm</option>
          </select>
        </div>
        <div className="db-table-wrap">
          <table className="db-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên môn học</th>
                <th>TC</th>
                <th>Tổng kết hệ 10</th>
                <th>Điểm hệ 4</th>
                <th>Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {visibleCourses.length ? (
                renderCourseRows(visibleCourses)
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      padding: 24,
                      textAlign: "center",
                      color: "#64748b",
                    }}
                    >
                    Không có môn học phù hợp với bộ lọc.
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
            {[...history].reverse().map((semester, historyIndex) => {
              const isOpen = expandedSemester === semester.code;
              const detailsId = `grade-history-details-${historyIndex}`;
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
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={detailsId}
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
                    <span className="db-grade-history-toggle" aria-hidden="true">
                      {isOpen ? "Thu gọn ▲" : "Xem chi tiết ▼"}
                    </span>
                  </button>
                  <div id={detailsId} className="db-grade-history-details" hidden={!isOpen}>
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
                            <th>Tổng kết hệ 10</th>
                            <th>Điểm hệ 4</th>
                            <th>Kết quả</th>
                          </tr>
                        </thead>
                        <tbody>{renderCourseRows(semester.courses)}</tbody>
                      </table>
                    </div>
                  </div>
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
  useEffect(() => {
    onCountChange(unread.length);
  }, [unread.length, onCountChange]);
  const displayed = filter === "unread" ? unread : warnings;
  const currentWarning = warnings
    .filter((warning) => warning.academicWarning && warning.activeWarning !== false)
    .sort((a, b) => new Date(b.sortAt ?? 0).getTime() - new Date(a.sortAt ?? 0).getTime())[0];

  useEffect(() => {
    let cancelled = false;
    const loadWarnings = async () => {
      setLoading(true);
      setError("");
      try {
        const baseUrl = `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(studentId)}`;
        const [reminderResponse, warningResponse, notificationResponse] = await Promise.all([
          fetch(`${baseUrl}/nhacnho`, { cache: "no-store" }),
          fetch(`${baseUrl}/canhbao-hocvu`, { cache: "no-store" }),
          fetch(`${baseUrl}/thongbao`, { cache: "no-store" }),
        ]);
        const [reminderData, warningResult, notificationResult] = await Promise.all([
          reminderResponse.json().catch(() => null),
          warningResponse.json().catch(() => null),
          notificationResponse.json().catch(() => null),
        ]);
        if (!reminderResponse.ok || !Array.isArray(reminderData)) {
          throw new Error(
            reminderData?.message ||
              `Không thể tải thông báo học vụ (HTTP ${reminderResponse.status}).`,
          );
        }
        if (!warningResponse.ok || warningResult?.success !== true || !Array.isArray(warningResult.warnings)) {
          throw new Error(warningResult?.message || `Không thể tải cảnh báo đã lưu (HTTP ${warningResponse.status}).`);
        }
        const directWarningNotices = notificationResponse.ok && notificationResult?.success === true && Array.isArray(notificationResult.notifications)
          ? (notificationResult.notifications as StudentNotification[]).filter((item) => item.type === "CanhBao" && item.source === "admin")
          : [];
        const warningItems: StudentWarningItem[] = warningResult.warnings.map(
          (item: { MaCanhBao: number; MucDo: number; NguyenNhan?: string | null; TrangThaiXuLy?: string; GhiChuXuLy?: string | null; NgayCanhBao?: string; NgayCapNhat?: string }, index: number) => {
            const level = Number(item.MucDo);
            const workflowLabel = item.TrangThaiXuLy === "improved" ? "Đã cải thiện" : item.TrangThaiXuLy === "supporting" ? "Đang được hỗ trợ" : item.TrangThaiXuLy === "contacted" ? "Admin đã liên hệ" : "Đang chờ xử lý";
            return {
              id: `academic-warning-${item.MaCanhBao ?? `${studentId}-${index}`}`,
              type: "danger",
              level,
              academicWarning: true,
              activeWarning: item.TrangThaiXuLy !== "improved",
              icon: "⚠️",
              title: `Cảnh báo học vụ mức ${level}`,
              desc: `Trạng thái: ${workflowLabel}. Vui lòng liên hệ cố vấn học tập nếu cần hỗ trợ.`,
              note: String(item.GhiChuXuLy || item.NguyenNhan || "").trim() || null,
              course: null,
              time: item.NgayCanhBao
                ? new Date(item.NgayCanhBao).toLocaleString("vi-VN")
                : "",
              sortAt: item.NgayCanhBao,
            };
          },
        );
        const reminderItems = (reminderData as ReminderNotification[])
          .filter((item) => !item.title.startsWith("Cảnh báo học vụ"))
          .map((item) => ({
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
          sortAt: item.happenedAt,
          isRead: item.isRead,
          }));
        const directWarningItems: StudentWarningItem[] = directWarningNotices.map((item) => {
          const levelMatch = `${item.title} ${item.message}`.match(/mức(?:\s*độ)?\s*([1-3])/i);
          const level = levelMatch ? Number(levelMatch[1]) : undefined;
          return {
            id: `admin-warning-${item.id}`,
            type: "danger",
            level,
            academicWarning: true,
            icon: "⚠️",
            title: item.title || (level ? `Thông báo cảnh báo học vụ mức ${level}` : "Thông báo cảnh báo học vụ"),
            desc: item.message,
            note: null,
            course: null,
            time: item.createdAt ? new Date(item.createdAt).toLocaleString("vi-VN") : "",
            sortAt: item.createdAt,
            isRead: item.isRead,
          };
        });
        const items = [...warningItems, ...directWarningItems, ...reminderItems].sort((a, b) =>
          new Date(b.sortAt ?? 0).getTime() - new Date(a.sortAt ?? 0).getTime(),
        );
        if (!cancelled) {
          // WarningsPage chỉ được mount khi sinh viên mở tab này, nên các mục
          // vừa tải đã được xem. Lưu trạng thái theo MSSV để badge không hiện lại
          // khi chuyển tab rồi quay lại.
          const seenKey = `student-academic-warnings-seen:${studentId}`;
          let seenIds: string[] = [];
          try {
            const saved = JSON.parse(localStorage.getItem(seenKey) || "[]");
            if (Array.isArray(saved)) seenIds = saved.map(String);
          } catch {
            seenIds = [];
          }
          const updatedSeenIds = [...new Set([...seenIds, ...items.map((item) => item.id)])];
          localStorage.setItem(seenKey, JSON.stringify(updatedSeenIds));
          const seen = new Set(updatedSeenIds);
          const viewedItems = items.map((item) => ({
            ...item,
            isRead: seen.has(item.id) || item.isRead === true,
          }));
          setRead(new Set(viewedItems.filter((item) => item.isRead).map((item) => item.id)));
          setMarkedUnread(new Set());
          setWarnings(viewedItems);
          onCountChange(viewedItems.filter((item) => !item.isRead).length);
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
        {!loading && !error && (
          <section className={`db-warning-level-card ${currentWarning ? `level-${currentWarning.level ?? "unrated"}` : "level-clear"}`} aria-live="polite">
            <span className="db-warning-level-icon" aria-hidden="true">{currentWarning ? "!" : "✓"}</span>
            <div className="db-warning-level-copy">
              <span className="db-warning-level-eyebrow">TÌNH TRẠNG HỌC VỤ</span>
              <strong>{currentWarning ? (currentWarning.level ? `Bạn đang được cảnh báo mức ${currentWarning.level}` : "Bạn có thông báo cảnh báo học vụ") : "Hiện chưa có cảnh báo học vụ theo mức độ"}</strong>
              <p>{currentWarning ? (currentWarning.note || currentWarning.desc) : "Thông báo mới từ nhà trường sẽ hiển thị tại danh sách bên dưới."}</p>
            </div>
            {currentWarning?.level && <span className="db-warning-level-badge">MỨC {currentWarning.level}</span>}
          </section>
        )}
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
                      {w.academicWarning && w.level
                        ? `Mức ${w.level}`
                        : w.type === "danger"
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

function AcademicAdvisorCard({
  studentId,
  account,
  data,
  loading,
  error,
  onRetry,
}: {
  studentId: string;
  account?: StudentAccount;
  data: StudentGradeData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const [goal, setGoal] = useState({ gpa: "" });
  const [savedGoalGpa, setSavedGoalGpa] = useState("");
  const [goalHistory, setGoalHistory] = useState<any[]>([]);
  const [goalUpdatedAt, setGoalUpdatedAt] = useState("");
  const [editingGoal, setEditingGoal] = useState(true);
  const [goalLoading, setGoalLoading] = useState(true);
  const [goalSaving, setGoalSaving] = useState(false);
  const [programCourses, setProgramCourses] = useState<any[]>([]);
  const [apiListedCredits, setApiListedCredits] = useState<number | null>(null);
  const [degreeCreditSource, setDegreeCreditSource] = useState("Tạm áp dụng chuẩn tốt nghiệp 130 TC của hệ thống.");
  const [plannedCourseScores, setPlannedCourseScores] = useState<Record<string, string>>({});
  const [courseSearch, setCourseSearch] = useState("");
  const [goalMessage, setGoalMessage] = useState("");
  const [programCredits, setProgramCredits] = useState<number | null>(130);
  const [programCreditsLoading, setProgramCreditsLoading] = useState(true);
  const semesters = data?.semesters ?? [];
  useEffect(() => {
    let cancelled = false;
    setGoalLoading(true);
    fetch(`http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(studentId)}/muc-tieu-hoc-tap`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.success) throw new Error(result?.message || "Không tải được mục tiêu.");
        if (!cancelled) {
          const value = String(result.goal?.gpa ?? "");
          setGoal({ gpa: value });
          setSavedGoalGpa(value);
          setGoalUpdatedAt(String(result.goal?.updatedAt ?? result.goal?.createdAt ?? ""));
          setGoalHistory(Array.isArray(result.history) ? result.history : result.goal ? [result.goal] : []);
          setEditingGoal(!value);
        }
      })
      .catch((loadError) => { if (!cancelled) setGoalMessage(loadError instanceof Error ? loadError.message : "Không tải được mục tiêu từ máy chủ."); })
      .finally(() => { if (!cancelled) setGoalLoading(false); });
    return () => { cancelled = true; };
  }, [studentId]);
  useEffect(() => {
    let cancelled = false;
    const loadProgramCredits = async () => {
      setProgramCreditsLoading(true);
      // Curriculum endpoint returns a course list, not the official graduation-credit
      // threshold. Keep the system's 130-credit reference unless the API supplies metadata.
      setProgramCredits(130);
      setDegreeCreditSource("Tạm áp dụng chuẩn tốt nghiệp 130 TC của hệ thống.");
      try {
        if (!account?.id) throw new Error("Chưa xác định được chương trình đào tạo.");
        const base = `http://${window.location.hostname}:5000/api/academia`;
        const classIds = curriculumClassCandidates(account);
        const rosterResults = await Promise.allSettled(classIds.map(async (classCode) => {
          const response = await fetch(`${base}/sinhvien-theo-lop`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Id: classCode }) });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.message || "Không tải được thông tin lớp từ API.");
          const rows = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          const student = rows.find((row: any) => String(row.StudentID ?? row.StudentId ?? row.MSSV ?? "").trim() === account.id.trim());
          return student ? { classCode, student } : null;
        }));
        const match = rosterResults.find((entry): entry is PromiseFulfilledResult<{ classCode: string; student: any } | null> => entry.status === "fulfilled" && entry.value !== null)?.value;
        if (!match) throw new Error("API chưa xác định được chương trình đào tạo của bạn.");
        const cohort = Number(/ITK(\d{2})/.exec(match.classCode)?.[1] ?? 0);
        const programId = String(match.student.StudyProgramID ?? match.student.StudyProgramId ?? (cohort ? `CQ${cohort - 24}CT` : "")).trim();
        if (!programId) throw new Error("API chưa trả mã chương trình đào tạo.");
        const response = await fetch(`${base}/hoc-phan-theo-chuong-trinh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p1: programId }) });
        const result = await response.json().catch(() => ({}));
        const list = result.body?.tbStudyPrograms;
        if (!response.ok || !Array.isArray(list)) throw new Error(result.message || "API chưa trả danh sách học phần chương trình.");
        const unique = new Map<string, any>();
        list.forEach((course: any) => {
          const code = String(course.CurriculumID ?? course.MaHP ?? course.StudyUnitID ?? "").trim().toLocaleUpperCase("vi-VN");
          if (code) unique.set(code, course);
        });
        const total = Array.from(unique.values()).reduce((sum, course) => sum + (Number(course.STC ?? course.Credits ?? course.SoTinChi) || 0), 0);
        if (!total) throw new Error("Chưa tính được tổng tín chỉ các học phần API trả về.");
        const metadataCredits = [result.body?.SoTinChiTotNghiep, result.body?.TongTinChiTotNghiep, result.body?.GraduationCredits, result.body?.TotalGraduationCredits]
          .map((value) => Number(value)).find((value) => Number.isFinite(value) && value > 0);
        if (!cancelled) {
          setProgramCourses(Array.from(unique.values()));
          setApiListedCredits(total);
          // The API response currently lists curriculum courses but does not expose the graduation threshold.
          // Use the 130 TC requirement already shown for this program elsewhere; never sum the API list as that threshold.
          setProgramCredits(metadataCredits ?? 130);
          setDegreeCreditSource(metadataCredits != null ? "Theo thông tin tổng tín chỉ tốt nghiệp API trả về." : "Áp dụng chuẩn 130 TC trên hệ thống; tổng 84 TC chỉ là danh sách học phần API liệt kê.");
        }
      } catch (loadError) {
        if (!cancelled) setGoalMessage(loadError instanceof Error ? loadError.message : "Không tải được tổng tín chỉ chương trình.");
      } finally { if (!cancelled) setProgramCreditsLoading(false); }
    };
    void loadProgramCredits();
    return () => { cancelled = true; };
  }, [account?.id, account?.classCode, account?.class]);
  const earnedCredits = (() => {
    const passedCourses = new Map<string, StudentGradeCourse>();
    for (const semester of semesters) {
      for (const course of semester.courses) {
        if (coursePassed(course) && course.code) {
          const previousPass = passedCourses.get(course.code);
          if (!previousPass || course.credits > previousPass.credits) passedCourses.set(course.code, course);
        }
      }
    }
    return Array.from(passedCourses.values()).reduce((sum, course) => sum + course.credits, 0);
  })();
  const targetGpa = Number(goal.gpa);
  const currentGpa = data?.cumulativeGpa ?? null;
  const remainingCredits = programCredits != null ? Math.max(0, programCredits - earnedCredits) : null;
  const requiredGpa = goal.gpa && programCredits != null && currentGpa != null && remainingCredits != null && remainingCredits > 0
    ? (targetGpa * programCredits - currentGpa * earnedCredits) / remainingCredits
    : null;
  const maxReachableGpa = programCredits != null && currentGpa != null && remainingCredits != null && programCredits > 0
    ? remainingCredits === 0 ? currentGpa : (currentGpa * earnedCredits + 4 * remainingCredits) / programCredits
    : null;
  const gpaSuggestion = maxReachableGpa != null
    ? [3.6, 3.2, 2.5, 2.2, 2.0].find((value) => value <= maxReachableGpa && value > (currentGpa ?? 0)) ?? Math.max(0, Math.floor(maxReachableGpa * 10) / 10)
    : null;
  const latestSemester = semesters.find((semester) => semester.code === data?.currentSemesterCode) ?? semesters[semesters.length - 1] ?? null;
  const noGrades = !data || data.cumulativeGpa == null;
  const atRiskCourses = latestSemester?.courses.filter(courseFailed) ?? [];
  const passedCourseCodes = new Set(semesters.flatMap((semester) => semester.courses.filter(coursePassed).map((course) => course.code.trim().toLocaleUpperCase("vi-VN"))));
  const planCandidates = programCourses.filter((course) => {
    const code = String(course.CurriculumID ?? course.MaHP ?? course.StudyUnitID ?? "").trim().toLocaleUpperCase("vi-VN");
    const name = plainApiText(course.CurriculumName ?? course.TenHP ?? course.CurriculumNamePrint);
    return code && !passedCourseCodes.has(code) && normalizeVietnamese(`${code} ${name}`).includes(normalizeVietnamese(courseSearch.trim()));
  }).slice(0, 18);
  const selectedPlan = programCourses.filter((course) => plannedCourseScores[String(course.CurriculumID ?? course.MaHP ?? course.StudyUnitID).trim()]);
  const plannedCredits = selectedPlan.reduce((sum, course) => sum + (Number(course.STC ?? course.Credits ?? course.SoTinChi) || 0), 0);
  const plannedWeightedPoints = selectedPlan.reduce((sum, course) => {
    const code = String(course.CurriculumID ?? course.MaHP ?? course.StudyUnitID).trim();
    return sum + Number(plannedCourseScores[code]) * (Number(course.STC ?? course.Credits ?? course.SoTinChi) || 0);
  }, 0);
  const projectedGpa = currentGpa != null && plannedCredits > 0 && earnedCredits + plannedCredits > 0
    ? (currentGpa * earnedCredits + plannedWeightedPoints) / (earnedCredits + plannedCredits)
    : null;
  const targetStatus = currentGpa != null && goal.gpa && currentGpa >= targetGpa
    ? "achieved"
    : maxReachableGpa != null && goal.gpa && targetGpa > maxReachableGpa
      ? "impossible"
      : requiredGpa != null && requiredGpa > 3.5
        ? "hard"
        : "reachable";
  const gpaTrendPoints = semesters.flatMap((semester, index) => semester.gpa == null ? [] : [{ semester, index }]);
  const trendChartWidth = Math.max(520, 56 + Math.max(0, gpaTrendPoints.length - 1) * 126);
  const trendCoordinates = gpaTrendPoints.map(({ semester }, index) => ({
    semester,
    x: gpaTrendPoints.length < 2 ? trendChartWidth / 2 : 28 + index * ((trendChartWidth - 56) / (gpaTrendPoints.length - 1)),
    y: 126 - (Math.max(0, Math.min(4, semester.gpa ?? 0)) / 4) * 100,
  }));
  const trendPath = trendCoordinates.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  const targetLineY = goal.gpa && targetGpa >= 0 && targetGpa <= 4 ? 126 - targetGpa / 4 * 100 : null;
  const formatGoalDate = (value: string | null | undefined) => {
    const date = value ? new Date(value) : null;
    return date && Number.isFinite(date.getTime()) ? date.toLocaleDateString("vi-VN") : "";
  };

  const saveGoal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goal.gpa || !Number.isFinite(targetGpa) || targetGpa < 0 || targetGpa > 4) {
      setGoalMessage("GPA mục tiêu phải từ 0 đến 4.");
      return;
    }
    setGoalSaving(true);
    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(studentId)}/muc-tieu-hoc-tap`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gpa: goal.gpa, credits: null }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) throw new Error(result?.message || "Không lưu được mục tiêu.");
      const persistedGoal = String(result.goal?.gpa ?? goal.gpa);
      setGoal({ gpa: persistedGoal });
      setSavedGoalGpa(persistedGoal);
      setGoalUpdatedAt(String(result.goal?.updatedAt ?? new Date().toISOString()));
      setGoalHistory(Array.isArray(result.history) ? result.history : [{ ...result.goal, gpa: persistedGoal }]);
      setEditingGoal(false);
      setGoalMessage("Đã lưu mục tiêu lên máy chủ.");
    } catch (saveError) {
      setGoalMessage(saveError instanceof Error ? saveError.message : "Không lưu được mục tiêu lên máy chủ.");
    } finally { setGoalSaving(false); }
  };

  return <div className="db-page db-advisor-page">
    <section className="db-advisor-heading"><div><span className="db-overview-kicker">LỘ TRÌNH CÁ NHÂN</span><h2>Mục tiêu học tập</h2><p>Đặt đích GPA, kiểm tra khả năng đạt, mô phỏng kỳ tới và theo dõi tiến độ.</p></div><span className="db-advisor-spark" aria-hidden="true">✦</span></section>
    {loading ? <div className="db-advisor-state">Đang tải kết quả học tập…</div> : error ? <div className="db-advisor-error" role="alert"><span>{error}</span><button className="db-btn-outline" type="button" onClick={onRetry}>Tải lại kết quả</button></div> : !data || semesters.length === 0 ? <div className="db-advisor-state">API chưa có kết quả học tập để phân tích.</div> : <>
      <section className="db-advisor-metrics">
        <article><span>GPA tích lũy hiện tại</span><strong>{currentGpa?.toFixed(2) ?? "—"}<small> / 4.00</small></strong><small>{latestSemester ? "Tính đến " + latestSemester.name : "Chưa có kỳ học"}</small></article>
        <article><span>Tiến độ tín chỉ tốt nghiệp</span><strong>{earnedCredits}<small> / {programCredits ?? "—"} TC</small></strong><small>{remainingCredits == null ? "Đang xác định chuẩn tốt nghiệp…" : "Còn " + remainingCredits + " TC · " + Math.min(100, Math.round(earnedCredits / (programCredits || 1) * 100)) + "%"}</small></article>
      </section>
      {earnedCredits >= (programCredits ?? Infinity) && currentGpa != null && currentGpa < 2 && <div className="db-advisor-compute-note is-risk"><b>Đủ tín chỉ, chưa đạt điều kiện GPA:</b> Bạn đã tích lũy {earnedCredits} TC nhưng GPA {currentGpa.toFixed(2)} còn dưới 2.00.</div>}
      <section className="db-advisor-step">
        <header><span className="db-advisor-step-number">01</span><div><h3>Mục tiêu của tôi</h3><p>Chọn mục tiêu theo xếp loại hoặc nhập một mức GPA khác.</p></div></header>
        {goalLoading ? <div className="db-advisor-state">Đang tải mục tiêu đã lưu…</div> : savedGoalGpa && !editingGoal ? <div className="db-advisor-saved-goal"><div><span>MỤC TIÊU ĐANG THEO DÕI</span><strong>GPA tích lũy ≥ {Number(savedGoalGpa).toFixed(1)}</strong><small>{goalUpdatedAt ? "Cập nhật " + formatGoalDate(goalUpdatedAt) : "Đã lưu vào tài khoản"}</small></div><button type="button" className="db-advisor-save secondary" onClick={() => { setGoal({ gpa: savedGoalGpa }); setEditingGoal(true); }}>Sửa mục tiêu</button></div> : <form className="db-advisor-goal-form" onSubmit={saveGoal}>
          <div className="db-advisor-presets" role="group" aria-label="Chọn mục tiêu GPA nhanh">
            {[{ value: "2.0", label: "Thoát ngưỡng cảnh báo", note: "GPA ≥ 2.0" }, { value: "2.5", label: "Đạt loại Khá", note: "GPA ≥ 2.5" }, { value: "3.2", label: "Đạt loại Giỏi", note: "GPA ≥ 3.2" }, { value: "3.6", label: "Đạt loại Xuất sắc", note: "GPA ≥ 3.6" }].map((preset) => <button type="button" key={preset.value} className={goal.gpa === preset.value ? "selected" : ""} onClick={() => { setGoal({ gpa: preset.value }); setGoalMessage(""); }}><strong>{preset.label}</strong><span>{preset.note}</span></button>)}
          </div>
          <div className="db-advisor-goal-entry"><label><span>Mục tiêu khác (thang 4.0)</span><input aria-label="GPA mục tiêu tùy chỉnh" type="number" min="0" max="4" step="0.1" placeholder="VD 3.0" value={goal.gpa} onChange={(event) => { setGoal({ gpa: event.target.value }); setGoalMessage(""); }} /></label><button className="db-advisor-save" type="submit" disabled={goalSaving || goalLoading}>{goalSaving ? "Đang lưu…" : "Lưu mục tiêu"}</button></div>
          <small className="db-advisor-feedback" role="status">{goalMessage || "Khá: 2.5–3.19 · Giỏi: 3.2–3.59 · Xuất sắc: từ 3.6."}</small>
        </form>}
      </section>
      <section className="db-advisor-step">
        <header><span className="db-advisor-step-number">02</span><div><h3>Có đạt được không?</h3><p>Ước tính dựa trên GPA hiện tại, tín chỉ đã tích lũy và chuẩn tốt nghiệp.</p></div></header>
        {goal.gpa ? <>
          <div className="db-advisor-feasibility-grid"><article><span>GPA cần trung bình ở {remainingCredits ?? "—"} TC còn lại</span><strong className={requiredGpa != null && requiredGpa > 4 ? "is-risk" : ""}>{requiredGpa == null ? (remainingCredits === 0 ? "Không còn TC" : "—") : requiredGpa.toFixed(2) + " / 4.00"}</strong></article><article><span>GPA tối đa nếu phần còn lại đạt 4.0</span><strong>{maxReachableGpa == null ? "—" : maxReachableGpa.toFixed(2) + " / 4.00"}</strong></article><article className={"db-advisor-verdict " + targetStatus}><span>Kết luận cho mục tiêu {targetGpa.toFixed(1)}</span><strong>{targetStatus === "achieved" ? "Đã đạt" : targetStatus === "impossible" ? "Không thể đạt" : targetStatus === "hard" ? "Khó, cần nỗ lực cao" : "Có thể đạt"}</strong></article></div>
          {programCreditsLoading ? <div className="db-advisor-compute-note">Đang xác định chuẩn tín chỉ tốt nghiệp…</div> : <div className={"db-advisor-compute-note " + (targetStatus === "impossible" ? "is-risk" : "")}>
            {targetStatus === "achieved" ? "Bạn đã đạt GPA mục tiêu " + targetGpa.toFixed(1) + "." : remainingCredits === 0 ? "Đã đủ " + programCredits + " tín chỉ tốt nghiệp, nhưng GPA hiện tại " + (currentGpa?.toFixed(2) ?? "—") + " chưa đạt mục tiêu " + targetGpa.toFixed(1) + "; không còn tín chỉ để kéo GPA lên." : targetStatus === "impossible" ? <>Để đạt {targetGpa.toFixed(1)}, bạn cần GPA {requiredGpa?.toFixed(2)}/4 ở phần còn lại, vượt mức tối đa 4.0. {gpaSuggestion != null && <>Mục tiêu gần nhất có thể cân nhắc: <button type="button" className="db-advisor-inline-action" onClick={() => { setGoal({ gpa: gpaSuggestion.toFixed(1) }); setEditingGoal(true); }}>{gpaSuggestion.toFixed(1)}</button>.</>}</> : targetStatus === "hard" ? "Mục tiêu khả thi nhưng cần trung bình " + requiredGpa?.toFixed(2) + "/4 ở các tín chỉ còn lại." : "Cần trung bình khoảng " + requiredGpa?.toFixed(2) + "/4 ở các tín chỉ còn lại để đạt mục tiêu."}
          </div>}
          <div className="db-advisor-credit-progress"><div className="db-advisor-credit-copy"><span><b>{earnedCredits}/{programCredits ?? "—"} TC</b> · còn {remainingCredits ?? "—"} TC</span><span>{programCredits ? Math.min(100, Math.round(earnedCredits / programCredits * 100)) + "%" : "—"}</span></div><div className="db-advisor-credit-track"><i style={{ width: (programCredits ? Math.min(100, earnedCredits / programCredits * 100) : 0) + "%" }} /></div><small>{degreeCreditSource}{apiListedCredits != null ? " API đang liệt kê " + apiListedCredits + " TC học phần." : ""}</small></div>
        </> : <div className="db-advisor-state">Chọn hoặc lưu mục tiêu GPA để xem mức cần đạt và khả năng hoàn thành.</div>}
      </section>
      <section className="db-advisor-step">
        <header><span className="db-advisor-step-number">03</span><div><h3>Kế hoạch kỳ tới</h3><p>Chọn học phần dự định học và thử mức điểm để xem GPA tích lũy ước tính.</p></div></header>
        <div className="db-advisor-plan-toolbar"><input aria-label="Tìm học phần mô phỏng" value={courseSearch} onChange={(event) => setCourseSearch(event.target.value)} placeholder="Tìm mã hoặc tên học phần…"/><span>{selectedPlan.length} học phần đã chọn · {plannedCredits} TC</span></div>
        {programCourses.length ? <div className="db-advisor-plan-list">{planCandidates.map((course) => {
          const code = String(course.CurriculumID ?? course.MaHP ?? course.StudyUnitID ?? "").trim();
          const name = plainApiText(course.CurriculumName ?? course.TenHP ?? course.CurriculumNamePrint) || "Học phần";
          const credits = Number(course.STC ?? course.Credits ?? course.SoTinChi) || 0;
          return <label className="db-advisor-plan-row" key={code}><span><input type="checkbox" checked={Boolean(plannedCourseScores[code])} onChange={(event) => setPlannedCourseScores((current) => { const next = { ...current }; if (event.target.checked) next[code] = "3"; else delete next[code]; return next; })}/><span><b>{code}</b><small>{name} · {credits} TC</small></span></span><select aria-label={"Điểm dự kiến môn " + code} value={plannedCourseScores[code] ?? ""} disabled={!plannedCourseScores[code]} onChange={(event) => setPlannedCourseScores((current) => ({ ...current, [code]: event.target.value }))}><option value="">Chọn điểm</option><option value="4">A · 4.0</option><option value="3.5">B+ · 3.5</option><option value="3">B · 3.0</option><option value="2.5">C+ · 2.5</option><option value="2">C · 2.0</option><option value="1">D · 1.0</option><option value="0">F · 0.0</option></select></label>;
        })}{planCandidates.length === 0 && <div className="db-advisor-state">Không còn học phần phù hợp để mô phỏng.</div>}</div> : <div className="db-advisor-state">{programCreditsLoading ? "Đang tải học phần từ chương trình đào tạo…" : "Không tải được danh sách học phần từ API."}</div>}
        <div className="db-advisor-projection"><span>GPA tích lũy dự kiến sau các môn đã chọn</span><strong>{projectedGpa == null ? "Chọn môn và mức điểm" : projectedGpa.toFixed(2) + " / 4.00"}</strong><small>Phép tính mô phỏng tại trình duyệt; không cập nhật điểm chính thức.</small></div>
      </section>
      <section className="db-advisor-step">
        <header><span className="db-advisor-step-number">04</span><div><h3>Theo dõi tiến độ</h3><p>So sánh GPA từng kỳ với mục tiêu và xem lại các lần đã đặt.</p></div></header>
        <div className="db-advisor-tracking-grid"><div className="db-advisor-chart-card"><div className="db-advisor-chart-legend"><span><i/>GPA học kỳ</span>{goal.gpa && <span className="target"><i/>Mục tiêu {targetGpa.toFixed(1)}</span>}</div>{trendCoordinates.length ? <svg className="db-advisor-chart" width={trendChartWidth} viewBox={`0 0 ${trendChartWidth} 170`} role="img" aria-label="Biểu đồ GPA theo học kỳ và đường mục tiêu"><line x1="24" y1="126" x2={trendChartWidth - 24} y2="126"/><line x1="24" y1="76" x2={trendChartWidth - 24} y2="76"/><line x1="24" y1="26" x2={trendChartWidth - 24} y2="26"/>{targetLineY != null && <line className="target-line" x1="24" y1={targetLineY} x2={trendChartWidth - 24} y2={targetLineY}/>}<polyline className="gpa-line" points={trendCoordinates.map((point) => point.x + "," + point.y).join(" ")}/>{trendCoordinates.map((point) => <g key={point.semester.code}><circle className="gpa-point" cx={point.x} cy={point.y} r="4"/><text x={point.x} y="151" textAnchor="middle">{point.semester.name}</text></g>)}</svg> : <div className="db-advisor-state">Chưa có GPA theo học kỳ để vẽ biểu đồ.</div>}</div>
          {goal.gpa && <div className="db-advisor-milestone"><span>MỐC THAM KHẢO CHO MỖI KỲ</span><strong>{requiredGpa != null && remainingCredits ? requiredGpa > 4 ? "Không khả thi (> 4.0)" : "GPA kỳ ≈ " + requiredGpa.toFixed(2) : "Chưa tính được"}</strong><small>{requiredGpa != null && requiredGpa > 4 ? "Mức trung bình cần đạt vượt thang GPA 4.0." : "Ước tính nếu học 12–15 TC/kỳ và duy trì đều mức điểm cần đạt."}</small></div>}</div>
        <div className="db-advisor-history"><strong>Lịch sử mục tiêu</strong>{goalHistory.length ? goalHistory.slice(0, 5).map((item, index) => {
          const value = Number(item.gpa);
          const isCurrent = index === 0;
          const achieved = currentGpa != null && Number.isFinite(value) && currentGpa >= value;
          return <div key={item.id ?? String(item.gpa) + "-" + String(item.updatedAt) + "-" + index}><span><b>GPA ≥ {Number.isFinite(value) ? value.toFixed(1) : "—"}</b><small>{formatGoalDate(item.createdAt || item.updatedAt)}</small></span><em className={achieved ? "achieved" : isCurrent ? "tracking" : "changed"}>{achieved ? "Đã đạt theo GPA hiện tại" : isCurrent ? "Đang theo dõi" : "Đã đổi mục tiêu"}</em></div>;
        }) : <small>Chưa có mục tiêu nào được lưu.</small>}</div>
      </section>
      {atRiskCourses.length > 0 && <div className="db-advisor-compute-note is-risk"><b>Cảnh báo sớm:</b> {atRiskCourses.length} môn ở {latestSemester?.name} có điểm tổng kết dưới 4.0. Hãy cân nhắc ưu tiên các học phần này trong kế hoạch.</div>}
    </>}
  </div>;
}

function ProfilePage({ STUDENT }: { STUDENT: StudentInfo }) {
  const [modal, setModal] = useState<"none" | "pw" | "info" | "download">("none");
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [editInfo, setEditInfo] = useState({
    name: "",
    email: "",
    dob: "",
    gender: "",
    currentPassword: "",
  });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [toast, setToast] = useState("");
  const preferenceKey = `student-profile-preferences-v1:${STUDENT.id}`;
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey) || "{}");
      return { emailNotifications: saved.emailNotifications === true, language: saved.language === "en" ? "en" as const : "vi" as const };
    } catch {
      return { emailNotifications: false, language: "vi" as const };
    }
  });

  useEffect(() => {
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch { /* Preferences stay usable if browser storage is disabled. */ }
  }, [preferenceKey, preferences]);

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
        let loadedProfile = result.profile;
        try {
          const contextResponse = await fetch(
            `http://${window.location.hostname}:5000/api/academia/student-context/${encodeURIComponent(STUDENT.id)}`,
            { cache: "no-store", signal: controller.signal },
          );
          if (contextResponse.ok) {
            const context = await contextResponse.json() as {
              classCode?: string;
              classId?: string;
              student?: { ClassName?: string; TenLop?: string };
            };
            const classCode = String(context.classCode ?? context.classId ?? "").trim();
            const className = String(context.student?.ClassName ?? context.student?.TenLop ?? "").trim();
            if (classCode || className) {
              loadedProfile = { ...loadedProfile, classCode, className: className || classCode };
            }
          }
        } catch (classError) {
          if (controller.signal.aborted) throw classError;
          // Keep the profile available even if the training API is temporarily offline.
        }
        if (!controller.signal.aborted) setProfile(loadedProfile);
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

  const downloadStudentDocument = (format: "doc" | "xls" | "pdf") => {
    const escapeHtml = (value: string) => value.replace(/[&<>\"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char] || char);
    const english = preferences.language === "en";
    const rows: [string, string][] = english ? [
      ["Full name", profile.name], ["Student ID", STUDENT.id],
      ["Email", profile.email || "Not provided"], ["Date of birth", formatVietnameseDate(profile.dateOfBirth) || "Not provided"],
      ["Gender", profile.gender || "Not provided"], ["Status", profile.status || "Not provided"],
    ] : [
      ["Họ và tên", profile.name], ["Mã số sinh viên", STUDENT.id],
      ["Email", profile.email || "Chưa cập nhật"], ["Ngày sinh", formatVietnameseDate(profile.dateOfBirth) || "Chưa cập nhật"],
      ["Giới tính", profile.gender || "Chưa cập nhật"], ["Trạng thái", profile.status || "Chưa cập nhật"],
    ];
    const title = english ? "STUDENT PROFILE" : "HỒ SƠ SINH VIÊN";
    const html = `<!doctype html><html lang="${english ? "en" : "vi"}"><head><meta charset="utf-8"><title>${title}</title><style>
      @page{size:A4;margin:22mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;font-size:14px;line-height:1.6}header{text-align:center;margin:0 0 34px}header p{margin:0;color:#596579;font-size:12px;letter-spacing:.08em}h1{font-size:22px;margin:10px 0 0;letter-spacing:.04em}.statement{margin:0 0 22px}table{width:100%;border-collapse:collapse}td{padding:11px 12px;border:1px solid #d9dfeb}td:first-child{width:34%;font-weight:700;background:#f4f6fb}.foot{margin-top:42px;text-align:right;color:#596579}.seal{height:70px} @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
      </style></head><body><header><p>${english ? "ACADEMIC PROGRESS TRACKING SYSTEM" : "HỆ THỐNG THEO DÕI TIẾN ĐỘ HỌC TẬP"}</p><h1>${title}</h1></header><table>${rows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join("")}</table><p class="foot">${english ? "Generated:" : "Ngày xuất:"} ${new Date().toLocaleDateString(english ? "en-US" : "vi-VN")}</p></body></html>`;
    setModal("none");
    if (format === "pdf") {
      const popup = window.open("", "_blank", "width=900,height=720");
      if (!popup) {
        showToast("Trình duyệt đang chặn cửa sổ in. Hãy cho phép pop-up rồi thử lại.");
        return;
      }
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      window.setTimeout(() => popup.print(), 300);
      return;
    }
    const mime = format === "doc" ? "application/msword;charset=utf-8" : "application/vnd.ms-excel;charset=utf-8";
    const blob = new Blob(["\ufeff", html], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Ho_so_sinh_vien.${format}`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveInfo = async () => {
    if (!profile || savingInfo) return;
    if (!editInfo.currentPassword) {
      setPwErr("Nhập mật khẩu hiện tại để xác nhận thay đổi.");
      return;
    }
    setSavingInfo(true);
    setPwErr("");
    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(STUDENT.id)}/ho-so`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            // Keep the existing profile values in the request for compatibility
            // with a backend process that has not been restarted yet.
            HoTen: profile.name,
            Email: profile.email,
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
      setProfile((current) => current ? {
        ...current,
        dateOfBirth: editInfo.dob,
        gender: editInfo.gender,
      } : current);
      setModal("none");
      showToast(result.message || "Cập nhật hồ sơ thành công.");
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
    if (!pw.current) {
      setPwErr("Nhập mật khẩu hiện tại.");
      return;
    }
    if (pw.next.length < 6) {
      setPwErr("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (pw.next.length > 255) {
      setPwErr("Mật khẩu mới không được vượt quá 255 ký tự.");
      return;
    }
    if (pw.next === pw.current) {
      setPwErr("Mật khẩu mới phải khác mật khẩu hiện tại.");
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

  const fields: [string, string][] = [
    ["Họ và tên", profile.name],
    ["MSSV", STUDENT.id],
    ["Lớp", profile.className || profile.classCode],
    ["Ngày sinh", formatVietnameseDate(profile.dateOfBirth)],
    ["Giới tính", profile.gender],
    ["Email", profile.email],
    ["Trạng thái", profile.status],
  ];
  const academicStanding = profile.academic.gpa >= 3.6
    ? "Xuất sắc"
    : profile.academic.gpa >= 3.2
      ? "Giỏi"
      : profile.academic.gpa >= 2.5
        ? "Khá"
        : profile.academic.gpa > 0 ? "Trung bình" : "Chưa có điểm";

  return (
    <div className="db-page">
      <div className="db-two-col">
        <div className="db-card">
          <div className="db-card-header"><h3 className="db-card-title">Thông tin cá nhân</h3></div>
          <div className="db-profile-avatar-wrap">
            <div className="db-profile-avatar">{makeAvatar(profile.name)}</div>
            <div><p className="db-profile-name">{profile.name}</p><p className="db-profile-id">MSSV: {STUDENT.id}</p></div>
          </div>
          <div className="db-profile-fields">
            {fields.map(([label, value]) => <div key={label} className="db-profile-row"><span className="db-profile-label">{label}</span><span className="db-profile-value">{value || "—"}</span></div>)}
          </div>
          <button className="db-btn-outline db-profile-download-button" type="button" onClick={() => setModal("download")}>⇩ Tải thông tin cá nhân</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="db-card">
            <div className="db-card-header"><h3 className="db-card-title">Thành tích học tập</h3></div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                { label: "GPA hiện tại", value: `${profile.academic.gpa.toFixed(2)} / 4.0`, color: "#3b4fd8" },
                { label: "Tín chỉ tích lũy", value: `${profile.academic.earnedCredits} TC`, color: "#06b6d4" },
                { label: "Xếp loại học lực", value: academicStanding, color: "#10b981" },
                { label: "Điểm danh", value: profile.academic.attendance == null ? "Chưa có dữ liệu" : `${profile.academic.attendance.toFixed(1)}%`, color: "#8b5cf6" },
              ].map((item) => <div key={item.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ fontSize: "0.85rem", color: "#64748b" }}>{item.label}</span><span style={{ fontSize: "0.9rem", fontWeight: 700, color: item.color }}>{item.value}</span></div>)}
            </div>
          </div>

          <div className="db-card">
            <div className="db-card-header"><h3 className="db-card-title">Bảo mật tài khoản</h3></div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button className="db-btn-outline" type="button" onClick={() => { setPw({ current: "", next: "", confirm: "" }); setPwErr(""); setModal("pw"); }}>🔒 Đổi mật khẩu</button>
              <button className="db-btn-outline" type="button" onClick={() => { setEditInfo({ name: profile.name, email: profile.email, dob: dateValueForInput(profile.dateOfBirth), gender: profile.gender || "", currentPassword: "" }); setPwErr(""); setModal("info"); }}>✏️ Cập nhật thông tin</button>
            </div>
            <div className="db-profile-settings">
              <button className="db-btn-outline db-profile-settings-toggle" type="button" aria-expanded={settingsExpanded} onClick={() => setSettingsExpanded((expanded) => !expanded)}>
                <span>⚙️ Cài đặt cá nhân</span><span className={`db-profile-settings-chevron${settingsExpanded ? " is-open" : ""}`}>⌄</span>
              </button>
              {settingsExpanded && <div className="db-profile-settings-panel">
                <div className="db-profile-setting-row">
                  <span><strong>Thông báo qua email</strong><small>Lưu lựa chọn nhận cập nhật qua email</small></span>
                  <button className={`db-profile-switch${preferences.emailNotifications ? " is-on" : ""}`} type="button" role="switch" aria-checked={preferences.emailNotifications} aria-label="Nhận thông báo qua email" onClick={() => setPreferences((current) => ({ ...current, emailNotifications: !current.emailNotifications }))}><span /></button>
                </div>
                <label className="db-profile-setting-row">
                  <span><strong>Ngôn ngữ ưu tiên</strong><small>Ngôn ngữ lưu cho hồ sơ và tài liệu xuất</small></span>
                  <select value={preferences.language} onChange={(event) => setPreferences((current) => ({ ...current, language: event.target.value === "en" ? "en" : "vi" }))}>
                    <option value="vi">Tiếng Việt</option><option value="en">English</option>
                  </select>
                </label>
                <p className="db-profile-setting-note">Tùy chọn được lưu trên trình duyệt này. Gửi email chưa được tích hợp.</p>
              </div>}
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
                      autoComplete={k === "current" ? "current-password" : "new-password"}
                      required
                      maxLength={255}
                      minLength={k === "next" ? 6 : undefined}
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
                  <p role="alert"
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
                    Họ và tên <span className="db-readonly-hint">Chỉ xem</span>
                  </label>
                  <input
                    type="text"
                    value={editInfo.name}
                    readOnly
                    className="ad-form-input"
                  />
                </div>
                <div className="ad-form-field">
                  <label>
                    Email <span className="db-readonly-hint">Chỉ xem</span>
                  </label>
                  <input
                    type="email"
                    value={editInfo.email}
                    readOnly
                    className="ad-form-input"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Mã số sinh viên <span className="db-readonly-hint">Chỉ xem</span></label>
                  <input type="text" value={STUDENT.id} readOnly className="ad-form-input" />
                </div>
                <div className="ad-form-field">
                  <label>Ngày sinh</label>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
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
                    value={editInfo.gender}
                    onChange={(e) => {
                      setPwErr("");
                      setEditInfo((p) => ({ ...p, gender: e.target.value }));
                    }}
                    className="ad-form-input"
                  >
                    <option value="">Chưa cập nhật</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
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
                Chỉ ngày sinh và giới tính được cập nhật. Nhập mật khẩu hiện tại để xác nhận thay đổi.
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

      {modal === "download" && (
        <div className="ad-modal-bg" onClick={() => setModal("none")}>
          <div className="ad-modal ad-modal-sm db-profile-export-modal" onClick={(event) => event.stopPropagation()}>
            <div className="ad-modal-header">
              <div><h3 style={{ margin: 0 }}>Tải thông tin cá nhân</h3><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem" }}>Chọn định dạng tệp</p></div>
              <button className="ad-modal-close" type="button" onClick={() => setModal("none")} aria-label="Đóng">✕</button>
            </div>
            <div className="ad-modal-body">
              <div className="db-profile-export-options">
                <button type="button" className="db-profile-export-option" onClick={() => downloadStudentDocument("doc")}><span className="db-profile-export-icon word">W</span><span><strong>Microsoft Word</strong><small>Tài liệu (.doc)</small></span></button>
                <button type="button" className="db-profile-export-option" onClick={() => downloadStudentDocument("xls")}><span className="db-profile-export-icon excel">X</span><span><strong>Microsoft Excel</strong><small>Bảng tính (.xls)</small></span></button>
                <button type="button" className="db-profile-export-option" onClick={() => downloadStudentDocument("pdf")}><span className="db-profile-export-icon pdf">PDF</span><span><strong>PDF</strong><small>In hoặc lưu thành PDF</small></span></button>
              </div>
            </div>
            <div className="ad-modal-footer db-profile-export-footer"><button className="ad-btn-outline" type="button" onClick={() => setModal("none")}>Hủy</button></div>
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
  const [markingNotificationsRead, setMarkingNotificationsRead] = useState(false);
  const [studentName, setStudentName] = useState(account?.name ?? "Sinh viên");

  useEffect(() => setStudentName(account?.name ?? "Sinh viên"), [account?.id, account?.name]);
  const STUDENT = { ...buildStudent(account), name: studentName };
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
        const merged = result.notifications
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 50);
        setNotifications(merged);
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

  const markAllNotificationsRead = async () => {
    if (!account?.id || unreadNotificationCount === 0 || markingNotificationsRead) return;
    setMarkingNotificationsRead(true);
    setNotificationsError("");
    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(account.id)}/thongbao/doc-tat-ca`,
        { method: "PATCH" },
      );
      const result = (await response.json()) as { success?: boolean; message?: string };
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Không thể đánh dấu thông báo đã đọc.");
      }
      let localWarningRead: Record<string, boolean> = {};
      try { localWarningRead = JSON.parse(localStorage.getItem("student-warning-notification-read-v1") || "{}"); } catch { /* Rebuild read status if local cache is invalid. */ }
      setNotifications((current) => {
        const updated = current.map((item) => ({ ...item, isRead: true }));
        for (const item of updated) if (item.source === "local-warning") localWarningRead[String(item.id)] = true;
        localStorage.setItem("student-warning-notification-read-v1", JSON.stringify(localWarningRead));
        return updated;
      });
    } catch (error) {
      setNotificationsError(error instanceof Error ? error.message : "Không thể cập nhật thông báo.");
    } finally {
      setMarkingNotificationsRead(false);
    }
  };

  const openNotification = async (notification: StudentNotification, navigateToTarget = true) => {
    const target = NAV_ITEMS.find((item) => item.id === notification.target);
    if (navigateToTarget) {
      setNav(target?.id ?? "study");
      setShowNotif(false);
    }
    if (notification.isRead) return;

    if (notification.source === "local-warning") {
      let localWarningRead: Record<string, boolean> = {};
      try { localWarningRead = JSON.parse(localStorage.getItem("student-warning-notification-read-v1") || "{}"); } catch { /* Rebuild read status if local cache is invalid. */ }
      localWarningRead[String(notification.id)] = true;
      localStorage.setItem("student-warning-notification-read-v1", JSON.stringify(localWarningRead));
      setNotifications((current) => current.map((item) => item.id === notification.id && item.source === notification.source ? { ...item, isRead: true } : item));
      return;
    }

    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/sinhvien/${encodeURIComponent(STUDENT.id)}/thongbao/${notification.id}/doc`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: notification.source ?? "activity" }) },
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
          item.id === notification.id && item.source === notification.source ? { ...item, isRead: true } : item,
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
          { cache: "no-store", signal: controller.signal },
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
          const apiMessage = String(result.message ?? "").trim();
          if (/^Không thể tải kết quả học tập của sinh viên\.?$/i.test(apiMessage)) {
            throw new Error("Backend cổng 5000 đang chạy phiên bản cũ. Hãy khởi động lại server/server.cjs để tải bảng điểm từ API đào tạo.");
          }
          throw new Error(apiMessage || `Không thể tải kết quả học tập (HTTP ${response.status}).`);
        }
        setGradeData({
          studentId: result.studentId ?? account.id,
          currentSemesterCode: result.currentSemesterCode ?? null,
          cumulativeGpa: result.cumulativeGpa ?? null,
          semesters: result.semesters.map((semester) => ({
            ...semester,
            courses: (semester.courses ?? []).map((course) => ({
              ...course,
              name: plainApiText(course.name),
            })),
          })),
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
    progress: "Tiến độ chương trình",
    notifications: "Thông báo",
    grades: "Kết quả học tập",
    warnings: "Cảnh báo học vụ",
    advisor: "Mục tiêu học tập",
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
              type="button"
              aria-label={`Thông báo, ${unreadNotificationCount} chưa đọc`}
              aria-expanded={showNotif}
              aria-controls="student-notification-menu"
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
                  id="student-notification-menu"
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
                          key={`${notification.source ?? "activity"}:${notification.id}`}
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
                  <button className="db-notification-view-all" type="button" onClick={() => { setShowNotif(false); setNav("notifications"); }}>Mở trung tâm thông báo <span aria-hidden="true">→</span></button>
                </div>
              </>
            )}
            <div className="db-topbar-avatar">{STUDENT.avatar}</div>
          </div>
        </header>

        {/* Page content */}
        <main className="db-content">
          {nav === "study" && (
            <StudyPage STUDENT={STUDENT} data={gradeData} loading={gradeLoading} error={gradeError} notifications={notifications} onOpenNotifications={() => setNav("notifications")} onOpenGrades={() => setNav("grades")} />
          )}
          {nav === "progress" && <CurriculumProgressPage account={account} />}
          {nav === "notifications" && (
            <NotificationsPage
              notifications={notifications}
              loading={notificationsLoading}
              error={notificationsError}
              onOpen={(notification) => void openNotification(notification, false)}
              onRetry={() => setNotificationsReload((value) => value + 1)}
              onMarkAllRead={() => void markAllNotificationsRead()}
              markingAll={markingNotificationsRead}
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
          {nav === "advisor" && <AcademicAdvisorCard studentId={STUDENT.id} account={account} data={gradeData} loading={gradeLoading} error={gradeError} onRetry={() => setGradeReload((value) => value + 1)} />}
          {nav === "profile" && <ProfilePage STUDENT={STUDENT} />}
        </main>
      </div>
    </div>
  );
}
