import {
  Fragment,
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  useId,
} from "react";
import type { FormEvent } from "react";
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
  ReferenceLine,
  LabelList,
} from "recharts";
import "./admin-dashboard.css";
import "./dashboard-theme.css";
import { DashboardThemeToggle, useDashboardTheme } from "./dashboardTheme";
import { calculateStudentGpa } from "./store";
import type {
  StudentAccount,
  TeacherAccount,
  Course,
  ScheduleEntry,
  Classroom,
  ExamEntry,
  AdminAccount,
  Faculty,
  FacultyRole,
  Major,
  ClassGroup,
  CourseSection,
  StudentGrade,
} from "./store";

const adminAuthHeaders = () => ({
  Authorization: "Bearer " + (localStorage.getItem("et_admin_session") || ""),
});

const dateOfBirthForInput = (value?: string) => {
  if (!value) return "";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoMatch) return value;
  const vietnameseMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  return vietnameseMatch
    ? `${vietnameseMatch[3]}-${vietnameseMatch[2]}-${vietnameseMatch[1]}`
    : "";
};

const dateOfBirthForDisplay = (value?: string) => {
  if (!value) return "";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  const vietnameseMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  return vietnameseMatch ? value : "";
};

type NavItem =
  | "overview"
  | "students"
  | "warnings"
  | "announcements"
  | "courses"
  | "schedule"
  | "stats"
  | "admins"
  | "profile"
  | "academia"
  | "grades";

type Props = {
  students: StudentAccount[];
  teachers: TeacherAccount[];
  courses: Course[];
  schedule: ScheduleEntry[];
  classrooms: Classroom[];
  onReloadClassrooms: () => Promise<{
    success: boolean;
    classrooms?: Classroom[];
    message?: string;
  }>;
  exams: ExamEntry[];
  admins: AdminAccount[];
  faculties: Faculty[];
  majors: Major[];
  classGroups: ClassGroup[];
  courseSections: CourseSection[];
  onReloadCourseSections: () => Promise<{
    success: boolean;
    sections?: CourseSection[];
    message?: string;
  }>;
  grades: StudentGrade[];
  gradeLoadError: string;
  gradeLoading: boolean;
  onReloadGrades: () => Promise<void>;
  statsRefreshKey: number;
  onAddStudent: (s: StudentAccount) => void;
  onUpdateStudent: (s: StudentAccount) => Promise<boolean> | void;
  onDeleteStudent: (id: string) => void;
  onAddCourse: (
    c: Course,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateCourse: (
    c: Course,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onDeleteCourse: (
    code: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onAddSchedule: (
    e: ScheduleEntry,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteSchedule: (
    id: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onAddClassroom: (
    classroom: Classroom,
  ) => Promise<{ success: boolean; message?: string }>;
  onUpdateClassroom: (
    classroom: Classroom,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteClassroom: (
    code: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onAddExam: (e: ExamEntry) => Promise<{ success: boolean; message?: string }>;
  onUpdateExam: (
    e: ExamEntry,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteExam: (id: string) => Promise<{ success: boolean; message?: string }>;
  onAddAdmin: (
    a: AdminAccount,
  ) => Promise<{ success: boolean; message?: string }>;
  onUpdateAdmin: (
    a: AdminAccount,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteAdmin: (
    id: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onChangeAdminPassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ success: boolean; message?: string }>;
  onAddFaculty: (f: Faculty) => void;
  onUpdateFaculty: (f: Faculty) => void;
  onDeleteFaculty: (id: string) => void;
  onAddMajor: (
    m: Major,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateMajor: (
    m: Major,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onDeleteMajor: (
    id: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onAddClassGroup: (
    c: ClassGroup,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onDeleteClassGroup: (
    id: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateClassGroup: (
    c: ClassGroup,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onAddCourseSection: (
    s: CourseSection,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateCourseSection: (
    s: CourseSection,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onCloseCourseSections: (
    scope: "all" | "faculty" | "section",
    faculty?: string,
    sectionId?: string,
  ) => Promise<{ success: boolean; message?: string; updatedCount?: number }>;
  onDeleteCourseSection: (
    id: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onAddGrade: (g: StudentGrade) => void;
  onUpdateGrade: (
    g: StudentGrade,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteGrade: (id: string) => void;
  pendingWarningChanges: Record<string, "active" | "warning">;
  onPendingWarningChange: (
    studentId: string,
    status: "active" | "warning",
  ) => void;
  currentAdminId: string;
  onLogout: () => void | Promise<void>;
  onViewStudentDashboard: () => void;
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
    id: "warnings",
    label: "Cảnh báo học vụ",
    icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  },
  {
    id: "announcements",
    label: "Gửi thông báo",
    icon: "M4 4h16v12H5.17L4 17.17V4zm4 4h8m-8 4h5",
  },
  {
    id: "courses",
    label: "Quản lý môn học",
    icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
  },
  {
    id: "grades",
    label: "Theo dõi kết quả học tập",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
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
  {
    id: "profile",
    label: "Hồ sơ cá nhân",
    icon: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8z",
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

function StudentAnnouncementsPage({ students, initialStudent }: { students: StudentAccount[]; initialStudent?: StudentAccount | null }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState<"ThongBao" | "CanhBao">("ThongBao");
  const [recipientMode, setRecipientMode] = useState<"all" | "individual">(initialStudent ? "individual" : "all");
  const [studentQuery, setStudentQuery] = useState(initialStudent ? `${initialStudent.name} · ${initialStudent.id}` : "");
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudent?.id.trim() ?? "");
  const [sending, setSending] = useState(false);
  const [recipientLoading, setRecipientLoading] = useState(true);
  const [recipientError, setRecipientError] = useState("");
  const [databaseRecipients, setDatabaseRecipients] = useState<StudentAccount[]>([]);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  useEffect(() => {
    setRecipientMode(initialStudent ? "individual" : "all");
    setStudentQuery(initialStudent ? `${initialStudent.name} · ${initialStudent.id.trim()}` : "");
    setSelectedStudentId(initialStudent?.id.trim() ?? "");
    setFeedback(null);
  }, [initialStudent]);

  useEffect(() => {
    const controller = new AbortController();
    const loadRecipients = async () => {
      setRecipientLoading(true);
      setRecipientError("");
      try {
        const response = await fetch(`http://${window.location.hostname}:5000/api/admin/thongbao/nguoi-nhan`, {
          cache: "no-store",
          headers: adminAuthHeaders(),
          signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.success !== true || !Array.isArray(result.students)) {
          throw new Error(result.message || `Không tải được danh sách người nhận (HTTP ${response.status}).`);
        }
        const knownStudents = new Map(students.map((student) => [student.id.trim(), student]));
        if (initialStudent) knownStudents.set(initialStudent.id.trim(), initialStudent);
        const recipients = result.students.map((row: any): StudentAccount => {
          const id = String(row.MSSV ?? "").trim();
          const known = knownStudents.get(id);
          const status = String(row.TrangThai ?? "").trim();
          const statusMap: Record<string, StudentAccount["status"]> = {
            "Hoạt động": "active",
            "Cảnh báo": "warning",
            "Tạm khóa": "suspended",
            "Đình chỉ": "suspended",
            "Bảo lưu": "reserved",
            "Tốt nghiệp": "graduated",
            "Thôi học": "dropout",
          };
          return {
            id,
            name: String(row.HoTen ?? known?.name ?? id).trim(),
            email: String(row.Email ?? known?.email ?? "").trim(),
            password: "",
            gender: known?.gender ?? "Nam",
            dateOfBirth: known?.dateOfBirth ?? "",
            major: known?.major ?? "",
            faculty: known?.faculty ?? "",
            year: known?.year ?? 1,
            gpa: known?.gpa ?? 0,
            hasGradedCourses: known?.hasGradedCourses ?? false,
            credits: known?.credits ?? 0,
            attendance: known?.attendance ?? 0,
            class: known?.class ?? "",
            status: statusMap[status] ?? known?.status ?? "active",
            createdAt: known?.createdAt ?? "",
          };
        }).filter((student: StudentAccount) => student.id);
        setDatabaseRecipients(recipients);
      } catch (error) {
        if (controller.signal.aborted) return;
        setRecipientError(error instanceof Error ? error.message : "Không thể tải danh sách người nhận từ DB.");
        setDatabaseRecipients([]);
      } finally {
        if (!controller.signal.aborted) setRecipientLoading(false);
      }
    };
    void loadRecipients();
    return () => controller.abort();
  }, [initialStudent, students]);

  const recipientStudents = databaseRecipients;
  const selectedStudent = recipientStudents.find((student) => student.id.trim() === selectedStudentId);
  const selectedStudentHasAccount = Boolean(selectedStudent);
  const matchingStudents = recipientStudents
    .filter((student) => {
      const queryWords = studentQuery.trim().toLocaleLowerCase("vi-VN").split(/[\s·,]+/).filter(Boolean);
      if (!queryWords.length) return true;
      const searchableText = [student.name, student.id, student.email, student.class]
        .map((value) => String(value ?? "").toLocaleLowerCase("vi-VN"))
        .join(" ");
      return queryWords.every((word) => searchableText.includes(word));
    })
    .slice(0, 8);

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setFeedback(null);
    try {
      const response = await fetch(`http://${window.location.hostname}:5000/api/admin/thongbao/sinhvien`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeaders() },
        body: JSON.stringify({
          TieuDe: title.trim(),
          NoiDung: content.trim(),
          LoaiThongBao: type,
          ...(recipientMode === "individual" ? { MSSV: selectedStudentId } : {}),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) throw new Error(result.message || `Gửi thông báo thất bại (HTTP ${response.status}).`);
      const recipientCount = Number(result.recipientCount) || 0;
      setFeedback({
        kind: "success",
        text: recipientMode === "individual"
          ? `Đã gửi thông báo riêng đến ${selectedStudent?.name ?? selectedStudentId} (${selectedStudentId}).`
          : `Đã gửi thông báo đến ${recipientCount} sinh viên.`,
      });
      setTitle("");
      setContent("");
      setStudentQuery("");
      setSelectedStudentId("");
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "Không thể gửi thông báo." });
    } finally {
      setSending(false);
    }
  };

  return <div className="ad-page ad-announcement-page">
    <section className="ad-announcement-card">
      <header className="ad-announcement-header">
        <div className="ad-announcement-mark" aria-hidden="true"><Icon path="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 004 0" size={22} /></div>
        <div><span className="ad-announcement-eyebrow">HỘP THƯ SINH VIÊN</span><h2>Soạn thông báo</h2><p>Gửi thông tin đến toàn trường hoặc chọn một sinh viên cụ thể.</p></div>
      </header>

      <form onSubmit={(event) => void send(event)} className="ad-announcement-form">
        <fieldset className="ad-recipient-fieldset">
          <legend>Người nhận</legend>
          <div className="ad-recipient-switch" role="group" aria-label="Chọn phạm vi người nhận">
            <button type="button" className={recipientMode === "all" ? "is-active" : ""} aria-pressed={recipientMode === "all"} onClick={() => { setRecipientMode("all"); setSelectedStudentId(""); }}>
              <Icon path="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2m12-13a4 4 0 11-8 0 4 4 0 018 0zm2 5a4 4 0 014 4v2m-1-15a4 4 0 010 8" size={18} />
              <span><strong>Thông báo chung</strong><small>Tất cả sinh viên</small></span>
            </button>
            <button type="button" className={recipientMode === "individual" ? "is-active" : ""} aria-pressed={recipientMode === "individual"} onClick={() => setRecipientMode("individual")}>
              <Icon path="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8z" size={18} />
              <span><strong>Gửi riêng</strong><small>Chọn một sinh viên</small></span>
            </button>
          </div>

          {recipientMode === "all" ? (
            <div className="ad-recipient-summary"><span className="ad-recipient-summary-icon"><Icon path="M5 12h14m-7-7 7 7-7 7" size={17} /></span><span><strong>Toàn bộ sinh viên</strong><small>Thông báo sẽ xuất hiện trong hộp thư của tất cả sinh viên đang có trong hệ thống.</small></span><b>{recipientLoading ? "…" : `${recipientStudents.length} SV`}</b></div>
          ) : (
            <div className="ad-student-picker">
              <label htmlFor="announcement-student-search">Tìm sinh viên</label>
              <div className="ad-student-search"><Icon path="M21 21l-4.35-4.35m1.35-5.65a7 7 0 11-14 0 7 7 0 0114 0z" size={18} /><input id="announcement-student-search" value={studentQuery} onChange={(event) => { setStudentQuery(event.target.value); setSelectedStudentId(""); }} placeholder="Nhập MSSV, họ tên hoặc email" autoComplete="off" /></div>
              {selectedStudent ? (
                <>
                  <div className="ad-selected-student"><span className="ad-selected-avatar">{selectedStudent.name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "S"}</span><span><strong>{selectedStudent.name}</strong><small>{selectedStudent.id} · {selectedStudent.class || "Chưa có lớp"}</small></span><button type="button" aria-label="Bỏ chọn sinh viên" onClick={() => { setSelectedStudentId(""); setStudentQuery(""); }}><Icon path="M18 6 6 18M6 6l12 12" size={17} /></button></div>
                </>
              ) : (
                <div className="ad-student-results" role="listbox" aria-label="Kết quả tìm sinh viên">
                  {recipientLoading ? <p>Đang tải danh sách sinh viên từ DB…</p> : recipientError ? <p>{recipientError}</p> : matchingStudents.length ? matchingStudents.map((student) => <button type="button" role="option" aria-selected="false" key={student.id} onClick={() => { setSelectedStudentId(student.id.trim()); setStudentQuery(`${student.name} · ${student.id}`); }}><span className="ad-student-result-avatar">{student.name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "S"}</span><span><strong>{student.name}</strong><small>{student.id} · {student.class || "Chưa có lớp"}</small></span><Icon path="M9 18l6-6-6-6" size={17} /></button>) : <p>Không tìm thấy sinh viên trong DB.</p>}
                </div>
              )}
              <small className="ad-field-hint">Thông báo chỉ được gửi đến MSSV đã chọn.</small>
            </div>
          )}
        </fieldset>

        <div className="ad-announcement-fields">
          <label className="ad-announcement-control"><span>Loại thông báo</span><select value={type} onChange={(event) => setType(event.target.value as "ThongBao" | "CanhBao")}><option value="ThongBao">Thông báo chung</option><option value="CanhBao">Cảnh báo học vụ</option></select></label>
          <label className="ad-announcement-control"><span>Tiêu đề</span><input required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Lịch đăng ký học phần học kỳ mới" /></label>
          <label className="ad-announcement-control ad-announcement-content"><span>Nội dung</span><textarea required maxLength={2000} rows={5} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Nhập nội dung rõ ràng để sinh viên dễ theo dõi…" /><small>{content.length}/2000 ký tự</small></label>
        </div>

        {feedback && <div className={`ad-announcement-feedback ${feedback.kind}`} role={feedback.kind === "error" ? "alert" : "status"}><Icon path={feedback.kind === "error" ? "M12 9v4m0 4h.01M10.3 3.9 1.8 18.1A1 1 0 002.7 19.5h18.6a1 1 0 00.9-1.4L13.7 3.9a2 2 0 00-3.4 0z" : "M5 12l4 4L19 6"} size={18} /><span>{feedback.text}</span></div>}
        <footer className="ad-announcement-footer"><span><Icon path="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" size={16} /> Thông báo được lưu trong hộp thư sinh viên</span><button className="ad-btn-primary" type="submit" disabled={sending || !title.trim() || !content.trim() || (recipientMode === "individual" && (!selectedStudentId || !selectedStudentHasAccount))}><Icon path="M22 2 11 13m11-11-7 20-4-9-9-4 20-7z" size={17} />{sending ? "Đang gửi…" : recipientMode === "individual" ? "Gửi thông báo riêng" : "Gửi thông báo chung"}</button></footer>
      </form>
    </section>
  </div>;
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
  className = "",
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={className}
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

function SearchableFilterSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find((option) => option.value === value);
  const [query, setQuery] = useState(selectedOption?.label ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setQuery(selectedOption?.label ?? "");
  }, [selectedOption?.label, value]);

  const normalize = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLocaleLowerCase("vi-VN");
  const normalizedQuery = normalize(query.trim());
  const matchingOptions = options
    .filter((option) => normalize(option.label).includes(normalizedQuery))
    .slice(0, 10);

  const selectOption = (option: { value: string; label: string }) => {
    onChange(option.value);
    setQuery(option.label);
    setIsOpen(false);
  };

  return (
    <div
      className="ad-searchable-filter"
      ref={containerRef}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (
          !(nextTarget instanceof Node) ||
          !event.currentTarget.contains(nextTarget)
        ) {
          setIsOpen(false);
          setQuery(selectedOption?.label ?? "");
        }
      }}
    >
      <label className="ad-searchable-filter-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="ad-select-sm ad-searchable-filter-input"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-activedescendant={
          isOpen && matchingOptions.length
            ? `${listId}-option-${activeIndex}`
            : undefined
        }
        autoComplete="off"
        placeholder="Gõ để tìm và chọn..."
        value={query}
        onFocus={(event) => {
          if (value === "all") {
            setQuery("");
          } else {
            event.currentTarget.select();
          }
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) =>
              Math.min(index + 1, matchingOptions.length - 1),
            );
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) => Math.max(index - 1, 0));
          } else if (
            event.key === "Enter" &&
            isOpen &&
            matchingOptions[activeIndex]
          ) {
            event.preventDefault();
            selectOption(matchingOptions[activeIndex]);
          } else if (event.key === "Escape" && isOpen) {
            event.preventDefault();
            setIsOpen(false);
            setQuery(selectedOption?.label ?? "");
          }
        }}
      />
      {isOpen && (
        <ul
          className="ad-searchable-filter-options"
          id={listId}
          role="listbox"
          aria-label={label}
        >
          {matchingOptions.length ? (
            matchingOptions.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={[
                  "ad-searchable-filter-option",
                  index === activeIndex ? "active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
              >
                {option.label}
              </li>
            ))
          ) : (
            <li className="ad-searchable-filter-empty">
              Không tìm thấy gợi ý phù hợp
            </li>
          )}
        </ul>
      )}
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

function OverviewPage({
  academicGrades,
  academicGradesLoading,
  academicGradesError,
  isMaster,
  onOpenWarningStudent,
  onNavigate,
}: {
  isMaster: boolean;
  academicGrades: AcademicGradeRow[];
  academicGradesLoading: boolean;
  academicGradesError: string;
  onOpenWarningStudent: (student: StudentAccount) => void;
  onNavigate: (page: NavItem, warningTab?: "issued" | "attention") => void;
}) {
  const [recentActivitiesFromApi, setRecentActivitiesFromApi] = useState<
    {
      id: number;
      type: string;
      title: string;
      text: string;
      adminName: string;
      happenedAt: string;
    }[]
  >([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");
  const [apiStudentIds, setApiStudentIds] = useState<string[]>([]);
  const [apiStudentLoading, setApiStudentLoading] = useState(true);
  const [apiStudentError, setApiStudentError] = useState("");
  const [apiCourseCodes, setApiCourseCodes] = useState<string[]>([]);
  const [apiCourseLoading, setApiCourseLoading] = useState(true);
  const [apiCourseError, setApiCourseError] = useState("");
  const [overviewTrend, setOverviewTrend] = useState<{ term: string; gpa: number; warnings: number }[]>([]);
  const [trendLoading, setTrendLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState<{ onlineAdmins: number; lastSyncAt: string | null; recentError: { message: string; happenedAt: string } | null } | null>(null);

  useEffect(() => {
    let active = true;
    const loadRecentActivities = async () => {
      setActivityLoading(true);
      setActivityError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/admin/tongquan/hoat-dong`,
          {
            cache: "no-store",
            headers: adminAuthHeaders(),
          },
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.message || "Không thể tải hoạt động gần đây.");
        }
        if (!Array.isArray(data)) {
          throw new Error("Dữ liệu hoạt động từ máy chủ không hợp lệ.");
        }
        if (active) setRecentActivitiesFromApi(data);
      } catch (error) {
        if (active) {
          setActivityError(
            error instanceof Error
              ? error.message
              : "Không thể tải hoạt động gần đây.",
          );
        }
      } finally {
        if (active) setActivityLoading(false);
      }
    };

    void loadRecentActivities();
    const refreshInterval = window.setInterval(
      () => void loadRecentActivities(),
      15000,
    );
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const loadApiSummary = async () => {
      setApiStudentLoading(true);
      setApiCourseLoading(true);
      const studentResults = await Promise.allSettled(API_CLASS_IDS.map(async (Id) => {
        const response = await fetch(`http://${window.location.hostname}:5000/api/academia/sinhvien-theo-lop`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ Id }), signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok === false) throw new Error(result.message || `Không tải được lớp ${Id}.`);
        const rows = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
        return rows.map((row: any) => String(row.StudentID ?? "").trim()).filter(Boolean);
      }));
      if (controller.signal.aborted) return;
      const studentSuccesses = studentResults.filter((result) => result.status === "fulfilled");
      const studentFailures = studentResults.length - studentSuccesses.length;
      if (studentSuccesses.length) {
        setApiStudentIds(Array.from(new Set(studentSuccesses.flatMap((result) => result.status === "fulfilled" ? result.value : []))));
        setApiStudentError(studentFailures ? `Một số lớp chưa tải được (${studentFailures}/${studentResults.length}).` : "");
      } else {
        setApiStudentIds([]);
        setApiStudentError("Không tải được danh sách sinh viên từ API đào tạo.");
      }
      setApiStudentLoading(false);

      const programResults = await Promise.allSettled(STUDY_PROGRAM_OPTIONS.map(async ({ id }) => {
        const response = await fetch(`http://${window.location.hostname}:5000/api/academia/hoc-phan-theo-chuong-trinh`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ p1: id }), signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok === false) throw new Error(result.message || `Không tải được chương trình ${id}.`);
        const rows = result.body?.tbStudyPrograms;
        if (!Array.isArray(rows)) throw new Error(`API không trả danh sách học phần của ${id}.`);
        return rows.map((row: any) => String(row.MaHP ?? "").trim()).filter(Boolean);
      }));
      if (controller.signal.aborted) return;
      const programSuccesses = programResults.filter((result) => result.status === "fulfilled");
      const programFailures = programResults.length - programSuccesses.length;
      if (programSuccesses.length) {
        setApiCourseCodes(Array.from(new Set(programSuccesses.flatMap((result) => result.status === "fulfilled" ? result.value : []))));
        setApiCourseError(programFailures ? `Một số chương trình chưa tải được (${programFailures}/${programResults.length}).` : "");
      } else {
        setApiCourseCodes([]);
        setApiCourseError("Không tải được danh mục học phần từ API đào tạo.");
      }
      setApiCourseLoading(false);
    };
    void loadApiSummary().catch((error) => {
      if (!controller.signal.aborted) {
        const message = error instanceof Error ? error.message : "Không tải được tổng quan API.";
        setApiStudentError(message);
        setApiCourseError(message);
        setApiStudentLoading(false);
        setApiCourseLoading(false);
      }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const now = new Date();
    const yearStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
    const currentTerm = now.getMonth() >= 6 ? 1 : now.getMonth() >= 4 ? 3 : 2;
    const periods = Array.from({ length: 4 }, (_, index) => {
      const absolute = yearStart * 3 + currentTerm - 1 - (3 - index);
      const year = Math.floor(absolute / 3);
      const term = absolute - year * 3 + 1;
      return { yearStudy: `${year}-${year + 1}`, termId: `HK${String(term).padStart(2, "0")}` };
    });
    const loadTrend = async () => {
      setTrendLoading(true);
      try {
        const savedHistory = JSON.parse(localStorage.getItem("academic-warning-history-v1") || "{}");
        const points = await Promise.all(periods.map(async (period) => {
          const responses = await Promise.allSettled(API_CLASS_IDS.map(async (Id) => {
            const response = await fetch(`http://${window.location.hostname}:5000/api/academia/diem-theo-lop`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ Id, YearStudy: period.yearStudy, TermId: period.termId }), signal: controller.signal,
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || result.ok === false) throw new Error("Không tải được xu hướng học kỳ.");
            return Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          }));
          const rows = responses.flatMap((entry) => entry.status === "fulfilled" ? entry.value : []);
          const uniqueRows = Array.from(new Map(rows.map((row: any) => [String(row.StudentID ?? ""), row])).values());
          const gpas = uniqueRows.flatMap((row: any) => row.AverageScore4 == null || String(row.AverageScore4).trim() === "" ? [] : [Number(row.AverageScore4)]).filter(Number.isFinite);
          const warnings = Object.values(savedHistory).filter((records: any) => Array.isArray(records) && records.some((record: any) => String(record.GhiChu ?? "").includes(period.yearStudy) && String(record.GhiChu ?? "").includes(period.termId))).length;
          return { term: `${period.yearStudy} · HK${Number(period.termId.slice(2))}`, gpa: gpas.length ? gpas.reduce((sum, value) => sum + value, 0) / gpas.length : 0, warnings };
        }));
        if (!controller.signal.aborted) setOverviewTrend(points);
      } catch {
        if (!controller.signal.aborted) setOverviewTrend([]);
      } finally {
        if (!controller.signal.aborted) setTrendLoading(false);
      }
    };
    void loadTrend();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;
    const loadHealth = async () => {
      try {
        const response = await fetch(`http://${window.location.hostname}:5000/api/admin/tongquan/system-health`, { cache: "no-store", headers: adminAuthHeaders() });
        const result = await response.json();
        if (response.ok && active) setSystemHealth(result);
      } catch { if (active) setSystemHealth(null); }
    };
    void loadHealth();
    const timer = window.setInterval(() => void loadHealth(), 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const apiGpas = academicGrades.flatMap((row) => {
    const value = academicNumber(row.AverageGatherScore4);
    return value == null ? [] : [value];
  });
  const averageApiGpa = apiGpas.length ? (apiGpas.reduce((sum, gpa) => sum + gpa, 0) / apiGpas.length).toFixed(2) : "—";
  const warningStudents = mergeAcademicWarningStudents(academicGrades);
  let savedWarningLevels: Record<string, number> = {};
  try { savedWarningLevels = JSON.parse(localStorage.getItem("academic-warning-levels-v1") || "{}"); } catch { /* Keep dashboard usable if browser storage is unavailable. */ }
  const levelTwoWarningStudents = warningStudents.filter((student) => {
    if (student.status === "graduated") return false;
    const level = Number(savedWarningLevels[student.id.trim()] ?? 0);
    if (level === 2) return true;
    const threshold = student.year <= 2 ? 1.4 : student.year >= 3 ? 1.8 : null;
    return level === 0 &&
      student.hasGradedCourses !== false && threshold !== null && student.gpa < threshold;
  });
  const gradesToEnter = academicGrades.filter((row) => row.AverageScore4 == null).length;

  const reasons = (s: StudentAccount) => {
    const r: string[] = [];
    if ((savedWarningLevels[s.id.trim()] ?? 0) > 0)
      r.push(`Đã nhận cảnh báo mức ${savedWarningLevels[s.id.trim()]}`);
    if (s.hasGradedCourses && s.gpa < 2.5)
      r.push(`GPA ${s.gpa.toFixed(2)}`);
    if ((s.failedCourses ?? 0) > 0) r.push(`${s.failedCourses} môn F`);
    if ((s.debtCredits ?? 0) >= 10) r.push(`Nợ ${s.debtCredits} TC`);
    return r;
  };

  const recentActivities = recentActivitiesFromApi.map((activity) => {
    const elapsed = Math.max(
      0,
      Date.now() - new Date(activity.happenedAt).getTime(),
    );
    const minutes = Math.floor(elapsed / 60000);
    const time =
      minutes < 1
        ? "Vừa xong"
        : minutes < 60
          ? `${minutes} phút trước`
          : minutes < 1440
            ? `${Math.floor(minutes / 60)} giờ trước`
            : new Date(activity.happenedAt).toLocaleDateString("vi-VN");
    const icons: Record<string, string> = {
      Diem: "📝",
      SinhVien: "👤",
      CanhBao: "⚠️",
      LichHoc: "📅",
      LichThi: "🧾",
      HeThong: "⚙️",
    };
    const categories: Record<string, string> = {
      Diem: "Điểm",
      SinhVien: "Sinh viên",
      CanhBao: "Cảnh báo",
      LichHoc: "Lịch học",
      LichThi: "Lịch thi",
      HeThong: "Hệ thống",
    };
    return {
      ...activity,
      category: categories[activity.type] ?? "Khác",
      icon: icons[activity.type] ?? "ℹ️",
      time,
    };
  });
  const activityDestination = (
    activity: (typeof recentActivities)[number],
  ): NavItem => {
    const text = `${activity.title} ${activity.text}`.toLocaleLowerCase(
      "vi-VN",
    );
    if (activity.type === "Diem") return "grades";
    if (activity.type === "SinhVien") return "students";
    if (activity.type === "CanhBao") return "warnings";
    if (activity.type === "LichHoc" || activity.type === "LichThi")
      return "schedule";
    if (text.includes("quản trị viên") || text.includes("admin"))
      return "admins";
    if (
      text.includes("khoa") ||
      text.includes("ngành") ||
      text.includes("lớp sinh viên")
    )
      return "academia";
    if (text.includes("lịch")) return "schedule";
    if (text.includes("môn học") || text.includes("lớp học phần"))
      return "courses";
    if (text.includes("điểm")) return "grades";
    if (text.includes("sinh viên")) return "students";
    return "stats";
  };

  return (
    <div className="ad-page">
      {/* ── KPI cards from the training API ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        {[
          {
            label: "Tổng sinh viên",
            destination: "students" as const,
            value: apiStudentLoading ? "…" : apiStudentError && !apiStudentIds.length ? "—" : apiStudentIds.length,
            sub: apiStudentError || "Danh sách lớp từ API đào tạo",
            color: "#4f46e5",
            icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
          },
          {
            label: "GPA tích lũy trung bình",
            destination: "stats" as const,
            value: academicGradesLoading ? "…" : averageApiGpa,
            sub: academicGradesError || `${apiGpas.length} sinh viên có GPA từ API điểm`,
            color: "#0891b2",
            icon: "M4 19V5m0 14h16M7 15l4-4 3 3 5-7",
          },
          {
            label: "Học phần chương trình",
            destination: "courses" as const,
            value: apiCourseLoading ? "…" : apiCourseError && !apiCourseCodes.length ? "—" : apiCourseCodes.length,
            sub: apiCourseError || "Mã học phần duy nhất từ các CTĐT API",
            color: "#059669",
            icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253",
          },
          {
            label: "Cần được chú ý",
            destination: "warnings" as const,
            value: academicGradesLoading ? "…" : academicGradesError ? "—" : levelTwoWarningStudents.length,
            sub: academicGradesError || "Cảnh báo tính từ điểm API đào tạo",
            color: "#ef4444",
            icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
          },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            className="ad-overview-stat-card"
            onClick={() =>
              onNavigate(
                c.destination,
                c.destination === "warnings" ? "attention" : undefined,
              )
            }
            aria-label={`Mở mục ${c.label}`}
            style={{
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
              className="ad-overview-stat-label"
              style={{
                fontSize: "0.82rem",
                fontWeight: 700,
                margin: 0,
              }}
            >
              {c.label}
            </p>
            <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: 0 }}>
              {c.sub}
            </p>
          </button>
        ))}
      </div>

      <section className="ad-overview-panels">
        <div className="ad-card ad-overview-todo">
          <div className="ad-card-header"><h3 className="ad-card-title">Việc cần làm hôm nay</h3></div>
          <button type="button" onClick={() => onNavigate("warnings", "attention")} className="ad-overview-task">
            <span>⚠️ Cảnh báo cần admin xem xét</span><strong>{academicGradesError ? "—" : levelTwoWarningStudents.length}</strong>
          </button>
          <button type="button" onClick={() => onNavigate("grades")} className="ad-overview-task">
            <span>📝 Sinh viên chưa có điểm học kỳ</span><strong>{academicGradesLoading ? "…" : academicGradesError ? "—" : gradesToEnter}</strong>
          </button>
        </div>
        <div className="ad-card ad-overview-term">
          <div className="ad-card-header"><h3 className="ad-card-title">Học kỳ hiện tại</h3><span className="ad-term-badge">{(() => { const date = new Date(); const start = date.getMonth() >= 6 ? date.getFullYear() : date.getFullYear() - 1; const term = date.getMonth() >= 6 ? 1 : date.getMonth() >= 4 ? 3 : 2; return `${start}-${start + 1} · HK${term}`; })()}</span></div>
          <p className="ad-term-progress-label">Tiến độ nhập điểm</p>
          <div className="ad-term-progress"><span style={{ width: `${academicGrades.length ? Math.round(((academicGrades.length - gradesToEnter) / academicGrades.length) * 100) : 0}%` }} /></div>
          <p className="ad-term-progress-caption">{academicGradesLoading ? "Đang tải dữ liệu điểm từ API đào tạo…" : academicGrades.length ? `${academicGrades.length - gradesToEnter}/${academicGrades.length} sinh viên đã có điểm học kỳ` : "Chưa có dữ liệu học kỳ từ API đào tạo."}</p>
          <div className="ad-term-milestones"><span>Hạn nhập điểm</span><strong>Chưa cấu hình</strong><span>Kết thúc học kỳ</span><strong>Chưa cấu hình</strong></div>
        </div>
      </section>

      <section className="ad-card ad-overview-trend">
        <div className="ad-card-header"><div><h3 className="ad-card-title">Xu hướng học tập theo học kỳ</h3><p className="ad-overview-caption">GPA học kỳ lấy từ API đào tạo · số cảnh báo dựa trên lịch sử ghi nhận tại trình duyệt này</p></div><button className="ad-btn-outline" onClick={() => onNavigate("stats")}>Xem thống kê</button></div>
        {trendLoading ? <p className="ad-overview-muted">Đang tải xu hướng các học kỳ…</p> : overviewTrend.length ? <ResponsiveContainer width="100%" height={220}><LineChart data={overviewTrend} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="term" tick={{ fontSize: 11 }} /><YAxis yAxisId="gpa" domain={[0, 4]} tick={{ fontSize: 11 }} /><YAxis yAxisId="warnings" orientation="right" allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Legend /><Line yAxisId="gpa" type="monotone" dataKey="gpa" name="GPA học kỳ trung bình" stroke="#4f46e5" strokeWidth={2.5} activeDot={{ r: 5 }} /><Line yAxisId="warnings" type="monotone" dataKey="warnings" name="Sinh viên có cảnh báo" stroke="#ef4444" strokeWidth={2} /></LineChart></ResponsiveContainer> : <p className="ad-overview-muted">API chưa trả dữ liệu xu hướng cho các học kỳ gần đây.</p>}
      </section>

      {isMaster && <section className="ad-card ad-overview-health">
        <div><h3 className="ad-card-title">Sức khỏe hệ thống</h3><p className="ad-overview-caption">Thông tin phiên quản trị và lần đồng bộ API gần nhất</p></div>
        <div className="ad-health-items"><div><span>Quản trị viên đang online</span><strong>{systemHealth?.onlineAdmins ?? "—"}</strong></div><div><span>Đồng bộ API đào tạo</span><strong>{systemHealth?.lastSyncAt ? new Date(systemHealth.lastSyncAt).toLocaleString("vi-VN") : "Chưa ghi nhận"}</strong></div><div className={systemHealth?.recentError ? "has-error" : ""}><span>Lỗi API gần đây</span><strong>{systemHealth?.recentError ? `${systemHealth.recentError.message} · ${new Date(systemHealth.recentError.happenedAt).toLocaleString("vi-VN")}` : "Không có lỗi API gần đây"}</strong></div></div>
      </section>}

      {/* ── Main row: level-two warnings + activity + faculty chart ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 340px",
          gap: 20,
          marginBottom: 20,
        }}
      >
        {/* Level-two warning table */}
        <div className="ad-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="ad-card-header" style={{ padding: "18px 22px 14px" }}>
            <h3 className="ad-card-title">Sinh viên cần được chú ý</h3>
            {levelTwoWarningStudents.length > 0 && (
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
                {levelTwoWarningStudents.length} sinh viên
              </span>
            )}
          </div>
          {academicGradesError && (
            <div role="alert" style={{ margin: "0 22px 12px", color: "#b91c1c", fontSize: "0.78rem" }}>
              Không tải được điểm tích lũy từ API đào tạo: {academicGradesError}
            </div>
          )}
          {academicGradesLoading ? (
            <div role="status" style={{ textAlign: "center", padding: "40px 0", color: "#94a3b8" }}>
              Đang đối chiếu điểm tích lũy theo lớp...
            </div>
          ) : levelTwoWarningStudents.length === 0 ? (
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
                  {levelTwoWarningStudents.map((s) => (
                    <tr
                      key={s.id}
                      role="link"
                      tabIndex={0}
                      aria-label={`Mở cảnh báo học vụ cho sinh viên ${s.name}`}
                      onClick={() => onOpenWarningStudent(s)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onOpenWarningStudent(s);
                        }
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
                          className={`ad-score ${s.hasGradedCourses ? (s.gpa >= 3.2 ? "good" : s.gpa >= 2.5 ? "ok" : "bad") : ""}`}
                        >
                          {s.hasGradedCourses ? s.gpa.toFixed(2) : "—"}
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
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 0,
              maxHeight: 420,
              overflowY: "auto",
            }}
          >
            {activityError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: "0.78rem" }}>
                {activityError}
              </p>
            )}
            {activityLoading && (
              <p
                role="status"
                style={{ color: "#94a3b8", fontSize: "0.78rem" }}
              >
                Đang tải hoạt động...
              </p>
            )}
            {!activityLoading &&
              !activityError &&
              recentActivities.length === 0 && (
                <p style={{ color: "#94a3b8", fontSize: "0.78rem" }}>
                  Không có hoạt động gần đây.
                </p>
              )}
            {recentActivities.map((a, i) => (
              <div
                key={a.id}
                role="button"
                tabIndex={0}
                style={{
                  display: "flex",
                  gap: 12,
                  padding: "11px 0",
                  cursor: "pointer",
                  borderBottom:
                    i < recentActivities.length - 1
                      ? "1px solid #f8f9fc"
                      : "none",
                }}
                onClick={() => onNavigate(activityDestination(a))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onNavigate(activityDestination(a));
                  }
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
                    <strong>{a.title}</strong>
                  </p>
                  {a.text && (
                    <p
                      style={{
                        fontSize: "0.73rem",
                        color: "#64748b",
                        margin: "0 0 3px",
                        lineHeight: 1.4,
                      }}
                    >
                      {a.text}
                    </p>
                  )}
                  <p
                    style={{ fontSize: "0.69rem", color: "#94a3b8", margin: 0 }}
                  >
                    {a.category} · {a.adminName} · {a.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── ACADEMIC WARNINGS PAGE ── */
function AcademicWarningsPage({
  academicGrades,
  academicGradesLoading,
  academicGradesError,
  initialSubTab,
  onSendStudentNotice,
}: {
  academicGrades: AcademicGradeRow[];
  academicGradesLoading: boolean;
  academicGradesError: string;
  initialSubTab: "issued" | "attention";
  onSendStudentNotice: (student: StudentAccount) => void;
}) {
  const [subTab, setSubTab] = useState<"issued" | "attention">(initialSubTab);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [level, setLevel] = useState("all");
  const [gpaFilter, setGpaFilter] = useState("all");
  const [attentionFilter, setAttentionFilter] = useState("all");
  const currentDate = new Date();
  const currentAcademicYearStart = currentDate.getMonth() >= 6 ? currentDate.getFullYear() : currentDate.getFullYear() - 1;
  const currentAcademicYear = `${currentAcademicYearStart}-${currentAcademicYearStart + 1}`;
  const currentAcademicTerm = currentDate.getMonth() >= 6 ? "HK01" : currentDate.getMonth() >= 4 ? "HK03" : "HK02";
  const [warningYearStudy, setWarningYearStudy] = useState(currentAcademicYear);
  const [warningTermId, setWarningTermId] = useState(currentAcademicTerm);
  const [warningGradeRows, setWarningGradeRows] = useState<AcademicGradeRow[]>(academicGrades);
  const [warningGradeLoading, setWarningGradeLoading] = useState(false);
  const [warningGradeError, setWarningGradeError] = useState("");
  const [warningAutoInfo, setWarningAutoInfo] = useState("");
  const [warningPersistenceError, setWarningPersistenceError] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [warningPage, setWarningPage] = useState(1);
  const warningPageSize = 25;
  const [warningQueue, setWarningQueue] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [warningMenu, setWarningMenu] = useState<{
    x: number;
    y: number;
    student: StudentAccount;
  } | null>(null);
  const warningMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!warningMenu) return;

    const closeMenuOnOutsidePointer = (event: PointerEvent) => {
      if (!warningMenuRef.current?.contains(event.target as Node)) {
        setWarningMenu(null);
      }
    };
    const closeMenuOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setWarningMenu(null);
    };

    document.addEventListener("pointerdown", closeMenuOnOutsidePointer);
    document.addEventListener("keydown", closeMenuOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeMenuOnOutsidePointer);
      document.removeEventListener("keydown", closeMenuOnEscape);
    };
  }, [warningMenu]);
  const [warningTarget, setWarningTarget] = useState<StudentAccount | null>(
    null,
  );
  const [warningHistory, setWarningHistory] = useState<
    {
      MucDo: number;
      GhiChu?: string | null;
      NgayCanhBao?: string;
      MaCanhBao?: number;
      NamHoc?: string;
      HocKy?: string;
      GPA?: number | null;
      MaLopAPI?: string | null;
      TrangThaiXuLy?: string;
    }[]
  >([]);
  const [warningLoading, setWarningLoading] = useState(false);
  const [warningSaving, setWarningSaving] = useState(false);
  const [warningNote, setWarningNote] = useState("");
  const readWarningStore = <T,>(key: string, fallback: T): T => {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
  };
  const [warningLevelOverrides, setWarningLevelOverrides] = useState<Record<string, number>>(() => readWarningStore("academic-warning-levels-v1", {}));
  const [warningWorkflow, setWarningWorkflow] = useState<Record<string, { status: string; note: string; updatedAt?: string }>>(() => readWarningStore("academic-warning-workflow-v1", {}));
  const [warningMeta, setWarningMeta] = useState<Record<string, { level: number; createdAt: string }>>(() => readWarningStore("academic-warning-meta-v1", {}));
  const [warningAudit, setWarningAudit] = useState<Record<string, { MucDo: number; GhiChu?: string | null; NgayCanhBao?: string; MaCanhBao?: number; NamHoc?: string; HocKy?: string; GPA?: number | null; MaLopAPI?: string | null; TrangThaiXuLy?: string; GhiChuXuLy?: string; NgayCapNhat?: string }[]>>(() => readWarningStore("academic-warning-history-v1", {}));
  const [warningFailedCourseCounts, setWarningFailedCourseCounts] = useState<Record<string, number>>({});
  const [warningTranscriptAnalysis, setWarningTranscriptAnalysis] = useState<Record<string, { failedCoursePeriods: Record<string, string[]>; failedByTerm: Record<string, number>; unavailable?: boolean }>>({});
  const [processingTarget, setProcessingTarget] = useState<StudentAccount | null>(null);
  const [processingStatus, setProcessingStatus] = useState("contacted");
  const [processingNote, setProcessingNote] = useState("");
  const [processingSaving, setProcessingSaving] = useState(false);
  const [detailTarget, setDetailTarget] = useState<StudentAccount | null>(null);
  const [detailRows, setDetailRows] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [reportDialog, setReportDialog] = useState(false);

  const API_BASE = `http://${window.location.hostname}:5000`;
  const warningStudents = mergeAcademicWarningStudents(warningGradeRows);

  useEffect(() => {
    const controller = new AbortController();
    const loadSavedWarnings = async () => {
      setWarningPersistenceError("");
      try {
        const response = await fetch(`${API_BASE}/api/admin/canhbao-hocvu`, {
          cache: "no-store", headers: adminAuthHeaders(), signal: controller.signal,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.success !== true || !Array.isArray(result.warnings)) {
          throw new Error(result.message || "Không tải được lịch sử cảnh báo đã lưu trong DB.");
        }
        const histories: Record<string, any[]> = {};
        const workflows: Record<string, { status: string; note: string; updatedAt?: string }> = {};
        const levels: Record<string, number> = {};
        const metadata: Record<string, { level: number; createdAt: string }> = {};
        for (const row of result.warnings) {
          const id = String(row.MSSV ?? "").trim();
          if (!id) continue;
          const record = {
            MucDo: Number(row.MucDo) || 1,
            GhiChu: String(row.NguyenNhan ?? "").trim() || null,
            NgayCanhBao: row.NgayCanhBao ? new Date(row.NgayCanhBao).toISOString() : "",
            MaCanhBao: Number(row.MaCanhBao),
            NamHoc: String(row.NamHoc ?? ""),
            HocKy: String(row.HocKy ?? ""),
            GPA: row.GPA == null || row.GPA === "" ? null : Number(row.GPA),
            MaLopAPI: row.MaLopAPI == null ? null : String(row.MaLopAPI),
            TrangThaiXuLy: String(row.TrangThaiXuLy ?? "pending"),
            GhiChuXuLy: String(row.GhiChuXuLy ?? ""),
            NgayCapNhat: row.NgayCapNhat ? new Date(row.NgayCapNhat).toISOString() : "",
          };
          histories[id] = [...(histories[id] ?? []), record];
          const previous = metadata[id];
          if (!previous || new Date(record.NgayCanhBao).getTime() >= new Date(previous.createdAt).getTime()) {
            metadata[id] = { level: record.MucDo, createdAt: record.NgayCanhBao };
            workflows[id] = { status: record.TrangThaiXuLy, note: record.GhiChuXuLy, updatedAt: record.NgayCapNhat };
          }
        }
        for (const [id, records] of Object.entries(histories)) {
          const ordered = [...records].sort((a, b) => new Date(a.NgayCanhBao ?? "").getTime() - new Date(b.NgayCanhBao ?? "").getTime());
          const latestImprovedAt = ordered.reduce((latest, record) => record.TrangThaiXuLy === "improved" ? Math.max(latest, new Date(record.NgayCapNhat || record.NgayCanhBao || "").getTime()) : latest, 0);
          levels[id] = ordered.filter((record) => new Date(record.NgayCanhBao ?? "").getTime() > latestImprovedAt).reduce((max, record) => Math.max(max, Number(record.MucDo) || 0), 0);
        }
        setWarningAudit(histories);
        setWarningWorkflow(workflows);
        setWarningLevelOverrides(levels);
        setWarningMeta(metadata);
      } catch (error) {
        if (!controller.signal.aborted) setWarningPersistenceError(error instanceof Error ? error.message : "Không tải được dữ liệu cảnh báo từ DB.");
      }
    };
    void loadSavedWarnings();
    return () => controller.abort();
  }, [API_BASE]);

  useEffect(() => {
    localStorage.setItem("academic-warning-levels-v1", JSON.stringify(warningLevelOverrides));
    localStorage.setItem("academic-warning-workflow-v1", JSON.stringify(warningWorkflow));
    localStorage.setItem("academic-warning-meta-v1", JSON.stringify(warningMeta));
    localStorage.setItem("academic-warning-history-v1", JSON.stringify(warningAudit));
  }, [warningLevelOverrides, warningWorkflow, warningMeta, warningAudit]);

  useEffect(() => {
    setWarningPage(1);
  }, [search, classFilter, level, gpaFilter, attentionFilter, subTab, warningYearStudy, warningTermId]);

  useEffect(() => {
    const controller = new AbortController();
    const loadWarningGrades = async () => {
      setWarningGradeLoading(true);
      setWarningGradeError("");
      setWarningAutoInfo("");
      try {
        const classIds = classFilter === "all" ? API_CLASS_IDS : [classFilter];
        const classResults = await Promise.allSettled(classIds.map(async (Id) => {
          const response = await fetch(`${API_BASE}/api/academia/diem-theo-lop`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ Id, YearStudy: warningYearStudy, TermId: warningTermId }),
            signal: controller.signal,
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.ok === false) throw new Error(result.message || `Không tải được kết quả lớp ${Id}.`);
          const data = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          return data.map((row: any) => ({ ...row, ClassStudentID: row.ClassStudentID || Id }));
        }));
        const successfulClasses = classResults.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
        const failedClasses = classResults.length - successfulClasses.length;
        if (!successfulClasses.length && classResults.length) {
          const firstFailure = classResults.find((result) => result.status === "rejected");
          throw firstFailure?.status === "rejected" && firstFailure.reason instanceof Error
            ? firstFailure.reason
            : new Error("Không tải được dữ liệu điểm từ API đào tạo.");
        }
        const loadedRows = successfulClasses.flat();
        if (!controller.signal.aborted) setWarningGradeRows(loadedRows);
        if (!controller.signal.aborted && failedClasses > 0) {
          setWarningGradeError(`Tải được ${successfulClasses.length}/${classResults.length} lớp; ${failedClasses} lớp lỗi API (có thể HTTP 502). Dữ liệu lớp tải thành công vẫn được hiển thị.`);
        }
        if (warningYearStudy === currentAcademicYear && warningTermId === currentAcademicTerm && loadedRows.length) {
          const due = loadedRows.flatMap((row: any) => {
            const id = String(row.StudentID ?? "").trim();
            const cohort = Number(/ITK(\d{2})/.exec(String(row.ClassStudentID ?? ""))?.[1] ?? 0);
            const yearLevel = cohort ? Math.max(1, Math.min(4, 50 - cohort)) : 0;
            const rawGpa = row.AverageGatherScore4;
            if (rawGpa == null || String(rawGpa).trim() === "") return [];
            const gpa = Number(rawGpa);
            const threshold = yearLevel <= 2 ? 1.4 : 1.8;
            if (!id || !Number.isFinite(gpa) || !yearLevel || gpa >= threshold) return [];
            return [{ id, classId: String(row.ClassStudentID || ""), gpa, threshold, yearLevel }];
          });
          const warningQuery = new URLSearchParams({ namHoc: warningYearStudy, hocKy: warningTermId });
          const savedResponse = await fetch(`${API_BASE}/api/admin/canhbao-hocvu?${warningQuery}`, { cache: "no-store", headers: adminAuthHeaders(), signal: controller.signal });
          const savedResult = await savedResponse.json().catch(() => ({}));
          if (!savedResponse.ok || savedResult.success !== true || !Array.isArray(savedResult.warnings)) throw new Error(savedResult.message || "Không tải được cảnh báo đã lưu từ DB.");
          const existing: Record<string, any[]> = {};
          for (const record of savedResult.warnings) {
            const studentId = String(record.MSSV ?? "").trim();
            if (studentId) existing[studentId] = [...(existing[studentId] ?? []), record];
          }
          const firstWarnings = due.filter((item) => (existing[item.id] ?? []).length === 0);
          const classRoster = new Map<string, any[]>();
          for (const classId of Array.from(new Set(firstWarnings.map((item) => item.classId).filter(Boolean)))) {
            try {
              const response = await fetch(`${API_BASE}/api/academia/sinhvien-theo-lop`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ Id: classId }), signal: controller.signal,
              });
              const result = await response.json().catch(() => ({}));
              if (response.ok && result.ok !== false && Array.isArray(result.body)) classRoster.set(classId, result.body);
            } catch { /* Fail closed: no automatic alert without verifying the full transcript. */ }
          }
          const completeTermIds = new Set<string>();
          let unverifiedCount = 0;
          for (const item of firstWarnings) {
            const roster = classRoster.get(item.classId) ?? [];
            const apiStudent = roster.find((entry: any) => String(entry.StudentID ?? "").trim() === item.id);
            const programId = String(apiStudent?.StudyProgramID ?? "").trim();
            if (!programId) { unverifiedCount += 1; continue; }
            try {
              const response = await fetch(`${API_BASE}/api/academia/bang-diem-sinh-vien`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ p1: item.id, p2: programId }), signal: controller.signal,
              });
              const result = await response.json().catch(() => ({}));
              if (!response.ok || result.ok === false || !Array.isArray(result.body)) { unverifiedCount += 1; continue; }
              const year = result.body.find((entry: any) => String(entry.NamHoc ?? "") === warningYearStudy);
              const term = year?.DanhSachDiem?.find((entry: any) => String(entry.HocKy ?? "") === warningTermId);
              const courses = Array.isArray(term?.DanhSachDiemHK) ? term.DanhSachDiemHK : [];
              const expectedCredits = Number(courses[0]?.TongTC_DK_HK);
              const listedCredits = courses.reduce((sum: number, course: any) => sum + (Number(course.Credits) || 0), 0);
              const allCoursesGraded = courses.length > 0 && Number.isFinite(expectedCredits) && expectedCredits > 0 && listedCredits >= expectedCredits && courses.every((course: any) =>
                [course.DiemTK_10, course.TB_HK_10, course.DiemTK_4, course.TB_HK_4].some((value) =>
                  value != null && String(value).trim() !== "" && Number.isFinite(Number(value)),
                ),
              );
              if (allCoursesGraded) completeTermIds.add(item.id);
            } catch {
              if (!controller.signal.aborted) unverifiedCount += 1;
            }
          }
          if (controller.signal.aborted) return;
          const autoCreated: Record<string, any[]> = {};
          for (const item of firstWarnings) {
            const records = existing[item.id] ?? [];
            if (records.length || !completeTermIds.has(item.id)) continue;
            const reason = `Tự động: GPA ${item.gpa.toFixed(2)} dưới ${item.threshold.toFixed(1)} · ${warningYearStudy} ${warningTermId}`;
            try {
              const response = await fetch(`${API_BASE}/api/admin/canhbao-hocvu`, {
                method: "POST", headers: { "Content-Type": "application/json", ...adminAuthHeaders() },
                body: JSON.stringify({ MSSV: item.id, NamHoc: warningYearStudy, HocKy: warningTermId, MaLopAPI: item.classId, MucDo: 1, GPA: item.gpa, NguyenNhan: reason, Nguon: "HeThong" }),
                signal: controller.signal,
              });
              const result = await response.json().catch(() => ({}));
              if (!response.ok || result.success !== true || !result.warning) {
                if (response.status !== 409) unverifiedCount += 1;
                continue;
              }
              const row = result.warning;
              autoCreated[item.id] = [...records, { MucDo: 1, GhiChu: reason, NgayCanhBao: new Date(row.NgayCanhBao).toISOString(), MaCanhBao: Number(row.MaCanhBao), NamHoc: warningYearStudy, HocKy: warningTermId, GPA: item.gpa, MaLopAPI: item.classId, TrangThaiXuLy: "pending", GhiChuXuLy: "" }];
            } catch {
              if (!controller.signal.aborted) unverifiedCount += 1;
            }
          }
          const ids = Object.keys(autoCreated);
          if (ids.length) {
            setWarningAudit((current) => ({ ...current, ...autoCreated }));
            setWarningLevelOverrides((current) => Object.fromEntries([...Object.entries(current), ...ids.map((id) => [id, 1]) ]));
            setWarningMeta((current) => Object.fromEntries([...Object.entries(current), ...ids.map((id) => [id, { level: 1, createdAt: autoCreated[id][0].NgayCanhBao! }]) ]));
            showToast(`Đã lưu cảnh báo mức 1 vào DB và gửi thông báo cho ${ids.length} sinh viên.`);
          }
          const skippedCount = firstWarnings.length - Object.keys(autoCreated).length;
          if (skippedCount > 0) {
            setWarningAutoInfo(`Có ${skippedCount} sinh viên dưới ngưỡng chưa được cảnh báo tự động vì API chưa xác minh đủ điểm cho tất cả môn trong ${warningYearStudy} · ${warningTermId}${unverifiedCount ? ` (${unverifiedCount} trường hợp không tải/xác định được bảng điểm chi tiết)` : ""}.`);
          }
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setWarningGradeRows([]);
          setWarningGradeError(cause instanceof Error ? cause.message : "Không tải được dữ liệu điểm từ API.");
        }
      } finally {
        if (!controller.signal.aborted) setWarningGradeLoading(false);
      }
    };
    void loadWarningGrades();
    return () => controller.abort();
  }, [API_BASE, classFilter, warningYearStudy, warningTermId]);

  useEffect(() => {
    const controller = new AbortController();
    const loadMetadata = async () => {
      try {
        setWarningWorkflow(readWarningStore("academic-warning-workflow-v1", {}));
        setWarningMeta(readWarningStore("academic-warning-meta-v1", {}));
      } catch (error) {
        if (!controller.signal.aborted) console.error("Không tải được lịch sử xử lý cảnh báo:", error);
      }
    };
    void loadMetadata();
    return () => controller.abort();
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  const getCurrentLevel = (student: StudentAccount) =>
    Math.min(
      Math.max(
        Number(warningLevelOverrides[student.id] ?? 0),
        0,
      ),
      3,
    );

  useEffect(() => {
    const targets = warningStudents.filter((student) =>
      [1, 2].includes(Number(warningLevelOverrides[student.id.trim()] ?? 0)) &&
      !warningTranscriptAnalysis[student.id.trim()],
    );
    if (!targets.length) return;
    const controller = new AbortController();
    const loadFailureHistory = async () => {
      const resultByStudent: Record<string, { failedCoursePeriods: Record<string, string[]>; failedByTerm: Record<string, number>; unavailable?: boolean }> = {};
      try {
        const rosters = new Map<string, any[]>();
        const classIds = Array.from(new Set(targets.map((student) => String(student.class ?? "").trim()).filter(Boolean)));
        await Promise.all(classIds.map(async (classId) => {
          try {
            const response = await fetch(`${API_BASE}/api/academia/sinhvien-theo-lop`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ Id: classId }), signal: controller.signal,
            });
            const data = await response.json().catch(() => ({}));
            const rows = Array.isArray(data.body) ? data.body : Array.isArray(data.data) ? data.data : [];
            if (response.ok && data.ok !== false) rosters.set(classId, rows);
          } catch { /* Mark transcript unavailable below; do not create a proposal from missing data. */ }
        }));

        let nextIndex = 0;
        const worker = async () => {
          while (nextIndex < targets.length && !controller.signal.aborted) {
            const student = targets[nextIndex++];
            const id = student.id.trim();
            try {
              const classId = String(student.class ?? "").trim();
              const roster = rosters.get(classId) ?? [];
              const apiStudent = roster.find((row: any) => String(row.StudentID ?? row.StudentId ?? "").trim() === id);
              const cohort = Number(/ITK(\d{2})/.exec(String(student.class ?? ""))?.[1] ?? 0);
              const programId = String(apiStudent?.StudyProgramID ?? apiStudent?.StudyProgramId ?? (cohort ? `CQ${cohort - 24}CT` : ""));
              if (!programId) throw new Error("Không xác định được chương trình đào tạo.");
              const response = await fetch(`${API_BASE}/api/academia/bang-diem-sinh-vien`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ p1: id, p2: programId }), signal: controller.signal,
              });
              const data = await response.json().catch(() => ({}));
              if (!response.ok || data.ok === false || !Array.isArray(data.body)) throw new Error(data.message || "Không tải được bảng điểm chi tiết.");

              const failedPeriodsByCourse = new Map<string, Set<string>>();
              const failedByTerm: Record<string, number> = {};
              for (const year of data.body) {
                const yearStudy = String(year.NamHoc ?? "").trim();
                for (const term of Array.isArray(year.DanhSachDiem) ? year.DanhSachDiem : []) {
                  const termId = String(term.HocKy ?? "").trim();
                  const termKey = `${yearStudy}:${termId}`;
                  for (const course of Array.isArray(term.DanhSachDiemHK) ? term.DanhSachDiemHK : []) {
                    const hasGrade = [course.DiemTK_10, course.TB_HK_10, course.DiemTK_4, course.TB_HK_4].some((value: unknown) => value != null && String(value).trim() !== "");
                    if (!hasGrade) continue;
                    if (apiCoursePassStatus(course) !== false) continue;
                    failedByTerm[termKey] = (failedByTerm[termKey] ?? 0) + 1;
                    const courseCode = String(course.CurriculumID ?? course.MaHP ?? course.StudyUnitID ?? course.CourseID ?? "").trim().toLocaleUpperCase("vi-VN");
                    if (courseCode) {
                      const periods = failedPeriodsByCourse.get(courseCode) ?? new Set<string>();
                      periods.add(termKey);
                      failedPeriodsByCourse.set(courseCode, periods);
                    }
                  }
                }
              }
              resultByStudent[id] = {
                failedCoursePeriods: Object.fromEntries(Array.from(failedPeriodsByCourse, ([course, periods]) => [course, Array.from(periods)])),
                failedByTerm,
              };
            } catch {
              if (!controller.signal.aborted) resultByStudent[id] = { failedCoursePeriods: {}, failedByTerm: {}, unavailable: true };
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(4, targets.length) }, () => worker()));
        if (!controller.signal.aborted && Object.keys(resultByStudent).length) {
          setWarningTranscriptAnalysis((current) => ({ ...current, ...resultByStudent }));
        }
      } catch {
        if (!controller.signal.aborted) {
          for (const student of targets) resultByStudent[student.id.trim()] = { failedCoursePeriods: {}, failedByTerm: {}, unavailable: true };
          setWarningTranscriptAnalysis((current) => ({ ...current, ...resultByStudent }));
        }
      }
    };
    void loadFailureHistory();
    return () => controller.abort();
  }, [API_BASE, warningGradeRows, warningLevelOverrides]);

  const getDisplayLevel = (student: StudentAccount) => {
    const current = getCurrentLevel(student);
    return current > 0 ? current : 1;
  };

  const getAttentionThreshold = (student: StudentAccount) => {
    const year = Number(student.year ?? 0);
    if (year === 1 || year === 2) return 1.4;
    if (year >= 3) return 1.8;
    return null;
  };

  const gradeRowFor = (student: StudentAccount) => warningGradeRows.find((row) => String(row.StudentID).trim() === student.id.trim());
  const termGpaFor = (student: StudentAccount) => {
    const value = gradeRowFor(student)?.AverageScore4;
    return value == null || !Number.isFinite(Number(value)) ? null : Number(value);
  };
  const failedCourseKeyFor = (student: StudentAccount) => `${student.id.trim()}:${warningYearStudy}:${warningTermId}`;
  const failedCountFor = (student: StudentAccount) => {
    const analysis = warningTranscriptAnalysis[student.id.trim()];
    return warningFailedCourseCounts[failedCourseKeyFor(student)] ?? analysis?.failedByTerm[`${warningYearStudy}:${warningTermId}`] ?? null;
  };
  const periodIndex = (yearStudy?: string, termId?: string) => {
    const startYear = Number(String(yearStudy ?? "").slice(0, 4));
    const termNumber = Number(String(termId ?? "").replace(/\D/g, ""));
    return Number.isFinite(startYear) && termNumber >= 1 && termNumber <= 3 ? startYear * 3 + termNumber - 1 : null;
  };
  const hasTwoConsecutivePeriods = (indices: number[]) => {
    const sorted = Array.from(new Set(indices)).sort((a, b) => a - b);
    return sorted.some((value, index) => index > 0 && value - sorted[index - 1] === 1);
  };
  const repeatedFailedCourseCountAfterLevelOne = (student: StudentAccount, activeRecords: typeof warningAudit[string]) => {
    const levelOnePeriods = activeRecords
      .filter((record) => Number(record.MucDo) === 1)
      .map((record) => periodIndex(record.NamHoc, record.HocKy))
      .filter((index): index is number => index != null);
    if (!levelOnePeriods.length) return 0;
    const firstWarningPeriod = Math.min(...levelOnePeriods);
    return Object.values(warningTranscriptAnalysis[student.id.trim()]?.failedCoursePeriods ?? {}).filter((periods) => {
      const afterWarning = periods.map((period) => {
        const [year, term] = period.split(":");
        return periodIndex(year, term);
      }).filter((index): index is number => index != null && index > firstWarningPeriod);
      return new Set(afterWarning).size >= 2;
    }).length;
  };
  const getProposedLevel = (student: StudentAccount) => {
    const current = getCurrentLevel(student);
    const gpa = Number(student.gpa);
    const threshold = getAttentionThreshold(student);
    if (!threshold || student.hasGradedCourses === false) return 0;
    const records = warningAudit[student.id.trim()] ?? [];
    const improvedAt = records.reduce((latest, record) => record.TrangThaiXuLy === "improved" ? Math.max(latest, new Date(record.NgayCapNhat || record.NgayCanhBao || "").getTime()) : latest, 0);
    const activeRecords = records.filter((record) => new Date(record.NgayCanhBao ?? "").getTime() > improvedAt);
    const levelOnePeriods = activeRecords
      .filter((record) => Number(record.MucDo) === 1 && record.GPA != null && Number(record.GPA) < threshold)
      .map((record) => periodIndex(record.NamHoc, record.HocKy))
      .filter((index): index is number => index != null);
    const repeatedFailureCount = repeatedFailedCourseCountAfterLevelOne(student, activeRecords);
    if (current === 1 && (hasTwoConsecutivePeriods(levelOnePeriods) || repeatedFailureCount > 0)) return 2;

    if (current === 2) {
      const levelTwoPeriod = Math.max(-1, ...activeRecords
        .filter((record) => Number(record.MucDo) === 2)
        .map((record) => periodIndex(record.NamHoc, record.HocKy) ?? -1));
      const followingLevelOnePeriods = activeRecords
        .filter((record) => Number(record.MucDo) === 1)
        .map((record) => periodIndex(record.NamHoc, record.HocKy))
        .filter((index): index is number => index != null && index > levelTwoPeriod);
      const repeatedNoImprovement = levelTwoPeriod >= 0 && hasTwoConsecutivePeriods(followingLevelOnePeriods);
      const severeWithMultipleFails = gpa < 1 && (failedCountFor(student) ?? 0) >= 2;
      if (repeatedNoImprovement || severeWithMultipleFails) return 3;
    }
    return 0;
  };

  const isAttentionStudent = (student: StudentAccount) => {
    const currentLevel = getCurrentLevel(student);
    const threshold = getAttentionThreshold(student);
    return (
      student.status !== "graduated" &&
      currentLevel === 0 &&
      student.hasGradedCourses !== false &&
      threshold !== null &&
      (Number(student.gpa) < threshold || (failedCountFor(student) ?? 0) > 0)
    );
  };

  const getReasons = (student: StudentAccount) => {
    const reasons: string[] = [];
    const threshold = getAttentionThreshold(student);

    if (
      getCurrentLevel(student) === 0 &&
      student.hasGradedCourses !== false &&
      threshold !== null &&
      Number(student.gpa) < threshold
    ) {
      reasons.push(
        `GPA tích lũy dưới ${threshold.toFixed(1)} (${Number(student.gpa).toFixed(2)})`,
      );
    }

    const failedCount = failedCountFor(student);
    if (failedCount != null && failedCount > 0) reasons.push(`${failedCount} môn chưa đạt trong dữ liệu API`);

    if (getCurrentLevel(student) > 0) {
      if (student.gpa < 2)
        reasons.push(`GPA dưới 2.0 (${student.gpa.toFixed(2)})`);
      else if (student.gpa < 2.5)
        reasons.push(`GPA thấp (${student.gpa.toFixed(2)})`);
      if ((student.failedCourses ?? 0) > 0)
        reasons.push(`${student.failedCourses} môn điểm F`);
      if ((student.debtCredits ?? 0) >= 10)
        reasons.push(`Nợ ${student.debtCredits} tín chỉ`);
      if ((student.dGrades ?? 0) >= 4)
        reasons.push(`${student.dGrades} môn điểm D`);
      if (reasons.length === 0)
        reasons.push("Đang trong diện cảnh báo trên trình duyệt này");
    }

    const proposedLevel = getProposedLevel(student);
    if (proposedLevel === 2) {
      const records = warningAudit[student.id.trim()] ?? [];
      const improvedAt = records.reduce((latest, record) => record.TrangThaiXuLy === "improved" ? Math.max(latest, new Date(record.NgayCapNhat || record.NgayCanhBao || "").getTime()) : latest, 0);
      const activeRecords = records.filter((record) => new Date(record.NgayCanhBao ?? "").getTime() > improvedAt);
      const repeatedCourseCount = repeatedFailedCourseCountAfterLevelOne(student, activeRecords);
      reasons.push(repeatedCourseCount > 0
        ? `${repeatedCourseCount} môn chưa đạt lặp lại theo bảng điểm API`
        : `GPA dưới ngưỡng trong 2 học kỳ liên tiếp sau mức 1`);
    } else if (proposedLevel === 3) {
      reasons.push(Number(student.gpa) < 1 && (failedCountFor(student) ?? 0) >= 2
        ? `GPA tích lũy dưới 1.0 và có ít nhất 2 môn chưa đạt trong kỳ`
        : `GPA chưa cải thiện trong 2 học kỳ sau khi xác nhận mức 2`);
    }

    return reasons;
  };

  const getLevel = (student: StudentAccount) => {
    const current = getCurrentLevel(student);
    const proposed = getProposedLevel(student);
    if (proposed === 3) return "level-3";
    if (proposed === 2) return "level-2";
    if (current > 0) return `level-${current}`;
    if (isAttentionStudent(student)) return "urgent";
    return "watch";
  };

  // Danh sách đã phát cảnh báo: chỉ dựa trên các cảnh báo lưu cục bộ.
  const issuedStudents = warningStudents.filter(
    (student) =>
      student.status !== "graduated" &&
      student.hasGradedCourses !== false &&
      getCurrentLevel(student) >= 1,
  );

  // Mức 2 cần được theo dõi riêng; sinh viên chưa phát cảnh báo chỉ hiện ở đây
  // khi GPA thấp hơn ngưỡng của năm học.
  const attentionStudents = warningStudents.filter(isAttentionStudent);
  const candidates = [
    ...issuedStudents,
    ...attentionStudents.filter(
      (student) => !issuedStudents.some((item) => item.id === student.id),
    ),
  ];

  const classes = API_CLASS_IDS;

  const tabStudents = subTab === "issued" ? issuedStudents : attentionStudents;

  const filtered = tabStudents.filter((student) => {
    const query = search.trim().toLowerCase();
    return (
      (classFilter === "all" || student.class === classFilter) &&
      (level === "all" || getLevel(student) === level || (level === "proposal-2" && getProposedLevel(student) === 2) || (level === "proposal-3" && getProposedLevel(student) === 3)) &&
      (gpaFilter === "all" || (() => {
        const gpa = Number(student.gpa);
        const hasGpa = student.hasGradedCourses !== false && Number.isFinite(gpa);
        if (gpaFilter === "none") return !hasGpa;
        if (!hasGpa) return false;
        if (gpaFilter === "lt-1.5") return gpa < 1.5;
        if (gpaFilter === "lt-1.8") return gpa < 1.8;
        if (gpaFilter === "lt-2.0") return gpa < 2;
        if (gpaFilter === "lt-2.5") return gpa < 2.5;
        if (gpaFilter === "gte-2.5") return gpa >= 2.5;
        return true;
      })()) &&
      (attentionFilter === "all" ||
        (attentionFilter === "severe" && (getCurrentLevel(student) >= 2 || getProposedLevel(student) === 3 || Number(student.gpa) < 1)) ||
        (attentionFilter === "tracking" && getCurrentLevel(student) === 1) ||
        (attentionFilter === "improved" && warningWorkflow[student.id.trim()]?.status === "improved")) &&
      (!query ||
        student.name.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query))
    );
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / warningPageSize));
  const currentWarningPage = Math.min(warningPage, pageCount);
  const visibleRows = filtered.slice((currentWarningPage - 1) * warningPageSize, currentWarningPage * warningPageSize);
  const visibleIds = visibleRows.map((student) => student.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));
  const selectedWarningTargets = warningStudents.filter(
    (student) =>
      selected.includes(student.id) &&
      getCurrentLevel(student) === 0 &&
      student.status !== "graduated" &&
      student.status !== "dropout",
  );
  const selectedLevelTwoTargets = warningStudents.filter((student) => selected.includes(student.id) && getCurrentLevel(student) === 1 && getProposedLevel(student) === 2);
  const selectedWorkflowTargets = warningStudents.filter((student) => selected.includes(student.id) && getCurrentLevel(student) > 0 && getCurrentLevel(student) < 3);
  const warnedCount = issuedStudents.length;
  const proposedLevelTwoCount = warningStudents.filter((student) => getProposedLevel(student) === 2).length;
  const proposedLevelThreeCount = warningStudents.filter((student) => getProposedLevel(student) === 3).length;
  const improvedCount = Object.values(warningWorkflow).filter((item) => item.status === "improved").length;

  const exportWarningReport = (extension: "doc" | "xls", mimeType: string) => {
    const escape = (value: unknown) => String(value ?? "—").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char] || char);
    const headings = ["MSSV", "Sinh viên", "Lớp", "GPA tích lũy", "GPA học kỳ", "Mức hiện tại", "Đề xuất", "Nguyên nhân", "Trạng thái xử lý", "Ghi chú"];
    const table = `<table border="1"><thead><tr>${headings.map((heading) => `<th>${escape(heading)}</th>`).join("")}</tr></thead><tbody>${filtered.map((student) => {
      const workflow = warningWorkflow[student.id.trim()];
      const proposal = getProposedLevel(student);
      return [student.id, student.name, student.class, Number(student.gpa).toFixed(2), termGpaFor(student)?.toFixed(2) ?? "—", getCurrentLevel(student), proposal ? `Đề xuất mức ${proposal}` : "—", getReasons(student).join("; "), workflow?.status ?? "Chưa cập nhật", workflow?.note ?? ""].map((value) => `<td>${escape(value)}</td>`).join("");
    }).map((line) => `<tr>${line}</tr>`).join("")}</tbody></table>`;
    const html = `<html><head><meta charset="utf-8"></head><body><h2>BÁO CÁO CẢNH BÁO HỌC VỤ</h2><p>${escape(warningYearStudy)} · ${escape(warningTermId)} · ${escape(classFilter === "all" ? "Tất cả lớp" : classFilter)} · ${filtered.length} sinh viên</p>${table}</body></html>`;
    const blob = new Blob(["\ufeff", html], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `canh-bao-hoc-vu-${warningYearStudy}-${warningTermId}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveWorkflowStatus = async () => {
    if (!processingTarget || processingSaving) return;
    setProcessingSaving(true);
    try {
      const studentId = processingTarget.id.trim();
      const latestWarning = [...(warningAudit[studentId] ?? [])]
        .sort((a, b) => new Date(b.NgayCanhBao ?? "").getTime() - new Date(a.NgayCanhBao ?? "").getTime())[0];
      if (!latestWarning?.MaCanhBao) throw new Error("Không tìm thấy bản ghi cảnh báo trong DB cho sinh viên này.");
      const response = await fetch(`${API_BASE}/api/admin/canhbao-hocvu/${latestWarning.MaCanhBao}/xu-ly`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...adminAuthHeaders() },
        body: JSON.stringify({ TrangThaiXuLy: processingStatus, GhiChu: processingNote.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) throw new Error(result.message || "Không lưu được trạng thái xử lý vào DB.");
      if (processingStatus === "improved") {
        setWarningLevelOverrides((current) => ({ ...current, [studentId]: 0 }));
      }
      const updatedAt = result.updatedAt || new Date().toISOString();
      setWarningWorkflow((current) => ({ ...current, [studentId]: { status: processingStatus, note: processingNote.trim(), updatedAt } }));
      setWarningAudit((current) => ({ ...current, [studentId]: (current[studentId] ?? []).map((item) => item.MaCanhBao === latestWarning.MaCanhBao ? { ...item, TrangThaiXuLy: processingStatus, GhiChuXuLy: processingNote.trim(), NgayCapNhat: updatedAt } : item) }));
      showToast("Đã lưu trạng thái và ghi chú xử lý vào DB.");
      setProcessingTarget(null);
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Không lưu được trạng thái xử lý.");
    } finally {
      setProcessingSaving(false);
    }
  };

  const openAcademicDetail = async (student: StudentAccount) => {
    setWarningMenu(null);
    setDetailTarget(student);
    setDetailRows([]);
    setDetailError("");
    setDetailLoading(true);
    try {
      const rosterResponse = await fetch(`${API_BASE}/api/academia/sinhvien-theo-lop`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Id: student.class }),
      });
      const rosterResult = await rosterResponse.json().catch(() => ({}));
      const roster = Array.isArray(rosterResult.body) ? rosterResult.body : Array.isArray(rosterResult.data) ? rosterResult.data : [];
      const apiStudent = roster.find((item: any) => String(item.StudentID ?? "").trim() === student.id.trim());
      const cohort = Number(/ITK(\d{2})/.exec(String(student.class ?? ""))?.[1] ?? 0);
      const programId = String(apiStudent?.StudyProgramID ?? (cohort ? `CQ${cohort - 24}CT` : ""));
      if (!apiStudent?.StudyProgramID && !/^CQ\d{2}CT/.test(programId)) throw new Error("Không xác định được chương trình đào tạo của sinh viên.");
      const response = await fetch(`${API_BASE}/api/academia/bang-diem-sinh-vien`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p1: student.id, p2: programId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.message || "Không tải được bảng điểm chi tiết.");
      const years = Array.isArray(result.body) ? result.body : [];
      const courses = years.flatMap((year: any) => Array.isArray(year.DanhSachDiem) ? year.DanhSachDiem.flatMap((term: any) => Array.isArray(term.DanhSachDiemHK) ? term.DanhSachDiemHK.map((course: any) => ({ ...course, _year: year.NamHoc, _term: term.HocKy })) : []) : []);
      setDetailRows(courses);
      const selectedTermCourses = courses.filter((course: any) => String(course.YearStudy || course._year || "") === warningYearStudy && String(course.TermID || course._term || "") === warningTermId);
      const failedCount = selectedTermCourses.filter((course: any) => apiCoursePassStatus(course) === false).length;
      setWarningFailedCourseCounts((current) => ({ ...current, [failedCourseKeyFor(student)]: failedCount }));
    } catch (cause) {
      setDetailError(cause instanceof Error ? cause.message : "Không tải được chi tiết cảnh báo.");
    } finally {
      setDetailLoading(false);
    }
  };

  const updateWarningStatus = (
    student: StudentAccount,
    status: "active" | "warning",
  ) => {
    setProcessingTarget(student);
    setProcessingStatus(status === "active" ? "improved" : "supporting");
    setProcessingNote(status === "active" ? "Đã xác nhận sinh viên cải thiện kết quả." : "Tiếp tục theo dõi và hỗ trợ sinh viên.");
    setSelected((current) => current.filter((id) => id !== student.id));
  };

  const openWarningForm = async (
    student: StudentAccount,
    continueQueue = false,
  ) => {
    setWarningMenu(null);
    if (!continueQueue) setWarningQueue([]);
    setWarningTarget(student);
    setWarningHistory([]);
    setWarningNote("");
    setWarningLoading(true);

    try {
      setWarningHistory(warningAudit[student.id.trim()] ?? []);
    } catch (error) {
      console.error("❌ Lỗi lấy lịch sử cảnh báo:", error);
      setWarningQueue([]);
      showToast("Không đọc được lịch sử cảnh báo đã lưu trên trình duyệt.");
    } finally {
      setWarningLoading(false);
    }
  };

  const nextWarningLevel = Math.min(
    getCurrentLevel(warningTarget ?? ({ warningLevel: 0 } as StudentAccount)) + 1,
    4,
  );
  const localWarningLevel = (studentId: string) => {
    try {
      const history = JSON.parse(localStorage.getItem("academic-warning-history-v1") || "{}");
      return (history[studentId.trim()] ?? []).reduce((max: number, item: any) => Math.max(max, Number(item.MucDo) || 0), 0);
    } catch { return 0; }
  };

  const sendWarning = async () => {
    if (!warningTarget || warningSaving || nextWarningLevel > 3) return;

    setWarningSaving(true);
    try {
      const savedLevel = nextWarningLevel;
      if (savedLevel >= 2 && getProposedLevel(warningTarget) !== savedLevel) {
        showToast(`Chưa đủ điều kiện từ API và lịch sử DB để xác nhận mức ${savedLevel}.`);
        return;
      }
      const reason = warningNote.trim() || `Admin ghi nhận cảnh báo học vụ mức ${savedLevel} cho học kỳ ${warningYearStudy} · ${warningTermId}.`;
      const response = await fetch(`${API_BASE}/api/admin/canhbao-hocvu`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminAuthHeaders() },
        body: JSON.stringify({
          MSSV: warningTarget.id.trim(),
          NamHoc: warningYearStudy,
          HocKy: warningTermId,
          MaLopAPI: warningTarget.class,
          MucDo: savedLevel,
          GPA: Number.isFinite(Number(warningTarget.gpa)) ? Number(warningTarget.gpa) : null,
          NguyenNhan: reason,
          Nguon: "Admin",
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !result.warning) {
        throw new Error(result.message || "Không lưu được cảnh báo học vụ vào DB.");
      }
      const savedRow = result.warning;
      const savedStatus: StudentAccount["status"] =
        savedLevel >= 3 ? "suspended" : "warning";

      setWarningLevelOverrides((current) => ({
        ...current,
        [warningTarget.id]: savedLevel,
      }));
      setSubTab(savedLevel === 2 ? "attention" : "issued");
      setLevel("all");

      const record = {
        MucDo: savedLevel,
        GhiChu: reason,
        NgayCanhBao: savedRow.NgayCanhBao ? new Date(savedRow.NgayCanhBao).toISOString() : new Date().toISOString(),
        MaCanhBao: Number(savedRow.MaCanhBao),
        NamHoc: warningYearStudy,
        HocKy: warningTermId,
        GPA: Number.isFinite(Number(savedRow.GPA)) ? Number(savedRow.GPA) : Number(warningTarget.gpa),
        MaLopAPI: warningTarget.class,
        TrangThaiXuLy: String(savedRow.TrangThaiXuLy ?? "pending"),
        GhiChuXuLy: "",
      };
      setWarningAudit((current) => ({ ...current, [warningTarget.id.trim()]: [...(current[warningTarget.id.trim()] ?? []), record] }));
      setWarningHistory((prev) => [...prev, record]);
      setWarningMeta((current) => ({ ...current, [warningTarget.id.trim()]: { level: savedLevel, createdAt: record.NgayCanhBao! } }));
      setWarningTarget({
        ...warningTarget,
        warningLevel: savedLevel,
        status: savedStatus,
      });
      setWarningNote("");
      showToast(savedLevel === 3
        ? "Đã lưu cảnh báo mức 3, khóa tài khoản và gửi thông báo cho sinh viên."
        : `Đã lưu cảnh báo mức ${savedLevel} và gửi thông báo cho sinh viên.`);
      const [nextStudentId, ...remainingQueue] = warningQueue;
      if (nextStudentId) {
        const nextStudent = warningStudents.find(
          (student) => student.id === nextStudentId,
        );
        if (nextStudent) {
          setWarningQueue(remainingQueue);
          void openWarningForm(nextStudent, true);
        } else {
          setWarningQueue([]);
          setWarningTarget(null);
          showToast("Không tìm thấy sinh viên tiếp theo trong danh sách.");
        }
      } else {
        setWarningQueue([]);
        setWarningTarget(null);
      }
    } catch (error) {
      console.error("❌ Lỗi gửi cảnh báo:", error);
      showToast(
        error instanceof Error ? error.message : "Gửi cảnh báo thất bại.",
      );
    } finally {
      setWarningSaving(false);
    }
  };

  const issueSelectedWarnings = () => {
    const targets = selectedWarningTargets;
    setSelected([]);
    if (targets.length === 0) {
      showToast("Chọn ít nhất một sinh viên chưa có cảnh báo để gửi mức 1.");
      return;
    }
    setWarningQueue(targets.slice(1).map((student) => student.id));
    void openWarningForm(targets[0], true);
  };

  const confirmSelectedLevelTwo = () => {
    const targets = selectedLevelTwoTargets;
    if (!targets.length) return;
    setSelected([]);
    setWarningQueue(targets.slice(1).map((student) => student.id));
    void openWarningForm(targets[0], true);
  };

  const openSelectedWorkflow = () => {
    const target = selectedWorkflowTargets[0];
    if (!target) return;
    setProcessingTarget(target);
    setProcessingStatus("contacted");
    setProcessingNote("");
  };

  return (
    <div className="ad-page ad-warning-page">
      {(warningGradeError || academicGradesError) && <div role="alert" className="ad-warning-alert error">Không tải được kết quả học tập từ API đào tạo: {warningGradeError || academicGradesError}</div>}
      {warningPersistenceError && <div role="alert" className="ad-warning-alert error">Không đồng bộ được lịch sử cảnh báo từ DB: {warningPersistenceError}</div>}
      {warningAutoInfo && <div role="status" className="ad-warning-alert caution">{warningAutoInfo}</div>}
      {(warningGradeLoading || academicGradesLoading) && <div role="status" className="ad-warning-loading">Đang tải và đối chiếu điểm học kỳ...</div>}
      <div className="ad-warning-stats">
        <div><strong className="primary">{warnedCount}</strong><b>Đang cảnh báo</b><span>Mức 1, 2 hoặc 3 đã ghi nhận</span></div>
        <div><strong className="orange">{proposedLevelTwoCount}</strong><b>Đề xuất mức 2</b><span>Chờ admin xem xét</span></div>
        <div><strong className="red">{proposedLevelThreeCount}</strong><b>Đề xuất mức 3</b><span>Chờ admin ghi nhận</span></div>
        <div><strong className="green">{improvedCount}</strong><b>Đã cải thiện</b><span>Lưu trên trình duyệt này</span></div>
      </div>
      <SubTabs
        className="ad-warning-tabs"
        tabs={[
          {
            id: "attention",
            label: `Sinh viên cần được chú ý (${attentionStudents.length})`,
          },
          { id: "issued", label: `Đang cảnh báo (${warnedCount})` },
        ]}
        active={subTab}
        onChange={(id) => {
          setSubTab(id as "issued" | "attention");
          setSelected([]);
          setWarningQueue([]);
          setWarningMenu(null);
        }}
      />

      <div className="ad-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="ad-warning-toolbar">
          <div>
            <h3 className="ad-card-title">
              {subTab === "issued"
                ? `Danh sách cảnh báo (${filtered.length})`
                : `Danh sách sinh viên cần được chú ý (${filtered.length})`}
            </h3>
            <p>Chọn sinh viên để xử lý hàng loạt hoặc dùng nút thao tác ở từng dòng.</p>
          </div>
        </div>
        <div className="ad-warning-filter-panel">
          <div className="ad-warning-filters">
            <input
              className="ad-search"
              placeholder="Tìm tên, MSSV, email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className="ad-select-sm"
              value={classFilter}
              onChange={(event) => setClassFilter(event.target.value)}
            >
              <option value="all">Tất cả lớp</option>
              {classes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className="ad-select-sm"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
            >
              <option value="all">Tất cả mức độ</option>
              <option value="level-1">Mức độ 1</option>
              <option value="level-2">Mức độ 2</option>
              <option value="level-3">Mức độ 3</option>
              <option value="proposal-2">Đề xuất mức 2</option>
              <option value="proposal-3">Đề xuất mức 3</option>
              <option value="urgent">Chưa cảnh báo - khẩn cấp</option>
              <option value="warning">Chưa cảnh báo - cảnh báo</option>
              <option value="watch">Theo dõi</option>
            </select>
            <select className="ad-select-sm" aria-label="Phân loại cảnh báo" value={attentionFilter} onChange={(event) => setAttentionFilter(event.target.value)}>
              <option value="all">Mọi trạng thái</option><option value="severe">Nghiêm trọng</option><option value="tracking">Cần theo dõi</option><option value="improved">Đã cải thiện</option>
            </select>
            <select className="ad-select-sm" aria-label="Lọc theo GPA tích lũy" value={gpaFilter} onChange={(event) => setGpaFilter(event.target.value)}>
              <option value="all">Tất cả GPA</option>
              <option value="lt-1.5">GPA dưới 1.5</option>
              <option value="lt-1.8">GPA dưới 1.8</option>
              <option value="lt-2.0">GPA dưới 2.0</option>
              <option value="lt-2.5">GPA dưới 2.5</option>
              <option value="gte-2.5">GPA từ 2.5</option>
              <option value="none">Chưa có GPA</option>
            </select>
          </div>
          <div className="ad-warning-export-row">
            <button className="ad-btn-outline" onClick={() => setReportDialog(true)} disabled={!filtered.length}>Xuất báo cáo</button>
          </div>
          {selected.length > 0 && <div className="ad-warning-bulk-bar"><strong>{selected.length} sinh viên đã chọn</strong>{selectedWarningTargets.length > 0 && <button className="ad-btn-primary" onClick={issueSelectedWarnings}>Gửi mức 1 ({selectedWarningTargets.length})</button>}{selectedLevelTwoTargets.length > 0 && <button className="ad-btn-primary amber" onClick={confirmSelectedLevelTwo}>Xác nhận mức 2 ({selectedLevelTwoTargets.length})</button>}{selectedWorkflowTargets.length > 0 && <button className="ad-btn-outline" onClick={openSelectedWorkflow}>Cập nhật xử lý</button>}<button className="ad-btn-ghost" onClick={() => setSelected([])}>Bỏ chọn</button></div>}
        </div>

        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th className="ad-warning-check-cell"><input type="checkbox" aria-label="Chọn tất cả sinh viên đang hiển thị" checked={allVisibleSelected} onChange={() => setSelected((current) => allVisibleSelected ? current.filter((id) => !visibleIds.includes(id)) : Array.from(new Set([...current, ...visibleIds])))} /></th>
                <th>Sinh viên</th>
                <th>Lớp</th>
                <th>GPA</th>
                <th>GPA HK</th>
                <th>Nguyên nhân</th>
                <th>Mức độ</th>
                <th>Xử lý</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="ad-warning-empty"
                  >
                    Không có sinh viên phù hợp với bộ lọc.
                  </td>
                </tr>
              )}
              {visibleRows.map((student) => {
                const riskLevel = getLevel(student);
                const currentLevel = getCurrentLevel(student);
                const proposedLevel = getProposedLevel(student);

                return (
                  <tr
                    key={student.id}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setWarningMenu({
                        x: event.clientX,
                        y: event.clientY,
                        student,
                      });
                    }}
                    style={{ cursor: "context-menu" }}
                  >
                    <td className="ad-warning-check-cell"><input type="checkbox" aria-label={`Chọn ${student.name}`} checked={selected.includes(student.id)} onChange={() => setSelected((current) => current.includes(student.id) ? current.filter((id) => id !== student.id) : [...current, student.id])} /></td>
                    <td>
                      <strong className="ad-warning-student">
                        {student.name}
                      </strong>
                      <span className="ad-code">{student.id}</span>
                    </td>
                    <td>
                      <span className="ad-warning-faculty">
                        {student.class || "Chưa cập nhật"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`ad-score ${student.hasGradedCourses === false ? "" : student.gpa < 2.5 ? "bad" : "ok"}`}
                      >
                        {student.hasGradedCourses === false ? "—" : student.gpa.toFixed(2)}
                      </span>
                      {!student.hasGradedCourses && <small className="ad-warning-no-score">chưa có điểm</small>}
                    </td>
                    <td>{termGpaFor(student)?.toFixed(2) ?? "—"}</td>
                    <td>
                      <div className="ad-warning-reasons">
                        {getReasons(student).length > 0 ? (
                          getReasons(student).map((reason) => (
                            <span key={reason}>{reason}</span>
                          ))
                        ) : (
                          <span>Đang trong diện cảnh báo</span>
                        )}
                      </div>
                    </td>
                    <td>
                      {currentLevel > 0 ? (
                        <span className={`ad-risk-pill ${riskLevel.includes("3") ? "urgent" : riskLevel.includes("2") ? "warning" : "watch"}`}>
                          {proposedLevel ? `Đề xuất mức ${proposedLevel}` : `Mức độ ${currentLevel}`}
                        </span>
                      ) : (
                        <span
                          className="ad-code"
                          style={{ background: "#f3f4f6", color: "#9ca3af" }}
                        >
                          Chưa phát
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`ad-pill ${warningWorkflow[student.id.trim()]?.status === "improved" ? "done" : warningWorkflow[student.id.trim()]?.status === "supporting" ? "active" : "warning"}`}>
                        {warningWorkflow[student.id.trim()]?.status === "contacted" ? "Đã liên hệ" : warningWorkflow[student.id.trim()]?.status === "supporting" ? "Đang hỗ trợ" : warningWorkflow[student.id.trim()]?.status === "improved" ? "Đã cải thiện" : "Chưa cập nhật"}
                      </span>
                    </td>
                    <td>
                      <div className="ad-warning-row-actions">
                        <button className="ad-act-btn edit" onClick={() => { setProcessingTarget(student); setProcessingStatus("contacted"); setProcessingNote(""); }}>Xử lý</button>
                        <button className="ad-warning-more-button" aria-label={`Thêm thao tác cho ${student.name}`} onClick={(event) => setWarningMenu({ x: event.clientX, y: event.clientY, student })}>···</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="ad-warning-pagination">
          <span>Hiển thị {filtered.length ? (currentWarningPage - 1) * warningPageSize + 1 : 0}–{Math.min(currentWarningPage * warningPageSize, filtered.length)} trong {filtered.length} sinh viên</span>
          <div><button disabled={currentWarningPage <= 1} onClick={() => setWarningPage((page) => Math.max(1, page - 1))}>‹</button><b>{currentWarningPage}</b><span>/ {pageCount}</span><button disabled={currentWarningPage >= pageCount} onClick={() => setWarningPage((page) => Math.min(pageCount, page + 1))}>›</button></div>
        </div>
      </div>

      {warningMenu && (
        <div
          className="ad-warning-context-menu"
          ref={(node) => {
            warningMenuRef.current = node;
            if (node) {
              const rect = node.getBoundingClientRect();
              const x = Math.min(
                warningMenu.x,
                window.innerWidth - rect.width - 8,
              );
              const y = Math.min(
                warningMenu.y,
                window.innerHeight - rect.height - 8,
              );
              node.style.left = `${Math.max(8, x)}px`;
              node.style.top = `${Math.max(8, y)}px`;
            }
          }}
          style={{
            position: "fixed",
            zIndex: 10000,
            minWidth: 190,
            padding: 8,
            borderRadius: 10,
            left: warningMenu.x,
            top: warningMenu.y,
          }}
          onClick={() => setWarningMenu(null)}
        >
          {getCurrentLevel(warningMenu.student) === 0 && (
            <button
              className="ad-warning-context-action warning"
              style={{ color: "#d97706" }}
              onClick={() => void openWarningForm(warningMenu.student)}
            >
              <span>⚠️</span> Gửi cảnh báo mức 1
            </button>
          )}

          {getCurrentLevel(warningMenu.student) === 1 && (
            <button
              className="ad-warning-context-action warning"
              style={{ color: "#c2410c" }}
              disabled={getProposedLevel(warningMenu.student) !== 2}
              title={getProposedLevel(warningMenu.student) === 2 ? "Xác nhận và gửi cảnh báo mức 2" : "Chưa đủ điều kiện theo dữ liệu học tập để đề xuất mức 2"}
              onClick={() => void openWarningForm(warningMenu.student)}
            >
              <span>⚠️</span> Gửi cảnh báo mức 2
            </button>
          )}

          {getCurrentLevel(warningMenu.student) === 2 && (
            <button
              className="ad-warning-context-action warning"
              style={{ color: "#b91c1c" }}
              disabled={getProposedLevel(warningMenu.student) !== 3}
              title={getProposedLevel(warningMenu.student) === 3 ? "Xác nhận mức 3, khóa tài khoản và gửi thông báo" : "Chưa đủ điều kiện theo dữ liệu học tập để đề xuất mức 3"}
              onClick={() => void openWarningForm(warningMenu.student)}
            >
              <span>🔒</span> Gửi cảnh báo mức 3 · khóa tài khoản
            </button>
          )}

          <button className="ad-warning-context-action" onClick={() => void openAcademicDetail(warningMenu.student)}>
            <span>▤</span> Chi tiết học tập
          </button>
          <button className="ad-warning-context-action" onClick={() => { setProcessingTarget(warningMenu.student); setProcessingStatus("contacted"); setProcessingNote(""); }}>
            <span>✎</span> Cập nhật xử lý
          </button>
          <button className="ad-warning-context-action" onClick={() => onSendStudentNotice(warningMenu.student)}>
            <span>✉</span> Gửi thông báo riêng
          </button>

          {getCurrentLevel(warningMenu.student) > 0 &&
            getCurrentLevel(warningMenu.student) < 3 &&
            warningWorkflow[warningMenu.student.id.trim()]?.status !== "improved" && (
              <button
                className="ad-warning-context-action"
                onClick={() =>
                  updateWarningStatus(warningMenu.student, "active")
                }
              >
                <span>✓</span> Đã cải thiện
              </button>
            )}

          {warningWorkflow[warningMenu.student.id.trim()]?.status === "improved" && (
            <button
              className="ad-warning-context-action"
              onClick={() =>
                updateWarningStatus(warningMenu.student, "warning")
              }
            >
              <span>↩</span> Hoàn tác
            </button>
          )}
        </div>
      )}

      {processingTarget && (
        <div className="ad-modal-bg" onClick={() => !processingSaving && setProcessingTarget(null)}>
          <div className="ad-modal" style={{ maxWidth: 520, width: "94vw" }} onClick={(event) => event.stopPropagation()}>
            <div className="ad-modal-header"><div><h3 style={{ margin: 0 }}>Theo dõi xử lý cảnh báo</h3><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem" }}>{processingTarget.name} · {processingTarget.id}</p></div><button className="ad-modal-close" onClick={() => !processingSaving && setProcessingTarget(null)}>✕</button></div>
            <div className="ad-modal-body">
              <label style={{ display: "block", fontWeight: 700, fontSize: ".82rem", marginBottom: 7 }}>Trạng thái xử lý</label>
              <select className="ad-select-sm" style={{ width: "100%", marginBottom: 14 }} value={processingStatus} onChange={(event) => setProcessingStatus(event.target.value)}>
                <option value="contacted">Đã liên hệ</option><option value="supporting">Đang hỗ trợ</option><option value="improved">Đã cải thiện</option>
              </select>
              <label style={{ display: "block", fontWeight: 700, fontSize: ".82rem", marginBottom: 7 }}>Ghi chú và ngày cập nhật</label>
              <textarea className="ad-form-input" rows={4} style={{ width: "100%", resize: "vertical", fontFamily: "inherit" }} placeholder="Ghi nội dung đã trao đổi hoặc kế hoạch hỗ trợ..." value={processingNote} onChange={(event) => setProcessingNote(event.target.value)} />
              <div style={{ marginTop: 8, color: "#64748b", fontSize: ".78rem" }}>Ngày cập nhật sẽ được lưu tự động khi bấm Lưu.</div>
            </div>
            <div className="ad-modal-footer"><button className="ad-btn-outline" onClick={() => setProcessingTarget(null)} disabled={processingSaving}>Hủy</button><button className="ad-btn-primary" onClick={() => void saveWorkflowStatus()} disabled={processingSaving}>{processingSaving ? "Đang lưu..." : "Lưu xử lý"}</button></div>
          </div>
        </div>
      )}

      {detailTarget && (
        <div className="ad-modal-bg" onClick={() => setDetailTarget(null)}>
          <div className="ad-modal" style={{ maxWidth: 1100, width: "96vw" }} onClick={(event) => event.stopPropagation()}>
            <div className="ad-modal-header"><div><h3 style={{ margin: 0 }}>Chi tiết cảnh báo học vụ</h3><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem" }}>{detailTarget.name} · {detailTarget.id} · {detailTarget.class}</p></div><button className="ad-modal-close" onClick={() => setDetailTarget(null)}>✕</button></div>
            <div className="ad-modal-body">
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                <span className="ad-risk-pill warning">Mức hiện tại: {getCurrentLevel(detailTarget) || "Chưa phát"}</span>
                <span className="ad-risk-pill watch">GPA tích lũy: {Number(detailTarget.gpa).toFixed(2)}</span>
                <span className="ad-risk-pill watch">GPA {warningTermId}: {termGpaFor(detailTarget)?.toFixed(2) ?? "—"}</span>
                <span className="ad-risk-pill urgent">Môn chưa đạt ({warningTermId}): {failedCountFor(detailTarget) ?? "chưa có dữ liệu"}</span>
                <span className="ad-risk-pill urgent">{getReasons(detailTarget).join(" · ") || "Không có nguyên nhân tự động"}</span>
              </div>
              {detailLoading && <p>Đang tải bảng điểm các học kỳ...</p>}
              {detailError && <p role="alert" style={{ color: "#b91c1c" }}>{detailError}</p>}
              {!detailLoading && !detailError && detailRows.length === 0 && <p style={{ color: "#64748b", textAlign: "center", padding: 24 }}>API chưa trả về học phần nào cho sinh viên này.</p>}
              {!detailLoading && detailRows.length > 0 && <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>Năm học</th><th>Học kỳ</th><th>Mã HP</th><th>Tên HP</th><th>TC</th><th>Điểm hệ 10</th><th>Điểm hệ 4</th><th>Kết quả</th></tr></thead><tbody>{detailRows.map((course, index) => { const status = apiCoursePassStatus(course); const courseName = plainApiText(course.CurriculumName || course.CurriculumNamePrint) || "—"; return <tr key={`${course.StudyUnitID ?? course.CurriculumID ?? index}-${index}`}><td>{course.YearStudy || course._year || "—"}</td><td>{course.TermID || course._term || "—"}</td><td>{course.StudyUnitID || course.CurriculumID || "—"}</td><td>{courseName}</td><td>{course.Credits ?? "—"}</td><td>{course.DiemTK_10 ?? course.TB_HK_10 ?? "—"}</td><td>{course.DiemTK_4 ?? course.TB_HK_4 ?? "—"}</td><td>{status === true ? "Đạt" : status === false ? "Chưa đạt" : "Chưa có điểm"}</td></tr>; })}</tbody></table></div>}
              {warningWorkflow[detailTarget.id.trim()] && <div style={{ marginTop: 14, padding: 12, borderRadius: 9, background: "#f8fafc", color: "#475569", fontSize: ".82rem" }}><strong>Trạng thái xử lý:</strong> {warningWorkflow[detailTarget.id.trim()].status} · {warningWorkflow[detailTarget.id.trim()].updatedAt ? new Date(warningWorkflow[detailTarget.id.trim()].updatedAt!).toLocaleString("vi-VN") : ""}<div>{warningWorkflow[detailTarget.id.trim()].note}</div></div>}
            </div>
          </div>
        </div>
      )}

      {reportDialog && (
        <div className="ad-modal-bg" onClick={() => setReportDialog(false)}>
          <div className="ad-modal" style={{ maxWidth: 430, width: "92vw" }} onClick={(event) => event.stopPropagation()}>
            <div className="ad-modal-header"><div><h3 style={{ margin: 0 }}>Xuất báo cáo cảnh báo</h3><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem" }}>Theo bộ lọc đang chọn</p></div><button className="ad-modal-close" onClick={() => setReportDialog(false)}>✕</button></div>
            <div className="ad-modal-body"><p>{filtered.length} sinh viên · {classFilter === "all" ? "Tất cả lớp" : classFilter} · {warningYearStudy} · {warningTermId}</p><div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><button className="ad-btn-outline" onClick={() => { setReportDialog(false); exportWarningReport("doc", "application/msword"); }}>Xuất Word</button><button className="ad-btn-primary" onClick={() => { setReportDialog(false); exportWarningReport("xls", "application/vnd.ms-excel"); }}>Xuất Excel</button></div></div>
          </div>
        </div>
      )}

      {warningTarget && (
        <div
          className="ad-modal-bg"
          onClick={() => {
            if (!warningSaving) {
              setWarningQueue([]);
              setWarningTarget(null);
            }
          }}
        >
          <div
            className="ad-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 560,
              maxHeight: "calc(100vh - 32px)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div className="ad-modal-header">
              <h3>⚠️ Cảnh báo học vụ</h3>
              <button
                className="ad-modal-close"
                onClick={() => {
                  if (!warningSaving) {
                    setWarningQueue([]);
                    setWarningTarget(null);
                  }
                }}
              >
                ✕
              </button>
            </div>
            <div
              className="ad-modal-body"
              style={{
                overflowY: "auto",
                flex: "1 1 auto",
                minHeight: 0,
              }}
            >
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
                  {warningTarget.name}
                </div>
                <div
                  style={{
                    fontSize: "0.78rem",
                    color: "#b45309",
                    marginTop: 2,
                  }}
                >
                  MSSV: {warningTarget.id} · {warningTarget.faculty}
                </div>
              </div>
              <div style={{ display: "grid", gap: 6, marginBottom: 16 }}>
                {[
                  {
                    level: 1,
                    title: "Cảnh báo tự động theo GPA",
                    desc: "Khi GPA tích lũy dưới ngưỡng năm học; cảnh báo được lưu trong SQL Server và gửi đến sinh viên.",
                  },
                  {
                    level: 2,
                    title: "Cần theo dõi",
                    desc: "Gợi ý khi GPA tiếp tục thấp; admin kiểm tra và xác nhận mức này.",
                  },
                  {
                    level: 3,
                    title: "Đề xuất khóa tài khoản",
                    desc: "Admin xác nhận; hệ thống lưu cảnh báo, khóa tài khoản sinh viên và gửi thông báo.",
                  },
                ].map((row) => {
                  const isActive = nextWarningLevel === row.level;
                  const isPast = nextWarningLevel > row.level;
                  return (
                    <div
                      key={row.level}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "60px 1fr",
                        gap: 10,
                        padding: "8px 11px",
                        borderRadius: 8,
                        background: isActive ? "#fffbeb" : "#f8fafc",
                        border: isActive
                          ? "1px solid #fcd34d"
                          : "1px solid #eef2f7",
                        opacity: isPast ? 0.55 : 1,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: "0.76rem",
                          color:
                            row.level >= 3
                              ? "#dc2626"
                              : isActive
                                ? "#d97706"
                                : "#94a3b8",
                        }}
                      >
                        Mức {row.level}
                      </span>
                      <div>
                        <div
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: "#374151",
                          }}
                        >
                          {row.title}
                        </div>
                        <div
                          style={{
                            fontSize: "0.74rem",
                            color: "#64748b",
                            marginTop: 1,
                          }}
                        >
                          {row.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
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
                      value={warningNote}
                      onChange={(e) => setWarningNote(e.target.value)}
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
                      <strong>Mức độ 3:</strong> chỉ ghi nhận mức cảnh báo trên trình duyệt này; không khóa tài khoản máy chủ khi đã ngắt DB.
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
            <div
              className="ad-modal-footer"
              style={{ flexShrink: 0, background: "#fff" }}
            >
              <button
                className="ad-btn-ghost"
                onClick={() => {
                  if (!warningSaving) {
                    setWarningQueue([]);
                    setWarningTarget(null);
                  }
                }}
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
                      ? "Ghi nhận Mức độ 3"
                      : `Gửi Mức độ ${nextWarningLevel}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── STUDENTS PAGE ── */
const API_CLASS_IDS = [
  "ITK46A", "ITK46B", "ITK47A", "ITK47B", "ITK47C",
  "ITK48A", "ITK48B", "ITK49A", "ITK49B", "ITK49C",
];

function academicNumber(value: unknown): number | null {
  if (value == null || String(value).trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function plainApiText(value: unknown): string {
  return String(value ?? "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?\s*>/gi, " ")
    .replace(/<\/?[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function apiCoursePassStatus(course: any): boolean | null {
  const marker = String(course.IsPass ?? "").trim().toLocaleLowerCase("vi-VN");
  if (["x", "1", "true", "yes", "đạt", "dat"].includes(marker)) return true;
  if (["0", "false", "no", "f", "fail", "không đạt", "khong dat"].includes(marker)) return false;
  const score10 = academicNumber(course.DiemTK_10 ?? course.TB_HK_10);
  if (score10 != null) return score10 >= 4;
  const score4 = academicNumber(course.DiemTK_4 ?? course.TB_HK_4);
  if (score4 != null) return score4 >= 1;
  return null;
}

type AcademicGradeRow = {
  StudentID: string;
  FirstName?: string;
  HoLot?: string;
  LastName?: string;
  AverageScore4?: number | null;
  AverageGatherScore4?: number | null;
  AverageGatherScore?: number | null;
  STC?: number | null;
  ClassStudentID: string;
};

function mergeAcademicWarningStudents(
  gradeRows: AcademicGradeRow[],
): StudentAccount[] {
  return gradeRows.map((row) => {
    const id = String(row.StudentID ?? "").trim();
    const cohort = Number(/ITK(\d{2})/.exec(row.ClassStudentID)?.[1] ?? 0);
    const rawGpa = row.AverageGatherScore4;
    const hasGpa = rawGpa != null && String(rawGpa).trim() !== "" && Number.isFinite(Number(rawGpa));
    const apiGpa = hasGpa ? Number(rawGpa) : 0;
    return {
      id,
      name: [row.FirstName, row.HoLot, row.LastName].filter(Boolean).join(" ") || id,
      email: "",
      password: "",
      major: "",
      faculty: "",
      year: cohort ? Math.max(1, Math.min(4, 50 - cohort)) : 0,
      gpa: Number.isFinite(apiGpa) ? apiGpa : 0,
      hasGradedCourses: hasGpa,
      credits: Number(row.STC ?? 0),
      attendance: 100,
      class: row.ClassStudentID,
      failedCourses: 0,
      debtCredits: 0,
      dGrades: 0,
      warningLevel: 0,
      status: "active",
      createdAt: "",
    } as StudentAccount;
  });
}

function StudentsPage({
  students,
  academicGrades,
  faculties,
  majors,
  classGroups,
  onSendStudentNotice,
  onAdd,
  onUpdate,
  onDelete,
}: {
  students: StudentAccount[];
  academicGrades: AcademicGradeRow[];
  faculties: Faculty[];
  majors: Major[];
  classGroups: ClassGroup[];
  onSendStudentNotice: (student: StudentAccount) => void;
  onAdd: (s: StudentAccount) => Promise<boolean> | void;
  onUpdate: (s: StudentAccount) => Promise<boolean> | void;
  onDelete: (id: string) => void;
}) {
  const [apiClassId, setApiClassId] = useState("all");
  const [apiStudents, setApiStudents] = useState<any[]>([]);
  const [apiStudentSearch, setApiStudentSearch] = useState("");
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [apiReloadKey, setApiReloadKey] = useState(0);
  const [showApiStudentExport, setShowApiStudentExport] = useState(false);
  const [apiContextMenu, setApiContextMenu] = useState<{ x: number; y: number; student: any } | null>(null);
  const [apiDetailStudent, setApiDetailStudent] = useState<any | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const loadClassRoster = async () => {
      setApiLoading(true);
      setApiError("");
      try {
        const classIds = apiClassId === "all" ? API_CLASS_IDS : [apiClassId];
        const rosters = await Promise.all(classIds.map(async (classId) => {
          const response = await fetch(
            `http://${window.location.hostname}:5000/api/academia/sinhvien-theo-lop`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ Id: classId }),
              signal: controller.signal,
            },
          );
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.ok === false) {
            throw new Error(result.message || result.Message || `API lỗi ${response.status} khi tải lớp ${classId}`);
          }
          const rows = Array.isArray(result)
            ? result
            : Array.isArray(result.body)
              ? result.body
              : Array.isArray(result.data)
                ? result.data
                : [];
          return rows;
        }));
        const uniqueStudents = new Map<string, any>();
        for (const student of rosters.flat()) {
          const studentId = String(student.StudentID ?? student.StudentId ?? "").trim();
          if (studentId) uniqueStudents.set(studentId, student);
        }
        setApiStudents(Array.from(uniqueStudents.values()));
      } catch (error) {
        if (controller.signal.aborted) return;
        setApiStudents([]);
        setApiError(
          error instanceof Error ? error.message : "Không thể tải danh sách từ API đào tạo.",
        );
      } finally {
        if (!controller.signal.aborted) setApiLoading(false);
      }
    };
    void loadClassRoster();
    return () => controller.abort();
  }, [apiClassId, apiReloadKey]);
  const filteredApiStudents = apiStudents.filter((student) => {
    const normalizeSearch = (value: unknown) => String(value ?? "")
      .trim()
      .toLocaleLowerCase("vi-VN")
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/đ/g, "d");
    const query = normalizeSearch(apiStudentSearch);
    if (!query) return true;
    const name = normalizeSearch([
      student.StudentNameWithoutID,
      student.StudentName,
      student.FirstName,
      student.HoLot,
      student.LastName,
    ].filter(Boolean).join(" "));
    const id = normalizeSearch(student.StudentID ?? student.StudentId);
    const queryWords = query.split(/\s+/).filter(Boolean);
    const nameWords = name.split(/\s+/).filter(Boolean);
    return id.includes(query) || queryWords.every((word) => nameWords.some((nameWord) => nameWord.includes(word)));
  });
  const cumulativeGpaByStudent = new Map(
    academicGrades.map((row) => [String(row.StudentID ?? "").trim(), row.AverageGatherScore4 ?? row.AverageGatherScore]),
  );
  const displayGpa = (studentId: unknown) => {
    const value = cumulativeGpaByStudent.get(String(studentId ?? "").trim());
    if (value == null || String(value).trim() === "") return "Chưa có GPA";
    const gpa = Number(value);
    return Number.isFinite(gpa) ? gpa.toFixed(2) : "Chưa có GPA";
  };
  const apiStudentId = (student: any) => String(student.StudentID ?? student.StudentId ?? "").trim();
  const apiStudentName = (student: any) => String(student.StudentNameWithoutID ?? student.StudentName ?? [student.FirstName, student.HoLot, student.LastName].filter(Boolean).join(" ") ?? "").trim();
  const openStudentNotice = (student: any) => {
    const id = apiStudentId(student);
    const account = students.find((item) => item.id.trim() === id);
    const name = apiStudentName(student) || account?.name || id;
    onSendStudentNotice(account ?? {
      id,
      name,
      email: String(student.Email ?? student.email ?? ""),
      password: "",
      major: String(student.StudyProgramID ?? ""),
      faculty: "",
      year: 1,
      gpa: 0,
      hasGradedCourses: false,
      credits: 0,
      attendance: 0,
      class: String(student.ClassStudentID ?? (apiClassId === "all" ? "" : apiClassId)),
      status: "active",
      createdAt: "",
    });
    setApiContextMenu(null);
  };
  const exportApiStudentList = (extension: "doc" | "xls", mimeType: string) => {
    const headers = ["MSSV", "Họ và tên", "Giới tính", "Ngày sinh", "Lớp", "Chương trình", "GPA tích lũy"];
    const escape = (value: unknown) => String(value ?? "—").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char] || char);
    const rows = filteredApiStudents.map((student) => [
      student.StudentID ?? student.StudentId ?? "—",
      student.StudentNameWithoutID ?? student.StudentName ?? ([student.FirstName, student.LastName].filter(Boolean).join(" ") || "—"),
      student.Gender ?? student.gender ?? "—",
      student.BirthDay ?? student.Birthday ?? "—",
      student.ClassStudentID ?? (apiClassId === "all" ? "—" : apiClassId),
      student.StudyProgramID ?? "—",
      displayGpa(student.StudentID ?? student.StudentId),
    ]);
    const table = `<table border="1"><thead><tr>${headers.map((item) => `<th>${escape(item)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const title = apiClassId === "all" ? "Tất cả lớp" : `Lớp ${apiClassId}`;
    const html = `<html><head><meta charset="utf-8"></head><body><h2>DANH SÁCH SINH VIÊN</h2><p>${escape(title)} · ${filteredApiStudents.length} sinh viên${apiStudentSearch.trim() ? ` · Từ khóa: ${escape(apiStudentSearch.trim())}` : ""}</p>${table}</body></html>`;
    const blob = new Blob(["\ufeff", html], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `danh-sach-sinh-vien-${apiClassId === "all" ? "tat-ca-lop" : apiClassId}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
    setShowApiStudentExport(false);
  };

  const [search, setSearch] = useState("");
  const [studentListReveal, setStudentListReveal] = useState(0);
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
  const ctxMenuRef = useRef<HTMLDivElement>(null);
  const [ctxMenuPos, setCtxMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  useLayoutEffect(() => {
    if (!ctxMenu) {
      setCtxMenuPos(null);
      return;
    }
    if (!ctxMenuRef.current) return;
    const rect = ctxMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = ctxMenu.x;
    let y = ctxMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setCtxMenuPos({ x, y });
  }, [ctxMenu]);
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
  const nextWarningLevel = Math.min(
    Math.max(
      ...warningHistory.map((x) => Number(x.MucDo) || 0),
    ) + 1,
    4,
  );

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

  const filtered = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.id.includes(search) ||
      s.email.toLowerCase().includes(search.toLowerCase());
    const matchesFaculty = fac === "all" || s.faculty === fac;
    const matchesGpa =
      gpaFilter === "all" ||
      (gpaFilter === "good" && s.hasGradedCourses && s.gpa >= 3.2) ||
      (gpaFilter === "ok" &&
        s.hasGradedCourses &&
        s.gpa >= 2.5 &&
        s.gpa < 3.2) ||
      (gpaFilter === "bad" && s.hasGradedCourses && s.gpa < 2.5);

    return matchesSearch && matchesFaculty && matchesGpa;
  });

  const resetStudentFilters = () => {
    setSearch("");
    setFac("all");
    setGpaFilter("all");
    setStudentListReveal((current) => current + 1);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const getReasons = (s: StudentAccount) => {
    const r: string[] = [];
    if (s.hasGradedCourses && s.gpa < 2.5)
      r.push(`GPA thấp (${s.gpa.toFixed(2)})`);
    if ((s.failedCourses ?? 0) > 0) r.push(`Có ${s.failedCourses} môn F`);
    if ((s.debtCredits ?? 0) >= 10) r.push(`Nợ ${s.debtCredits} tín chỉ`);
    if ((s.dGrades ?? 0) >= 4) r.push(`Có ${s.dGrades} môn điểm D`);
    return r;
  };

  const openEdit = (s: StudentAccount) => {
    setEditing(s);
    setForm({ ...s, dateOfBirth: dateOfBirthForInput(s.dateOfBirth) });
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
      gender: "Nam",
      faculty: "Khoa Công nghệ Thông tin",
      createdAt: new Date().toLocaleDateString("vi-VN"),
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.id || !form.name || !form.email) return;

    const finalPassword = form.password?.trim() || "";
    if (!editing && !finalPassword) {
      showToast("Vui lòng nhập mật khẩu cho tài khoản mới.");
      return;
    }

    let normalizedDate = "";
    if (form.dateOfBirth) {
      const inputDate = String(form.dateOfBirth);
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inputDate);
      if (!match) {
        showToast("Ngày sinh không hợp lệ.");
        return;
      }
      const [, year, month, day] = match;
      const parsed = new Date(`${inputDate}T00:00:00.000Z`);
      if (
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== inputDate
      ) {
        showToast("Ngày sinh không hợp lệ.");
        return;
      }
      normalizedDate = `${year}-${month}-${day}`;
    }

    const payload = {
      ...(form as StudentAccount),
      dateOfBirth: normalizedDate,
      password: finalPassword,
    } as StudentAccount;

    if (editing) {
      try {
        const result = await onUpdate(payload);
        if (result === false) return;

        showToast("Đã cập nhật thông tin sinh viên thành công!");
        setEditing(null);
        setForm({});
        setShowForm(false);
      } catch (error) {
        console.error("❌ Lỗi cập nhật sinh viên:", error);
        showToast("Cập nhật sinh viên thất bại.");
      }
      return;
    }

    const result = await onAdd(payload);
    if (result !== false) {
      showToast("Đã thêm sinh viên mới thành công!");
      setEditing(null);
      setForm({});
      setShowForm(false);
    }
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
      const stored = JSON.parse(localStorage.getItem("academic-warning-history-v1") || "{}");
      setWarningHistory(Array.isArray(stored[student.id.trim()]) ? stored[student.id.trim()] : []);
    } catch (error) {
      console.error("❌ Lỗi lấy lịch sử cảnh báo:", error);
      showToast("Không đọc được lịch sử cảnh báo trên trình duyệt.");
    } finally {
      setWarningLoading(false);
    }
  };

  const sendWarning = async () => {
    if (!warnTarget || warningSaving || nextWarningLevel > 3) return;
    setWarningSaving(true);
    try {
      const savedLevel = nextWarningLevel;
      const savedNote = warnNote.trim() || null;
      const audit = JSON.parse(localStorage.getItem("academic-warning-history-v1") || "{}");
      const record = { MucDo: savedLevel, GhiChu: savedNote, NgayCanhBao: new Date().toISOString() };
      audit[warnTarget.id.trim()] = [...(audit[warnTarget.id.trim()] ?? []), record];
      localStorage.setItem("academic-warning-history-v1", JSON.stringify(audit));
      const levels = JSON.parse(localStorage.getItem("academic-warning-levels-v1") || "{}");
      levels[warnTarget.id.trim()] = savedLevel;
      localStorage.setItem("academic-warning-levels-v1", JSON.stringify(levels));
      const metadata = JSON.parse(localStorage.getItem("academic-warning-meta-v1") || "{}");
      metadata[warnTarget.id.trim()] = { level: savedLevel, createdAt: record.NgayCanhBao };
      localStorage.setItem("academic-warning-meta-v1", JSON.stringify(metadata));
      setWarningHistory((prev) => [
        ...prev,
        {
          MucDo: savedLevel,
          GhiChu: savedNote,
          NgayCanhBao: record.NgayCanhBao,
        },
      ]);
      const updatedStudent = {
        ...warnTarget,
        warningLevel: savedLevel,
        status:
          savedLevel >= 3
            ? ("suspended" as StudentAccount["status"])
            : ("warning" as StudentAccount["status"]),
      };
      setDetail(savedLevel >= 3 ? updatedStudent : detail);
      showToast(
        savedLevel >= 3
          ? `Đã ghi nhận Mức độ 3 trên trình duyệt. Tài khoản ${warnTarget.name} chưa bị khóa trên máy chủ.`
          : `Đã ghi nhận Mức độ ${savedLevel} cho ${warnTarget.name} trên trình duyệt.`,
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
      <div className="ad-card" style={{ marginBottom: 20 }}>
        <div className="ad-card-header">
          <div>
            <h3 className="ad-card-title">Quản lý sinh viên theo lớp · API Đào tạo</h3>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <input
              className="ad-search"
              aria-label="Lọc sinh viên theo tên hoặc MSSV"
              placeholder="Tìm theo tên hoặc MSSV..."
              value={apiStudentSearch}
              onChange={(event) => setApiStudentSearch(event.target.value)}
            />
            <select
              className="ad-select-sm"
              aria-label="Lọc danh sách theo lớp"
              value={apiClassId}
              onChange={(event) => setApiClassId(event.target.value)}
            >
              <option value="all">Tất cả sinh viên</option>
              {API_CLASS_IDS.map((classId) => (
                <option key={classId} value={classId}>{classId}</option>
              ))}
            </select>
            <button className="ad-btn-outline" onClick={() => setApiReloadKey((key) => key + 1)} disabled={apiLoading}>
              {apiLoading ? "Đang tải..." : "↻ Tải lại"}
            </button>
            <button className="ad-btn-outline" onClick={() => setShowApiStudentExport(true)} disabled={apiLoading || !filteredApiStudents.length}>
              Xuất danh sách
            </button>
          </div>
        </div>
        {apiError ? (
          <div role="alert" style={{ padding: "8px 12px", color: "#b91c1c", background: "#fef2f2", borderRadius: 8, fontSize: "0.82rem" }}>
            {apiError} <button className="ad-btn-outline" onClick={() => setApiReloadKey((key) => key + 1)} style={{ marginLeft: 8 }}>Thử lại</button>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead><tr><th>MSSV</th><th>Họ tên</th><th>Giới tính</th><th>Ngày sinh</th><th>Lớp</th><th>Chương trình</th><th>GPA tích lũy</th></tr></thead>
              <tbody>
                {apiLoading && <tr><td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>Đang tải danh sách sinh viên...</td></tr>}
                {!apiLoading && filteredApiStudents.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>{apiStudents.length === 0 ? apiClassId === "all" ? "Không có dữ liệu sinh viên." : `Không có sinh viên trong lớp ${apiClassId}.` : "Không tìm thấy sinh viên phù hợp."}</td></tr>}
                {!apiLoading && filteredApiStudents.map((student, index) => (
                  <tr key={`${student.StudentID ?? student.StudentId ?? index}`} onContextMenu={(event) => { event.preventDefault(); setApiContextMenu({ x: Math.min(event.clientX, window.innerWidth - 245), y: Math.min(event.clientY, window.innerHeight - 112), student }); }} title="Nhấn chuột phải để xem thông tin hoặc gửi thông báo">
                    <td><span className="ad-code">{student.StudentID ?? student.StudentId ?? "—"}</span></td>
                    <td style={{ fontWeight: 600, color: "#0f172a" }}>{student.StudentNameWithoutID ?? student.StudentName ?? [student.FirstName, student.LastName].filter(Boolean).join(" ") ?? "—"}</td>
                    <td>{student.Gender ?? student.gender ?? "—"}</td>
                    <td>{student.BirthDay ?? student.Birthday ?? "—"}</td>
                    <td>{student.ClassStudentID ?? (apiClassId === "all" ? "—" : apiClassId)}</td>
                    <td>{student.StudyProgramID ?? "—"}</td>
                    <td>{displayGpa(student.StudentID ?? student.StudentId)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {apiContextMenu && <div className="ad-warning-context-backdrop" onClick={() => setApiContextMenu(null)} onContextMenu={(event) => { event.preventDefault(); setApiContextMenu(null); }}>
        <div className="ad-warning-context-menu" style={{ left: apiContextMenu.x, top: apiContextMenu.y }} onClick={(event) => event.stopPropagation()}>
          <div className="ad-warning-context-title">{apiStudentName(apiContextMenu.student) || apiStudentId(apiContextMenu.student)}</div>
          <button type="button" className="ad-warning-context-action" onClick={() => { setApiDetailStudent(apiContextMenu.student); setApiContextMenu(null); }}><Icon path="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zm10 3a3 3 0 100-6 3 3 0 000 6z" size={17} />Xem thông tin sinh viên</button>
          <button type="button" className="ad-warning-context-action" onClick={() => openStudentNotice(apiContextMenu.student)}><Icon path="M22 2 11 13m11-11-7 20-4-9-9-4 20-7z" size={17} />Gửi thông báo riêng</button>
        </div>
      </div>}
      {apiDetailStudent && <div className="ad-modal-bg" onClick={() => setApiDetailStudent(null)}>
        <div className="ad-modal" style={{ maxWidth: 600 }} onClick={(event) => event.stopPropagation()}>
          <div className="ad-modal-header"><div><h3 style={{ margin: 0 }}>Thông tin sinh viên</h3><p style={{ margin: "4px 0 0", color: "#64748b", fontSize: ".82rem" }}>{apiStudentId(apiDetailStudent)}</p></div><button className="ad-modal-close" onClick={() => setApiDetailStudent(null)} aria-label="Đóng">✕</button></div>
          <div className="ad-modal-body"><div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px 22px" }}>
            {[["Họ và tên", apiStudentName(apiDetailStudent)], ["Mã sinh viên", apiStudentId(apiDetailStudent)], ["Lớp", apiDetailStudent.ClassStudentID ?? (apiClassId === "all" ? "—" : apiClassId)], ["Giới tính", apiDetailStudent.Gender ?? apiDetailStudent.gender ?? "—"], ["Ngày sinh", apiDetailStudent.BirthDay ?? apiDetailStudent.Birthday ?? "—"], ["Chương trình", apiDetailStudent.StudyProgramID ?? "—"], ["GPA tích lũy", displayGpa(apiStudentId(apiDetailStudent))], ["Tín chỉ tích lũy", apiDetailStudent.STC ?? apiDetailStudent.Credits ?? "—"]].map(([label, value]) => <div key={label}><small style={{ display: "block", color: "#8290a4", marginBottom: 4 }}>{label}</small><strong style={{ color: "#26344b", fontSize: ".9rem", overflowWrap: "anywhere" }}>{String(value ?? "—")}</strong></div>)}
          </div></div>
          <div className="ad-modal-footer"><button className="ad-btn-outline" onClick={() => setApiDetailStudent(null)}>Đóng</button><button className="ad-btn-primary" onClick={() => { const student = apiDetailStudent; setApiDetailStudent(null); openStudentNotice(student); }}>Gửi thông báo</button></div>
        </div>
      </div>}
      {showApiStudentExport && (
        <div className="ad-modal-bg" onClick={() => setShowApiStudentExport(false)}>
          <div className="ad-modal" style={{ maxWidth: 430, width: "92vw", fontFamily: "inherit" }} onClick={(event) => event.stopPropagation()}>
            <div className="ad-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Xuất danh sách sinh viên</h3>
                <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem", fontWeight: 400 }}>Chọn định dạng tệp muốn tải xuống</p>
              </div>
              <button className="ad-modal-close" onClick={() => setShowApiStudentExport(false)} aria-label="Đóng">✕</button>
            </div>
            <div className="ad-modal-body" style={{ padding: 20 }}>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 14px", marginBottom: 16, color: "#475569", fontSize: ".84rem", lineHeight: 1.6 }}>
                <strong style={{ color: "#0f172a" }}>{filteredApiStudents.length} sinh viên</strong>
                <span> · {apiClassId === "all" ? "Tất cả lớp" : `Lớp ${apiClassId}`}</span>
                {apiStudentSearch.trim() && <div>Từ khóa: “{apiStudentSearch.trim()}”</div>}
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                <button className="ad-btn-outline" style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-start", width: "100%", padding: "12px 14px", borderRadius: 10, textAlign: "left" }} onClick={() => exportApiStudentList("doc", "application/msword")}>
                  <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="18" height="26" rx="3" fill="#2b579a"/><path d="M18 3v7h7" fill="#d7e5f7"/><path d="M1 10h16v13H1z" fill="#185abd"/><path d="m5 13 2 7 2-5 2 5 2-7" fill="none" stroke="white" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                  <span><strong style={{ display: "block", color: "#0f172a", fontSize: ".9rem" }}>Microsoft Word</strong><span style={{ color: "#64748b", fontSize: ".78rem" }}>Tài liệu (.doc)</span></span>
                </button>
                <button className="ad-btn-outline" style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-start", width: "100%", padding: "12px 14px", borderRadius: 10, textAlign: "left" }} onClick={() => exportApiStudentList("xls", "application/vnd.ms-excel")}>
                  <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="22" height="26" rx="3" fill="#217346"/><path d="M2 10h15v13H2z" fill="#185c37"/><path d="m6 13 2.2 3.5L6 20h2.1l1.2-2 1.3 2h2.1l-2.2-3.5 2.1-3.5h-2.1l-1.2 2-1.2-2z" fill="white"/><path d="M19 11h5M19 16h5M19 21h5" stroke="#d7f0e0" strokeWidth="1.5"/></svg>
                  <span><strong style={{ display: "block", color: "#0f172a", fontSize: ".9rem" }}>Microsoft Excel</strong><span style={{ color: "#64748b", fontSize: ".78rem" }}>Bảng tính (.xls)</span></span>
                </button>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}><button className="ad-btn-outline" onClick={() => setShowApiStudentExport(false)}>Hủy</button></div>
            </div>
          </div>
        </div>
      )}
      {false && <Fragment>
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
              {faculties.map((faculty) => (
                <option key={faculty.id} value={faculty.name}>
                  {faculty.name}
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
              {filtered.map((s, index) => (
                <tr
                  key={`${s.id}-${studentListReveal}`}
                  className="ad-list-reset-reveal"
                  style={{
                    cursor: "pointer",
                    animationDelay: `${Math.min(index, 12) * 20}ms`,
                  }}
                  onDoubleClick={() => setDetail(s)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setCtxMenu({ x: e.clientX, y: e.clientY, student: s });
                  }}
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
                      className={`ad-score ${s.hasGradedCourses ? (s.gpa >= 3.2 ? "good" : s.gpa >= 2.5 ? "ok" : "bad") : ""}`}
                    >
                      {s.hasGradedCourses ? s.gpa.toFixed(2) : "—"}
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
                    placeholder="MSSV"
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
                      setForm((f) => ({
                        ...f,
                        dateOfBirth: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label>Giới tính *</label>
                  <select
                    className="ad-form-input"
                    value={(form as any).gender || "Nam"}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        gender: e.target.value as "Nam" | "Nữ" | "Khác",
                      }))
                    }
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Mật khẩu</label>
                  <input
                    className="ad-form-input"
                    type={editing ? "text" : "password"}
                    required={!editing}
                    value={form.password || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, password: e.target.value }))
                    }
                    placeholder={
                      editing
                        ? "Để trống nếu không đổi mật khẩu"
                        : "Nhập mật khẩu"
                    }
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
                      const facultyKeys = new Set(
                        [facultyObj?.id, facultyObj?.code]
                          .map((x) => String(x ?? "").trim())
                          .filter(Boolean),
                      );
                      const validMajors = facultyObj
                        ? majors.filter((m) =>
                            facultyKeys.has(String(m.facultyId ?? "").trim()),
                          )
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
                        class: "",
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
                      setForm((f) => ({
                        ...f,
                        major: e.target.value,
                        class: "",
                      }))
                    }
                  >
                    <option value="">
                      {!form.faculty
                        ? "-- Chọn khoa trước --"
                        : "-- Chọn ngành --"}
                    </option>
                    {(() => {
                      const selectedFaculty = faculties.find(
                        (f) =>
                          String(f.name ?? "").trim() ===
                          String(form.faculty ?? "").trim(),
                      );
                      const facultyKeys = new Set(
                        [selectedFaculty?.id, selectedFaculty?.code]
                          .map((x) => String(x ?? "").trim())
                          .filter(Boolean),
                      );
                      const majorsForFaculty = selectedFaculty
                        ? majors.filter((m) =>
                            facultyKeys.has(String(m.facultyId ?? "").trim()),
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
                  <select
                    className="ad-form-input"
                    value={form.class || ""}
                    disabled={!form.major}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, class: e.target.value }))
                    }
                  >
                    <option value="">
                      {!form.major
                        ? "-- Chọn ngành trước --"
                        : "-- Chọn lớp --"}
                    </option>
                    {(() => {
                      const selectedFaculty = faculties.find(
                        (f) => f.name === form.faculty,
                      );
                      const selectedMajor = majors.find((m) => {
                        const sameName =
                          String(m.name ?? "").trim() ===
                          String(form.major ?? "").trim();
                        if (!sameName) return false;
                        if (!selectedFaculty) return true;
                        const facultyKeys = new Set(
                          [selectedFaculty.id, selectedFaculty.code]
                            .map((x) => String(x ?? "").trim())
                            .filter(Boolean),
                        );
                        return facultyKeys.has(
                          String(m.facultyId ?? "").trim(),
                        );
                      });

                      if (!selectedMajor) return null;

                      // MaNganh trong database là mã thật: IT, SE, BA...
                      const majorId = String(selectedMajor.id ?? "").trim();
                      const majorCode = String(selectedMajor.code ?? "").trim();
                      const majorName = String(selectedMajor.name ?? "").trim();

                      const matchedClasses = classGroups.filter((c) => {
                        const classMajorId = String(c.majorId ?? "").trim();
                        const classMajorName = String(
                          (c as any).majorName ?? "",
                        ).trim();
                        return (
                          classMajorId === majorId ||
                          classMajorId === majorCode ||
                          classMajorName === majorName
                        );
                      });

                      console.log("🔎 Lọc lớp:", {
                        selectedMajor: {
                          id: majorId,
                          code: majorCode,
                          name: majorName,
                        },
                        classGroups,
                        matchedClasses,
                      });

                      return matchedClasses.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ));
                    })()}
                  </select>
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
              {(!form.id || !form.name || !form.email) && (
                <p
                  style={{
                    fontSize: "0.78rem",
                    color: "#ef4444",
                    marginTop: 10,
                  }}
                >
                  * Vui lòng điền đầy đủ các trường bắt buộc: MSSV, Họ tên,
                  Email.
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
                disabled={!form.id || !form.name || !form.email}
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
                  ["Ngày sinh", dateOfBirthForDisplay(detail.dateOfBirth) || "—"],
                  ["Khoa", detail.faculty],
                  ["Năm học", `Năm ${detail.year}`],
                  ["Lớp", (detail as any).class ?? "—"],
                  [
                    "GPA",
                    detail.hasGradedCourses ? detail.gpa.toFixed(2) : "—",
                  ],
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
            ref={ctxMenuRef}
            style={{
              position: "fixed",
              left: ctxMenuPos ? ctxMenuPos.x : ctxMenu.x,
              top: ctxMenuPos ? ctxMenuPos.y : -9999,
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
              {localWarningLevel(ctxMenu.student.id) < 3 ? (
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
                  <span>⚠️</span> Cảnh báo mức{" "}
                  {localWarningLevel(ctxMenu.student.id) + 1}
                </button>
              ) : (
                <div
                  style={{
                    padding: "9px 16px",
                    fontSize: "0.84rem",
                    color: "#94a3b8",
                  }}
                >
                  ⚠️ Đã đủ 3 mức cảnh báo
                </div>
              )}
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
              <div style={{ display: "grid", gap: 6, marginBottom: 16 }}>
                {[
                  {
                    level: 1,
                    title: "Cảnh báo tự động theo GPA",
                    desc: "Khi GPA tích lũy dưới ngưỡng năm học; cảnh báo được lưu trên trình duyệt này.",
                  },
                  {
                    level: 2,
                    title: "Cần theo dõi",
                    desc: "Gợi ý khi GPA tiếp tục thấp; admin kiểm tra và xác nhận mức này.",
                  },
                  {
                    level: 3,
                    title: "Đề xuất khóa tài khoản",
                    desc: "Admin xác nhận. Khi cảnh báo không dùng DB, thao tác chỉ được lưu trên trình duyệt.",
                  },
                ].map((row) => {
                  const isActive = nextWarningLevel === row.level;
                  const isPast = nextWarningLevel > row.level;
                  return (
                    <div
                      key={row.level}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "60px 1fr",
                        gap: 10,
                        padding: "8px 11px",
                        borderRadius: 8,
                        background: isActive ? "#fffbeb" : "#f8fafc",
                        border: isActive
                          ? "1px solid #fcd34d"
                          : "1px solid #eef2f7",
                        opacity: isPast ? 0.55 : 1,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: "0.76rem",
                          color:
                            row.level >= 3
                              ? "#dc2626"
                              : isActive
                                ? "#d97706"
                                : "#94a3b8",
                        }}
                      >
                        Mức {row.level}
                      </span>
                      <div>
                        <div
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: "#374151",
                          }}
                        >
                          {row.title}
                        </div>
                        <div
                          style={{
                            fontSize: "0.74rem",
                            color: "#64748b",
                            marginTop: 1,
                          }}
                        >
                          {row.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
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
                      <strong>Mức độ 3:</strong> chỉ ghi nhận cảnh báo trên trình duyệt; hệ thống không thể khóa tài khoản máy chủ khi đã ngắt DB.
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
                      ? "Ghi nhận Mức độ 3"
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
      </Fragment>}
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
  const [teacherListReveal, setTeacherListReveal] = useState(0);
  const [editing, setEditing] = useState<TeacherAccount | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<TeacherAccount>>({});
  const [confirmDel, setConfirmDel] = useState<TeacherAccount | null>(null);
  const [confirmUnassign, setConfirmUnassign] = useState<{
    maLhp: number;
    maGv: string;
    courseName: string;
    teacherName: string;
  } | null>(null);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [facFilter, setFacFilter] = useState("all");
  const [aTeacher, setATeacher] = useState("");
  const [aCourse, setACourse] = useState("");
  const normalizeFaculty = (faculty: string) =>
    faculty
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .replace(/[^a-z0-9]/gi, "")
      .toLowerCase();
  const selectedTeacher = teachers.find(
    (teacher) => teacher.id === aTeacher || teacher.name === aTeacher,
  );
  const assignableCourses = selectedTeacher
    ? courses.filter(
        (course) =>
          normalizeFaculty(course.faculty) ===
          normalizeFaculty(selectedTeacher.faculty),
      )
    : [];
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    teacher: TeacherAccount;
  } | null>(null);
  const ctxMenuRef = useRef<HTMLDivElement>(null);
  const [ctxMenuPos, setCtxMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  useLayoutEffect(() => {
    if (!ctxMenu) {
      setCtxMenuPos(null);
      return;
    }
    if (!ctxMenuRef.current) return;
    const rect = ctxMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = ctxMenu.x;
    let y = ctxMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setCtxMenuPos({ x, y });
  }, [ctxMenu]);

  const resetTeacherFilters = () => {
    setSearch("");
    setFacFilter("all");
    setTeacherListReveal((current) => current + 1);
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
    setForm({
      ...t,
      dateOfBirth: dateOfBirthForInput(t.dateOfBirth),
      password: t.password ?? "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.id || !form.name || !form.email) {
      setFormError("Vui lòng điền đầy đủ các trường bắt buộc (*).");
      return;
    }
    if (!editing && !form.password?.trim()) {
      setFormError("Vui lòng nhập mật khẩu cho giảng viên mới.");
      return;
    }

    const payload = {
      ...form,
      name: String(form.name).trim(),
      email: String(form.email).trim(),
      password: String(form.password ?? "").trim(),
    } as TeacherAccount;

    if (payload.name) {
      payload.email = generateTeacherEmail(payload.name);
    }

    setSaving(true);
    setFormError("");
    try {
      if (editing) {
        const res: any = await onUpdate(payload);
        if (res && res.success === false) {
          setFormError(res.message || "Cập nhật giảng viên thất bại.");
          return;
        }
        showToast("Đã cập nhật thông tin giảng viên thành công!");
      } else {
        const res: any = await onAdd(payload);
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
    if (!teacher) {
      showToast("Vui lòng chọn một giảng viên hợp lệ.");
      return;
    }
    if (!course) {
      showToast("Vui lòng chọn môn học hợp lệ trong danh sách.");
      return;
    }
    if (
      normalizeFaculty(teacher.faculty) !== normalizeFaculty(course.faculty)
    ) {
      showToast("Chỉ có thể phân công môn học thuộc khoa của giảng viên.");
      setACourse("");
      return;
    }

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

  return (
    <div className="ad-page" onClick={() => setCtxMenu(null)}>
      {ctxMenu && (
        <div
          ref={ctxMenuRef}
          style={{
            position: "fixed",
            top: ctxMenuPos ? ctxMenuPos.y : -9999,
            left: ctxMenuPos ? ctxMenuPos.x : ctxMenu.x,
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
                {filtered.map((t, index) => {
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
                      key={`${t.id}-${teacherListReveal}`}
                      className="ad-list-reset-reveal"
                      style={{
                        cursor: "context-menu",
                        animationDelay: `${Math.min(index, 12) * 20}ms`,
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setCtxMenu({ x: e.clientX, y: e.clientY, teacher: t });
                      }}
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
                        {dateOfBirthForDisplay(t.dateOfBirth) || "—"}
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
                    setACourse("");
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
                {selectedTeacher && (
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#4f46e5",
                      marginTop: 4,
                      display: "block",
                    }}
                  >
                    ✓ {selectedTeacher.name} — {selectedTeacher.faculty}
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
                  disabled={!selectedTeacher}
                  placeholder={
                    selectedTeacher
                      ? "Gõ mã môn học thuộc khoa giảng viên..."
                      : "Chọn giảng viên trước..."
                  }
                />
                <datalist id="assign-course-list">
                  {assignableCourses.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </datalist>
                {aCourse &&
                  assignableCourses.find((c) => c.code === aCourse) && (
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "#4f46e5",
                        marginTop: 4,
                        display: "block",
                      }}
                    >
                      ✓{" "}
                      {assignableCourses.find((c) => c.code === aCourse)?.name}
                    </span>
                  )}
                {selectedTeacher && assignableCourses.length === 0 && (
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color: "#b45309",
                      marginTop: 4,
                      display: "block",
                    }}
                  >
                    Khoa này hiện chưa có môn học để phân công.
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
            <div
              className="ad-card-header"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <h3 className="ad-card-title" style={{ margin: 0 }}>
                Bộ môn phụ trách theo giảng viên
              </h3>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "nowrap",
                  width: "100%",
                  maxWidth: 650,
                  justifyContent: "flex-end",
                }}
              >
                <input
                  className="ad-search"
                  placeholder="Tìm giáo viên theo tên, mã GV, email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ width: "100%", maxWidth: 360, margin: 0 }}
                />
                <select
                  className="ad-select-sm"
                  value={facFilter}
                  onChange={(e) => setFacFilter(e.target.value)}
                  style={{ minWidth: 180 }}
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
                  style={{
                    minHeight: 38,
                    padding: "8px 12px",
                    fontSize: "0.8rem",
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
                  }}
                >
                  ↺ Reset
                </button>
              </div>
            </div>

            {teachers
              .filter(
                (t) =>
                  (facFilter === "all" || t.faculty === facFilter) &&
                  (t.name.toLowerCase().includes(search.toLowerCase()) ||
                    t.id.toLowerCase().includes(search.toLowerCase()) ||
                    t.email.toLowerCase().includes(search.toLowerCase()) ||
                    t.faculty.toLowerCase().includes(search.toLowerCase())),
              )
              .map((t, index) => {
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
                    key={`${t.id}-${teacherListReveal}`}
                    className="ad-list-reset-reveal"
                    style={{
                      marginBottom: 16,
                      paddingBottom: 16,
                      borderBottom: "1px solid #f0f0ff",
                      animationDelay: `${Math.min(index, 12) * 20}ms`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setATeacher(t.id)}
                      title={`Chọn ${t.name} để tạo phân công`}
                      style={{
                        display: "block",
                        padding: 0,
                        border: 0,
                        background: "transparent",
                        fontWeight: 700,
                        color: "#374151",
                        fontSize: "0.88rem",
                        marginBottom: 8,
                        textAlign: "left",
                        cursor: "pointer",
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
                    </button>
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
                                    setConfirmUnassign({
                                      maLhp: s.MaLHP,
                                      maGv: s.MaGV,
                                      courseName: s.TenMonHoc,
                                      teacherName: t.name,
                                    })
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
                                    e.currentTarget.style.background =
                                      "#fee2e2";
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

            {teachers.filter(
              (t) =>
                (facFilter === "all" || t.faculty === facFilter) &&
                (t.name.toLowerCase().includes(search.toLowerCase()) ||
                  t.id.toLowerCase().includes(search.toLowerCase()) ||
                  t.email.toLowerCase().includes(search.toLowerCase()) ||
                  t.faculty.toLowerCase().includes(search.toLowerCase())),
            ).length === 0 && (
              <p
                style={{
                  color: "#94a3b8",
                  fontSize: "0.85rem",
                  textAlign: "center",
                  padding: 20,
                }}
              >
                Không có giáo viên nào phù hợp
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
                        email: name.trim()
                          ? generateTeacherEmail(name)
                          : f.email,
                      }));
                    }}
                    placeholder="Tên giảng viên"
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
                    placeholder="giangvien@example.invalid"
                  />
                </div>
                <div className="ad-form-field">
                  <label>
                    {editing
                      ? "Mật khẩu"
                      : "Mật khẩu *"}
                  </label>
                  <input
                    className="ad-form-input"
                    type={editing ? "text" : "password"}
                    required={!editing}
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
                    placeholder="09xx xxx xxx"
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
                    type="date"
                    value={form.dateOfBirth || ""}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        dateOfBirth: e.target.value,
                      }))
                    }
                  />
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "#94a3b8",
                      marginTop: 4,
                    }}
                  >
                    Chọn ngày sinh; ngày hiển thị theo định dạng ngày/tháng/năm.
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
      {confirmUnassign && (
        <ConfirmDialog
          message={`Bạn có chắc muốn hủy phân công môn "${confirmUnassign.courseName}" cho giảng viên ${confirmUnassign.teacherName}?`}
          onConfirm={() => {
            const assignment = confirmUnassign;
            setConfirmUnassign(null);
            void handleUnassign(
              assignment.maLhp,
              assignment.maGv,
              assignment.courseName,
              assignment.teacherName,
            );
          }}
          onCancel={() => setConfirmUnassign(null)}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

/* ── COURSES PAGE ── */
const STUDY_PROGRAM_OPTIONS = [
  { id: "CQ25CT", label: "CQ25CT · Khóa 49" },
  { id: "CQ24CT", label: "CQ24CT · Khóa 48" },
  { id: "CQ23CT", label: "CQ23CT · Khóa 47" },
  { id: "CQ23CT-PM", label: "CQ23CT-PM · Khóa 47 · Phần mềm" },
  { id: "CQ23CT-MMT", label: "CQ23CT-MMT · Khóa 47 · Mạng máy tính" },
  { id: "CQ22CT", label: "CQ22CT · Khóa 46" },
  { id: "CQ22CT-PM", label: "CQ22CT-PM · Khóa 46 · Phần mềm" },
  { id: "CQ22CT-MMT", label: "CQ22CT-MMT · Khóa 46 · Mạng máy tính" },
];

function CoursesPage({
  courses,
  teachers,
  faculties,
  courseSections,
  classrooms,
  onReloadClassrooms,
  onAdd,
  onUpdate,
  onDelete,
  onAddSection,
  onUpdateSection,
  onCloseSections,
  onDeleteSection,
}: {
  courses: Course[];
  teachers: TeacherAccount[];
  faculties: Faculty[];
  courseSections: CourseSection[];
  classrooms: Classroom[];
  onReloadClassrooms: () => Promise<{
    success: boolean;
    classrooms?: Classroom[];
    message?: string;
  }>;
  onAdd: (c: Course) => void | Promise<{ success: boolean; message?: string }>;
  onUpdate: (
    c: Course,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onDelete: (
    code: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onAddSection: (
    s: CourseSection,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateSection: (
    s: CourseSection,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onCloseSections: (
    scope: "all" | "faculty" | "section",
    faculty?: string,
    sectionId?: string,
  ) => Promise<{ success: boolean; message?: string; updatedCount?: number }>;
  onDeleteSection: (
    id: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
}) {
  const [sub, setSub] = useState<"list" | "sections">("list");
  const [studyProgramId, setStudyProgramId] = useState("CQ25CT");
  const [apiProgramCourses, setApiProgramCourses] = useState<any[]>([]);
  const [apiProgramLoading, setApiProgramLoading] = useState(false);
  const [apiProgramError, setApiProgramError] = useState("");
  const [apiProgramReloadKey, setApiProgramReloadKey] = useState(0);
  const [apiProgramSearch, setApiProgramSearch] = useState("");
  const [apiProgramTermFilter, setApiProgramTermFilter] = useState("all");
  const [apiProgramTypeFilter, setApiProgramTypeFilter] = useState("all");
  const [selectedApiCourse, setSelectedApiCourse] = useState<any | null>(null);
  const [showProgramExportDialog, setShowProgramExportDialog] = useState(false);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [form, setForm] = useState<Partial<Course>>({ credits: 3 });
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [courseContextMenu, setCourseContextMenu] = useState<{
    x: number;
    y: number;
    course: Course;
  } | null>(null);
  const courseContextMenuRef = useRef<HTMLDivElement>(null);
  const [courseContextMenuPos, setCourseContextMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [courseDetail, setCourseDetail] = useState<Course | null>(null);
  const [search, setSearch] = useState("");
  const [courseFacFilter, setCourseFacFilter] = useState("all");
  const [confirmDelCourse, setConfirmDelCourse] = useState<Course | null>(null);
  const [confirmDelSection, setConfirmDelSection] =
    useState<CourseSection | null>(null);
  const [sectionContextMenu, setSectionContextMenu] = useState<{
    x: number;
    y: number;
    section: CourseSection;
  } | null>(null);
  const sectionContextMenuRef = useRef<HTMLDivElement>(null);
  const [sectionContextMenuPos, setSectionContextMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [sectionDetail, setSectionDetail] = useState<CourseSection | null>(
    null,
  );
  const [semesterOptions, setSemesterOptions] = useState<SemesterRecord[]>([]);
  const [semesterOptionsError, setSemesterOptionsError] = useState("");
  const [closeSectionsTarget, setCloseSectionsTarget] = useState<
    | { scope: "all" }
    | { scope: "faculty"; faculty: string }
    | { scope: "section"; sectionId: string }
    | null
  >(null);
  const [closingSections, setClosingSections] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadProgramCourses = async () => {
      setApiProgramLoading(true);
      setApiProgramError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/academia/hoc-phan-theo-chuong-trinh`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ p1: studyProgramId }),
            signal: controller.signal,
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok === false) {
          throw new Error(result.message || result.Message || `API lỗi ${response.status}`);
        }
        const rows = result.body?.tbStudyPrograms;
        if (!Array.isArray(rows)) {
          throw new Error("API không trả về danh sách học phần hợp lệ.");
        }
        setApiProgramCourses(rows);
      } catch (error) {
        if (controller.signal.aborted) return;
        setApiProgramCourses([]);
        setApiProgramError(
          error instanceof Error ? error.message : "Không thể tải danh mục học phần từ API.",
        );
      } finally {
        if (!controller.signal.aborted) setApiProgramLoading(false);
      }
    };
    void loadProgramCourses();
    return () => controller.abort();
  }, [studyProgramId, apiProgramReloadKey]);

  const academicTerms = Array.from(new Set(apiProgramCourses.map((course) => String(course.HocKy ?? "").trim()).filter(Boolean))).sort();
  const normalizeCourseType = (value: unknown) => String(value ?? "").toLocaleLowerCase("vi-VN").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const filteredApiProgramCourses = apiProgramCourses.filter((course) => {
    const query = apiProgramSearch.trim().toLocaleLowerCase("vi-VN");
    const type = normalizeCourseType(course.BatBuoc);
    const typeMatches = apiProgramTypeFilter === "all" ||
      (apiProgramTypeFilter === "required" && type.includes("bat buoc")) ||
      (apiProgramTypeFilter === "elective" && type.includes("tu chon"));
    return (apiProgramTermFilter === "all" || String(course.HocKy ?? "").trim() === apiProgramTermFilter) &&
      typeMatches && (!query ||
        String(course.MaHP ?? "").toLocaleLowerCase("vi-VN").includes(query) ||
        String(course.TenHP ?? "").toLocaleLowerCase("vi-VN").includes(query));
  });
  const compulsoryCourseCount = apiProgramCourses.filter((course) => normalizeCourseType(course.BatBuoc).includes("bat buoc")).length;
  const electiveCourseCount = apiProgramCourses.filter((course) => normalizeCourseType(course.BatBuoc).includes("tu chon")).length;
  const programTotalCredits = apiProgramCourses.reduce((sum, course) => sum + (Number(course.STC) || 0), 0);
  const exportProgramCourses = (extension: "doc" | "xls", mimeType: string) => {
    const escape = (value: unknown) => String(value ?? "—").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char] || char);
    const headings = ["Mã học phần", "Tên học phần", "Tín chỉ", "Học kỳ dự kiến", "Phân loại", "Học phần trước", "Học phần tiên quyết"];
    const table = `<table border="1"><thead><tr>${headings.map((heading) => `<th>${escape(heading)}</th>`).join("")}</tr></thead><tbody>${filteredApiProgramCourses.map((course) => `<tr>${[course.MaHP, course.TenHP, course.STC, course.HocKy, course.BatBuoc, course.HPHocTruoc, course.HPTienQuyet].map((value) => `<td>${escape(value)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const html = `<html><head><meta charset="utf-8"></head><body><h2>DANH MỤC HỌC PHẦN</h2><p>Chương trình: ${escape(studyProgramId)} · Số học phần: ${filteredApiProgramCourses.length} · Tổng tín chỉ: ${programTotalCredits}</p>${table}</body></html>`;
    const blob = new Blob(["\ufeff", html], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `danh-muc-hoc-phan-${studyProgramId}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const controller = new AbortController();
    const loadSemesters = async () => {
      setSemesterOptionsError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/admin/hoc-ky`,
          {
            cache: "no-store",
            headers: adminAuthHeaders(),
            signal: controller.signal,
          },
        );
        const result = await response.json().catch(() => null);
        if (
          !response.ok ||
          result?.success !== true ||
          !Array.isArray(result.semesters)
        ) {
          throw new Error(
            result?.message || "Không thể tải danh sách học kỳ từ cơ sở dữ liệu.",
          );
        }
        setSemesterOptions(result.semesters);
      } catch (reason) {
        if (controller.signal.aborted) return;
        console.error("Lỗi tải học kỳ cho bộ lọc lớp học phần:", reason);
        setSemesterOptions([]);
        setSemesterOptionsError(
          reason instanceof Error
            ? reason.message
            : "Không thể tải danh sách học kỳ từ cơ sở dữ liệu.",
        );
      }
    };
    void loadSemesters();
    return () => controller.abort();
  }, []);

  // Section form
  const [sForm, setSForm] = useState<{
    courseCode: string;
    teacherIds: string[];
    maxStudents: number;
    semester: string;
    room: string;
    note: string;
    status: CourseSection["status"];
  }>({
    courseCode: "",
    teacherIds: [],
    maxStudents: 60,
    semester: "HK2025_1",
    room: "",
    note: "",
    status: "open",
  });
  const [editSection, setEditSection] = useState<CourseSection | null>(null);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [sectionClassrooms, setSectionClassrooms] = useState(classrooms);
  const [loadingClassrooms, setLoadingClassrooms] = useState(false);
  const [sectionSearch, setSectionSearch] = useState("");
  const [sectionSemFilter, setSectionSemFilter] = useState("all");

  const openSectionForm = async (courseCode = "") => {
    setLoadingClassrooms(true);
    const result = await onReloadClassrooms();
    setLoadingClassrooms(false);
    if (!result.success) {
      showToast(
        result.message || "Không thể tải danh sách phòng học từ cơ sở dữ liệu.",
      );
      return;
    }
    setSectionClassrooms(result.classrooms ?? []);
    setEditSection(null);
    setSForm({
      courseCode,
      teacherIds: [],
      maxStudents: 60,
      semester: "HK2025_1",
      room: "",
      note: "",
      status: "open",
    });
    setShowSectionForm(true);
  };

  useLayoutEffect(() => {
    if (!courseContextMenu) {
      setCourseContextMenuPos(null);
      return;
    }
    if (!courseContextMenuRef.current) return;
    const rect = courseContextMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = courseContextMenu.x;
    let y = courseContextMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setCourseContextMenuPos({ x, y });
  }, [courseContextMenu]);

  useLayoutEffect(() => {
    if (!sectionContextMenu) {
      setSectionContextMenuPos(null);
      return;
    }
    if (!sectionContextMenuRef.current) return;
    const rect = sectionContextMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = sectionContextMenu.x;
    let y = sectionContextMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setSectionContextMenuPos({ x, y });
  }, [sectionContextMenu]);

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

  const openNewCourseForm = () => {
    setEditCourse(null);
    setForm({ credits: 3 });
    setShowAddCourse(true);
  };

  const openEditCourse = (course: Course) => {
    setEditCourse(course);
    setForm({
      code: course.code,
      name: course.name,
      credits: course.credits,
      faculty: course.faculty,
    });
    setShowAddCourse(true);
  };

  const closeCourseForm = () => {
    setShowAddCourse(false);
    setEditCourse(null);
    setForm({ credits: 3 });
  };

  const handleSave = async () => {
    const code = String(form.code ?? "")
      .trim()
      .toUpperCase();
    const name = String(form.name ?? "").trim();
    if (!code || !name) return;
    const payload: Course = {
      code,
      name,
      credits: Number(form.credits ?? 3),
      faculty: String(form.faculty ?? ""),
      teacher: editCourse?.teacher ?? "",
      teacherId: editCourse?.teacherId ?? "",
      students: editCourse?.students ?? 0,
      semester: editCourse?.semester ?? "",
      status: editCourse?.status ?? "planned",
    };
    try {
      const result = editCourse
        ? await onUpdate(payload)
        : await onAdd(payload);
      if (result?.success === false) {
        showToast(result.message || "Lưu môn học thất bại.");
        return;
      }
      showToast(
        editCourse
          ? result?.message || "Đã cập nhật môn học thành công!"
          : result?.message || "Đã thêm môn học mới thành công!",
      );
      closeCourseForm();
    } catch (error: any) {
      showToast(error?.message || "Không thể lưu môn học.");
    }
  };

  const doDeleteCourse = async (c: Course) => {
    const result = await onDelete(c.code);
    if (result?.success === false) {
      showToast(result.message || "Xóa môn học thất bại.");
      return;
    }
    setConfirmDelCourse(null);
    showToast(result?.message || `Đã xóa môn học "${c.name}" thành công!`);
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

  const handleSaveSection = async () => {
    const validTeacherIds = sForm.teacherIds.filter(Boolean);
    if (!sForm.courseCode || validTeacherIds.length === 0) return;
    const course = courses.find((c) => c.code === sForm.courseCode);
    if (!course) return;
    const teacherNames = validTeacherIds.map(
      (id) => teachers.find((t) => t.id === id)?.name ?? id,
    );
    const now = new Date();
    let result: { success: boolean; message?: string } | void;
    if (editSection) {
      result = await onUpdateSection({
        ...editSection,
        teacherIds: validTeacherIds,
        teacherNames,
        maxStudents: sForm.maxStudents,
        semester: sForm.semester,
        room: sForm.room,
        note: sForm.note.trim(),
        status: sForm.status,
      });
      if (result?.success === false) {
        showToast(result.message || "Cập nhật lớp học phần thất bại!");
        return;
      }
      showToast(result?.message || "Đã cập nhật lớp học phần thành công!");
    } else {
      result = await onAddSection({
        id: "CS" + Date.now(),
        courseCode: sForm.courseCode,
        courseName: course.name,
        teacherIds: validTeacherIds,
        teacherNames,
        maxStudents: sForm.maxStudents,
        enrolled: 0,
        semester: sForm.semester,
        room: sForm.room,
        note: sForm.note.trim(),
        status: "open",
        createdAt: `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`,
      });
      if (result?.success === false) {
        showToast(result.message || "Mở lớp học phần thất bại!");
        return;
      }
      showToast(result?.message || "Đã mở lớp học phần mới thành công!");
    }
    setSForm({
      courseCode: "",
      teacherIds: [],
      maxStudents: 60,
      semester: "HK2025_1",
      room: "",
      note: "",
      status: "open",
    });
    setEditSection(null);
    setShowSectionForm(false);
  };

  const openEditSection = (s: CourseSection) => {
    setEditSection(s);
    setSectionClassrooms(classrooms);
    setShowSectionForm(true);
    const room = classrooms.find(
      (classroom) => classroom.code === s.room || classroom.name === s.room,
    );
    setSForm({
      courseCode: s.courseCode,
      teacherIds: s.teacherIds,
      maxStudents: s.maxStudents,
      semester: s.semester,
      room: room?.code ?? s.room ?? "",
      note: s.note ?? "",
      status: s.status,
    });
  };

  const doDeleteSection = async (s: CourseSection) => {
    const result = await onDeleteSection(s.id);
    if (result?.success === false) {
      showToast(result.message || "Xóa lớp học phần thất bại!");
      return;
    }
    setConfirmDelSection(null);
    showToast(result?.message || "Đã xóa lớp học phần thành công!");
  };

  const filteredSections = courseSections.filter(
    (s) =>
      (sectionSemFilter === "all" ||
        s.semester === sectionSemFilter ||
        semesterOptions.find((semester) => semester.code === sectionSemFilter)
          ?.name === s.semester) &&
      (s.courseName.toLowerCase().includes(sectionSearch.toLowerCase()) ||
        s.courseCode.toLowerCase().includes(sectionSearch.toLowerCase()) ||
        s.teacherNames
          .join(" ")
          .toLowerCase()
          .includes(sectionSearch.toLowerCase())),
  );
  const openSectionsToClose = closeSectionsTarget
    ? courseSections.filter((section) => {
        if (section.status !== "open") return false;
        if (closeSectionsTarget.scope === "all") return true;
        if (closeSectionsTarget.scope === "section") {
          return section.id === closeSectionsTarget.sectionId;
        }
        const course = courses.find((item) => item.code === section.courseCode);
        return course?.faculty === closeSectionsTarget.faculty;
      })
    : [];
  const sectionToClose =
    closeSectionsTarget?.scope === "section"
      ? courseSections.find(
          (section) => section.id === closeSectionsTarget.sectionId,
        )
      : undefined;

  const closeSections = async () => {
    if (!closeSectionsTarget || closingSections) return;
    setClosingSections(true);
    try {
      const result = await onCloseSections(
        closeSectionsTarget.scope,
        closeSectionsTarget.scope === "faculty"
          ? closeSectionsTarget.faculty
          : undefined,
        closeSectionsTarget.scope === "section"
          ? closeSectionsTarget.sectionId
          : undefined,
      );
      if (!result.success) {
        showToast(result.message || "Không thể đóng các lớp học phần.");
        return;
      }
      setCloseSectionsTarget(null);
      showToast(
        result.message ||
          `Đã đóng ${result.updatedCount ?? 0} lớp học phần đang mở.`,
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Không thể đóng các lớp học phần.",
      );
    } finally {
      setClosingSections(false);
    }
  };

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "list", label: "Danh sách môn học" },
        ]}
        active={sub}
        onChange={(id) => {
          setSub(id as "list" | "sections");
          setEditSection(null);
          setShowSectionForm(false);
          setShowAddCourse(false);
        }}
      />

      {sub === "list" && (
        <>
          <div className="ad-card" style={{ marginBottom: 18 }}>
            <div className="ad-card-header">
              <h3 className="ad-card-title">Danh mục học phần · API Đào tạo</h3>
            </div>
            <div className="ad-program-stats-grid">
              <StatCard label="Tổng học phần" value={apiProgramCourses.length} sub="Trong chương trình" color="#4f46e5" icon="M4 5h16v14H4zM8 9h8M8 13h5" />
              <StatCard label="Tổng tín chỉ" value={programTotalCredits} sub="Theo số tín chỉ API trả về" color="#0891b2" icon="M12 2v20m5-15H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              <StatCard label="Học phần bắt buộc" value={compulsoryCourseCount} sub="Theo chương trình đào tạo" color="#059669" icon="M5 12l4 4L19 6" />
              <StatCard label="Học phần tự chọn" value={electiveCourseCount} sub="Theo chương trình đào tạo" color="#d97706" icon="M4 6h16M4 12h10M4 18h7" />
            </div>
          </div>
          <div className="ad-card" style={{ marginBottom: 18 }}>
            <div className="ad-card-header" style={{ flexWrap: "wrap" }}>
              <h3 className="ad-card-title">Bộ lọc học phần</h3>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input className="ad-search" aria-label="Tìm học phần trong chương trình đào tạo" placeholder="Tìm mã hoặc tên học phần..." value={apiProgramSearch} onChange={(event) => setApiProgramSearch(event.target.value)} />
                <select className="ad-select-sm" aria-label="Lọc học phần theo học kỳ dự kiến" value={apiProgramTermFilter} onChange={(event) => setApiProgramTermFilter(event.target.value)}>
                  <option value="all">Tất cả học kỳ</option>
                  {academicTerms.map((term) => <option key={term} value={term}>{term}</option>)}
                </select>
                <select className="ad-select-sm" aria-label="Lọc theo loại học phần" value={apiProgramTypeFilter} onChange={(event) => setApiProgramTypeFilter(event.target.value)}>
                  <option value="all">Bắt buộc và tự chọn</option>
                  <option value="required">Bắt buộc</option>
                  <option value="elective">Tự chọn</option>
                </select>
                <select className="ad-select-sm" aria-label="Chọn chương trình đào tạo" value={studyProgramId} onChange={(event) => setStudyProgramId(event.target.value)}>
                  {STUDY_PROGRAM_OPTIONS.map((program) => <option key={program.id} value={program.id}>{program.label}</option>)}
                </select>
                <button className="ad-btn-outline" onClick={() => setApiProgramReloadKey((key) => key + 1)} disabled={apiProgramLoading}>
                  {apiProgramLoading ? "Đang tải..." : "↻ Tải lại"}
                </button>
                <button className="ad-btn-primary" disabled={!filteredApiProgramCourses.length} onClick={() => setShowProgramExportDialog(true)}>Xuất danh mục</button>
              </div>
            </div>
          </div>
          <div className="ad-card">
            {apiProgramError ? (
              <div role="alert" style={{ padding: "8px 12px", color: "#b91c1c", background: "#fef2f2", borderRadius: 8, fontSize: "0.82rem" }}>
                {apiProgramError} <button className="ad-btn-outline" onClick={() => setApiProgramReloadKey((key) => key + 1)} style={{ marginLeft: 8 }}>Thử lại</button>
              </div>
            ) : (
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr><th>Mã học phần</th><th>Tên học phần</th><th>Tín chỉ</th><th>Học kỳ CTĐT</th><th>Phân loại</th><th>Học phần trước / tiên quyết</th><th></th></tr>
                  </thead>
                  <tbody>
                    {apiProgramLoading && <tr><td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>Đang tải danh mục học phần...</td></tr>}
                    {!apiProgramLoading && filteredApiProgramCourses.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>{apiProgramCourses.length ? "Không tìm thấy học phần phù hợp." : "Chương trình này chưa có dữ liệu học phần."}</td></tr>}
                    {!apiProgramLoading && filteredApiProgramCourses.map((course, index) => (
                      <tr key={`${course.MaHP ?? index}-${index}`}>
                        <td><span className="ad-code">{course.MaHP ?? "—"}</span></td>
                        <td style={{ fontWeight: 600, color: "#0f172a" }}>{course.TenHP ?? "—"}</td>
                        <td>{course.STC ?? "—"}</td>
                        <td>{course.HocKy ?? "—"}</td>
                        <td>{course.BatBuoc ?? "—"}</td>
                        <td>{[course.HPHocTruoc, course.HPTienQuyet].filter(Boolean).join(" · ") || "—"}</td>
                        <td><button className="ad-act-btn edit" onClick={() => setSelectedApiCourse(course)}>Chi tiết</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {selectedApiCourse && (
            <div className="ad-modal-bg" onClick={() => setSelectedApiCourse(null)}>
              <div className="ad-modal" style={{ maxWidth: 620, width: "94vw" }} onClick={(event) => event.stopPropagation()}>
                <div className="ad-modal-header">
                  <div><h3 style={{ margin: 0 }}>{selectedApiCourse.TenHP || "Chi tiết học phần"}</h3><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem" }}>{selectedApiCourse.MaHP || "—"} · {studyProgramId}</p></div>
                  <button className="ad-modal-close" onClick={() => setSelectedApiCourse(null)}>✕</button>
                </div>
                <div className="ad-modal-body">
                  <div className="ad-warning-profile-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                    {[
                      ["Số tín chỉ", selectedApiCourse.STC ?? "—"],
                      ["Học kỳ dự kiến", selectedApiCourse.HocKy ?? "—"],
                      ["Phân loại", selectedApiCourse.BatBuoc ?? "—"],
                      ["Mã chương trình", selectedApiCourse.MaCTDT ?? studyProgramId],
                      ["Khoa", selectedApiCourse.Khoa ?? "—"],
                      ["Bộ môn", selectedApiCourse.BoMon ?? "—"],
                      ["Học phần trước", selectedApiCourse.HPHocTruoc || "Không có thông tin"],
                      ["Học phần tiên quyết", selectedApiCourse.HPTienQuyet || "Không có thông tin"],
                    ].map(([label, value]) => <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: 12 }}><span style={{ display: "block", color: "#64748b", fontSize: ".75rem", marginBottom: 5 }}>{label}</span><strong style={{ color: "#0f172a", fontSize: ".88rem" }}>{value}</strong></div>)}
                  </div>
                </div>
              </div>
            </div>
          )}
          {showProgramExportDialog && (
            <div className="ad-modal-bg" onClick={() => setShowProgramExportDialog(false)}>
              <div className="ad-modal" style={{ maxWidth: 430, width: "92vw", fontFamily: "inherit" }} onClick={(event) => event.stopPropagation()}>
                <div className="ad-modal-header"><div><h3 style={{ margin: 0 }}>Xuất danh mục học phần</h3><p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem", fontWeight: 400 }}>Chọn định dạng tệp bạn muốn tải xuống</p></div><button className="ad-modal-close" onClick={() => setShowProgramExportDialog(false)} aria-label="Đóng">✕</button></div>
                <div className="ad-modal-body" style={{ padding: 20 }}>
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 14px", marginBottom: 16, color: "#475569", fontSize: ".84rem", lineHeight: 1.6 }}>
                    <strong style={{ color: "#0f172a" }}>{filteredApiProgramCourses.length} học phần</strong>
                    <span> · {studyProgramId} · theo tìm kiếm và bộ lọc hiện tại</span>
                  </div>
                  <div style={{ display: "grid", gap: 10 }}>
                    <button className="ad-btn-outline" style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-start", width: "100%", padding: "12px 14px", borderRadius: 10, textAlign: "left" }} onClick={() => { setShowProgramExportDialog(false); exportProgramCourses("doc", "application/msword"); }}>
                      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="18" height="26" rx="3" fill="#2b579a"/><path d="M18 3v7h7" fill="#d7e5f7"/><path d="M1 10h16v13H1z" fill="#185abd"/><path d="m5 13 2 7 2-5 2 5 2-7" fill="none" stroke="white" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                      <span><strong style={{ display: "block", color: "#0f172a", fontSize: ".9rem" }}>Microsoft Word</strong><span style={{ color: "#64748b", fontSize: ".78rem" }}>Tài liệu danh mục (.doc)</span></span>
                    </button>
                    <button className="ad-btn-outline" style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-start", width: "100%", padding: "12px 14px", borderRadius: 10, textAlign: "left" }} onClick={() => { setShowProgramExportDialog(false); exportProgramCourses("xls", "application/vnd.ms-excel"); }}>
                      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="22" height="26" rx="3" fill="#217346"/><path d="M2 10h15v13H2z" fill="#185c37"/><path d="m6 13 2.2 3.5L6 20h2.1l1.2-2 1.3 2h2.1l-2.2-3.5 2.1-3.5h-2.1l-1.2 2-1.2-2z" fill="white"/><path d="M19 11h5M19 16h5M19 21h5" stroke="#d7f0e0" strokeWidth="1.5"/></svg>
                      <span><strong style={{ display: "block", color: "#0f172a", fontSize: ".9rem" }}>Microsoft Excel</strong><span style={{ color: "#64748b", fontSize: ".78rem" }}>Bảng tính danh mục (.xls)</span></span>
                    </button>
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}><button className="ad-btn-outline" onClick={() => setShowProgramExportDialog(false)}>Hủy</button></div>
                </div>
              </div>
            </div>
          )}
          {false && <Fragment>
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
                <button className="ad-btn-primary" onClick={openNewCourseForm}>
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
                      <tr
                        key={c.code}
                        onContextMenu={(event) => {
                          event.preventDefault();
                          setCourseContextMenu({
                            x: event.clientX,
                            y: event.clientY,
                            course: c,
                          });
                        }}
                      >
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
                                setSub("sections");
                                void openSectionForm(c.code);
                              }}
                              disabled={loadingClassrooms}
                            >
                              {loadingClassrooms ? "Đang tải..." : "+ Mở lớp"}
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
            <div className="ad-modal-bg" onClick={closeCourseForm}>
              <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
                <div className="ad-modal-header">
                  <h3>
                    {editCourse ? "Chỉnh sửa môn học" : "Thêm môn học mới"}
                  </h3>
                  <button className="ad-modal-close" onClick={closeCourseForm}>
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
                        disabled={!!editCourse}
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
                  <button className="ad-btn-outline" onClick={closeCourseForm}>
                    Hủy
                  </button>
                  <button
                    className="ad-btn-primary"
                    onClick={handleSave}
                    disabled={!form.code || !form.name}
                  >
                    {editCourse ? "Lưu thay đổi" : "Thêm môn học"}
                  </button>
                </div>
              </div>
            </div>
          )}
          </Fragment>}
        </>
      )}

      {sub === "sections" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {showSectionForm && (
            <div
              className="ad-modal-bg"
              onClick={() => {
                setEditSection(null);
                setShowSectionForm(false);
              }}
            >
              <div
                className="ad-modal"
                style={{ maxWidth: 760 }}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="ad-modal-header">
                  <h3>
                    {editSection
                      ? "Chỉnh sửa lớp học phần"
                      : "Mở lớp học phần mới"}
                  </h3>
                  <button
                    className="ad-modal-close"
                    onClick={() => {
                      setEditSection(null);
                      setShowSectionForm(false);
                      setSForm({
                        courseCode: "",
                        teacherIds: [],
                        maxStudents: 60,
                        semester: "HK2025_1",
                        room: "",
                        note: "",
                        status: "open",
                      });
                    }}
                    aria-label="Đóng form"
                  >
                    ✕
                  </button>
                </div>
                <div className="ad-modal-body">
                  {editSection && (
                    <div className="ad-form-field" style={{ marginBottom: 14 }}>
                      <label htmlFor="course-section-status">
                        Trạng thái lớp học phần
                      </label>
                      <select
                        id="course-section-status"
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
                  <div className="ad-form-grid">
                    <div className="ad-form-field">
                      <label>Môn học *</label>
                      <select
                        className="ad-form-input"
                        value={sForm.courseCode}
                        onChange={(e) =>
                          setSForm((f) => ({
                            ...f,
                            courseCode: e.target.value,
                          }))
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
                        required
                        disabled={semesterOptions.length === 0}
                        onChange={(e) =>
                          setSForm((f) => ({ ...f, semester: e.target.value }))
                        }
                      >
                        <option value="">
                          {semesterOptionsError
                            ? "Không tải được danh sách học kỳ"
                            : semesterOptions.length
                              ? "-- Chọn học kỳ --"
                              : "Đang tải học kỳ..."}
                        </option>
                        {semesterOptions.map((semester) => (
                          <option key={semester.code} value={semester.code}>
                            {semester.name}
                          </option>
                        ))}
                      </select>
                      {semesterOptionsError && (
                        <span
                          role="alert"
                          style={{ color: "#b91c1c", fontSize: "0.75rem" }}
                        >
                          {semesterOptionsError}
                        </span>
                      )}
                    </div>
                    <div className="ad-form-field">
                      <label>Phòng học</label>
                      <select
                        className="ad-form-input"
                        value={sForm.room}
                        onChange={(e) =>
                          setSForm((f) => ({ ...f, room: e.target.value }))
                        }
                      >
                        <option value="">
                          {sectionClassrooms.length
                            ? "-- Chọn phòng học --"
                            : "Không có phòng học trong cơ sở dữ liệu"}
                        </option>
                        {sectionClassrooms
                          .filter(
                            (classroom) => classroom.status === "Hoạt động",
                          )
                          .map((classroom) => (
                            <option key={classroom.code} value={classroom.code}>
                              {classroom.code} — {classroom.name}
                              {classroom.building
                                ? ` · ${classroom.building}`
                                : ""}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div
                      className="ad-form-field"
                      style={{ gridColumn: "1/-1" }}
                    >
                      <label>Ghi chú</label>
                      <textarea
                        className="ad-form-input"
                        value={sForm.note}
                        onChange={(e) =>
                          setSForm((f) => ({ ...f, note: e.target.value }))
                        }
                        placeholder="Nhập ghi chú cho lớp học phần..."
                        maxLength={500}
                        rows={3}
                        style={{ resize: "vertical" }}
                      />
                    </div>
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
                    {(sForm.teacherIds.length === 0
                      ? [""]
                      : sForm.teacherIds
                    ).map((tid, idx) => {
                      const selectedTeacher = teachers.find(
                        (t) => t.id === tid,
                      );
                      // Filter teachers by course faculty if course is selected
                      const courseFaculty = courses.find(
                        (c) => c.code === sForm.courseCode,
                      )?.faculty;
                      const eligibleTeachers = courseFaculty
                        ? teachers.filter(
                            (t) =>
                              t.status === "active" &&
                              t.faculty === courseFaculty,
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
                              value={
                                selectedTeacher ? selectedTeacher.name : tid
                              }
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
                    })}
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
                    {courses.find((c) => c.code === sForm.courseCode)
                      ?.faculty && (
                      <p
                        style={{
                          fontSize: "0.73rem",
                          color: "#94a3b8",
                          marginTop: 4,
                        }}
                      >
                        💡 Đang lọc giảng viên thuộc khoa:{" "}
                        <strong>
                          {
                            courses.find((c) => c.code === sForm.courseCode)
                              ?.faculty
                          }
                        </strong>
                      </p>
                    )}
                  </div>
                </div>
                <div className="ad-modal-footer">
                  <button
                    className="ad-btn-outline"
                    onClick={() => {
                      setEditSection(null);
                      setShowSectionForm(false);
                    }}
                  >
                    Hủy
                  </button>
                  <button
                    className="ad-btn-primary"
                    onClick={handleSaveSection}
                  >
                    {editSection ? "Lưu thay đổi" : "Mở lớp học phần"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sections list */}
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                Tất cả lớp học phần ({filteredSections.length})
              </h3>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  className="ad-btn-primary"
                  onClick={() => void openSectionForm()}
                  disabled={loadingClassrooms}
                >
                  {loadingClassrooms
                    ? "Đang tải phòng..."
                    : "+ Mở lớp học phần"}
                </button>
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
                  {semesterOptions.map((semester) => (
                    <option key={semester.code} value={semester.code}>
                      {semester.name}
                    </option>
                  ))}
                </select>
                {semesterOptionsError && (
                  <span role="alert" style={{ color: "#b91c1c", fontSize: "0.75rem" }}>
                    Không tải được danh sách học kỳ.
                  </span>
                )}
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
                    <th>Ghi chú</th>
                    <th>Trạng thái</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSections.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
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
                    <tr
                      key={s.id}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        setSectionContextMenu({
                          x: event.clientX,
                          y: event.clientY,
                          section: s,
                        });
                      }}
                    >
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
                      <td
                        style={{
                          maxWidth: 220,
                          fontSize: "0.78rem",
                          color: "#64748b",
                          whiteSpace: "normal",
                        }}
                      >
                        {s.note || "—"}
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

      {sectionContextMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 200 }}
          onClick={() => setSectionContextMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            setSectionContextMenu(null);
          }}
        >
          <div
            ref={sectionContextMenuRef}
            style={{
              position: "fixed",
              left: sectionContextMenuPos
                ? sectionContextMenuPos.x
                : sectionContextMenu.x,
              top: sectionContextMenuPos ? sectionContextMenuPos.y : -9999,
              minWidth: 210,
              background: "#fff",
              borderRadius: 10,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              border: "1px solid #e2e6f3",
              overflow: "hidden",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                padding: "10px 14px 8px",
                color: "#94a3b8",
                fontSize: "0.76rem",
                fontWeight: 700,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              {sectionContextMenu.section.courseName} ·{" "}
              {sectionContextMenu.section.id}
            </div>
            {[
              {
                label: "Xem chi tiết",
                icon: "🏫",
                action: () => setSectionDetail(sectionContextMenu.section),
              },
              {
                label: "Chỉnh sửa",
                icon: "✏️",
                action: () => openEditSection(sectionContextMenu.section),
              },
              {
                label: "Xóa",
                icon: "🗑",
                color: "#ef4444",
                action: () => setConfirmDelSection(sectionContextMenu.section),
              },
              {
                label: "Đóng học phần này",
                icon: "🔒",
                color: "#b45309",
                action: () =>
                  setCloseSectionsTarget({
                    scope: "section",
                    sectionId: sectionContextMenu.section.id,
                  }),
              },
              {
                label: "Đóng tất cả học phần",
                icon: "🔒",
                color: "#b45309",
                action: () => setCloseSectionsTarget({ scope: "all" }),
              },
            ].map((item, index) => (
              <div key={item.label}>
                {index > 0 && (
                  <div style={{ height: 1, background: "#f1f5f9" }} />
                )}
                <button
                  type="button"
                  onClick={() => {
                    item.action();
                    setSectionContextMenu(null);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: "11px 16px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.86rem",
                    color: item.color || "#374151",
                    textAlign: "left",
                  }}
                  onMouseEnter={(event) =>
                    (event.currentTarget.style.background = item.color
                      ? "#fff5f5"
                      : "#f8fafc")
                  }
                  onMouseLeave={(event) =>
                    (event.currentTarget.style.background = "none")
                  }
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {sectionDetail && (
        <div className="ad-modal-bg" onClick={() => setSectionDetail(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 560 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Chi tiết lớp học phần</h3>
              <button
                className="ad-modal-close"
                onClick={() => setSectionDetail(null)}
                aria-label="Đóng chi tiết lớp học phần"
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div style={{ marginBottom: 18 }}>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "#0f172a",
                    margin: 0,
                  }}
                >
                  {sectionDetail.courseName}
                </p>
                <p style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}>
                  Mã môn: {sectionDetail.courseCode} · Mã lớp học phần:{" "}
                  {sectionDetail.id}
                </p>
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
                  ["Giảng viên", sectionDetail.teacherNames.join(", ") || "—"],
                  ["Học kỳ", sectionDetail.semester || "—"],
                  [
                    "Sĩ số",
                    `${sectionDetail.enrolled}/${sectionDetail.maxStudents}`,
                  ],
                  ["Phòng học", sectionDetail.room || "—"],
                  [
                    "Trạng thái",
                    sectionDetail.status === "open"
                      ? "Đang mở"
                      : sectionDetail.status === "completed"
                        ? "Hoàn thành"
                        : "Đã đóng",
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span
                      style={{
                        color: "#94a3b8",
                        display: "block",
                        fontSize: "0.75rem",
                        marginBottom: 2,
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
              <div style={{ marginTop: 16, fontSize: "0.85rem" }}>
                <span
                  style={{
                    color: "#94a3b8",
                    display: "block",
                    fontSize: "0.75rem",
                    marginBottom: 3,
                  }}
                >
                  Ghi chú
                </span>
                <span style={{ color: "#374151", lineHeight: 1.5 }}>
                  {sectionDetail.note || "Chưa có ghi chú."}
                </span>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setSectionDetail(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {courseContextMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 200 }}
          onClick={() => setCourseContextMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            setCourseContextMenu(null);
          }}
        >
          <div
            ref={courseContextMenuRef}
            style={{
              position: "fixed",
              left: courseContextMenuPos
                ? courseContextMenuPos.x
                : courseContextMenu.x,
              top: courseContextMenuPos ? courseContextMenuPos.y : -9999,
              minWidth: 210,
              background: "#fff",
              borderRadius: 10,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              border: "1px solid #e2e6f3",
              overflow: "hidden",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                padding: "10px 14px 8px",
                color: "#94a3b8",
                fontSize: "0.76rem",
                fontWeight: 700,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              {courseContextMenu.course.name} · {courseContextMenu.course.code}
            </div>
            {[
              {
                label: "Xem chi tiết",
                icon: "📘",
                color: "#374151",
                action: () => setCourseDetail(courseContextMenu.course),
              },
              {
                label: "Chỉnh sửa",
                icon: "✏️",
                color: "#374151",
                action: () => openEditCourse(courseContextMenu.course),
              },
              {
                label: "Xóa môn học",
                icon: "🗑",
                color: "#ef4444",
                action: () => setConfirmDelCourse(courseContextMenu.course),
              },
            ].map((item, index) => (
              <div key={item.label}>
                {index === 1 ? (
                  <div style={{ height: 1, background: "#f1f5f9" }} />
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    item.action();
                    setCourseContextMenu(null);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: "11px 16px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.86rem",
                    color: item.color,
                    textAlign: "left",
                  }}
                  onMouseEnter={(event) =>
                    (event.currentTarget.style.background =
                      item.color === "#ef4444" ? "#fff5f5" : "#f8fafc")
                  }
                  onMouseLeave={(event) =>
                    (event.currentTarget.style.background = "none")
                  }
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {courseDetail && (
        <div className="ad-modal-bg" onClick={() => setCourseDetail(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 560 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Chi tiết môn học</h3>
              <button
                className="ad-modal-close"
                onClick={() => setCourseDetail(null)}
                aria-label="Đóng chi tiết môn học"
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div style={{ marginBottom: 18 }}>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "#0f172a",
                    margin: 0,
                  }}
                >
                  {courseDetail.name}
                </p>
                <p style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}>
                  Mã môn: {courseDetail.code}
                </p>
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
                  ["Khoa", courseDetail.faculty || "—"],
                  ["Số tín chỉ", `${courseDetail.credits} TC`],
                  [
                    "Số lớp học phần",
                    `${courseSections.filter((section) => section.courseCode === courseDetail.code).length} lớp`,
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span
                      style={{
                        color: "#94a3b8",
                        display: "block",
                        fontSize: "0.75rem",
                        marginBottom: 2,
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
              <details
                style={{ marginTop: 18, borderTop: "1px solid #f1f5f9" }}
              >
                <summary
                  style={{
                    padding: "12px 0",
                    cursor: "pointer",
                    color: "#0f172a",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                  }}
                >
                  Lớp học phần
                </summary>
                {courseSections.filter(
                  (section) => section.courseCode === courseDetail.code,
                ).length ? (
                  <ul
                    style={{
                      margin: "0 0 12px",
                      paddingLeft: 22,
                      listStyleType: "disc",
                      listStylePosition: "outside",
                      color: "#475569",
                      fontSize: "0.85rem",
                      lineHeight: 1.8,
                    }}
                  >
                    {courseSections
                      .filter(
                        (section) => section.courseCode === courseDetail.code,
                      )
                      .map((section) => (
                        <li key={section.id}>
                          <div>
                            <div>
                              {section.semester} · {section.enrolled}/
                              {section.maxStudents} sinh viên
                            </div>
                            {section.note && (
                              <div
                                style={{
                                  color: "#64748b",
                                  fontSize: "0.78rem",
                                }}
                              >
                                Ghi chú: {section.note}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p
                    style={{
                      margin: "0 0 12px",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                    }}
                  >
                    Chưa có lớp học phần.
                  </p>
                )}
              </details>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setCourseDetail(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelCourse && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa môn học "${confirmDelCourse.name}" (${confirmDelCourse.code})?`}
          onConfirm={async () => {
            await doDeleteCourse(confirmDelCourse);
          }}
          onCancel={() => setConfirmDelCourse(null)}
        />
      )}
      {confirmDelSection && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa lớp học phần "${confirmDelSection.courseName}" — ${confirmDelSection.semester}?`}
          onConfirm={() => void doDeleteSection(confirmDelSection)}
          onCancel={() => setConfirmDelSection(null)}
        />
      )}
      {closeSectionsTarget && (
        <div
          className="ad-modal-bg"
          onClick={() => {
            if (!closingSections) setCloseSectionsTarget(null);
          }}
        >
          <div
            className="ad-modal ad-modal-sm"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Xác nhận đóng lớp học phần</h3>
              <button
                className="ad-modal-close"
                disabled={closingSections}
                onClick={() => setCloseSectionsTarget(null)}
                aria-label="Đóng hộp thoại"
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-field" style={{ marginBottom: 14 }}>
                {closeSectionsTarget.scope !== "section" && (
                  <>
                    <label htmlFor="close-sections-scope">
                      Phạm vi đóng học phần
                    </label>
                    <select
                      id="close-sections-scope"
                      className="ad-form-input"
                      value={
                        closeSectionsTarget.scope === "all"
                          ? "all"
                          : `faculty:${closeSectionsTarget.faculty}`
                      }
                      disabled={closingSections}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (value === "all") {
                          setCloseSectionsTarget({ scope: "all" });
                        } else {
                          const faculty = faculties.find(
                            (item) => `faculty:${item.name}` === value,
                          );
                          if (faculty) {
                            setCloseSectionsTarget({
                              scope: "faculty",
                              faculty: faculty.name,
                            });
                          }
                        }
                      }}
                    >
                      <option value="all">
                        Toàn bộ học phần trong hệ thống
                      </option>
                      {faculties.map((faculty) => (
                        <option
                          key={faculty.id}
                          value={`faculty:${faculty.name}`}
                        >
                          Khoa {faculty.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
              <p style={{ margin: 0, color: "#374151", lineHeight: 1.6 }}>
                {closeSectionsTarget.scope === "section"
                  ? `Chỉ đóng lớp học phần "${sectionToClose?.courseName ?? `mã ${closeSectionsTarget.sectionId}`}"?`
                  : closeSectionsTarget.scope === "all"
                    ? "Đóng toàn bộ lớp học phần đang mở trong hệ thống?"
                    : `Đóng toàn bộ lớp học phần đang mở thuộc khoa ${closeSectionsTarget.faculty}?`}
              </p>
              <p
                style={{
                  margin: "10px 0 0",
                  color: "#b45309",
                  fontWeight: 700,
                }}
              >
                {closeSectionsTarget.scope === "section"
                  ? "Chỉ lớp học phần được chọn sẽ được chuyển sang trạng thái “Đã đóng”."
                  : `${openSectionsToClose.length} lớp học phần sẽ được chuyển sang trạng thái “Đã đóng”. Các lớp đã đóng hoặc đã kết thúc sẽ không bị thay đổi.`}
              </p>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                disabled={closingSections}
                onClick={() => setCloseSectionsTarget(null)}
              >
                Hủy
              </button>
              <button
                className="ad-btn-danger"
                disabled={closingSections || openSectionsToClose.length === 0}
                onClick={() => void closeSections()}
              >
                {closingSections ? "Đang đóng..." : "Đóng học phần"}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

type SemesterRecord = {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
};

function SemesterManagementPage() {
  const [semesters, setSemesters] = useState<SemesterRecord[]>([]);
  const [form, setForm] = useState<SemesterRecord>({
    code: "",
    name: "",
    startDate: "",
    endDate: "",
  });
  const [editingCode, setEditingCode] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [yearFilter, setYearFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState<SemesterRecord | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingCode, setDeletingCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadSemesters = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/admin/hoc-ky`,
          {
            cache: "no-store",
            headers: adminAuthHeaders(),
            signal: controller.signal,
          },
        );
        const result = await response.json().catch(() => ({}));
        if (
          !response.ok ||
          result.success !== true ||
          !Array.isArray(result.semesters)
        ) {
          throw new Error(result.message || "Không thể tải danh sách học kỳ.");
        }
        setSemesters(result.semesters);
      } catch (reason) {
        if (!controller.signal.aborted) {
          console.error("Lỗi tải danh sách học kỳ:", reason);
          setError(
            reason instanceof Error
              ? reason.message
              : "Không thể tải danh sách học kỳ.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void loadSemesters();
    return () => controller.abort();
  }, [reload]);

  const resetForm = () => {
    setForm({ code: "", name: "", startDate: "", endDate: "" });
    setEditingCode("");
    setNotice("");
    setNoticeError(false);
  };

  const saveSemester = async () => {
    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();
    if (!code || !name || !form.startDate || !form.endDate) {
      setNotice("Vui lòng nhập đầy đủ mã, tên và thời gian học kỳ.");
      setNoticeError(true);
      return;
    }
    if (form.startDate > form.endDate) {
      setNotice("Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.");
      setNoticeError(true);
      return;
    }

    setSaving(true);
    setNotice("");
    setNoticeError(false);
    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/admin/hoc-ky${editingCode ? `/${encodeURIComponent(editingCode)}` : ""}`,
        {
          method: editingCode ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...adminAuthHeaders(),
          },
          body: JSON.stringify({
            code,
            name,
            startDate: form.startDate,
            endDate: form.endDate,
          }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true || !result.semester) {
        throw new Error(result.message || "Không thể lưu học kỳ.");
      }
      setSemesters((current) =>
        [
          ...current.filter(
            (semester) => semester.code !== result.semester.code,
          ),
          result.semester,
        ].sort((first, second) =>
          second.startDate.localeCompare(first.startDate),
        ),
      );
      setNotice(editingCode ? "Đã cập nhật học kỳ." : "Đã thêm học kỳ.");
      setNoticeError(false);
      resetForm();
      setShowForm(false);
    } catch (reason) {
      console.error("Lỗi lưu học kỳ:", reason);
      setNotice(
        reason instanceof Error ? reason.message : "Không thể lưu học kỳ.",
      );
      setNoticeError(true);
    } finally {
      setSaving(false);
    }
  };

  const deleteSemester = async (semester: SemesterRecord) => {
    setDeletingCode(semester.code);
    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/admin/hoc-ky/${encodeURIComponent(semester.code)}`,
        { method: "DELETE", headers: adminAuthHeaders() },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Không thể xóa học kỳ.");
      }
      setSemesters((current) =>
        current.filter((item) => item.code !== semester.code),
      );
      if (editingCode === semester.code) resetForm();
      setNotice(result.message || "Đã xóa học kỳ.");
      setNoticeError(false);
    } catch (reason) {
      console.error("Lỗi xóa học kỳ:", reason);
      setNotice(
        reason instanceof Error ? reason.message : "Không thể xóa học kỳ.",
      );
      setNoticeError(true);
    } finally {
      setDeletingCode("");
      setConfirmDelete(null);
    }
  };

  const academicYear = (semester: SemesterRecord) => {
    const startYear = Number(semester.startDate.slice(0, 4));
    const endYear = Number(semester.endDate.slice(0, 4));
    return startYear && endYear ? `${startYear} - ${endYear}` : "—";
  };
  const academicYears = Array.from(
    new Set(semesters.map(academicYear).filter((year) => year !== "—")),
  ).sort((first, second) => second.localeCompare(first));
  const filteredSemesters = semesters.filter(
    (semester) => yearFilter === "all" || academicYear(semester) === yearFilter,
  );

  const semesterStatus = (semester: SemesterRecord) => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (today < semester.startDate) return "Sắp diễn ra";
    if (today > semester.endDate) return "Đã kết thúc";
    return "Đang hoạt động";
  };

  const displayDate = (date: string) =>
    date ? new Date(`${date}T00:00:00`).toLocaleDateString("vi-VN") : "—";

  return (
    <>
      <div>
        <div className="ad-card">
          <div className="ad-card-header">
            <div>
              <h3 className="ad-card-title">Danh sách học kỳ</h3>
              <p
                style={{
                  margin: "4px 0 0",
                  color: "#64748b",
                  fontSize: "0.78rem",
                }}
              >
                Quản lý thời gian và thông tin các học kỳ trong hệ thống.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <select
                className="ad-select-sm"
                aria-label="Lọc học kỳ theo năm học"
                value={yearFilter}
                onChange={(event) => setYearFilter(event.target.value)}
              >
                <option value="all">Tất cả năm học</option>
                {academicYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <button
                className="ad-btn-primary"
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                }}
              >
                + Thêm học kỳ
              </button>
            </div>
          </div>
          {notice && !showForm && (
            <p
              role={noticeError ? "alert" : "status"}
              style={{
                margin: "0 16px 12px",
                color: noticeError ? "#b91c1c" : "#15803d",
                fontSize: "0.82rem",
              }}
            >
              {notice}
            </p>
          )}
          {error && (
            <div
              role="alert"
              style={{ padding: "0 16px 12px", color: "#b91c1c" }}
            >
              {error}{" "}
              <button
                className="ad-btn-outline"
                onClick={() => setReload((current) => current + 1)}
              >
                Thử tải lại
              </button>
            </div>
          )}
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Mã học kỳ</th>
                  <th>Tên học kỳ</th>
                  <th>Năm học</th>
                  <th>Thời gian</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{ textAlign: "center", padding: 24 }}
                    >
                      Đang tải danh sách học kỳ...
                    </td>
                  </tr>
                ) : semesters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: 24,
                        color: "#94a3b8",
                      }}
                    >
                      Chưa có học kỳ nào.
                    </td>
                  </tr>
                ) : filteredSemesters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        textAlign: "center",
                        padding: 24,
                        color: "#94a3b8",
                      }}
                    >
                      Không có học kỳ trong năm học đã chọn.
                    </td>
                  </tr>
                ) : (
                  filteredSemesters.map((semester, index) => {
                    const status = semesterStatus(semester);
                    const active = status === "Đang hoạt động";
                    return (
                      <tr key={semester.code}>
                        <td>{index + 1}</td>
                        <td>
                          <span className="ad-code">{semester.code}</span>
                        </td>
                        <td>{semester.name}</td>
                        <td>{academicYear(semester)}</td>
                        <td>
                          {displayDate(semester.startDate)} –{" "}
                          {displayDate(semester.endDate)}
                        </td>
                        <td>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "4px 8px",
                              borderRadius: 20,
                              background: active ? "#dcfce7" : "#f1f5f9",
                              color: active ? "#15803d" : "#64748b",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="ad-btn-outline"
                              aria-label={`Sửa học kỳ ${semester.name}`}
                              onClick={() => {
                                setForm(semester);
                                setEditingCode(semester.code);
                                setNotice("");
                                setNoticeError(false);
                                setShowForm(true);
                              }}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="ad-btn-outline"
                              aria-label={`Xóa học kỳ ${semester.name}`}
                              disabled={deletingCode === semester.code}
                              onClick={() => setConfirmDelete(semester)}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <p
            style={{
              margin: "10px 16px 14px",
              color: "#64748b",
              fontSize: "0.75rem",
            }}
          >
            Hiển thị {filteredSemesters.length} / {semesters.length} học kỳ
          </p>
        </div>
      </div>
      <div
        className="ad-card"
        style={{
          marginTop: 16,
          padding: 14,
          color: "#475569",
          fontSize: "0.8rem",
        }}
      >
        <strong>Lưu ý</strong>
        <p style={{ margin: "6px 0 0" }}>
          Trạng thái học kỳ được xác định tự động theo ngày bắt đầu và ngày kết
          thúc. Không thể xóa học kỳ đã được lớp học phần sử dụng.
        </p>
      </div>
      {showForm && (
        <div
          className="ad-modal-bg"
          onClick={() => {
            if (!saving) {
              setShowForm(false);
              resetForm();
            }
          }}
        >
          <div
            className="ad-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>{editingCode ? "Chỉnh sửa học kỳ" : "Thêm học kỳ mới"}</h3>
              <button
                type="button"
                className="ad-modal-close"
                aria-label="Đóng biểu mẫu"
                disabled={saving}
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-grid">
                <div className="ad-form-field">
                  <label htmlFor="semester-code">Mã học kỳ *</label>
                  <input
                    id="semester-code"
                    className="ad-form-input"
                    value={form.code}
                    disabled={Boolean(editingCode)}
                    maxLength={10}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        code: event.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="VD: HK2025_1"
                  />
                </div>
                <div className="ad-form-field">
                  <label htmlFor="semester-name">Tên học kỳ *</label>
                  <input
                    id="semester-name"
                    className="ad-form-input"
                    value={form.name}
                    maxLength={50}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="VD: Học kỳ 1 (2025-2026)"
                  />
                </div>
                <div className="ad-form-field">
                  <label htmlFor="semester-start">Ngày bắt đầu *</label>
                  <input
                    id="semester-start"
                    className="ad-form-input"
                    type="date"
                    value={form.startDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        startDate: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label htmlFor="semester-end">Ngày kết thúc *</label>
                  <input
                    id="semester-end"
                    className="ad-form-input"
                    type="date"
                    value={form.endDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        endDate: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              {notice && (
                <p
                  role={noticeError ? "alert" : "status"}
                  style={{
                    margin: "12px 0 0",
                    color: noticeError ? "#b91c1c" : "#475569",
                    fontSize: "0.8rem",
                  }}
                >
                  {notice}
                </p>
              )}
            </div>
            <div className="ad-modal-footer">
              <button
                type="button"
                className="ad-btn-outline"
                disabled={saving}
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Hủy
              </button>
              <button
                type="button"
                className="ad-btn-primary"
                onClick={() => void saveSemester()}
                disabled={saving}
              >
                {saving ? "Đang lưu..." : "Lưu thông tin"}
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmDelete && (
        <ConfirmDialog
          message={`Bạn có chắc muốn xóa học kỳ "${confirmDelete.name}" (${confirmDelete.code})?`}
          onConfirm={() => void deleteSemester(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </>
  );
}

/* ── SCHEDULE PAGE ── */
function SchedulePage({
  schedule,
  classrooms,
  onReloadClassrooms,
  exams,
  courses,
  facultyCatalog,
  courseSections,
  onReloadCourseSections,
  teachers,
  onAdd,
  onDelete,
  onAddClassroom,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
}: {
  schedule: ScheduleEntry[];
  classrooms: Classroom[];
  onReloadClassrooms: () => Promise<{
    success: boolean;
    classrooms?: Classroom[];
    message?: string;
  }>;
  exams: ExamEntry[];
  courses: Course[];
  facultyCatalog: Faculty[];
  courseSections: CourseSection[];
  onReloadCourseSections: () => Promise<{
    success: boolean;
    sections?: CourseSection[];
    message?: string;
  }>;
  teachers: TeacherAccount[];
  onAdd: (e: ScheduleEntry) => Promise<{ success: boolean; message?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; message?: string }>;
  onAddClassroom: (
    classroom: Classroom,
  ) => Promise<{ success: boolean; message?: string }>;
  onAddExam: (e: ExamEntry) => Promise<{ success: boolean; message?: string }>;
  onUpdateExam: (
    e: ExamEntry,
  ) => Promise<{ success: boolean; message?: string }>;
  onDeleteExam: (id: string) => Promise<{ success: boolean; message?: string }>;
}) {
  const [sub, setSub] = useState<
    "create" | "view" | "exam" | "addRoom" | "semester"
  >("create");
  const [roomForm, setRoomForm] = useState<Classroom>({
    code: "",
    name: "",
    building: "",
    capacity: 40,
    type: "Lý thuyết",
    status: "Hoạt động",
  });
  const [roomSaving, setRoomSaving] = useState(false);
  const [roomBuildingFilter, setRoomBuildingFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<ScheduleEntry>>({
    type: "LT",
    semester: "",
  });
  const [scheduleSemesters, setScheduleSemesters] = useState<SemesterRecord[]>(
    [],
  );
  const [scheduleSemestersError, setScheduleSemestersError] = useState("");
  const [registeredClasses, setRegisteredClasses] = useState<
    Array<{
      maLhp: number;
      courseCode: string;
      courseName: string;
      maLop: string;
      className: string;
      semester: string;
    }>
  >([]);
  const [registeredClassesLoading, setRegisteredClassesLoading] =
    useState(false);
  const [registeredClassesError, setRegisteredClassesError] = useState("");
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [dayFilter, setDayFilter] = useState("all");
  const [viewMode, setViewMode] = useState<
    "class" | "teacher" | "room" | "faculty"
  >("class");
  const [viewFilter, setViewFilter] = useState("");
  const [viewSemesterFilter, setViewSemesterFilter] = useState("all");
  const [viewShiftFilter, setViewShiftFilter] = useState("all");
  const [facultySchedule, setFacultySchedule] = useState<ScheduleEntry[]>([]);
  const [facultyScheduleFor, setFacultyScheduleFor] = useState("");
  const [facultyScheduleLoading, setFacultyScheduleLoading] = useState(false);
  const [facultyScheduleError, setFacultyScheduleError] = useState("");
  const [facultyScheduleReload, setFacultyScheduleReload] = useState(0);
  const [viewMonth, setViewMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selectedScheduleDate, setSelectedScheduleDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  });
  const [confirmDel, setConfirmDel] = useState<ScheduleEntry | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadSemesters = async () => {
      setScheduleSemestersError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/admin/hoc-ky`,
          {
            cache: "no-store",
            headers: adminAuthHeaders(),
            signal: controller.signal,
          },
        );
        const result: unknown = await response.json().catch(() => null);
        if (
          !response.ok ||
          !result ||
          typeof result !== "object" ||
          !("success" in result) ||
          result.success !== true ||
          !("semesters" in result) ||
          !Array.isArray(result.semesters)
        ) {
          const message =
            result &&
            typeof result === "object" &&
            "message" in result &&
            typeof result.message === "string"
              ? result.message
              : "Không thể tải danh sách học kỳ từ cơ sở dữ liệu.";
          throw new Error(message);
        }
        setScheduleSemesters(
          result.semesters.filter(
            (semester): semester is SemesterRecord =>
              typeof semester === "object" &&
              semester !== null &&
              "code" in semester &&
              typeof semester.code === "string" &&
              "name" in semester &&
              typeof semester.name === "string",
          ),
        );
      } catch (reason) {
        if (controller.signal.aborted) return;
        console.error("Lỗi tải học kỳ cho biểu mẫu lịch học:", reason);
        setScheduleSemesters([]);
        setScheduleSemestersError(
          reason instanceof Error
            ? reason.message
            : "Không thể tải danh sách học kỳ từ cơ sở dữ liệu.",
        );
      }
    };
    void loadSemesters();
    return () => controller.abort();
  }, []);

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

  useEffect(() => {
    const courseCode = form.courseCode;
    if (!courseCode) {
      setRegisteredClasses([]);
      setRegisteredClassesError("");
      return;
    }

    const controller = new AbortController();
    const loadRegisteredClasses = async () => {
      setRegisteredClassesLoading(true);
      setRegisteredClassesError("");
      try {
        const query = new URLSearchParams({ maMon: courseCode });
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/lichhoc/lop-da-dang-ky?${query}`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json().catch(() => []);
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(data?.message || `API lỗi ${response.status}`);
        }
        setRegisteredClasses(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        setRegisteredClasses([]);
        setRegisteredClassesError(
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách lớp đã đăng ký môn học.",
        );
      } finally {
        if (!controller.signal.aborted) setRegisteredClassesLoading(false);
      }
    };

    void loadRegisteredClasses();
    return () => controller.abort();
  }, [form.courseCode]);

  useEffect(() => {
    if (sub !== "view" || viewMode !== "faculty" || !viewFilter) {
      setFacultyScheduleFor("");
      setFacultySchedule([]);
      setFacultyScheduleError("");
      setFacultyScheduleLoading(false);
      return;
    }

    const controller = new AbortController();
    const loadFacultySchedule = async () => {
      setFacultyScheduleFor("");
      setFacultySchedule([]);
      setFacultyScheduleLoading(true);
      setFacultyScheduleError("");
      try {
        const query = new URLSearchParams();
        if (viewFilter !== "all") query.set("faculty", viewFilter);
        const queryString = query.toString();
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/lichhoc${queryString ? `?${queryString}` : ""}`,
          { cache: "no-store", signal: controller.signal },
        );
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(result)) {
          const message =
            result &&
            typeof result === "object" &&
            "message" in result &&
            typeof result.message === "string"
              ? result.message
              : `Không thể tải lịch học của khoa (HTTP ${response.status}).`;
          throw new Error(message);
        }

        const rows = result as Record<string, unknown>[];
        const mappedSchedule = rows.map(
          (row): ScheduleEntry => ({
            id: String(row.id ?? ""),
            maLhp: row.maLhp == null ? undefined : Number(row.maLhp),
            maLop: String(row.maLop ?? "").trim(),
            faculty: String(row.faculty ?? "").trim(),
            facultyCode: String(row.facultyCode ?? "").trim(),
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
            type: row.type === "TH" ? "TH" : row.type === "BT" ? "BT" : "LT",
            semester: String(row.semester ?? "").trim(),
          }),
        );
        setFacultySchedule(mappedSchedule);
        setFacultyScheduleFor(viewFilter);
        const today = new Date();
        const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
        if (
          !mappedSchedule.some((entry) =>
            entry.date?.startsWith(`${currentMonth}-`),
          )
        ) {
          const nearestScheduledDate = mappedSchedule
            .map((entry) => entry.date)
            .filter((date): date is string =>
              Boolean(date && /^\d{4}-\d{2}-\d{2}$/.test(date)),
            )
            .sort(
              (left, right) =>
                Math.abs(
                  new Date(`${left}T00:00:00`).getTime() - today.getTime(),
                ) -
                Math.abs(
                  new Date(`${right}T00:00:00`).getTime() - today.getTime(),
                ),
            )[0];
          if (nearestScheduledDate) {
            const [year, month, day] = nearestScheduledDate
              .split("-")
              .map(Number);
            setViewMonth(new Date(year, month - 1, 1));
            setSelectedScheduleDate(nearestScheduledDate);
          }
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setFacultySchedule([]);
        setFacultyScheduleError(
          error instanceof Error
            ? error.message
            : "Không thể tải lịch học của khoa.",
        );
      } finally {
        if (!controller.signal.aborted) setFacultyScheduleLoading(false);
      }
    };

    void loadFacultySchedule();
    return () => controller.abort();
  }, [sub, viewMode, viewFilter, facultyScheduleReload]);

  const handleAddRoom = async () => {
    const classroom = {
      ...roomForm,
      code: roomForm.code.trim().toUpperCase(),
      name: roomForm.name.trim(),
      building: roomForm.building.trim(),
      capacity: Number(roomForm.capacity),
    };
    if (
      !classroom.code ||
      !classroom.name ||
      !Number.isInteger(classroom.capacity) ||
      classroom.capacity < 1
    ) {
      showToast("Vui lòng nhập mã, tên phòng và sức chứa hợp lệ.");
      return;
    }
    setRoomSaving(true);
    try {
      const result = await onAddClassroom(classroom);
      if (!result.success) {
        showToast(result.message || "Thêm phòng học thất bại.");
        return;
      }
      showToast(result.message || "Đã thêm phòng học thành công.");
      setRoomForm({
        code: "",
        name: "",
        building: "",
        capacity: 40,
        type: "Lý thuyết",
        status: "Hoạt động",
      });
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Thêm phòng học thất bại.",
      );
    } finally {
      setRoomSaving(false);
    }
  };

  const blankSchForm = (): Partial<ScheduleEntry> => ({
    type: "LT",
    semester: "",
  });

  const handleSave = async () => {
    if (
      !form.courseCode ||
      !form.maLhp ||
      !form.maLop ||
      !form.date ||
      !form.room ||
      !form.startTime ||
      !form.endTime
    ) {
      showToast("Vui lòng chọn lớp, phòng học và nhập đủ thời gian.");
      return;
    }
    const day = deriveDayFromDate(form.date);
    setScheduleSaving(true);
    try {
      const result = await onAdd({
        ...form,
        id: "sch_" + Date.now(),
        day,
        type: form.type ?? "LT",
        semester: form.semester ?? "",
        teacher: form.teacher ?? "",
        class: form.class ?? "",
        room: form.room ?? "",
        startTime: form.startTime ?? "",
        endTime: form.endTime ?? "",
        courseName: form.courseName ?? "",
      } as ScheduleEntry);
      if (!result.success) {
        showToast(result.message || "Tạo lịch học thất bại.");
        return;
      }
      showToast(result.message || "Đã tạo lịch học thành công!");
      if (form.date && /^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
        const [year, month, day] = form.date.split("-").map(Number);
        setViewMonth(new Date(year, month - 1, 1));
        setSelectedScheduleDate(form.date);
      }
      setViewFilter("");
      setSub("view");
      setForm(blankSchForm());
      setShowForm(false);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Tạo lịch học thất bại.",
      );
    } finally {
      setScheduleSaving(false);
    }
  };

  const closeSchForm = () => {
    setShowForm(false);
    setForm(blankSchForm());
  };

  const doDelete = async (s: ScheduleEntry) => {
    try {
      const result = await onDelete(s.id);
      if (!result.success) {
        showToast(result.message || "Xóa lịch học thất bại.");
        return;
      }
      setConfirmDel(null);
      showToast(result.message || "Đã xóa lịch học thành công!");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Xóa lịch học thất bại.",
      );
    }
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
  const selectedRoom =
    viewMode === "room"
      ? classrooms.find(
          (room) => room.name === viewFilter || room.code === viewFilter,
        )
      : undefined;
  const selectedRoomUnavailable =
    selectedRoom?.status === "Bảo trì" ||
    selectedRoom?.status === "Ngừng sử dụng";
  const allRoomsSelected = viewMode === "room" && viewFilter === "all";
  const scheduledTeacherNames = Array.from(
    new Set(
      schedule.flatMap((entry) =>
        entry.teacher
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean),
      ),
    ),
  );
  const allTeachersSelected = viewMode === "teacher" && viewFilter === "all";
  const allClassesSelected = viewMode === "class" && !viewFilter;
  const scheduledClassNames = Array.from(
    new Set(
      schedule.map((entry) => entry.class || entry.maLop || "").filter(Boolean),
    ),
  );
  const roomShiftLabels = ["Sáng", "Chiều", "Tối"];
  const totalRoomCount = classrooms.length;
  const faculties = Array.from(
    new Set([
      ...courses.map((course) => course.faculty),
      ...schedule
        .map((entry) => entry.faculty)
        .filter((faculty): faculty is string => Boolean(faculty)),
    ]),
  )
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right, "vi"));
  const viewFilterOptions = [
    ...(viewMode === "faculty" || viewMode === "room" || viewMode === "teacher"
      ? [
          {
            value: "all",
            label:
              viewMode === "faculty"
                ? "Tất cả các khoa"
                : viewMode === "room"
                  ? "Tất cả các phòng"
                  : "Tất cả giảng viên",
          },
        ]
      : []),
    ...(viewMode === "class"
      ? classes
      : viewMode === "teacher"
        ? teacherNames
        : viewMode === "room"
          ? rooms
          : faculties
    ).map((option) => ({ value: option, label: option })),
  ];
  const baseSchedule =
    viewMode === "faculty" && viewFilter
      ? facultyScheduleFor === viewFilter
        ? facultySchedule
        : []
      : schedule;

  const normalizeScheduleFilter = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("vi-VN");
  const getScheduleShiftIndex = (entry: ScheduleEntry) => {
    const shift = normalizeScheduleFilter(entry.shift ?? "");
    const shiftIndex = ["sang", "chieu", "toi"].findIndex((label) =>
      shift.includes(label),
    );
    if (shiftIndex >= 0) return shiftIndex;

    const hour = Number(entry.startTime.match(/^\s*(\d{1,2})/)?.[1]);
    if (!Number.isFinite(hour)) return -1;
    return hour < 12 ? 0 : hour < 18 ? 1 : 2;
  };
  const viewSchedule = baseSchedule.filter((s) => {
    const matchesView =
      !viewFilter ||
      (viewMode === "class"
        ? s.class === viewFilter
        : viewMode === "teacher"
          ? viewFilter === "all" || s.teacher === viewFilter
          : viewMode === "faculty"
            ? viewFilter === "all" ||
              s.faculty === viewFilter ||
              s.facultyCode === viewFilter
            : viewMode === "room" && viewFilter === "all"
              ? true
              : s.room === viewFilter);
    const selectedSemester = scheduleSemesters.find(
      (semester) => semester.code === viewSemesterFilter,
    );
    const matchesSemester =
      viewSemesterFilter === "all" ||
      s.semester === viewSemesterFilter ||
      s.semester === selectedSemester?.name;
    const matchesShift =
      viewShiftFilter === "all" ||
      getScheduleShiftIndex(s) ===
        ["Sáng", "Chiều", "Tối"].indexOf(viewShiftFilter);
    return matchesView && matchesSemester && matchesShift;
  });

  const datedSchedule = viewSchedule
    .filter((entry) =>
      Boolean(entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)),
    )
    .sort((left, right) => left.date!.localeCompare(right.date!));
  const monthStartOffset = (viewMonth.getDay() + 6) % 7;
  const monthDayCount = new Date(
    viewMonth.getFullYear(),
    viewMonth.getMonth() + 1,
    0,
  ).getDate();
  const monthCellCount = Math.ceil((monthStartOffset + monthDayCount) / 7) * 7;
  const scheduleCalendarDays = Array.from(
    { length: monthCellCount },
    (_, index) => {
      const date = new Date(
        viewMonth.getFullYear(),
        viewMonth.getMonth(),
        index - monthStartOffset + 1,
      );
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return {
        date,
        dateKey,
        isCurrentMonth: date.getMonth() === viewMonth.getMonth(),
        sessions: datedSchedule
          .filter((entry) => entry.date === dateKey)
          .sort((left, right) => left.startTime.localeCompare(right.startTime)),
      };
    },
  );
  const selectedScheduleDay = datedSchedule
    .filter((entry) => entry.date === selectedScheduleDate)
    .sort((left, right) => left.startTime.localeCompare(right.startTime));
  const monthLabel = new Intl.DateTimeFormat("vi-VN", {
    month: "long",
    year: "numeric",
  }).format(viewMonth);
  const selectedScheduleDateLabel = /^\d{4}-\d{2}-\d{2}$/.test(
    selectedScheduleDate,
  )
    ? new Intl.DateTimeFormat("vi-VN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(`${selectedScheduleDate}T00:00:00`))
    : "";
  const scheduleWeekdayNames = [
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
    "Chủ nhật",
  ];
  const changeViewMonth = (offset: number) => {
    const nextMonth = new Date(
      viewMonth.getFullYear(),
      viewMonth.getMonth() + offset,
      1,
    );
    const selectedDay = /^\d{4}-\d{2}-\d{2}$/.test(selectedScheduleDate)
      ? Number(selectedScheduleDate.slice(8))
      : 1;
    const lastDay = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth() + 1,
      0,
    ).getDate();
    nextMonth.setDate(Math.min(selectedDay, lastDay));
    setViewMonth(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1));
    setSelectedScheduleDate(
      `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-${String(nextMonth.getDate()).padStart(2, "0")}`,
    );
  };

  const roomBuildings = Array.from(
    new Set(
      classrooms.map((classroom) => classroom.building.trim()).filter(Boolean),
    ),
  ).sort();
  const filteredClassrooms = classrooms.filter(
    (classroom) =>
      roomBuildingFilter === "all" ||
      classroom.building.trim() === roomBuildingFilter,
  );

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "semester", label: "Quản lý học kỳ" },
          { id: "create", label: "Tạo lịch học" },
          { id: "addRoom", label: "Thêm phòng học" },
          { id: "view", label: "Xem thời khóa biểu" },
          { id: "exam", label: "Lịch thi" },
        ]}
        active={sub}
        onChange={(id) =>
          setSub(id as "create" | "view" | "exam" | "addRoom" | "semester")
        }
      />

      {sub === "semester" && <SemesterManagementPage />}

      {sub === "addRoom" && (
        <>
          <div className="ad-card">
            <div className="ad-card-header">
              <h3 className="ad-card-title">Thêm phòng học mới</h3>
            </div>
            <div className="ad-card-body" style={{ padding: 20 }}>
              <div className="ad-form-grid">
                <div className="ad-form-field">
                  <label>Mã phòng *</label>
                  <input
                    className="ad-form-input"
                    value={roomForm.code}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        code: event.target.value,
                      }))
                    }
                    placeholder="A12.101"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Tên phòng *</label>
                  <input
                    className="ad-form-input"
                    value={roomForm.name}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="Phòng A12.101"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Tòa nhà</label>
                  <input
                    className="ad-form-input"
                    value={roomForm.building}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        building: event.target.value,
                      }))
                    }
                    placeholder="A12"
                  />
                </div>
                <div className="ad-form-field">
                  <label>Sức chứa *</label>
                  <input
                    className="ad-form-input"
                    type="number"
                    min={1}
                    step={1}
                    value={roomForm.capacity}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        capacity: Number(event.target.value),
                      }))
                    }
                  />
                </div>
                <div className="ad-form-field">
                  <label>Loại phòng</label>
                  <select
                    className="ad-form-input"
                    value={roomForm.type}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        type: event.target.value as Classroom["type"],
                      }))
                    }
                  >
                    <option value="Lý thuyết">Lý thuyết</option>
                    <option value="Thực hành">Thực hành</option>
                  </select>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 18,
                }}
              >
                <button
                  className="ad-btn-primary"
                  onClick={() => void handleAddRoom()}
                  disabled={roomSaving}
                >
                  {roomSaving ? "Đang lưu..." : "Thêm phòng học"}
                </button>
              </div>
            </div>
          </div>
          <div className="ad-card" style={{ marginTop: 16 }}>
            <div className="ad-card-header">
              <h3 className="ad-card-title">
                Danh sách phòng học ({filteredClassrooms.length}/
                {classrooms.length})
              </h3>
              <select
                className="ad-select-sm"
                value={roomBuildingFilter}
                onChange={(event) => setRoomBuildingFilter(event.target.value)}
                aria-label="Lọc phòng theo tòa nhà"
              >
                <option value="all">Tất cả tòa</option>
                {roomBuildings.map((building) => (
                  <option key={building} value={building}>
                    {building}
                  </option>
                ))}
              </select>
            </div>
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Mã phòng</th>
                    <th>Tên phòng</th>
                    <th>Tòa nhà</th>
                    <th>Sức chứa</th>
                    <th>Loại phòng</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClassrooms.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          textAlign: "center",
                          padding: 24,
                          color: "#94a3b8",
                        }}
                      >
                        {classrooms.length === 0
                          ? "Chưa có phòng học nào."
                          : "Tòa nhà này chưa có phòng học."}
                      </td>
                    </tr>
                  ) : (
                    filteredClassrooms.map((classroom) => (
                      <tr key={classroom.code}>
                        <td>
                          <span className="ad-code">{classroom.code}</span>
                        </td>
                        <td>{classroom.name}</td>
                        <td>{classroom.building || "—"}</td>
                        <td>{classroom.capacity}</td>
                        <td>{classroom.type}</td>
                        <td>{classroom.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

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
                      {s.shift && (
                        <span style={{ display: "block", fontWeight: 600 }}>
                          {s.shift}
                        </span>
                      )}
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
                        maLhp: undefined,
                        maLop: undefined,
                        class: "",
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
                  <label>Lớp đã đăng ký môn học *</label>
                  <select
                    className="ad-form-input"
                    value={
                      form.maLhp && form.maLop
                        ? `${form.maLhp}|${form.maLop}`
                        : ""
                    }
                    disabled={!form.courseCode || registeredClassesLoading}
                    onChange={(e) => {
                      const selectedClass = registeredClasses.find(
                        (item) =>
                          `${item.maLhp}|${item.maLop}` === e.target.value,
                      );
                      setForm((f) => ({
                        ...f,
                        maLhp: selectedClass?.maLhp,
                        maLop: selectedClass?.maLop,
                        class: selectedClass?.className ?? "",
                        courseName: selectedClass?.courseName ?? f.courseName,
                        semester: selectedClass?.semester ?? f.semester,
                      }));
                    }}
                  >
                    <option value="">
                      {!form.courseCode
                        ? "-- Chọn môn học trước --"
                        : registeredClassesLoading
                          ? "-- Đang tải lớp --"
                          : "-- Chọn lớp --"}
                    </option>
                    {registeredClasses.map((item) => (
                      <option
                        key={`${item.maLhp}|${item.maLop}`}
                        value={`${item.maLhp}|${item.maLop}`}
                      >
                        {item.className} — LHP {item.maLhp} — {item.semester}
                      </option>
                    ))}
                  </select>
                  {registeredClassesError && (
                    <p
                      style={{
                        fontSize: "0.72rem",
                        color: "#ef4444",
                        marginTop: 4,
                      }}
                    >
                      {registeredClassesError}
                    </p>
                  )}
                  {!registeredClassesLoading &&
                    !registeredClassesError &&
                    form.courseCode &&
                    registeredClasses.length === 0 && (
                      <p
                        style={{
                          fontSize: "0.72rem",
                          color: "#64748b",
                          marginTop: 4,
                        }}
                      >
                        Chưa có lớp nào đăng ký môn học này.
                      </p>
                    )}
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
                  <select
                    className="ad-form-input"
                    value={form.room || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, room: e.target.value }))
                    }
                    disabled={
                      classrooms.filter((room) => room.status === "Hoạt động")
                        .length === 0
                    }
                  >
                    <option value="">-- Chọn phòng học --</option>
                    {classrooms
                      .filter((room) => room.status === "Hoạt động")
                      .map((room) => (
                        <option key={room.code} value={room.code}>
                          {room.code} — {room.name}
                        </option>
                      ))}
                  </select>
                  {classrooms.filter((room) => room.status === "Hoạt động")
                    .length === 0 && (
                    <p
                      style={{
                        fontSize: "0.72rem",
                        color: "#64748b",
                        marginTop: 4,
                      }}
                    >
                      Không có phòng học đang hoạt động trong cơ sở dữ liệu.
                    </p>
                  )}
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
                    value={form.semester || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, semester: e.target.value }))
                    }
                    disabled={scheduleSemesters.length === 0}
                  >
                    <option value="">
                      {scheduleSemestersError
                        ? "Không tải được danh sách học kỳ"
                        : scheduleSemesters.length
                          ? "-- Chọn học kỳ --"
                          : "Đang tải học kỳ..."}
                    </option>
                    {scheduleSemesters.map((semester) => (
                      <option key={semester.code} value={semester.name}>
                        {semester.name}
                      </option>
                    ))}
                  </select>
                  {scheduleSemestersError && (
                    <p
                      role="alert"
                      style={{
                        fontSize: "0.72rem",
                        color: "#ef4444",
                        marginTop: 4,
                      }}
                    >
                      {scheduleSemestersError}
                    </p>
                  )}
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
                disabled={
                  scheduleSaving ||
                  !form.courseCode ||
                  !form.maLhp ||
                  !form.maLop ||
                  !form.date ||
                  !form.room ||
                  !form.startTime ||
                  !form.endTime
                }
                onClick={handleSave}
              >
                {scheduleSaving ? "Đang lưu..." : "Tạo lịch học"}
              </button>
            </div>
          </div>
        </div>
      )}

      {sub === "view" && (
        <div className="ad-card">
          <div className="ad-card-header ad-schedule-view-header">
            <h3 className="ad-card-title">Xem thời khóa biểu</h3>
            <div className="ad-schedule-view-controls">
              <div className="ad-schedule-view-modes">
                {(
                  [
                    ["class", "Theo lớp"],
                    ["teacher", "Theo GV"],
                    ["room", "Theo phòng"],
                    ["faculty", "Theo khoa"],
                  ] as const
                ).map(([m, l]) => (
                  <button
                    key={m}
                    onClick={() => {
                      setViewMode(m);
                      setViewFilter(
                        m === "faculty" || m === "room" || m === "teacher"
                          ? "all"
                          : "",
                      );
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
              <SearchableFilterSelect
                key={viewMode}
                id="schedule-view-filter"
                label={
                  viewMode === "class"
                    ? "Lọc theo lớp"
                    : viewMode === "teacher"
                      ? "Lọc theo giảng viên"
                      : viewMode === "room"
                        ? "Lọc theo phòng"
                        : "Lọc theo khoa"
                }
                value={viewFilter}
                options={viewFilterOptions}
                onChange={setViewFilter}
              />
              <label className="ad-schedule-extra-filter">
                <span>Học kỳ</span>
                <select
                  className="ad-select-sm"
                  aria-label="Lọc theo học kỳ"
                  value={viewSemesterFilter}
                  onChange={(event) =>
                    setViewSemesterFilter(event.target.value)
                  }
                >
                  <option value="all">Tất cả học kỳ</option>
                  {scheduleSemesters.map((semester) => (
                    <option key={semester.code} value={semester.code}>
                      {semester.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ad-schedule-extra-filter">
                <span>Ca học</span>
                <select
                  className="ad-select-sm"
                  aria-label="Lọc theo ca học"
                  value={viewShiftFilter}
                  onChange={(event) => setViewShiftFilter(event.target.value)}
                >
                  <option value="all">Tất cả các ca</option>
                  <option value="Sáng">Sáng</option>
                  <option value="Chiều">Chiều</option>
                  <option value="Tối">Tối</option>
                </select>
              </label>
            </div>
          </div>

          <div className="ad-month-toolbar">
            <div className="ad-month-navigation">
              <button
                type="button"
                className="ad-month-nav-button"
                aria-label="Tháng trước"
                onClick={() => changeViewMonth(-1)}
              >
                ‹
              </button>
              <strong className="ad-month-label">{monthLabel}</strong>
              <button
                type="button"
                className="ad-month-nav-button"
                aria-label="Tháng tiếp theo"
                onClick={() => changeViewMonth(1)}
              >
                ›
              </button>
              <button
                type="button"
                className="ad-month-today-button"
                onClick={() => {
                  const today = new Date();
                  setViewMonth(
                    new Date(today.getFullYear(), today.getMonth(), 1),
                  );
                  setSelectedScheduleDate(
                    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`,
                  );
                }}
              >
                Hôm nay
              </button>
            </div>
            <span className="ad-month-summary">
              {datedSchedule.length} tiết học phù hợp bộ lọc
            </span>
            {viewMode === "room" && viewFilter && (
              <div
                className="ad-room-calendar-legend"
                aria-label="Chú giải trạng thái phòng"
              >
                <span className="ad-room-calendar-legend-item available">
                  <span aria-hidden="true" />
                  Còn trống
                </span>
                <span className="ad-room-calendar-legend-item booked">
                  <span aria-hidden="true" />
                  Đã xếp lịch
                </span>
                {selectedRoomUnavailable && (
                  <span className="ad-room-calendar-legend-item unavailable">
                    <span aria-hidden="true" />
                    {selectedRoom?.status}
                  </span>
                )}
              </div>
            )}
          </div>

          {viewMode === "faculty" &&
            Boolean(viewFilter) &&
            facultyScheduleLoading && (
              <p className="ad-month-status">
                Đang tải thời khóa biểu của khoa...
              </p>
            )}
          {viewMode === "faculty" &&
            Boolean(viewFilter) &&
            facultyScheduleError && (
              <div
                className="ad-month-status ad-month-status-error"
                role="alert"
              >
                <span>{facultyScheduleError}</span>
                <button
                  type="button"
                  className="ad-btn-outline"
                  onClick={() => setFacultyScheduleReload((value) => value + 1)}
                >
                  Thử lại
                </button>
              </div>
            )}
          <div
            className="ad-month-calendar"
            aria-label={`Thời khóa biểu tháng ${monthLabel}`}
          >
            {scheduleWeekdayNames.map((dayName) => (
              <div key={dayName} className="ad-month-weekday">
                {dayName}
              </div>
            ))}
            {scheduleCalendarDays.map((day) => {
              const isToday =
                day.dateKey ===
                `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;
              const isSelected = day.dateKey === selectedScheduleDate;
              const roomStatusClass =
                allRoomsSelected || allTeachersSelected || allClassesSelected
                  ? allRoomsSelected
                    ? "room-overview"
                    : allTeachersSelected
                      ? "teacher-overview"
                      : "class-overview"
                  : viewMode === "room" && viewFilter
                    ? selectedRoomUnavailable
                      ? "room-unavailable"
                      : day.sessions.length
                        ? "room-booked"
                        : "room-available"
                    : "";
              const visibleRoomSessions = day.sessions.slice(0, 2);
              const remainingRoomSessions =
                day.sessions.length - visibleRoomSessions.length;
              const visibleTeacherSessions = day.sessions.slice(0, 2);
              const remainingTeacherSessions =
                day.sessions.length - visibleTeacherSessions.length;
              const visibleClassSessions = day.sessions.slice(0, 3);
              const remainingClassSessions =
                day.sessions.length - visibleClassSessions.length;
              const normalizeShift = (value: string) =>
                value
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .toLocaleLowerCase("vi-VN");
              const getSessionShift = (session: ScheduleEntry) => {
                const shift = normalizeShift(session.shift ?? "");
                const shiftIndex = roomShiftLabels.findIndex((label) =>
                  shift.includes(normalizeShift(label)),
                );
                if (shiftIndex >= 0) return shiftIndex;

                const hour = Number(session.startTime.slice(0, 2));
                if (!Number.isFinite(hour)) return -1;
                return hour < 12 ? 0 : hour < 18 ? 1 : 2;
              };
              const roomShiftStats = roomShiftLabels.map((label, index) => {
                const occupiedRooms = new Set(
                  day.sessions
                    .filter((session) => getSessionShift(session) === index)
                    .map((session) => {
                      const room = classrooms.find(
                        (classroom) =>
                          classroom.name === session.room ||
                          classroom.code === session.room,
                      );
                      return room?.code || session.room.trim();
                    })
                    .filter(Boolean),
                );
                return {
                  label,
                  occupied: occupiedRooms.size,
                  total: totalRoomCount,
                };
              });
              const teacherShiftStats = roomShiftLabels.map((label, index) => {
                const activeTeachers = new Set(
                  day.sessions
                    .filter((session) => getSessionShift(session) === index)
                    .flatMap((session) =>
                      session.teacher
                        .split(",")
                        .map((name) => name.trim())
                        .filter(Boolean),
                    ),
                );
                return {
                  label,
                  occupied: activeTeachers.size,
                  total: scheduledTeacherNames.length,
                };
              });
              const classShiftStats = roomShiftLabels.map((label, index) => {
                const activeClasses = new Set(
                  day.sessions
                    .filter((session) => getSessionShift(session) === index)
                    .map((session) => session.class || session.maLop || "")
                    .filter(Boolean),
                );
                return {
                  label,
                  occupied: activeClasses.size,
                  total: scheduledClassNames.length,
                };
              });
              const peakRoomOccupancy = roomShiftStats.reduce(
                (peak, stat) =>
                  stat.total > 0
                    ? Math.max(
                        peak,
                        Math.round((stat.occupied / stat.total) * 100),
                      )
                    : peak,
                0,
              );
              const peakTeacherOccupancy = teacherShiftStats.reduce(
                (peak, stat) =>
                  stat.total > 0
                    ? Math.max(
                        peak,
                        Math.round((stat.occupied / stat.total) * 100),
                      )
                    : peak,
                0,
              );
              const peakClassOccupancy = classShiftStats.reduce(
                (peak, stat) =>
                  stat.total > 0
                    ? Math.max(
                        peak,
                        Math.round((stat.occupied / stat.total) * 100),
                      )
                    : peak,
                0,
              );
              const roomStatusLabel = allRoomsSelected
                ? `sử dụng cao nhất ${peakRoomOccupancy}%`
                : allTeachersSelected
                  ? `giảng viên có lịch cao nhất ${peakTeacherOccupancy}%`
                  : allClassesSelected
                    ? `lớp có lịch cao nhất ${peakClassOccupancy}%`
                    : viewMode === "room" && viewFilter
                      ? selectedRoomUnavailable
                        ? selectedRoom?.status || "Không khả dụng"
                        : day.sessions.length
                          ? "Đã xếp lịch"
                          : "Còn trống"
                      : "";
              return (
                <button
                  type="button"
                  key={day.dateKey}
                  className={[
                    "ad-month-day",
                    day.isCurrentMonth ? "" : "outside-month",
                    isToday ? "today" : "",
                    day.sessions.length ? "has-sessions" : "",
                    viewMode === "class" && viewFilter ? "class-filtered" : "",
                    roomStatusClass,
                    isSelected ? "selected" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-label={`Xem lịch ngày ${day.date.getDate()} tháng ${day.date.getMonth() + 1}${allRoomsSelected || allTeachersSelected || allClassesSelected ? `, ${day.sessions.length} tiết học, ${roomStatusLabel}` : viewMode === "room" && viewFilter ? `, ${day.sessions.length} lịch, trạng thái phòng: ${roomStatusLabel}` : day.sessions.length ? `, có ${day.sessions.length} tiết học` : ", không có tiết học"}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedScheduleDate(day.dateKey);
                    if (!day.isCurrentMonth) {
                      setViewMonth(
                        new Date(
                          day.date.getFullYear(),
                          day.date.getMonth(),
                          1,
                        ),
                      );
                    }
                  }}
                >
                  <span className="ad-month-date-button">
                    <span>{day.date.getDate()}</span>
                    {isToday && (
                      <span className="ad-month-today-badge">Hôm nay</span>
                    )}
                  </span>
                  {allRoomsSelected ||
                  allTeachersSelected ||
                  allClassesSelected ? (
                    <div className="ad-month-room-overview">
                      <span
                        className="ad-month-room-utilization-badge"
                        title={
                          allRoomsSelected
                            ? "Tỷ lệ phòng được sử dụng cao nhất trong ngày"
                            : allTeachersSelected
                              ? "Tỷ lệ giảng viên có lịch cao nhất trong ngày"
                              : "Tỷ lệ lớp có lịch cao nhất trong ngày"
                        }
                      >
                        {allRoomsSelected
                          ? peakRoomOccupancy
                          : allTeachersSelected
                            ? peakTeacherOccupancy
                            : peakClassOccupancy}
                        %
                      </span>
                      <div className="ad-month-room-shift-list">
                        {(allRoomsSelected
                          ? roomShiftStats
                          : allTeachersSelected
                            ? teacherShiftStats
                            : classShiftStats
                        ).map((stat) => (
                          <span key={stat.label}>
                            {stat.label}: {stat.occupied}/{stat.total}{" "}
                            {allRoomsSelected
                              ? "phòng"
                              : allTeachersSelected
                                ? "giảng viên"
                                : "lớp"}
                          </span>
                        ))}
                      </div>
                      <span
                        className="ad-month-room-progress"
                        role="progressbar"
                        aria-label={`Mức ${allRoomsSelected ? "sử dụng phòng" : allTeachersSelected ? "giảng viên có lịch" : "lớp có lịch"} cao nhất trong ngày ${day.date.getDate()} tháng ${day.date.getMonth() + 1}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={
                          allRoomsSelected
                            ? peakRoomOccupancy
                            : allTeachersSelected
                              ? peakTeacherOccupancy
                              : peakClassOccupancy
                        }
                      >
                        <span
                          style={{
                            width: `${allRoomsSelected ? peakRoomOccupancy : allTeachersSelected ? peakTeacherOccupancy : peakClassOccupancy}%`,
                          }}
                        />
                      </span>
                    </div>
                  ) : viewMode === "room" && viewFilter ? (
                    <div className="ad-month-room-sessions" aria-hidden="true">
                      {day.sessions.length > 0 && (
                        <span className="ad-month-room-count">
                          {day.sessions.length} lịch
                        </span>
                      )}
                      {visibleRoomSessions.map((session) => (
                        <span
                          key={session.id}
                          className="ad-month-room-label"
                          title={`${session.shift || "Chưa rõ ca"} · ${session.courseName}`}
                        >
                          {session.shift || "Chưa rõ ca"} ·{" "}
                          {session.courseName || session.courseCode}
                        </span>
                      ))}
                      {remainingRoomSessions > 0 && (
                        <span className="ad-month-room-more">
                          +{remainingRoomSessions} lịch
                        </span>
                      )}
                      {day.sessions.length === 0 && (
                        <span className="ad-month-room-empty">
                          {roomStatusLabel}
                        </span>
                      )}
                    </div>
                  ) : viewMode === "teacher" && viewFilter ? (
                    <div className="ad-month-teacher-sessions">
                      {visibleTeacherSessions.map((session) => (
                        <span
                          key={session.id}
                          className="ad-month-teacher-session"
                          title={`${session.courseName || session.courseCode} · ${session.startTime}–${session.endTime}`}
                        >
                          <strong>
                            {session.startTime}–{session.endTime}
                          </strong>
                          <span>
                            {session.courseName || session.courseCode}
                          </span>
                        </span>
                      ))}
                      {remainingTeacherSessions > 0 && (
                        <span className="ad-month-teacher-more">
                          +{remainingTeacherSessions} lịch dạy
                        </span>
                      )}
                    </div>
                  ) : viewMode === "class" && viewFilter ? (
                    <div className="ad-month-class-sessions">
                      {day.sessions.length > 0 && (
                        <span className="ad-month-class-count">
                          {day.sessions.length} buổi
                        </span>
                      )}
                      {visibleClassSessions.map((session) => (
                        <span
                          key={session.id}
                          className="ad-month-class-session"
                          title={`${session.courseName || session.courseCode} · ${session.room || "Chưa có phòng"}`}
                        >
                          <span className="ad-month-class-session-dot" />
                          <span>
                            {session.courseName || session.courseCode}
                            {" · "}
                            {session.room || "Chưa có phòng"}
                          </span>
                        </span>
                      ))}
                      {remainingClassSessions > 0 && (
                        <span className="ad-month-class-more">
                          +{remainingClassSessions} lịch
                        </span>
                      )}
                    </div>
                  ) : viewMode === "faculty" ? (
                    <div className="ad-month-class-list">
                      {Array.from(
                        new Set(
                          day.sessions.map(
                            (session) =>
                              session.class || session.maLop || "Chưa rõ lớp",
                          ),
                        ),
                      ).map((className) => (
                        <span
                          key={className}
                          className="ad-month-class-label"
                          title={className}
                        >
                          {className}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="ad-month-session-dots" aria-hidden="true">
                      {day.sessions.map((session) => (
                        <span
                          key={session.id}
                          className="ad-month-session-dot"
                          title={`${session.startTime}–${session.endTime} · ${session.courseName} · ${session.class}`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <section className="ad-month-day-details" aria-live="polite">
            <div className="ad-month-details-header">
              <div>
                <p className="ad-month-details-eyebrow">LỊCH TRONG NGÀY</p>
                <h4>{selectedScheduleDateLabel}</h4>
              </div>
              <span className="ad-month-details-count">
                {selectedScheduleDay.length} tiết học
              </span>
            </div>
            {selectedScheduleDay.length === 0 ? (
              <p className="ad-month-empty-day">
                Ngày này không có tiết học phù hợp với bộ lọc hiện tại.
              </p>
            ) : (
              <div className="ad-month-details-list">
                {selectedScheduleDay.map((session) => (
                  <article key={session.id} className="ad-month-detail-card">
                    <div className="ad-month-detail-time">
                      <strong>{session.startTime}</strong>
                      <span>{session.endTime}</span>
                      {session.shift && (
                        <span className="ad-month-detail-shift">
                          {session.shift}
                        </span>
                      )}
                    </div>
                    <div className="ad-month-detail-content">
                      <h5>{session.courseName}</h5>
                      <p>
                        {session.courseCode} ·{" "}
                        {session.type === "LT"
                          ? "Lý thuyết"
                          : session.type === "TH"
                            ? "Thực hành"
                            : "Bài tập"}
                      </p>
                      <div className="ad-month-detail-meta">
                        <span>Khoa: {session.faculty || "Chưa rõ"}</span>
                        <span>Lớp: {session.class || "Chưa có"}</span>
                        <span>
                          Giảng viên: {session.teacher || "Chưa phân công"}
                        </span>
                        <span>Phòng: {session.room || "Chưa có"}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {sub === "exam" && (
        <ExamTab
          exams={exams}
          courses={courses}
          faculties={facultyCatalog}
          courseSections={courseSections}
          classrooms={classrooms}
          onReloadClassrooms={onReloadClassrooms}
          onReloadCourseSections={onReloadCourseSections}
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
  faculties,
  courseSections,
  classrooms,
  onReloadClassrooms,
  onReloadCourseSections,
  onAdd,
  onUpdate,
  onDelete,
}: {
  exams: ExamEntry[];
  courses: Course[];
  faculties: Faculty[];
  courseSections: CourseSection[];
  classrooms: Classroom[];
  onReloadClassrooms: () => Promise<{
    success: boolean;
    classrooms?: Classroom[];
    message?: string;
  }>;
  onReloadCourseSections: () => Promise<{
    success: boolean;
    sections?: CourseSection[];
    message?: string;
  }>;
  onAdd: (e: ExamEntry) => Promise<{ success: boolean; message?: string }>;
  onUpdate: (e: ExamEntry) => Promise<{ success: boolean; message?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; message?: string }>;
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
    semester: "",
    note: "",
  });

  const [showForm, setShowForm] = useState(false);
  const [editExam, setEditExam] = useState<ExamEntry | null>(null);
  const [form, setForm] = useState<Partial<ExamEntry>>(blankForm());
  const [semesterOptions, setSemesterOptions] = useState<SemesterRecord[]>([]);
  const [semesterOptionsError, setSemesterOptionsError] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [formSections, setFormSections] = useState(courseSections);
  const [formClassrooms, setFormClassrooms] = useState(classrooms);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [search, setSearch] = useState("");
  const [filterFormat, setFilterFormat] = useState<ExamEntry["format"] | "all">(
    "all",
  );
  const [filterSemester, setFilterSemester] = useState("all");
  const [filterFaculty, setFilterFaculty] = useState("all");
  const [confirmDel, setConfirmDel] = useState<ExamEntry | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadSemesters = async () => {
      setSemesterOptionsError("");
      try {
        const response = await fetch(
          `http://${window.location.hostname}:5000/api/admin/hoc-ky`,
          {
            cache: "no-store",
            headers: adminAuthHeaders(),
            signal: controller.signal,
          },
        );
        const result: unknown = await response.json().catch(() => null);
        if (
          !response.ok ||
          !result ||
          typeof result !== "object" ||
          !("success" in result) ||
          result.success !== true ||
          !("semesters" in result) ||
          !Array.isArray(result.semesters)
        ) {
          const message =
            result &&
            typeof result === "object" &&
            "message" in result &&
            typeof result.message === "string"
              ? result.message
              : "Không thể tải danh sách học kỳ từ cơ sở dữ liệu.";
          throw new Error(message);
        }
        const loadedSemesters = result.semesters.filter(
          (semester): semester is SemesterRecord =>
            typeof semester === "object" &&
            semester !== null &&
            "code" in semester &&
            typeof semester.code === "string" &&
            "name" in semester &&
            typeof semester.name === "string",
        );
        setSemesterOptions(loadedSemesters);
      } catch (reason) {
        if (controller.signal.aborted) return;
        console.error("Lỗi tải học kỳ cho biểu mẫu lịch thi:", reason);
        setSemesterOptions([]);
        setSemesterOptionsError(
          reason instanceof Error
            ? reason.message
            : "Không thể tải danh sách học kỳ từ cơ sở dữ liệu.",
        );
      }
    };
    void loadSemesters();
    return () => controller.abort();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const openAdd = async () => {
    setLoadingOptions(true);
    const [sectionResult, classroomResult] = await Promise.all([
      onReloadCourseSections(),
      onReloadClassrooms(),
    ]);
    setLoadingOptions(false);
    if (!sectionResult.success || !classroomResult.success) {
      showToast(
        sectionResult.message ||
          classroomResult.message ||
          "Không thể tải dữ liệu từ cơ sở dữ liệu.",
      );
      return;
    }
    setFormSections(sectionResult.sections ?? []);
    setFormClassrooms(classroomResult.classrooms ?? []);
    setEditExam(null);
    setForm(blankForm());
    setSelectedSemester("");
    setShowForm(true);
  };
  const openEdit = (e: ExamEntry) => {
    setEditExam(e);
    setFormSections(courseSections);
    setFormClassrooms(classrooms);
    const room = classrooms.find(
      (classroom) => classroom.code === e.room || classroom.name === e.room,
    );
    setForm({ ...e, room: room?.code ?? e.room });
    setSelectedSemester(e.semester);
    setShowForm(true);
  };
  const closeForm = () => {
    setShowForm(false);
    setEditExam(null);
    setForm(blankForm());
    setSelectedSemester("");
  };

  const handleSave = async () => {
    if (
      !form.maLhp ||
      !form.date ||
      !form.room ||
      !form.startTime ||
      !form.endTime
    )
      return;
    const day = deriveDayFromDate(form.date);
    const payload = {
      ...form,
      day,
      class: form.class || `LHP ${form.maLhp}`,
      note: form.note ?? "",
    } as ExamEntry;
    const result = editExam
      ? await onUpdate({ ...editExam, ...payload })
      : await onAdd({ ...payload, id: "" });
    if (!result.success) {
      showToast(result.message || "Lưu lịch thi thất bại.");
      return;
    }
    if (editExam) {
      showToast(result.message || "Đã cập nhật lịch thi thành công!");
    } else {
      showToast(result.message || "Đã thêm lịch thi thành công!");
    }
    closeForm();
  };

  const semesters = semesterOptions;
  const normalizeFacultyKey = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLocaleLowerCase("vi-VN");
  const facultyByCourseCode = new Map(
    courses.map((course) => [
      course.code.trim(),
      faculties.find(
        (faculty) =>
          normalizeFacultyKey(faculty.name) ===
            normalizeFacultyKey(course.faculty) ||
          normalizeFacultyKey(faculty.code) ===
            normalizeFacultyKey(course.faculty),
      ),
    ]),
  );

  const filtered = exams.filter((e) => {
    const q = search.toLowerCase();
    const matchSearch =
      e.courseName.toLowerCase().includes(q) ||
      e.courseCode.toLowerCase().includes(q) ||
      e.class.toLowerCase().includes(q) ||
      e.room.toLowerCase().includes(q);
    const matchFormat = filterFormat === "all" || e.format === filterFormat;
    const selectedSemester = semesterOptions.find(
      (semester) => semester.code === filterSemester,
    );
    const matchSem =
      filterSemester === "all" ||
      e.semesterCode === filterSemester ||
      e.semester === selectedSemester?.name;
    const courseFaculty = facultyByCourseCode.get(e.courseCode.trim());
    const matchFaculty =
      filterFaculty === "all" || courseFaculty?.code === filterFaculty;
    return matchSearch && matchFormat && matchSem && matchFaculty;
  });

  const canSave =
    !!form.maLhp &&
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
            <select
              className="ad-select-sm"
              aria-label="Lọc lịch thi theo học kỳ"
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value)}
              disabled={!semesters.length}
            >
              <option value="all">Tất cả học kỳ</option>
              {semesters.map((semester) => (
                <option key={semester.code} value={semester.code}>
                  {semester.name}
                </option>
              ))}
            </select>
            {faculties.length > 0 && (
              <select
                className="ad-select-sm"
                aria-label="Lọc lịch thi theo khoa"
                value={filterFaculty}
                onChange={(e) => setFilterFaculty(e.target.value)}
              >
                <option value="all">Tất cả khoa</option>
                {faculties.map((faculty) => (
                  <option key={faculty.code} value={faculty.code}>
                    {faculty.name}
                  </option>
                ))}
              </select>
            )}
            <button
              className="ad-btn-primary"
              onClick={() => void openAdd()}
              disabled={loadingOptions}
            >
              {loadingOptions ? "Đang tải dữ liệu..." : "+ Thêm lịch thi"}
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
                  <label>Mã lớp học phần *</label>
                  <select
                    className="ad-form-input"
                    value={form.maLhp ? String(form.maLhp) : ""}
                    onChange={(e) => {
                      const section = formSections.find(
                        (item) => item.id === e.target.value,
                      );
                      setForm((f) => ({
                        ...f,
                        maLhp: section ? Number(section.id) : undefined,
                        courseCode: section?.courseCode ?? "",
                        courseName: section?.courseName ?? "",
                        class: section ? `LHP ${section.id}` : "",
                        semester: section?.semester ?? "",
                      }));
                      setSelectedSemester(section?.semester ?? "");
                    }}
                  >
                    <option value="">
                      {!selectedSemester
                        ? "-- Chọn học kỳ trước --"
                        : formSections.some(
                              (section) =>
                                section.semester === selectedSemester,
                            )
                          ? "-- Chọn mã lớp học phần --"
                          : "Không có lớp học phần trong học kỳ này"}
                    </option>
                    {formSections
                      .filter(
                        (section) => section.semester === selectedSemester,
                      )
                      .map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.id} — {section.courseCode} ·{" "}
                          {section.courseName} ({section.semester})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="ad-form-field">
                  <label>Môn học</label>
                  <input
                    className="ad-form-input"
                    value={
                      form.courseCode || form.courseName
                        ? `${form.courseCode || ""} — ${form.courseName || ""}`
                        : ""
                    }
                    readOnly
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
                  <select
                    className="ad-form-input"
                    value={form.room || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, room: e.target.value }))
                    }
                  >
                    <option value="">
                      {formClassrooms.length
                        ? "-- Chọn phòng thi --"
                        : "Không có phòng trong cơ sở dữ liệu"}
                    </option>
                    {formClassrooms
                      .filter((classroom) => classroom.status === "Hoạt động")
                      .map((classroom) => (
                        <option key={classroom.code} value={classroom.code}>
                          {classroom.code} — {classroom.name}
                          {classroom.building ? ` · ${classroom.building}` : ""}
                        </option>
                      ))}
                  </select>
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
                    aria-label="Chọn học kỳ thi"
                    value={selectedSemester}
                    disabled={Boolean(editExam) || semesterOptions.length === 0}
                    onChange={(event) => {
                      const semester = event.target.value;
                      setSelectedSemester(semester);
                      setForm((current) => ({
                        ...current,
                        semester,
                        maLhp: undefined,
                        courseCode: "",
                        courseName: "",
                        class: "",
                      }));
                    }}
                  >
                    <option value="">
                      {semesterOptionsError
                        ? "Không tải được học kỳ"
                        : semesterOptions.length
                          ? "-- Chọn học kỳ --"
                          : "Đang tải học kỳ..."}
                    </option>
                    {semesterOptions.map((semester) => (
                      <option key={semester.code} value={semester.name}>
                        {semester.name}
                      </option>
                    ))}
                  </select>
                  {semesterOptionsError && (
                    <p
                      role="alert"
                      style={{
                        fontSize: "0.72rem",
                        color: "#ef4444",
                        marginTop: 4,
                      }}
                    >
                      {semesterOptionsError}
                    </p>
                  )}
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
                  * Vui lòng chọn lớp học phần và điền ngày thi, giờ, phòng thi.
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
            void (async () => {
              const result = await onDelete(confirmDel.id);
              if (!result.success) {
                showToast(result.message || "Xóa lịch thi thất bại.");
                return;
              }
              setConfirmDel(null);
              showToast(result.message || "Đã xóa lịch thi thành công!");
            })();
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
  onChangePassword,
}: {
  admins: AdminAccount[];
  currentAdminId: string;
  onAdd: (a: AdminAccount) => Promise<{ success: boolean; message?: string }>;
  onUpdate: (
    a: AdminAccount,
  ) => Promise<{ success: boolean; message?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; message?: string }>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ success: boolean; message?: string }>;
}) {
  const [sub, setSub] = useState<"list" | "password">("list");
  const [showForm, setShowForm] = useState(false);
  const [editAdmin, setEditAdmin] = useState<AdminAccount | null>(null);
  const [form, setForm] = useState({ name: "", username: "", password: "" });
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmDel, setConfirmDel] = useState<AdminAccount | null>(null);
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

  const closeAdminForm = () => {
    setShowForm(false);
    setEditAdmin(null);
    setForm({ name: "", username: "", password: "" });
    setShowFormPassword(false);
  };

  const handleSave = async () => {
    if (
      !form.name.trim() ||
      !form.username.trim() ||
      (!editAdmin && form.password.length < 6) ||
      (form.password.length > 0 &&
        (form.password.length < 6 || form.password.length > 255))
    ) {
      showToast("Vui lòng kiểm tra thông tin và mật khẩu (6–255 ký tự).");
      return;
    }
    const now = new Date();
    const date = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
    const admin = {
      id: editAdmin?.id ?? "",
      name: form.name.trim(),
      username: form.username.trim(),
      password: form.password,
      createdAt: editAdmin?.createdAt ?? date,
      role: "staff",
    } as AdminAccount;
    const result = editAdmin
      ? await onUpdate(admin)
      : await onAdd({ ...admin, password: form.password });
    if (!result.success) {
      showToast(result.message || "Lưu quản trị viên thất bại.");
      return;
    }
    showToast(
      result.message ||
        (editAdmin
          ? "Đã cập nhật quản trị viên."
          : "Đã thêm quản trị viên mới."),
    );
    closeAdminForm();
  };

  const doDelete = async (a: AdminAccount) => {
    const result = await onDelete(a.id);
    if (!result.success) {
      showToast(result.message || "Xóa quản trị viên thất bại.");
      return;
    }
    setConfirmDel(null);
    showToast(result.message || `Đã xóa quản trị viên ${a.name}.`);
  };

  const handleChangePass = async () => {
    setPwError("");
    if (!pwForm.current.trim()) {
      setPwError("Vui lòng nhập mật khẩu hiện tại.");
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
    if (!currentAdmin) {
      setPwError("Không xác định được tài khoản quản trị viên.");
      return;
    }
    const result = await onChangePassword(pwForm.current, pwForm.next.trim());
    if (!result.success) {
      setPwError(result.message || "Đổi mật khẩu thất bại.");
      return;
    }
    setPwForm({ current: "", next: "", confirm: "" });
    showToast(result.message || "Đã đổi mật khẩu thành công!");
  };

  return (
    <div className="ad-page">
      <SubTabs
        tabs={[
          { id: "list", label: "Danh sách quản trị viên" },
          ...(isMaster ? [{ id: "password", label: "Đổi mật khẩu" }] : []),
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
                    onClick={() => {
                      setEditAdmin(null);
                      setForm({ name: "", username: "", password: "" });
                      setShowFormPassword(false);
                      setShowForm(true);
                    }}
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
                        <td style={{ fontSize: "0.78rem", color: "#64748b" }}>
                          {a.role === "master" && a.id === currentAdminId
                            ? a.password || "Không có dữ liệu"
                            : "Không hiển thị"}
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
                            <div style={{ display: "flex", gap: 5 }}>
                              <button
                                className="ad-act-btn edit"
                                onClick={() => {
                                  setEditAdmin(a);
                                  setForm({
                                    name: a.name,
                                    username: a.username,
                                    password: "",
                                  });
                                  setShowFormPassword(false);
                                  setShowForm(true);
                                }}
                              >
                                Sửa
                              </button>
                              <button
                                className="ad-act-btn del"
                                onClick={() => setConfirmDel(a)}
                              >
                                Xóa
                              </button>
                            </div>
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
        <div className="ad-modal-bg" onClick={closeAdminForm}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h3>{editAdmin ? "Sửa Admin Staff" : "Thêm Admin Staff"}</h3>
              <button className="ad-modal-close" onClick={closeAdminForm}>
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
                {editAdmin ? (
                  "Cập nhật thông tin tài khoản Admin Staff."
                ) : (
                  <>
                    Quản trị viên mới sẽ có vai trò <strong>Admin Staff</strong>
                    .
                  </>
                )}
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
                  <label>
                    {editAdmin
                      ? "Mật khẩu mới (để trống nếu không đổi)"
                      : "Mật khẩu (tối thiểu 6 ký tự)"}
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      className="ad-form-input"
                      type={showFormPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, password: e.target.value }))
                      }
                      autoComplete="new-password"
                      placeholder={
                        editAdmin ? "Nhập để đổi mật khẩu" : "Nhập mật khẩu"
                      }
                    />
                    <button
                      className="ad-btn-outline"
                      type="button"
                      onClick={() => setShowFormPassword((visible) => !visible)}
                      aria-label={
                        showFormPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
                    >
                      {showFormPassword ? "Ẩn" : "Hiện"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button className="ad-btn-outline" onClick={closeAdminForm}>
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                onClick={() => void handleSave()}
              >
                {editAdmin ? "Lưu thay đổi" : "Thêm quản trị viên"}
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

function AdminProfilePage({
  admin,
  onChangePassword,
}: {
  admin: AdminAccount;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ success: boolean; message?: string }>;
}) {
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [message, setMessage] = useState("");

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setPwForm({ current: "", next: "", confirm: "" });
    setPwError("");
  };

  const handleChangePassword = async () => {
    setPwError("");
    setMessage("");
    if (!pwForm.current) {
      setPwError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (pwForm.next.length < 6 || pwForm.next.length > 255) {
      setPwError("Mật khẩu mới phải có từ 6 đến 255 ký tự.");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError("Xác nhận mật khẩu không khớp.");
      return;
    }

    const result = await onChangePassword(pwForm.current, pwForm.next);
    if (!result.success) {
      setPwError(result.message || "Đổi mật khẩu thất bại.");
      return;
    }
    setPwForm({ current: "", next: "", confirm: "" });
    setShowPasswordModal(false);
    setMessage(result.message || "Đổi mật khẩu thành công.");
  };

  return (
    <div className="db-page">
      <div className="db-two-col">
        <div className="db-card">
          <div className="db-card-header">
            <h3 className="db-card-title">Thông tin cá nhân</h3>
          </div>
          <div className="db-profile-avatar-wrap">
            <div className="db-profile-avatar">
              {admin.name.split(" ").slice(-1)[0]?.charAt(0) ?? "A"}
            </div>
            <div>
              <p className="db-profile-name">{admin.name}</p>
              <p className="db-profile-id">
                Quản trị viên ·{" "}
                {admin.role === "master" ? "System Master" : "Admin Staff"}
              </p>
            </div>
          </div>
          <div className="db-profile-fields">
            {[
              ["Họ và tên", admin.name],
              ["Tên tài khoản", admin.username],
              ["Vai trò", "Admin Staff"],
              ["Ngày tạo", admin.createdAt || "Chưa có thông tin"],
            ].map(([label, value]) => (
              <div key={label} className="db-profile-row">
                <span className="db-profile-label">{label}</span>
                <span className="db-profile-value">{value}</span>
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
                setPwForm({ current: "", next: "", confirm: "" });
                setPwError("");
                setMessage("");
                setShowPasswordModal(true);
              }}
            >
              🔒 Đổi mật khẩu
            </button>
            {message && (
              <p
                style={{
                  margin: 0,
                  fontSize: "0.78rem",
                  color: "#059669",
                  fontWeight: 600,
                }}
              >
                {message}
              </p>
            )}
          </div>
        </div>
      </div>

      {showPasswordModal && (
        <div className="ad-modal-bg" onClick={closePasswordModal}>
          <div
            className="ad-modal ad-modal-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Đổi mật khẩu</h3>
              <button className="ad-modal-close" onClick={closePasswordModal}>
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
                ).map(([key, label]) => (
                  <div key={key} className="ad-form-field">
                    <label>
                      {label} <span style={{ color: "#ef4444" }}>*</span>
                    </label>
                    <input
                      type="password"
                      className="ad-form-input"
                      autoComplete={
                        key === "current" ? "current-password" : "new-password"
                      }
                      value={pwForm[key]}
                      onChange={(e) => {
                        setPwError("");
                        setPwForm((form) => ({
                          ...form,
                          [key]: e.target.value,
                        }));
                      }}
                    />
                  </div>
                ))}
                {pwError && (
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.78rem",
                      color: "#ef4444",
                      fontWeight: 600,
                    }}
                  >
                    {pwError}
                  </p>
                )}
              </div>
            </div>
            <div className="ad-modal-footer">
              <button className="ad-btn-outline" onClick={closePasswordModal}>
                Hủy
              </button>
              <button
                className="ad-btn-primary"
                onClick={() => void handleChangePassword()}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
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
  onAddMajor: (
    m: Major,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateMajor: (
    m: Major,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onDeleteMajor: (
    id: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onAddClassGroup: (
    c: ClassGroup,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onDeleteClassGroup: (
    id: string,
  ) => void | Promise<{ success: boolean; message?: string }>;
  onUpdateClassGroup: (
    c: ClassGroup,
  ) => void | Promise<{ success: boolean; message?: string }>;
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
  const [facultyDetail, setFacultyDetail] = useState<Faculty | null>(null);
  const [facultyContextMenu, setFacultyContextMenu] = useState<{
    x: number;
    y: number;
    faculty: Faculty;
  } | null>(null);
  const facultyContextMenuRef = useRef<HTMLDivElement>(null);
  const [facultyContextMenuPos, setFacultyContextMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [roleModal, setRoleModal] = useState<Faculty | null>(null);
  const [roleForm, setRoleForm] = useState<{
    dean: string;
    viceDean1: string;
    viceDean2: string;
  }>({ dean: "", viceDean1: "", viceDean2: "" });

  useLayoutEffect(() => {
    if (!facultyContextMenu) {
      setFacultyContextMenuPos(null);
      return;
    }
    if (!facultyContextMenuRef.current) return;
    const rect = facultyContextMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = facultyContextMenu.x;
    let y = facultyContextMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setFacultyContextMenuPos({ x, y });
  }, [facultyContextMenu]);

  const formatFacultyDateForInput = (value?: string) => {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
  };

  const openFacEdit = (f: Faculty) => {
    setEditFaculty(f);
    setFForm({
      name: f.name,
      code: f.code,
      description: f.description,
      createdAt: formatFacultyDateForInput(f.createdAt),
    });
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
        roles: [],
        ...fForm,
        createdAt: fForm.createdAt || new Date().toISOString().slice(0, 10),
      } as Faculty);
      showToast("Đã thêm khoa mới thành công!");
    }
    closeFacForm();
  };

  const openRoleModal = (f: Faculty) => {
    const roles = f.roles ?? [];
    const facultyTeacherIds = new Set(
      teachersInFaculty(f).map((teacher) => teacher.id),
    );
    const dean = roles.find(
      (r) => r.position === "dean" && facultyTeacherIds.has(r.teacherId),
    );
    const vices = roles.filter(
      (r) => r.position === "vice_dean" && facultyTeacherIds.has(r.teacherId),
    );
    setRoleForm({
      dean: dean?.teacherId ?? "",
      viceDean1: vices[0]?.teacherId ?? "",
      viceDean2: vices[1]?.teacherId ?? "",
    });
    setRoleModal(f);
  };

  const saveRoles = () => {
    if (!roleModal) return;
    const facultyTeacherIds = new Set(
      teachersInFaculty(roleModal).map((teacher) => teacher.id),
    );
    const selectedTeacherIds = [
      roleForm.dean,
      roleForm.viceDean1,
      roleForm.viceDean2,
    ].filter(Boolean);
    if (selectedTeacherIds.some((id) => !facultyTeacherIds.has(id))) {
      showToast("Chỉ có thể phân công giảng viên thuộc khoa này.");
      return;
    }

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
  const [majorListReveal, setMajorListReveal] = useState(0);
  const [showMajorForm, setShowMajorForm] = useState(false);
  const [mForm, setMForm] = useState<Partial<Major>>({
    credits: 140,
    duration: 4,
  });
  const [editMajor, setEditMajor] = useState<Major | null>(null);
  const [confirmDelMajor, setConfirmDelMajor] = useState<Major | null>(null);
  const [majorFacFilter, setMajorFacFilter] = useState("all");
  const [majorContextMenu, setMajorContextMenu] = useState<{
    x: number;
    y: number;
    major: Major;
  } | null>(null);
  const majorContextMenuRef = useRef<HTMLDivElement>(null);
  const [majorContextMenuPos, setMajorContextMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [majorDetail, setMajorDetail] = useState<Major | null>(null);

  useLayoutEffect(() => {
    if (!majorContextMenu) {
      setMajorContextMenuPos(null);
      return;
    }
    if (!majorContextMenuRef.current) return;
    const rect = majorContextMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = majorContextMenu.x;
    let y = majorContextMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setMajorContextMenuPos({ x, y });
  }, [majorContextMenu]);

  const resetMajorFilters = () => {
    setMajorSearch("");
    setMajorFacFilter("all");
    setMajorListReveal((current) => current + 1);
  };

  const openMajorEdit = (m: Major) => {
    setEditMajor(m);
    setMForm({
      name: m.name,
      code: m.code,
      facultyId: m.facultyId,
      credits: m.credits,
      duration: m.duration,
      note: m.note ?? "",
    });
    setShowMajorForm(true);
  };
  const closeMajorForm = () => {
    setShowMajorForm(false);
    setEditMajor(null);
    setMForm({ credits: 140, duration: 4 });
  };

  const saveMajor = async () => {
    if (!mForm.name || !mForm.code || !mForm.facultyId) return;
    const payload = {
      ...(editMajor ?? { id: "M" + Date.now() }),
      ...mForm,
      name: mForm.name.trim(),
      code: mForm.code.trim().toUpperCase(),
      note: mForm.note?.trim() ?? "",
    } as Major;
    try {
      const result = editMajor
        ? await onUpdateMajor(payload)
        : await onAddMajor(payload);
      if (result?.success === false) {
        showToast(result.message || "Lưu ngành thất bại.");
        return;
      }
      showToast(
        editMajor
          ? "Đã cập nhật ngành thành công!"
          : "Đã thêm ngành mới thành công!",
      );
      closeMajorForm();
    } catch (error: any) {
      showToast(error?.message || "Không thể lưu ngành.");
    }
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
  const classesInMajor = (major: Major) =>
    classGroups.filter(
      (group) => group.majorId === major.id || group.majorId === major.code,
    );

  // ── Class state ──
  const [classSearch, setClassSearch] = useState("");
  const [showClassForm, setShowClassForm] = useState(false);
  const [cForm, setCForm] = useState<Partial<ClassGroup>>({});
  const [editClass, setEditClass] = useState<ClassGroup | null>(null);
  const [confirmDelClass, setConfirmDelClass] = useState<ClassGroup | null>(
    null,
  );
  const [classContextMenu, setClassContextMenu] = useState<{
    x: number;
    y: number;
    classGroup: ClassGroup;
  } | null>(null);
  const classContextMenuRef = useRef<HTMLDivElement>(null);
  const [classContextMenuPos, setClassContextMenuPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [classDetail, setClassDetail] = useState<ClassGroup | null>(null);
  const [classFacFilter, setClassFacFilter] = useState("all");

  useLayoutEffect(() => {
    if (!classContextMenu) {
      setClassContextMenuPos(null);
      return;
    }
    if (!classContextMenuRef.current) return;
    const rect = classContextMenuRef.current.getBoundingClientRect();
    const margin = 8;
    let x = classContextMenu.x;
    let y = classContextMenu.y;
    if (y + rect.height > window.innerHeight - margin) {
      y = Math.max(margin, window.innerHeight - rect.height - margin);
    }
    if (x + rect.width > window.innerWidth - margin) {
      x = Math.max(margin, window.innerWidth - rect.width - margin);
    }
    setClassContextMenuPos({ x, y });
  }, [classContextMenu]);

  const resetClassFilters = () => {
    setClassSearch("");
    setClassFacFilter("all");
  };

  const openNewClassForm = () => {
    setEditClass(null);
    setCForm({});
    setShowClassForm(true);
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
        showToast(result?.message || "Cập nhật lớp thất bại!");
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
        showToast(result?.message || "Thêm lớp thất bại!");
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
  const classesInFaculty = (facId: string) => {
    const faculty = faculties.find((f) => f.id === facId || f.code === facId);
    return classGroups.filter(
      (c) =>
        c.facultyId === facId ||
        c.facultyId === faculty?.id ||
        c.facultyId === faculty?.code,
    );
  };
  const teachersInFaculty = (faculty: Faculty) => {
    const normalize = (value: string) =>
      value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[đĐ]/g, "d")
        .replace(/[^a-z0-9]/gi, "")
        .toLowerCase();
    const teacherAliases = [faculty.name, faculty.code, faculty.id].map(
      normalize,
    );
    return teachers.filter((teacher) => {
      const label = normalize(teacher.faculty || "");
      return (
        label.length > 0 &&
        teacherAliases.some(
          (alias) => label.includes(alias) || alias.includes(label),
        )
      );
    });
  };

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
                onClick={() => {
                  setFForm({
                    createdAt: new Date().toISOString().slice(0, 10),
                  });
                  setShowFacForm(true);
                }}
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
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setFacultyContextMenu({
                        x: event.clientX,
                        y: event.clientY,
                        faculty: f,
                      });
                    }}
                    title="Nhấp chuột phải để mở menu khoa"
                    style={{
                      background: "#f8f9ff",
                      borderRadius: 12,
                      padding: "16px 20px",
                      border: "1px solid #e8eaff",
                      cursor: "context-menu",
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

      {facultyContextMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 200 }}
          onClick={() => setFacultyContextMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            setFacultyContextMenu(null);
          }}
        >
          <div
            ref={facultyContextMenuRef}
            style={{
              position: "fixed",
              left: facultyContextMenuPos
                ? facultyContextMenuPos.x
                : facultyContextMenu.x,
              top: facultyContextMenuPos ? facultyContextMenuPos.y : -9999,
              minWidth: 210,
              background: "#fff",
              borderRadius: 10,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              border: "1px solid #e2e6f3",
              overflow: "hidden",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                padding: "10px 14px 8px",
                color: "#94a3b8",
                fontSize: "0.76rem",
                fontWeight: 700,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              {facultyContextMenu.faculty.name}
            </div>
            <button
              type="button"
              onClick={() => {
                setFacultyDetail(facultyContextMenu.faculty);
                setFacultyContextMenu(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "11px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.86rem",
                color: "#374151",
                textAlign: "left",
              }}
              onMouseEnter={(event) =>
                (event.currentTarget.style.background = "#f8fafc")
              }
              onMouseLeave={(event) =>
                (event.currentTarget.style.background = "none")
              }
            >
              <span>🏛️</span> Xem chi tiết
            </button>
            <div style={{ height: 1, background: "#f1f5f9" }} />
            <button
              type="button"
              onClick={() => {
                openFacEdit(facultyContextMenu.faculty);
                setFacultyContextMenu(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "11px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.86rem",
                color: "#374151",
                textAlign: "left",
              }}
              onMouseEnter={(event) =>
                (event.currentTarget.style.background = "#f8fafc")
              }
              onMouseLeave={(event) =>
                (event.currentTarget.style.background = "none")
              }
            >
              <span>✏️</span> Chỉnh sửa
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDelFac(facultyContextMenu.faculty);
                setFacultyContextMenu(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "11px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.86rem",
                color: "#ef4444",
                textAlign: "left",
              }}
              onMouseEnter={(event) =>
                (event.currentTarget.style.background = "#fff5f5")
              }
              onMouseLeave={(event) =>
                (event.currentTarget.style.background = "none")
              }
            >
              <span>🗑</span> Xóa khoa
            </button>
          </div>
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
                {filteredMajors.map((m, index) => {
                  const fac = faculties.find((f) => f.id === m.facultyId);
                  const clsCount = classesInMajor(m).length;
                  return (
                    <tr
                      key={`${m.id}-${majorListReveal}`}
                      className="ad-list-reset-reveal"
                      style={{
                        animationDelay: `${Math.min(index, 12) * 20}ms`,
                      }}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        setMajorContextMenu({
                          x: event.clientX,
                          y: event.clientY,
                          major: m,
                        });
                      }}
                    >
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
              <button className="ad-btn-primary" onClick={openNewClassForm}>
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
                    <tr
                      key={c.id}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        setClassContextMenu({
                          x: event.clientX,
                          y: event.clientY,
                          classGroup: c,
                        });
                      }}
                    >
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
                <div className="ad-form-field">
                  <label>Ngày thành lập</label>
                  <input
                    className="ad-form-input"
                    type="date"
                    value={fForm.createdAt || ""}
                    onChange={(e) =>
                      setFForm((f) => ({ ...f, createdAt: e.target.value }))
                    }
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
                    {teachersInFaculty(roleModal).map((t) => (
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
                    {teachersInFaculty(roleModal).map((t) => (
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
                    {teachersInFaculty(roleModal).map((t) => (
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
                    type="number"
                    min={1}
                    max={10}
                    step={1}
                    value={mForm.duration ?? 4}
                    onChange={(e) =>
                      setMForm((m) => ({
                        ...m,
                        duration: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="ad-form-field" style={{ gridColumn: "1/-1" }}>
                  <label>Ghi chú</label>
                  <textarea
                    className="ad-form-input"
                    value={mForm.note || ""}
                    onChange={(e) =>
                      setMForm((m) => ({ ...m, note: e.target.value }))
                    }
                    placeholder="Nhập ghi chú cho ngành..."
                    maxLength={500}
                    rows={3}
                    style={{ resize: "vertical" }}
                  />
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

      {facultyDetail && (
        <div className="ad-modal-bg" onClick={() => setFacultyDetail(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 560 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Chi tiết khoa</h3>
              <button
                className="ad-modal-close"
                onClick={() => setFacultyDetail(null)}
                aria-label="Đóng chi tiết khoa"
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
                    flexShrink: 0,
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
                  {facultyDetail.code.slice(0, 2)}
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
                    {facultyDetail.name}
                  </p>
                  <p
                    style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}
                  >
                    Mã khoa: {facultyDetail.code}
                  </p>
                </div>
              </div>
              <div style={{ marginBottom: 16, fontSize: "0.85rem" }}>
                <span
                  style={{
                    color: "#94a3b8",
                    display: "block",
                    fontSize: "0.75rem",
                    marginBottom: 3,
                  }}
                >
                  Ghi chú
                </span>
                <span style={{ color: "#374151", lineHeight: 1.5 }}>
                  {facultyDetail.description || "Chưa có ghi chú."}
                </span>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                {[
                  {
                    label: "Sinh viên",
                    value: classesInFaculty(facultyDetail.id).reduce(
                      (total, group) =>
                        total + (Number(group.studentCount) || 0),
                      0,
                    ),
                  },
                  {
                    label: "Ngành",
                    value: majorsInFaculty(facultyDetail.id).length,
                  },
                  {
                    label: "Lớp",
                    value: classesInFaculty(facultyDetail.id).length,
                  },
                  {
                    label: "Giảng viên",
                    value: teachersInFaculty(facultyDetail).length,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    style={{
                      aspectRatio: "1 / 1",
                      minWidth: 0,
                      padding: 6,
                      borderRadius: 10,
                      background: "#f8f9ff",
                      border: "1px solid #e8eaff",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                    }}
                  >
                    <span
                      style={{
                        color: "#64748b",
                        fontSize: "0.7rem",
                        lineHeight: 1.2,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.label}
                    </span>
                    <strong
                      style={{
                        color: "#0f172a",
                        fontSize: "1.15rem",
                        lineHeight: 1.2,
                        marginTop: 5,
                      }}
                    >
                      {item.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: 4, fontSize: "0.85rem" }}>
                <span
                  style={{
                    color: "#94a3b8",
                    display: "block",
                    fontSize: "0.75rem",
                    marginBottom: 2,
                  }}
                >
                  Ngày thành lập
                </span>
                <span style={{ fontWeight: 600, color: "#374151" }}>
                  {facultyDetail.createdAt || "Chưa cập nhật"}
                </span>
              </div>

              <details
                style={{ marginTop: 18, borderTop: "1px solid #f1f5f9" }}
              >
                <summary
                  style={{
                    padding: "12px 0",
                    cursor: "pointer",
                    color: "#0f172a",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                  }}
                >
                  Ngành ({majorsInFaculty(facultyDetail.id).length})
                </summary>
                {majorsInFaculty(facultyDetail.id).length ? (
                  <ul
                    style={{
                      margin: "0 0 12px",
                      paddingLeft: 22,
                      color: "#475569",
                      fontSize: "0.85rem",
                      lineHeight: 1.8,
                    }}
                  >
                    {majorsInFaculty(facultyDetail.id).map((major) => (
                      <li key={major.id}>
                        {major.name}{" "}
                        <span style={{ color: "#94a3b8" }}>({major.code})</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p
                    style={{
                      margin: "0 0 12px",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                    }}
                  >
                    Chưa có ngành.
                  </p>
                )}
              </details>

              <details style={{ borderTop: "1px solid #f1f5f9" }}>
                <summary
                  style={{
                    padding: "12px 0",
                    cursor: "pointer",
                    color: "#0f172a",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                  }}
                >
                  Giảng viên ({teachersInFaculty(facultyDetail).length})
                </summary>
                {teachersInFaculty(facultyDetail).length ? (
                  <ul
                    style={{
                      margin: "0 0 12px",
                      paddingLeft: 22,
                      color: "#475569",
                      fontSize: "0.85rem",
                      lineHeight: 1.8,
                    }}
                  >
                    {teachersInFaculty(facultyDetail).map((teacher) => (
                      <li key={teacher.id}>
                        {teacher.name}{" "}
                        <span style={{ color: "#94a3b8" }}>({teacher.id})</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p
                    style={{
                      margin: "0 0 12px",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                    }}
                  >
                    Chưa có giảng viên.
                  </p>
                )}
              </details>

              <details style={{ borderTop: "1px solid #f1f5f9" }}>
                <summary
                  style={{
                    padding: "12px 0",
                    cursor: "pointer",
                    color: "#0f172a",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                  }}
                >
                  Lớp ({classesInFaculty(facultyDetail.id).length})
                </summary>
                {classesInFaculty(facultyDetail.id).length ? (
                  <ul
                    style={{
                      margin: "0 0 12px",
                      paddingLeft: 22,
                      color: "#475569",
                      fontSize: "0.85rem",
                      lineHeight: 1.8,
                    }}
                  >
                    {classesInFaculty(facultyDetail.id).map((group) => {
                      const major = majors.find(
                        (item) => item.id === group.majorId,
                      );
                      return (
                        <li key={group.id}>
                          {group.name} · {group.cohort}
                          {major ? ` · ${major.name}` : ""}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p
                    style={{
                      margin: "0 0 12px",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                    }}
                  >
                    Chưa có lớp.
                  </p>
                )}
              </details>
            </div>
          </div>
        </div>
      )}

      {majorContextMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 200 }}
          onClick={() => setMajorContextMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            setMajorContextMenu(null);
          }}
        >
          <div
            ref={majorContextMenuRef}
            style={{
              position: "fixed",
              left: majorContextMenuPos
                ? majorContextMenuPos.x
                : majorContextMenu.x,
              top: majorContextMenuPos ? majorContextMenuPos.y : -9999,
              minWidth: 210,
              background: "#fff",
              borderRadius: 10,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              border: "1px solid #e2e6f3",
              overflow: "hidden",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                padding: "10px 14px 8px",
                color: "#94a3b8",
                fontSize: "0.76rem",
                fontWeight: 700,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              {majorContextMenu.major.name}
            </div>
            <button
              type="button"
              onClick={() => {
                setMajorDetail(majorContextMenu.major);
                setMajorContextMenu(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "11px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.86rem",
                color: "#374151",
                textAlign: "left",
              }}
              onMouseEnter={(event) =>
                (event.currentTarget.style.background = "#f8fafc")
              }
              onMouseLeave={(event) =>
                (event.currentTarget.style.background = "none")
              }
            >
              <span>📚</span> Xem chi tiết
            </button>
            <div style={{ height: 1, background: "#f1f5f9" }} />
            <button
              type="button"
              onClick={() => {
                openMajorEdit(majorContextMenu.major);
                setMajorContextMenu(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "11px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.86rem",
                color: "#374151",
                textAlign: "left",
              }}
              onMouseEnter={(event) =>
                (event.currentTarget.style.background = "#f8fafc")
              }
              onMouseLeave={(event) =>
                (event.currentTarget.style.background = "none")
              }
            >
              <span>✏️</span> Chỉnh sửa
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDelMajor(majorContextMenu.major);
                setMajorContextMenu(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "11px 16px",
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.86rem",
                color: "#ef4444",
                textAlign: "left",
              }}
              onMouseEnter={(event) =>
                (event.currentTarget.style.background = "#fff5f5")
              }
              onMouseLeave={(event) =>
                (event.currentTarget.style.background = "none")
              }
            >
              <span>🗑</span> Xóa ngành
            </button>
          </div>
        </div>
      )}

      {majorDetail && (
        <div className="ad-modal-bg" onClick={() => setMajorDetail(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 560 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Chi tiết ngành</h3>
              <button
                className="ad-modal-close"
                onClick={() => setMajorDetail(null)}
                aria-label="Đóng chi tiết ngành"
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div style={{ marginBottom: 18 }}>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "#0f172a",
                    margin: 0,
                  }}
                >
                  {majorDetail.name}
                </p>
                <p style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}>
                  Mã ngành: {majorDetail.code}
                </p>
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
                  [
                    "Khoa",
                    faculties.find(
                      (faculty) =>
                        faculty.id === majorDetail.facultyId ||
                        faculty.code === majorDetail.facultyId,
                    )?.name ?? "—",
                  ],
                  ["Tín chỉ tốt nghiệp", `${majorDetail.credits} TC`],
                  ["Thời gian đào tạo", `${majorDetail.duration} năm`],
                  ["Số lớp", `${classesInMajor(majorDetail).length} lớp`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span
                      style={{
                        color: "#94a3b8",
                        display: "block",
                        fontSize: "0.75rem",
                        marginBottom: 2,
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
              <div style={{ marginTop: 16, fontSize: "0.85rem" }}>
                <span
                  style={{
                    color: "#94a3b8",
                    display: "block",
                    fontSize: "0.75rem",
                    marginBottom: 3,
                  }}
                >
                  Ghi chú
                </span>
                <span style={{ color: "#374151", lineHeight: 1.5 }}>
                  {majorDetail.note || "Chưa có ghi chú."}
                </span>
              </div>
              <details
                style={{ marginTop: 18, borderTop: "1px solid #f1f5f9" }}
              >
                <summary
                  style={{
                    padding: "12px 0",
                    cursor: "pointer",
                    color: "#0f172a",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                  }}
                >
                  Lớp trực thuộc ({classesInMajor(majorDetail).length})
                </summary>
                {classesInMajor(majorDetail).length ? (
                  <ul
                    style={{
                      margin: "0 0 12px",
                      paddingLeft: 22,
                      color: "#475569",
                      fontSize: "0.85rem",
                      lineHeight: 1.8,
                    }}
                  >
                    {classesInMajor(majorDetail).map((group) => (
                      <li key={group.id}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "baseline",
                            gap: 16,
                          }}
                        >
                          <span>{group.name}</span>
                          <span
                            style={{
                              flexShrink: 0,
                              color: "#64748b",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {group.studentCount} sinh viên
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p
                    style={{
                      margin: "0 0 12px",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                    }}
                  >
                    Chưa có lớp trực thuộc.
                  </p>
                )}
              </details>
            </div>
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setMajorDetail(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {classContextMenu && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 200 }}
          onClick={() => setClassContextMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault();
            setClassContextMenu(null);
          }}
        >
          <div
            ref={classContextMenuRef}
            style={{
              position: "fixed",
              left: classContextMenuPos
                ? classContextMenuPos.x
                : classContextMenu.x,
              top: classContextMenuPos ? classContextMenuPos.y : -9999,
              minWidth: 210,
              background: "#fff",
              borderRadius: 10,
              boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
              border: "1px solid #e2e6f3",
              overflow: "hidden",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              style={{
                padding: "10px 14px 8px",
                color: "#94a3b8",
                fontSize: "0.76rem",
                fontWeight: 700,
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              {classContextMenu.classGroup.name}
            </div>
            {[
              {
                label: "Xem chi tiết",
                icon: "🏫",
                color: "#374151",
                action: () => setClassDetail(classContextMenu.classGroup),
              },
              {
                label: "Chỉnh sửa",
                icon: "✏️",
                color: "#374151",
                action: () => openEditClass(classContextMenu.classGroup),
              },
              {
                label: "Xóa lớp",
                icon: "🗑",
                color: "#ef4444",
                action: () => setConfirmDelClass(classContextMenu.classGroup),
              },
            ].map((item, index) => (
              <div key={item.label}>
                {index === 1 ? (
                  <div style={{ height: 1, background: "#f1f5f9" }} />
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    item.action();
                    setClassContextMenu(null);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: "11px 16px",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.86rem",
                    color: item.color,
                    textAlign: "left",
                  }}
                  onMouseEnter={(event) =>
                    (event.currentTarget.style.background =
                      item.color === "#ef4444" ? "#fff5f5" : "#f8fafc")
                  }
                  onMouseLeave={(event) =>
                    (event.currentTarget.style.background = "none")
                  }
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {classDetail && (
        <div className="ad-modal-bg" onClick={() => setClassDetail(null)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 560 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <h3>Chi tiết lớp</h3>
              <button
                className="ad-modal-close"
                onClick={() => setClassDetail(null)}
                aria-label="Đóng chi tiết lớp"
              >
                ✕
              </button>
            </div>
            <div className="ad-modal-body">
              <div style={{ marginBottom: 18 }}>
                <p
                  style={{
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "#0f172a",
                    margin: 0,
                  }}
                >
                  {classDetail.name}
                </p>
                <p style={{ color: "#64748b", fontSize: "0.82rem", margin: 0 }}>
                  Mã lớp: {classDetail.id}
                </p>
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
                  ["Khóa", classDetail.cohort || "—"],
                  [
                    "Khoa",
                    faculties.find(
                      (faculty) =>
                        faculty.id === classDetail.facultyId ||
                        faculty.code === classDetail.facultyId,
                    )?.name ?? "—",
                  ],
                  [
                    "Ngành",
                    majors.find(
                      (major) =>
                        major.id === classDetail.majorId ||
                        major.code === classDetail.majorId,
                    )?.name ??
                      (classDetail as ClassGroup & { majorName?: string })
                        .majorName ??
                      "—",
                  ],
                  ["Giáo viên chủ nhiệm", classDetail.adviser || "—"],
                  ["Sĩ số", `${classDetail.studentCount ?? 0} sinh viên`],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span
                      style={{
                        color: "#94a3b8",
                        display: "block",
                        fontSize: "0.75rem",
                        marginBottom: 2,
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
            <div className="ad-modal-footer">
              <button
                className="ad-btn-outline"
                onClick={() => setClassDetail(null)}
              >
                Đóng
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
          onConfirm={async () => {
            const result = await onDeleteMajor(confirmDelMajor.id);
            if (result?.success === false) {
              showToast(result.message || "Xóa ngành thất bại.");
              return;
            }
            setConfirmDelMajor(null);
            showToast(result?.message || "Đã xóa ngành thành công!");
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
              showToast(result?.message || "Xóa lớp thất bại!");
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
function LegacyGradesPage({
  students,
  faculties,
  courses,
  grades,
  gradeLoadError,
  gradeLoading,
  onReloadGrades,
  onUpdate,
}: {
  students: StudentAccount[];
  faculties: Faculty[];
  courses: Course[];
  courseSections: CourseSection[];
  grades: StudentGrade[];
  gradeLoadError: string;
  gradeLoading: boolean;
  onReloadGrades: () => Promise<void>;
  onUpdate: (
    g: StudentGrade,
  ) => Promise<{ success: boolean; message?: string }>;
}) {
  const [search, setSearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("all");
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
      (facultyFilter === "all" || s.faculty === facultyFilter) &&
      (s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.id.includes(search) ||
        s.email.toLowerCase().includes(search.toLowerCase())),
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
    v >= 8.5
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

  const saveAll = async () => {
    if (!modalStudent) return;
    const sg = grades.filter((g) => g.studentId === modalStudent.id);
    const changedGrades = sg.filter((grade) => {
      const edit = editMap[grade.id];
      return (
        edit && (edit.midterm !== grade.midterm || edit.final !== grade.final)
      );
    });
    if (!changedGrades.length) {
      showToast("Không có thay đổi điểm để lưu.");
      return;
    }
    for (const g of changedGrades) {
      const e = editMap[g.id];
      if (
        e &&
        (!Number.isFinite(e.midterm) ||
          !Number.isFinite(e.final) ||
          e.midterm < 0 ||
          e.midterm > 10 ||
          e.final < 0 ||
          e.final > 10 ||
          Math.abs(e.midterm * 10 - Math.round(e.midterm * 10)) >= 1e-8 ||
          Math.abs(e.final * 10 - Math.round(e.final * 10)) >= 1e-8)
      ) {
        showToast(
          `Điểm môn ${g.courseName} phải từ 0 đến 10, tối đa 1 chữ số thập phân.`,
        );
        return;
      }
    }
    let savedCount = 0;
    for (const g of changedGrades) {
      const e = editMap[g.id];
      if (!e) continue;
      const total = Math.round((e.midterm * 0.4 + e.final * 0.6) * 10) / 10;
      const result = await onUpdate({
        ...g,
        midterm: e.midterm,
        final: e.final,
        total,
      });
      if (!result.success) {
        if (savedCount > 0) await onReloadGrades();
        showToast(result.message || `Không thể lưu điểm môn ${g.courseName}.`);
        return;
      }
      savedCount += 1;
    }
    await onReloadGrades();
    showToast(
      `Đã lưu ${changedGrades.length} môn học cho ${modalStudent.name}!`,
    );
    closeModal();
  };

  const modalGrades = modalStudent
    ? grades.filter((g) => g.studentId === modalStudent.id)
    : [];
  const modalGradesBySemester = Array.from(
    modalGrades.reduce((groups, grade) => {
      const semester = grade.semester.trim() || "Chưa xác định học kỳ";
      const semesterGrades = groups.get(semester) ?? [];
      semesterGrades.push(grade);
      groups.set(semester, semesterGrades);
      return groups;
    }, new Map<string, StudentGrade[]>()),
  );
  const currentModalGpa = calculateStudentGpa(modalGrades);
  const previewModalGpa = calculateStudentGpa(
    modalGrades.map((grade) => {
      const edit = editMap[grade.id];
      if (
        !edit ||
        (edit.midterm === grade.midterm && edit.final === grade.final)
      ) {
        return grade;
      }
      return {
        ...grade,
        total: Math.round((edit.midterm * 0.4 + edit.final * 0.6) * 10) / 10,
      };
    }),
  );
  return (
    <div className="ad-page">
      <p style={{ fontSize: "0.8rem", color: "#94a3b8", marginBottom: 16 }}>
        Quản trị viên chỉ có quyền <strong>sửa điểm</strong> khi sinh viên khiếu
        nại. Giảng viên bộ môn là người nhập điểm ban đầu.
      </p>

      {gradeLoadError && (
        <div
          className="ad-card"
          role="alert"
          style={{
            marginBottom: 16,
            color: "#b91c1c",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span>{gradeLoadError}</span>
          <button
            className="ad-btn-outline"
            disabled={gradeLoading}
            onClick={onReloadGrades}
          >
            {gradeLoading ? "Đang tải..." : "Tải lại"}
          </button>
        </div>
      )}

      <div className="ad-card">
        <div className="ad-card-header">
          <h3 className="ad-card-title">
            Danh sách sinh viên ({filteredStudents.length}/{students.length})
          </h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select
              className="ad-select-sm"
              value={facultyFilter}
              onChange={(event) => setFacultyFilter(event.target.value)}
              aria-label="Lọc sinh viên theo khoa"
            >
              <option value="all">Tất cả khoa</option>
              {faculties.map((faculty) => (
                <option key={faculty.id} value={faculty.name}>
                  {faculty.name}
                </option>
              ))}
            </select>
            <input
              className="ad-search"
              placeholder="Tìm tên, MSSV, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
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
                          color: s.hasGradedCourses
                            ? scoreColor(s.gpa * 2.5)
                            : "#94a3b8",
                        }}
                      >
                        {s.hasGradedCourses ? s.gpa.toFixed(2) : "—"}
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
              <div
                className="ad-card"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 16,
                  marginBottom: 16,
                  padding: 14,
                }}
              >
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>
                    GPA hiện tại (các môn đã có điểm)
                  </span>
                  <strong
                    style={{
                      display: "block",
                      color: "#4f46e5",
                      fontSize: "1.2rem",
                    }}
                  >
                    {currentModalGpa.gpa === null
                      ? "—"
                      : currentModalGpa.gpa.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>
                    GPA dự kiến sau chỉnh sửa
                  </span>
                  <strong
                    style={{
                      display: "block",
                      color: "#059669",
                      fontSize: "1.2rem",
                    }}
                  >
                    {previewModalGpa.gpa === null
                      ? "—"
                      : previewModalGpa.gpa.toFixed(2)}
                  </strong>
                </div>
                <span
                  style={{
                    color: "#94a3b8",
                    fontSize: "0.75rem",
                    alignSelf: "center",
                  }}
                >
                  {previewModalGpa.credits} tín chỉ có điểm
                </span>
              </div>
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
                    <tbody>
                      {modalGradesBySemester.map(([semester, semesterGrades]) => (
                        <Fragment key={semester}>
                          <tr>
                            <td
                              colSpan={6}
                              style={{
                                background: "#f8fafc",
                                color: "#334155",
                                fontWeight: 700,
                                borderTop: "1px solid #e2e8f0",
                              }}
                            >
                              {semester}
                            </td>
                          </tr>
                          <tr>
                            <th>Môn học</th>
                            <th>GK (40%)</th>
                            <th>CK (60%)</th>
                            <th>Tổng kết</th>
                            <th>Xếp loại</th>
                            <th>TC</th>
                          </tr>
                          {semesterGrades.map((g) => {
                            const e = editMap[g.id] ?? {
                              midterm: g.midterm,
                              final: g.final,
                            };
                            const total =
                              Math.round(
                                (e.midterm * 0.4 + e.final * 0.6) * 10,
                              ) / 10;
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
                        </Fragment>
                      ))}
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

/* ── ACADEMIC RESULTS MONITORING ── */
function GradesPage() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const yearStart = month >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const [classFilter, setClassFilter] = useState("all");
  const [yearStudy, setYearStudy] = useState(`${yearStart}-${yearStart + 1}`);
  const academicYearOptions = Array.from({ length: 8 }, (_, index) => {
    const startYear = yearStart - index;
    return `${startYear}-${startYear + 1}`;
  });
  const [termId, setTermId] = useState(month >= 7 ? "HK01" : "HK02");
  const [search, setSearch] = useState("");
  const [gpaFilter, setGpaFilter] = useState("all");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; row: any } | null>(null);
  const [detailStudent, setDetailStudent] = useState<any | null>(null);
  const [transcript, setTranscript] = useState<any[]>([]);
  const [detailYearFilter, setDetailYearFilter] = useState("all");
  const [detailTermFilter, setDetailTermFilter] = useState("all");
  const [detailResultFilter, setDetailResultFilter] = useState<"all" | "failed">("all");
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [showExportDialog, setShowExportDialog] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const classIds = classFilter === "all" ? API_CLASS_IDS : [classFilter];
        const responses = await Promise.allSettled(classIds.map(async (Id) => {
          const response = await fetch(`http://${window.location.hostname}:5000/api/academia/diem-theo-lop`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ Id, YearStudy: yearStudy, TermId: termId }),
            signal: controller.signal,
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.ok === false) throw new Error(result.message || result.Message || `Không tải được điểm lớp ${Id}.`);
          const data = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          return data.map((row: any) => ({ ...row, ClassStudentID: Id }));
        }));
        if (controller.signal.aborted) return;
        const successful = responses.flatMap((result) => result.status === "fulfilled" ? result.value : []);
        const failedCount = responses.length - responses.filter((result) => result.status === "fulfilled").length;
        if (!successful.length && classIds.length) {
          const firstFailure = responses.find((result) => result.status === "rejected");
          throw firstFailure?.status === "rejected" && firstFailure.reason instanceof Error
            ? firstFailure.reason
            : new Error("Không thể tải kết quả học tập từ API đào tạo.");
        }
        const rowsByStudent = new Map<string, any>();
        for (const row of successful) {
          const id = String(row.StudentID ?? "").trim();
          if (id) rowsByStudent.set(id, { ...row, StudentID: id });
        }
        setRows(Array.from(rowsByStudent.values()));
        if (failedCount) setError(`Tải được ${classIds.length - failedCount}/${classIds.length} lớp; ${failedCount} lớp lỗi API. GPA đang tính trên dữ liệu tải thành công.`);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setRows([]);
          setError(cause instanceof Error ? cause.message : "Không tải được kết quả học tập từ API đào tạo.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [classFilter, yearStudy, termId, reloadKey]);

  const query = search.trim().toLocaleLowerCase("vi");
  const filtered = rows.filter((row) =>
    (!query || `${row.StudentID ?? ""} ${row.FirstName ?? ""} ${row.HoLot ?? ""} ${row.LastName ?? ""}`.toLocaleLowerCase("vi").includes(query)) &&
    (() => {
      const rawGpa = row.AverageGatherScore4;
      const hasGpa = rawGpa != null && rawGpa !== "" && Number.isFinite(Number(rawGpa));
      const gpa = hasGpa ? Number(rawGpa) : null;
      if (gpaFilter === "no-gpa") return !hasGpa;
      if (!hasGpa) return gpaFilter === "all";
      if (gpaFilter === "good") return gpa! >= 3.2;
      if (gpaFilter === "average") return gpa! >= 2.5 && gpa! < 3.2;
      if (gpaFilter === "low") return gpa! < 2.5;
      return true;
    })(),
  );
  const fmt = (value: unknown) => {
    const n = Number(value);
    return value == null || value === "" || !Number.isFinite(n) ? "—" : n.toFixed(2);
  };
  const average = (key: string) => {
    const values = filtered.flatMap((row) => {
      const value = academicNumber(row[key]);
      return value == null ? [] : [value];
    });
    return values.length ? (values.reduce((sum, n) => sum + n, 0) / values.length).toFixed(2) : "—";
  };
  const gpaBands = [
    { name: "Xuất sắc", color: "#0f9f6e", matches: (gpa: number) => gpa >= 3.6 },
    { name: "Giỏi", color: "#5145d8", matches: (gpa: number) => gpa >= 3.2 && gpa < 3.6 },
    { name: "Khá", color: "#d18a12", matches: (gpa: number) => gpa >= 2.5 && gpa < 3.2 },
    { name: "Trung bình", color: "#e27832", matches: (gpa: number) => gpa >= 2 && gpa < 2.5 },
    { name: "Yếu", color: "#d94747", matches: (gpa: number) => gpa < 2 },
  ];
  const gradeDistribution = gpaBands.map((band) => ({
    ...band,
    count: filtered.filter((row) => {
      const gpa = academicNumber(row.AverageGatherScore4);
      return gpa != null && band.matches(gpa);
    }).length,
  }));
  const studentsWithGpa = gradeDistribution.reduce((sum, band) => sum + band.count, 0);
  const studentsWithoutGpa = filtered.length - studentsWithGpa;
  const gpaFilterLabel = {
    all: "Tất cả mức GPA",
    good: "GPA từ 3.2 trở lên",
    average: "GPA từ 2.5 đến dưới 3.2",
    low: "GPA dưới 2.5",
    "no-gpa": "Chưa có GPA",
  }[gpaFilter];
  const detailYearOptions = Array.from(new Set(transcript.map((course) => String(course.YearStudy || course._year || "").trim()).filter(Boolean))).sort();
  const detailTermOptions = Array.from(new Set(transcript.map((course) => String(course.TermID || course._term || "").trim()).filter(Boolean))).sort();
  const coursePassStatus = apiCoursePassStatus;
  const filteredTranscript = transcript.filter((course) =>
    (detailYearFilter === "all" || String(course.YearStudy || course._year || "") === detailYearFilter) &&
    (detailTermFilter === "all" || String(course.TermID || course._term || "") === detailTermFilter) &&
    (detailResultFilter === "all" || coursePassStatus(course) === false),
  );
  const exportHtmlFile = (extension: "doc" | "xls", mimeType: string) => {
    const headers = ["MSSV", "Họ và tên", "Lớp", "Điểm TB học kỳ (4)", "GPA tích lũy (4)", "Tín chỉ", "Xếp loại"];
    const body = filtered.map((row) => {
      const gpa = Number(row.AverageGatherScore4);
      const rank = Number.isFinite(gpa) ? gpa >= 3.6 ? "Xuất sắc" : gpa >= 3.2 ? "Giỏi" : gpa >= 2.5 ? "Khá" : gpa >= 2 ? "Trung bình" : "Cần chú ý" : "—";
      return [row.StudentID || "—", [row.FirstName, row.HoLot, row.LastName].filter(Boolean).join(" ") || "—", row.ClassStudentID || "—", fmt(row.AverageScore4), fmt(row.AverageGatherScore4), fmt(row.STC), rank];
    });
    const escape = (value: unknown) => String(value ?? "").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char] || char);
    const table = `<table border="1"><thead><tr>${headers.map((item) => `<th>${escape(item)}</th>`).join("")}</tr></thead><tbody>${body.map((line) => `<tr>${line.map((cell) => `<td>${escape(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const html = `<html><head><meta charset="utf-8"></head><body><h2>BÁO CÁO KẾT QUẢ HỌC TẬP</h2><p>Năm học: ${escape(yearStudy)} · ${escape(termId)} · Lớp: ${escape(classFilter === "all" ? "Tất cả lớp" : classFilter)} · GPA: ${escape(gpaFilterLabel)}</p>${table}</body></html>`;
    const blob = new Blob(["\ufeff", html], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bao-cao-ket-qua-${yearStudy}-${termId}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const openStudentDetail = async (row: any) => {
    setContextMenu(null);
    setDetailStudent(row);
    setTranscript([]);
    setDetailYearFilter("all");
    setDetailTermFilter("all");
    setDetailResultFilter("all");
    setDetailError("");
    setDetailLoading(true);
    const classMatch = /^ITK(\d{2})/.exec(String(row.ClassStudentID ?? ""));
    const defaultProgram = classMatch ? `CQ${Number(classMatch[1]) - 24}CT` : "";
    try {
      let programId = String(row.StudyProgramID ?? "").trim();
      if (!programId && row.ClassStudentID) {
        const rosterResponse = await fetch(`http://${window.location.hostname}:5000/api/academia/sinhvien-theo-lop`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ Id: row.ClassStudentID }),
        });
        const rosterResult = await rosterResponse.json().catch(() => ({}));
        if (rosterResponse.ok) {
          const roster = Array.isArray(rosterResult) ? rosterResult : Array.isArray(rosterResult.body) ? rosterResult.body : Array.isArray(rosterResult.data) ? rosterResult.data : [];
          const student = roster.find((item: any) => String(item.StudentID ?? item.StudentId ?? "").trim() === String(row.StudentID ?? "").trim());
          programId = String(student?.StudyProgramID ?? student?.StudyProgramId ?? "").trim();
        }
      }
      programId ||= defaultProgram;
      if (!programId) throw new Error("Không xác định được chương trình đào tạo của sinh viên để tra cứu bảng điểm.");
      const response = await fetch(`http://${window.location.hostname}:5000/api/academia/bang-diem-sinh-vien`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p1: row.StudentID, p2: programId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.message || result.Message || "Không tải được bảng điểm chi tiết.");
      const payload = Array.isArray(result.body) ? result.body : result.body && typeof result.body === "object" ? [result.body] : [];
      const courses = payload.flatMap((year: any) => Array.isArray(year.DanhSachDiem)
        ? year.DanhSachDiem.flatMap((semester: any) => Array.isArray(semester.DanhSachDiemHK)
          ? semester.DanhSachDiemHK.map((course: any) => ({ ...course, _year: year.NamHoc, _term: semester.HocKy }))
          : [])
        : []);
      setTranscript(courses);
      if (!courses.length) setDetailError("API không trả về môn học nào trong bảng điểm sinh viên.");
    } catch (cause) {
      setDetailError(cause instanceof Error ? cause.message : "Không tải được bảng điểm chi tiết.");
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="ad-page">
      <div className="ad-results-summary-grid">
        <StatCard
          label="Số sinh viên"
          value={filtered.length}
          sub={classFilter === "all" ? "Trong tất cả lớp" : `Trong lớp ${classFilter}`}
          color="#4f46e5"
          icon="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2m16 0v-2a4 4 0 00-3-3.87M12 7a4 4 0 11-8 0 4 4 0 018 0zm8 4a4 4 0 10-3-6.87"
        />
        <StatCard
          label="GPA tích lũy trung bình"
          value={average("AverageGatherScore4")}
          sub="Thang điểm 4.0"
          color="#0891b2"
          icon="M4 19V5m0 14h16M7 15l4-4 3 3 5-7"
        />
        <StatCard
          label="Điểm trung bình học kỳ"
          value={average("AverageScore4")}
          sub={`${yearStudy} · ${termId} · Thang điểm 4.0`}
          color="#059669"
          icon="M4 18V6m0 12h16M7 14l3-3 3 2 5-6"
        />
      </div>
      <div className="ad-card" style={{ marginBottom: 16 }}>
        <div className="ad-card-header" style={{ flexWrap: "wrap" }}>
          <h3 className="ad-card-title">Bộ lọc kết quả</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select className="ad-select-sm" value={classFilter} onChange={(e) => setClassFilter(e.target.value)} aria-label="Lọc theo lớp">
              <option value="all">Tất cả lớp</option>
              {API_CLASS_IDS.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
            <select className="ad-select-sm" value={yearStudy} onChange={(e) => setYearStudy(e.target.value)} aria-label="Lọc theo năm học">
              {academicYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            <select className="ad-select-sm" value={termId} onChange={(e) => setTermId(e.target.value)} aria-label="Học kỳ">
              <option value="HK01">Học kỳ 1</option><option value="HK02">Học kỳ 2</option><option value="HK03">Học kỳ 3</option>
            </select>
            <select className="ad-select-sm" value={gpaFilter} onChange={(e) => setGpaFilter(e.target.value)} aria-label="Lọc theo GPA tích lũy">
              <option value="all">Tất cả mức GPA</option>
              <option value="good">GPA từ 3.2 trở lên</option>
              <option value="average">GPA từ 2.5 đến dưới 3.2</option>
              <option value="low">GPA dưới 2.5</option>
              <option value="no-gpa">Chưa có GPA</option>
            </select>
            <input className="ad-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên hoặc MSSV..." />
            <button className="ad-btn-outline" onClick={() => setReloadKey((value) => value + 1)} disabled={loading}>{loading ? "Đang tải..." : "Tải lại"}</button>
          </div>
        </div>
        {error && <div role="alert" style={{ color: "#b91c1c", padding: "8px 0" }}>{error}</div>}
      </div>
      <div className="ad-card">
        <div className="ad-card-header" style={{ flexWrap: "wrap" }}><h3 className="ad-card-title">Kết quả học tập ({filtered.length})</h3><button className="ad-btn-outline" disabled={!filtered.length} onClick={() => setShowExportDialog(true)}>Xuất báo cáo</button></div>
        <section className="ad-grade-distribution" aria-label="Phân bố xếp loại GPA tích lũy">
          <div className="ad-grade-distribution-heading"><strong>Phân bố xếp loại</strong><span>{studentsWithGpa} có GPA · {studentsWithoutGpa} chưa có GPA</span></div>
          <div className="ad-grade-distribution-list">
            {gradeDistribution.map((band) => <div className="ad-grade-distribution-row" key={band.name}>
              <span>{band.name}</span><div className="ad-grade-distribution-track"><i style={{ width: `${studentsWithGpa ? band.count / studentsWithGpa * 100 : 0}%`, background: band.color }} /></div><b>{band.count}</b>
            </div>)}
          </div>
        </section>
        <div className="ad-table-wrap"><table className="ad-table">
          <thead><tr><th>#</th><th>MSSV</th><th>Họ và tên</th><th>Lớp</th><th>Điểm TB HK (4)</th><th>GPA tích lũy (4)</th><th>Tín chỉ</th><th>Xếp loại</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={8} style={{ textAlign: "center", padding: 24 }}>Đang tải kết quả từ API đào tạo...</td></tr>}
            {!loading && !error && filtered.length === 0 && <tr><td colSpan={8} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>Không có dữ liệu phù hợp cho lớp/năm học/học kỳ đã chọn.</td></tr>}
            {!loading && filtered.map((row, index) => {
              const gpa = academicNumber(row.AverageGatherScore4);
              const rank = gpa == null ? "—" : gpa >= 3.6 ? "Xuất sắc" : gpa >= 3.2 ? "Giỏi" : gpa >= 2.5 ? "Khá" : gpa >= 2 ? "Trung bình" : "Yếu";
              return <tr key={`${row.StudentID}-${row.ClassStudentID}-${index}`} onContextMenu={(event) => { event.preventDefault(); setContextMenu({ x: event.clientX, y: event.clientY, row }); }} title="Nhấn chuột phải để xem chi tiết"><td>{index + 1}</td><td><span className="ad-code">{row.StudentID || "—"}</span></td><td>{[row.FirstName, row.HoLot, row.LastName].filter(Boolean).join(" ") || "—"}</td><td>{row.ClassStudentID || "—"}</td><td>{fmt(row.AverageScore4)}</td><td>{fmt(row.AverageGatherScore4)}</td><td>{fmt(row.STC)}</td><td>{rank}</td></tr>;
            })}
          </tbody>
        </table></div>
      </div>
      {contextMenu && <><button aria-label="Đóng menu thao tác" onClick={() => setContextMenu(null)} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "transparent", border: 0 }} /><div style={{ position: "fixed", left: contextMenu.x, top: contextMenu.y, zIndex: 1001, background: "white", border: "1px solid #e2e8f0", borderRadius: 8, boxShadow: "0 8px 24px #0f172a22", padding: 5 }}><button className="ad-btn-outline" onClick={() => void openStudentDetail(contextMenu.row)}>Xem chi tiết sinh viên</button></div></>}
      {showExportDialog && (
        <div className="ad-modal-bg" onClick={() => setShowExportDialog(false)}>
          <div
            className="ad-modal"
            style={{ maxWidth: 430, width: "92vw", fontFamily: "inherit" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ad-modal-header">
              <div>
                <h3 style={{ margin: 0 }}>Xuất báo cáo</h3>
                <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: ".82rem", fontWeight: 400 }}>
                  Chọn định dạng tệp bạn muốn tải xuống
                </p>
              </div>
              <button className="ad-modal-close" onClick={() => setShowExportDialog(false)} aria-label="Đóng">✕</button>
            </div>
            <div className="ad-modal-body" style={{ fontFamily: "inherit", padding: 20 }}>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 14px", marginBottom: 16, color: "#475569", fontSize: ".84rem", lineHeight: 1.6 }}>
                <strong style={{ color: "#0f172a" }}>{filtered.length} sinh viên</strong>
                <span> · {classFilter === "all" ? "Tất cả lớp" : `Lớp ${classFilter}`} · {yearStudy} · {termId} · {gpaFilterLabel}</span>
                {search.trim() && <div>Từ khóa: “{search.trim()}”</div>}
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                <button
                  className="ad-btn-outline"
                  style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-start", width: "100%", padding: "12px 14px", borderRadius: 10, textAlign: "left" }}
                  onClick={() => { setShowExportDialog(false); exportHtmlFile("doc", "application/msword"); }}
                >
                  <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="18" height="26" rx="3" fill="#2b579a"/><path d="M18 3v7h7" fill="#d7e5f7"/><path d="M1 10h16v13H1z" rx="2" fill="#185abd"/><path d="m5 13 2 7 2-5 2 5 2-7" fill="none" stroke="white" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                  <span><strong style={{ display: "block", color: "#0f172a", fontSize: ".9rem" }}>Microsoft Word</strong><span style={{ color: "#64748b", fontSize: ".78rem" }}>Tài liệu báo cáo (.doc)</span></span>
                </button>
                <button
                  className="ad-btn-outline"
                  style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-start", width: "100%", padding: "12px 14px", borderRadius: 10, textAlign: "left" }}
                  onClick={() => { setShowExportDialog(false); exportHtmlFile("xls", "application/vnd.ms-excel"); }}
                >
                  <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="3" width="22" height="26" rx="3" fill="#217346"/><path d="M2 10h15v13H2z" fill="#185c37"/><path d="m6 13 2.2 3.5L6 20h2.1l1.2-2 1.3 2h2.1l-2.2-3.5 2.1-3.5h-2.1l-1.2 2-1.2-2z" fill="white"/><path d="M19 11h5M19 16h5M19 21h5" stroke="#d7f0e0" strokeWidth="1.5"/></svg>
                  <span><strong style={{ display: "block", color: "#0f172a", fontSize: ".9rem" }}>Microsoft Excel</strong><span style={{ color: "#64748b", fontSize: ".78rem" }}>Bảng tính báo cáo (.xls)</span></span>
                </button>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                <button className="ad-btn-outline" onClick={() => setShowExportDialog(false)}>Hủy</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {detailStudent && (
        <div className="ad-modal-bg" onClick={() => setDetailStudent(null)}>
          <div className="ad-modal" style={{ maxWidth: 1000, width: "95vw" }} onClick={(event) => event.stopPropagation()}>
            <div className="ad-modal-header">
              <div>
                <h3>Kết quả học tập — {[detailStudent.FirstName, detailStudent.HoLot, detailStudent.LastName].filter(Boolean).join(" ") || detailStudent.StudentID}</h3>
                <p style={{ margin: 0, color: "#64748b" }}>{detailStudent.StudentID} · {detailStudent.ClassStudentID} · Bảng điểm từ API đào tạo</p>
              </div>
              <button className="ad-modal-close" onClick={() => setDetailStudent(null)}>✕</button>
            </div>
            <div className="ad-modal-body">
              {detailLoading && <p>Đang tải bảng điểm chi tiết...</p>}
              {detailError && <p role="alert" style={{ color: "#b91c1c" }}>{detailError}</p>}
              {!detailLoading && transcript.length > 0 && (
                <>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                    <select className="ad-select-sm" value={detailYearFilter} onChange={(event) => setDetailYearFilter(event.target.value)} aria-label="Lọc bảng điểm theo năm học">
                      <option value="all">Tất cả năm học</option>
                      {detailYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                    </select>
                    <select className="ad-select-sm" value={detailTermFilter} onChange={(event) => setDetailTermFilter(event.target.value)} aria-label="Lọc bảng điểm theo học kỳ">
                      <option value="all">Tất cả học kỳ</option>
                      {detailTermOptions.map((term) => <option key={term} value={term}>{/^HK\d+$/i.test(term) ? `Học kỳ ${Number(term.slice(2))}` : term}</option>)}
                    </select>
                    <select className="ad-select-sm" value={detailResultFilter} onChange={(event) => setDetailResultFilter(event.target.value as "all" | "failed")} aria-label="Lọc môn chưa đạt">
                      <option value="all">Tất cả kết quả</option>
                      <option value="failed">Chỉ môn chưa đạt</option>
                    </select>
                    <span style={{ alignSelf: "center", color: "#64748b", fontSize: ".82rem" }}>{filteredTranscript.length} học phần</span>
                  </div>
                  {filteredTranscript.length > 0 ? (
                    <div className="ad-table-wrap">
                      <table className="ad-table">
                        <thead><tr><th>Năm học</th><th>Học kỳ</th><th>Mã môn</th><th>Tên học phần</th><th>Tín chỉ</th><th>Điểm hệ 10</th><th>Điểm hệ 4</th><th>Kết quả</th></tr></thead>
                        <tbody>{filteredTranscript.map((course, index) => { const status = coursePassStatus(course); const courseName = plainApiText(course.CurriculumName || course.CurriculumNamePrint) || "—"; return <tr key={`${course.StudyUnitID ?? course.CurriculumID ?? index}-${index}`}><td>{course.YearStudy || course._year || "—"}</td><td>{course.TermID || course._term || "—"}</td><td>{course.StudyUnitID || course.CurriculumID || "—"}</td><td>{courseName}</td><td>{course.Credits ?? "—"}</td><td>{course.DiemTK_10 ?? course.TB_HK_10 ?? "—"}</td><td>{course.DiemTK_4 ?? course.TB_HK_4 ?? "—"}</td><td>{status === true ? "Đạt" : status === false ? "Chưa đạt" : "Chưa có điểm"}</td></tr>; })}</tbody>
                      </table>
                    </div>
                  ) : <p style={{ textAlign: "center", color: "#64748b", padding: 24 }}>{detailResultFilter === "failed" ? "Không có môn chưa đạt trong phạm vi lọc." : "Không có học phần trong kỳ/năm học đã chọn."}</p>}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── STATS PAGE ── */
function StatsPage({ refreshKey, onNavigate }: { refreshKey: number; onNavigate: (page: NavItem) => void }) {
  const now = new Date();
  const yearStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const [classFilter, setClassFilter] = useState("all");
  const [yearStudy, setYearStudy] = useState(`${yearStart}-${yearStart + 1}`);
  const [termId, setTermId] = useState(now.getMonth() >= 6 ? "HK01" : now.getMonth() >= 4 ? "HK03" : "HK02");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [trend, setTrend] = useState<{ sem: string; GPA: number | null; warningCount: number; yearStudy: string; termId: string }[]>([]);
  const [trendLoading, setTrendLoading] = useState(false);
  const [trendError, setTrendError] = useState("");
  const [warningRecords, setWarningRecords] = useState<any[]>([]);
  const [warningRecordsError, setWarningRecordsError] = useState("");
  const [detailSelection, setDetailSelection] = useState<{ title: string; students: any[] } | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const yearOptions = Array.from({ length: 8 }, (_, index) => `${yearStart - index}-${yearStart - index + 1}`);

  useEffect(() => {
    const controller = new AbortController();
    const classIds = classFilter === "all" ? API_CLASS_IDS : [classFilter];
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const results = await Promise.allSettled(classIds.map(async (Id) => {
          const response = await fetch(`http://${window.location.hostname}:5000/api/academia/diem-theo-lop`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ Id, YearStudy: yearStudy, TermId: termId }),
            signal: controller.signal,
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.ok === false) throw new Error(result.message || `Không tải được điểm lớp ${Id}.`);
          const data = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          return data.map((row: any) => ({ ...row, ClassStudentID: row.ClassStudentID || Id }));
        }));
        if (controller.signal.aborted) return;
        const successful = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
        const failedCount = results.length - successful.length;
        if (!successful.length && results.length) {
          const firstFailure = results.find((result) => result.status === "rejected");
          throw firstFailure?.status === "rejected" && firstFailure.reason instanceof Error
            ? firstFailure.reason
            : new Error("Không tải được thống kê từ API đào tạo.");
        }
        const uniqueRows = new Map<string, any>();
        for (const row of successful.flat()) {
          const id = String(row.StudentID ?? "").trim();
          if (id) uniqueRows.set(id, row);
        }
        setRows(Array.from(uniqueRows.values()));
        if (failedCount) setError(`Tải được ${successful.length}/${results.length} lớp; ${failedCount} lớp lỗi API. Số liệu đang hiển thị chỉ tính các lớp tải thành công.`);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setRows([]);
          setError(cause instanceof Error ? cause.message : "Không tải được thống kê từ API đào tạo.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [classFilter, yearStudy, termId, refreshKey, reloadKey]);

  const numericValue = (value: unknown) => {
    if (value == null || String(value).trim() === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };
  const validGpa = rows.flatMap((row) => {
    const value = numericValue(row.AverageGatherScore4);
    return value == null ? [] : [value];
  });
  const termGpa = rows.flatMap((row) => {
    const value = numericValue(row.AverageScore4);
    return value == null ? [] : [value];
  });
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const averageGpa = average(validGpa);
  const averageTermGpa = average(termGpa);
  const averageCredits = average(rows.flatMap((row) => {
    const value = numericValue(row.STC);
    return value == null ? [] : [value];
  }));
  const warningHistoryByStudent = warningRecords.reduce((groups, record) => {
    const id = String(record.MSSV ?? "").trim();
    if (id) groups.set(id, [...(groups.get(id) ?? []), record]);
    return groups;
  }, new Map<string, any[]>());
  const activeWarningIds = new Set<string>();
  for (const [id, records] of warningHistoryByStudent.entries()) {
    const latestImprovedAt = records.reduce((latest, record) => record.TrangThaiXuLy === "improved"
      ? Math.max(latest, new Date(record.NgayCapNhat || record.NgayCanhBao || "").getTime()) : latest, 0);
    if (records.some((record) => new Date(record.NgayCanhBao || "").getTime() > latestImprovedAt)) activeWarningIds.add(id);
  }
  const activeWarningRows = rows.filter((row) => activeWarningIds.has(String(row.StudentID ?? "").trim()));
  const noGpaCount = rows.length - validGpa.length;
  const distributions = [
    { name: "Xuất sắc · 3.6+", value: validGpa.filter((gpa) => gpa >= 3.6).length, color: "#10b981" },
    { name: "Giỏi · 3.2–3.59", value: validGpa.filter((gpa) => gpa >= 3.2 && gpa < 3.6).length, color: "#4f46e5" },
    { name: "Khá · 2.5–3.19", value: validGpa.filter((gpa) => gpa >= 2.5 && gpa < 3.2).length, color: "#f59e0b" },
    { name: "Dưới 2.5", value: validGpa.filter((gpa) => gpa < 2.5).length, color: "#ef4444" },
  ];
  const classStats = Array.from(rows.reduce((groups, row) => {
    const classId = String(row.ClassStudentID || "Chưa rõ lớp");
    const group = groups.get(classId) ?? [];
    const gpa = numericValue(row.AverageGatherScore4);
    if (gpa !== null) group.push(gpa);
    groups.set(classId, group);
    return groups;
  }, new Map<string, number[]>()).entries()).map(([name, values]) => ({
    name,
    GPA: average(values) ?? 0,
    studentsWithGpa: values.length,
  })).sort((a, b) => a.name.localeCompare(b.name));
  const populatedClassStats = classStats.filter((item) => item.studentsWithGpa > 0);
  const formatAverage = (value: number | null, digits = 2) => value == null ? "—" : value.toFixed(digits);
  const visibleDistributions = distributions.filter((item) => item.value > 0);
  const previousTrend = trend.length > 1 ? trend[trend.length - 2] : null;
  const currentTermTrend = trend.length ? trend[trend.length - 1] : null;
  const termGpaDelta = currentTermTrend?.yearStudy === yearStudy && currentTermTrend.termId === termId && previousTrend && currentTermTrend.GPA != null && previousTrend.GPA != null
    ? currentTermTrend.GPA - previousTrend.GPA
    : null;
  const loadSemesterTrend = async (forceRefresh = false) => {
    setTrendLoading(true);
    setTrendError("");
    try {
      const cacheKey = `academic-stats-trend-v2:${classFilter}:${yearStudy}:${termId}`;
      if (!forceRefresh) {
        try {
          const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
          if (Array.isArray(cached?.points)) setTrend(cached.points);
        } catch { /* Ignore malformed browser cache and fetch fresh data. */ }
      }
      const selectedYear = Number(yearStudy.split("-")[0]);
      const selectedTerm = Number(termId.slice(2));
      const periods = Array.from({ length: 4 }, (_, index) => {
        const absoluteTerm = selectedYear * 3 + selectedTerm - 1 - (3 - index);
        const year = Math.floor(absoluteTerm / 3);
        const term = absoluteTerm - year * 3 + 1;
        return { yearStudy: `${year}-${year + 1}`, termId: `HK${String(term).padStart(2, "0")}` };
      });
      let failedRequests = 0;
      const points = [];
      for (const period of periods) {
        const classIds = classFilter === "all" ? API_CLASS_IDS : [classFilter];
        const responses = await Promise.allSettled(classIds.map(async (Id) => {
          const response = await fetch(`http://${window.location.hostname}:5000/api/academia/diem-theo-lop`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ Id, YearStudy: period.yearStudy, TermId: period.termId }),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.ok === false) throw new Error(result.message || `Không tải được điểm lớp ${Id}.`);
          const data = Array.isArray(result.body) ? result.body : Array.isArray(result.data) ? result.data : [];
          return data.map((row: any) => ({ ...row, ClassStudentID: row.ClassStudentID || Id }));
        }));
        const successfulRows = responses.flatMap((response) => response.status === "fulfilled" ? response.value : []);
        failedRequests += responses.length - responses.filter((response) => response.status === "fulfilled").length;
        const uniqueRows = new Map<string, any>();
        successfulRows.forEach((row) => {
          const id = String(row.StudentID ?? "").trim();
          if (id) uniqueRows.set(id, row);
        });
        const periodRows = Array.from(uniqueRows.values());
        const periodGpas = periodRows.flatMap((row) => {
          const value = numericValue(row.AverageScore4);
          return value == null ? [] : [value];
        });
        const warningIdsForPeriod = new Set(warningRecords.filter((record) =>
          String(record.NamHoc ?? "") === period.yearStudy && String(record.HocKy ?? "") === period.termId &&
          (classFilter === "all" || String(record.MaLopAPI ?? "") === classFilter),
        ).map((record) => String(record.MSSV ?? "").trim()).filter(Boolean));
        const warningCount = warningIdsForPeriod.size;
        points.push({ sem: `${period.yearStudy} · HK${Number(period.termId.slice(2))}`, GPA: average(periodGpas), warningCount, yearStudy: period.yearStudy, termId: period.termId });
      }
      setTrend(points);
      try { localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), points })); } catch { /* Trend remains available in memory if storage is full. */ }
      if (failedRequests) setTrendError(`Có ${failedRequests} lượt gọi lớp lỗi; xu hướng chỉ tính các lớp tải thành công.`);
      if (!points.length) setTrendError("API chưa trả dữ liệu cho các học kỳ được chọn.");
    } catch (cause) {
      setTrendError(cause instanceof Error ? cause.message : "Không tải được xu hướng học kỳ.");
    } finally {
      setTrendLoading(false);
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    const loadWarnings = async () => {
      setWarningRecordsError("");
      try {
        const response = await fetch(`http://${window.location.hostname}:5000/api/admin/canhbao-hocvu`, { cache: "no-store", headers: adminAuthHeaders(), signal: controller.signal });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.success !== true || !Array.isArray(result.warnings)) throw new Error(result.message || "Không tải được lịch sử cảnh báo từ API.");
        if (!controller.signal.aborted) setWarningRecords(result.warnings);
      } catch (cause) {
        if (!controller.signal.aborted) setWarningRecordsError(cause instanceof Error ? cause.message : "Không tải được lịch sử cảnh báo từ API.");
      }
    };
    void loadWarnings();
    return () => controller.abort();
  }, [refreshKey]);
  useEffect(() => {
    void loadSemesterTrend();
  }, [classFilter, yearStudy, termId, refreshKey, reloadKey, warningRecords]);
  const categoryForGpa = (gpa: number | null) => {
    if (gpa == null) return "Chưa có GPA";
    if (gpa >= 3.6) return "Xuất sắc · 3.6+";
    if (gpa >= 3.2) return "Giỏi · 3.2–3.59";
    if (gpa >= 2.5) return "Khá · 2.5–3.19";
    return "Dưới 2.5";
  };
  const showStudentDetails = (title: string, matchingRows: any[]) => setDetailSelection({ title, students: matchingRows });
  const exportStats = (format: "xls" | "pdf") => {
    setExportMenuOpen(false);
    const escapeHtml = (value: unknown) => String(value ?? "—").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char] || char);
    const summaryRows = [
      ["Sinh viên", rows.length], ["GPA tích lũy trung bình", formatAverage(averageGpa)],
      ["GPA học kỳ trung bình", formatAverage(averageTermGpa)], ["Sinh viên đang cảnh báo", activeWarningRows.length],
      ["Chưa có GPA", noGpaCount], ["Tín chỉ tích lũy trung bình", formatAverage(averageCredits, 1)],
    ];
    const summaryTable = `<table><thead><tr><th>Chỉ số</th><th>Giá trị</th></tr></thead><tbody>${summaryRows.map(([label, value]) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join("")}</tbody></table>`;
    const studentTable = `<table><thead><tr><th>MSSV</th><th>Họ tên</th><th>Lớp</th><th>GPA tích lũy</th><th>GPA học kỳ</th><th>Tín chỉ</th></tr></thead><tbody>${rows.map((row) => `<tr>${[row.StudentID, [row.FirstName, row.HoLot, row.LastName].filter(Boolean).join(" "), row.ClassStudentID, numericValue(row.AverageGatherScore4) == null ? "Chưa có GPA" : formatAverage(numericValue(row.AverageGatherScore4)), formatAverage(numericValue(row.AverageScore4)), row.STC].map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Báo cáo thống kê học tập</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#172033}table{border-collapse:collapse;width:100%;margin:12px 0 24px}td,th{border:1px solid #cbd5e1;padding:7px;text-align:left}th{background:#eef2ff}h1{font-size:20px}</style></head><body><h1>BÁO CÁO THỐNG KÊ KẾT QUẢ HỌC TẬP</h1><p>${escapeHtml(classFilter === "all" ? "Tất cả lớp" : classFilter)} · ${escapeHtml(yearStudy)} · ${escapeHtml(termId)}</p>${summaryTable}<h2>Danh sách sinh viên</h2>${studentTable}</body></html>`;
    if (format === "xls") {
      const url = URL.createObjectURL(new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `thong-ke-hoc-tap-${yearStudy}-${termId}.xls`;
      link.click();
      URL.revokeObjectURL(url);
      return;
    }
    const printWindow = window.open("", "_blank", "width=1000,height=750");
    if (!printWindow) { setError("Trình duyệt đang chặn cửa sổ báo cáo. Hãy cho phép cửa sổ bật lên rồi thử lại."); return; }
    printWindow.document.open();
    printWindow.document.write(`${html}<script>window.onload=()=>window.print()<\/script>`);
    printWindow.document.close();
  };

  return (
    <div className="ad-page" style={{ display: "grid", gap: 18 }}>
      <section className="ad-card">
        <div className="ad-card-header" style={{ alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h3 className="ad-card-title">Thống kê kết quả học tập</h3>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginLeft: "auto" }}>
            <select className="ad-select-sm" aria-label="Lọc thống kê theo lớp" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
              <option value="all">Tất cả lớp</option>
              {API_CLASS_IDS.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
            <select className="ad-select-sm" aria-label="Lọc thống kê theo năm học" value={yearStudy} onChange={(event) => setYearStudy(event.target.value)}>
              {yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            <select className="ad-select-sm" aria-label="Lọc thống kê theo học kỳ" value={termId} onChange={(event) => setTermId(event.target.value)}>
              <option value="HK01">Học kỳ 1</option><option value="HK02">Học kỳ 2</option><option value="HK03">Học kỳ 3</option>
            </select>
            <button className="ad-btn-outline" onClick={() => setReloadKey((key) => key + 1)} disabled={loading}>{loading ? "Đang tải..." : "Tải lại"}</button>
            <div style={{ position: "relative" }}>
              <button className="ad-btn-outline" onClick={() => setExportMenuOpen((open) => !open)}>Xuất báo cáo ▾</button>
              {exportMenuOpen && <div style={{ position: "absolute", zIndex: 5, right: 0, top: "calc(100% + 6px)", display: "grid", gap: 6, minWidth: 145, padding: 8, border: "1px solid #e2e8f0", borderRadius: 10, background: "#fff", boxShadow: "0 8px 24px #0f172a20" }}><button className="ad-btn-outline" onClick={() => exportStats("xls")}>Excel</button><button className="ad-btn-outline" onClick={() => exportStats("pdf")}>In / Lưu PDF</button></div>}
            </div>
          </div>
        </div>
      </section>

      {error && <div className="ad-warning-alert error" role="alert">{error}</div>}
      {loading && <div className="ad-card" role="status">Đang tải số liệu từ API đào tạo...</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14 }}>
        {[
          { label: "Sinh viên trong bộ lọc", value: rows.length, color: "#4f46e5", icon: "M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2m16 0v-2a4 4 0 00-3-3.87M12 7a4 4 0 11-8 0 4 4 0 018 0" },
          { label: "GPA tích lũy trung bình", value: formatAverage(averageGpa), sub: `Trên ${validGpa.length} SV có GPA · ${yearStudy} · HK${Number(termId.slice(2))}`, color: "#0891b2", icon: "M4 19V5m0 14h16M7 15l4-4 3 3 5-7" },
          { label: "GPA học kỳ trung bình", value: formatAverage(averageTermGpa), sub: `${termGpa.length} SV có GPA học kỳ · ${yearStudy} · HK${Number(termId.slice(2))}${termGpaDelta == null ? " · Chưa có kỳ trước để so sánh" : ` · ${termGpaDelta > 0 ? "▲" : termGpaDelta < 0 ? "▼" : "•"} ${Math.abs(termGpaDelta).toFixed(2)} so với ${previousTrend?.sem}`}`, color: "#7c3aed", icon: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" },
          { label: "Cảnh báo đang hiệu lực (M1–3)", value: activeWarningRows.length, sub: "M1: GPA <1.4 (năm 1–2), <1.8 (năm 3–4), đủ điểm kỳ; M2–3 theo admin duyệt", color: "#dc2626", icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z", action: true },
          { label: "Tín chỉ tích lũy trung bình", value: formatAverage(averageCredits, 1), color: "#059669", icon: "M12 6v12m-6-6h12" },
        ].map((item) => (
          <button className="ad-card" key={item.label} type="button" onClick={"action" in item && item.action ? () => onNavigate("warnings") : undefined} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", cursor: "action" in item && item.action ? "pointer" : "default", font: "inherit" }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, display: "grid", placeItems: "center", color: item.color, background: `${item.color}15`, flexShrink: 0 }}><Icon path={item.icon} size={20} /></div>
            <div><div style={{ color: item.color, fontSize: "1.55rem", fontWeight: 800, lineHeight: 1.1 }}>{item.value}</div><div style={{ color: "#475569", fontSize: "0.78rem", fontWeight: 600, marginTop: 5 }}>{item.label}</div>{"sub" in item && <div style={{ color: "#64748b", fontSize: "0.68rem", marginTop: 3 }}>{item.sub}</div>}</div>
          </button>
        ))}
      </div>

      {!loading && !error && rows.length === 0 ? <div className="ad-card" style={{ textAlign: "center", color: "#64748b" }}>API không có sinh viên phù hợp với lớp, năm học và học kỳ đã chọn.</div> : null}
      <section className="ad-card">
        <div className="ad-card-header" style={{ justifyContent: "space-between", gap: 12 }}>
          <div><h3 className="ad-card-title">Xu hướng GPA và cảnh báo theo học kỳ</h3><p style={{ margin: "4px 0 0", color: "#64748b", fontSize: ".78rem" }}>Cảnh báo là số sinh viên có hồ sơ cảnh báo trong API ở từng kỳ.</p></div>
          <button className="ad-btn-outline" onClick={() => void loadSemesterTrend(true)} disabled={trendLoading}>{trendLoading ? "Đang tải..." : "Làm mới xu hướng"}</button>
        </div>
        {trendError && <div className="ad-warning-alert caution" role="status" style={{ marginBottom: 12 }}>{trendError}</div>}
        {warningRecordsError && <div className="ad-warning-alert caution" role="status" style={{ marginBottom: 12 }}>Không tải được số cảnh báo từ API: {warningRecordsError}</div>}
        {trendLoading && trend.length === 0 ? <p role="status" style={{ color: "#64748b", margin: 0 }}>Đang tải dữ liệu 4 học kỳ…</p> : trend.length > 0 ? <ResponsiveContainer width="100%" height={250}><LineChart data={trend} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="sem" tick={{ fontSize: 11 }} /><YAxis yAxisId="gpa" domain={[0, 4]} tick={{ fontSize: 11 }} /><YAxis yAxisId="warnings" orientation="right" allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip separator=": " contentStyle={{ fontFamily: "inherit", fontSize: 13, padding: "9px 12px", borderRadius: 10, border: "1px solid #e2e8f0", boxShadow: "0 6px 18px #0f172a18" }} labelStyle={{ fontSize: 13, fontWeight: 700, color: "#172033", marginBottom: 5 }} itemStyle={{ fontSize: 13, lineHeight: 1.5 }} formatter={(value, name) => [name === "GPA học kỳ trung bình" ? (value == null ? "Chưa có điểm" : Number(value).toFixed(2)) : Number(value ?? 0), name]} /><Legend wrapperStyle={{ fontFamily: "inherit", fontSize: 13 }} formatter={(value) => <span style={{ fontSize: 13, color: "#475569" }}>{value}</span>} /><Line yAxisId="gpa" type="monotone" dataKey="GPA" name="GPA học kỳ trung bình" stroke="#4f46e5" strokeWidth={2.5} activeDot={{ r: 6 }} /><Line yAxisId="warnings" type="monotone" dataKey="warningCount" name="Sinh viên có hồ sơ cảnh báo" stroke="#ef4444" strokeWidth={2} /></LineChart></ResponsiveContainer> : !trendLoading && <p style={{ color: "#64748b", margin: 0 }}>API chưa trả dữ liệu cho 4 học kỳ gần đây.</p>}
      </section>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 18 }}>
        <div className="ad-card">
          <div className="ad-card-header"><h3 className="ad-card-title">Phân bố GPA tích lũy · có GPA</h3></div>
          {validGpa.length ? <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <ResponsiveContainer width={160} height={160}><PieChart><Pie data={visibleDistributions} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={2} onClick={(entry: any) => { const name = entry?.name ?? entry?.payload?.name; if (name) showStudentDetails(name, rows.filter((row) => categoryForGpa(numericValue(row.AverageGatherScore4)) === name)); }} style={{ cursor: "pointer" }}>{visibleDistributions.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
            <div style={{ display: "grid", gap: 9, flex: 1 }}>{distributions.map((item) => <button type="button" key={item.name} onClick={() => showStudentDetails(item.name, rows.filter((row) => categoryForGpa(numericValue(row.AverageGatherScore4)) === item.name))} style={{ border: 0, padding: 0, background: "transparent", display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", textAlign: "left", cursor: "pointer", font: "inherit" }}><span style={{ width: 9, height: 9, borderRadius: 3, background: item.color }} /><span style={{ flex: 1, color: "#475569" }}>{item.name}</span><b>{item.value}</b><span style={{ color: "#64748b", minWidth: 42, textAlign: "right" }}>{validGpa.length ? `${(item.value / validGpa.length * 100).toFixed(1)}%` : "0%"}</span></button>)}</div>
          </div> : <p style={{ color: "#64748b" }}>Chưa có GPA hợp lệ từ API.</p>}
          <button className="ad-btn-outline" style={{ marginTop: 10, fontSize: ".78rem", color: "#4f46e5", textDecoration: "underline" }} onClick={() => showStudentDetails("Sinh viên chưa có GPA", rows.filter((row) => numericValue(row.AverageGatherScore4) == null))}>{noGpaCount} sinh viên chưa có điểm · xem danh sách</button>
        </div>
        <div className="ad-card">
          <div className="ad-card-header"><h3 className="ad-card-title">GPA tích lũy trung bình theo lớp</h3></div>
          {populatedClassStats.length ? <ResponsiveContainer width="100%" height={245}><BarChart data={populatedClassStats} margin={{ top: 20, right: 12, left: -16, bottom: 4 }} onClick={(state: any) => { const classId = state?.activeLabel; if (classId) showStudentDetails(`Sinh viên lớp ${classId}`, rows.filter((row) => String(row.ClassStudentID) === String(classId))); }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis domain={[0, 4]} tick={{ fontSize: 11 }} /><Tooltip formatter={(value, _name, item) => [`${Number(value).toFixed(2)} · n=${item.payload.studentsWithGpa}`, "GPA trung bình"]} /><ReferenceLine y={2} stroke="#ef4444" strokeDasharray="5 5" label={{ value: "Ngưỡng GPA 2.0", position: "insideTopRight", fill: "#dc2626", fontSize: 11 }} /><Bar dataKey="GPA" fill="#4f46e5" radius={[6, 6, 0, 0]} cursor="pointer"><LabelList content={(props: any) => { const item = populatedClassStats[props.index]; return item ? <text x={props.x + props.width / 2} y={props.y - 7} textAnchor="middle" fill="#334155" fontSize={11}>{item.GPA.toFixed(2)} (n={item.studentsWithGpa})</text> : null; }} /></Bar></BarChart></ResponsiveContainer> : <p style={{ color: "#64748b" }}>Chưa có dữ liệu GPA để so sánh giữa các lớp.</p>}
        </div>
      </div>
      {detailSelection && <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailSelection(null); }} style={{ position: "fixed", inset: 0, zIndex: 10020, background: "#0f172a66", display: "grid", placeItems: "center", padding: 20 }}>
        <div role="dialog" aria-modal="true" aria-label={detailSelection.title} className="ad-card" style={{ width: "min(900px, 96vw)", maxHeight: "86vh", overflow: "auto" }}>
          <div className="ad-card-header" style={{ justifyContent: "space-between" }}><div><h3 className="ad-card-title">{detailSelection.title}</h3><p style={{ margin: "4px 0 0", color: "#64748b", fontSize: ".76rem" }}>{detailSelection.students.length} sinh viên · {yearStudy} · {termId}</p></div><button className="ad-btn-outline" onClick={() => setDetailSelection(null)}>Đóng</button></div>
          <div className="ad-table-wrap"><table className="ad-table"><thead><tr><th>MSSV</th><th>Họ và tên</th><th>Lớp</th><th>GPA tích lũy</th><th>GPA học kỳ</th><th>Tín chỉ</th></tr></thead><tbody>{detailSelection.students.map((row, index) => <tr key={`${row.StudentID}-${index}`}><td>{row.StudentID || "—"}</td><td>{[row.FirstName, row.HoLot, row.LastName].filter(Boolean).join(" ") || "—"}</td><td>{row.ClassStudentID || "—"}</td><td>{formatAverage(numericValue(row.AverageGatherScore4))}</td><td>{formatAverage(numericValue(row.AverageScore4))}</td><td>{row.STC ?? "—"}</td></tr>)}</tbody></table></div>
        </div>
      </div>}
    </div>
  );
}

/* ── MAIN EXPORT ── */
export default function AdminDashboard(props: Props) {
  const { theme, toggleTheme } = useDashboardTheme();
  const [nav, setNav] = useState<NavItem>("overview");
  const [announcementTarget, setAnnouncementTarget] = useState<StudentAccount | null>(null);
  const [academicGrades, setAcademicGrades] = useState<AcademicGradeRow[]>([]);
  const [academicGradesLoading, setAcademicGradesLoading] = useState(true);
  const [academicGradesError, setAcademicGradesError] = useState("");
  const [warningInitialTab, setWarningInitialTab] = useState<
    "issued" | "attention"
  >("issued");
  const [sideOpen, setSideOpen] = useState(false);
  const currentAdmin = props.admins.find((a) => a.id === props.currentAdminId);
  const isMaster = currentAdmin?.role === "master";

  useEffect(() => {
    if (nav !== "overview" && nav !== "warnings" && nav !== "students") return;
    const controller = new AbortController();
    const now = new Date();
    const month = now.getMonth() + 1;
    const yearStart = month >= 7 ? now.getFullYear() : now.getFullYear() - 1;
    const yearStudy = `${yearStart}-${yearStart + 1}`;
    const termId = month >= 7 ? "HK01" : "HK02";

    const loadAcademicGrades = async () => {
      setAcademicGradesLoading(true);
      setAcademicGradesError("");
      try {
        const classResults = await Promise.allSettled(
          API_CLASS_IDS.map(async (classId) => {
            const response = await fetch(
              `http://${window.location.hostname}:5000/api/academia/diem-theo-lop`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ YearStudy: yearStudy, TermId: termId, Id: classId }),
                signal: controller.signal,
              },
            );
            const result = await response.json().catch(() => ({}));
            if (!response.ok || result.ok === false) {
              throw new Error(result.message || result.Message || `Không tải được điểm lớp ${classId} (${yearStudy}, ${termId}).`);
            }
            const rows = Array.isArray(result.body)
              ? result.body
              : Array.isArray(result.data)
                ? result.data
                : [];
            return { classId, rows: rows.map((row: any) => ({ ...row, ClassStudentID: classId })) };
          }),
        );
        if (controller.signal.aborted) return;
        const successfulClasses = classResults.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
        const failedClasses = classResults.length - successfulClasses.length;
        if (!successfulClasses.length && classResults.length) {
          const firstFailure = classResults.find((result) => result.status === "rejected");
          throw firstFailure?.status === "rejected" && firstFailure.reason instanceof Error
            ? firstFailure.reason
            : new Error("Không thể tải điểm học tập từ API đào tạo.");
        }
        const byStudentId = new Map<string, AcademicGradeRow>();
        for (const row of successfulClasses.flatMap((result) => result.rows)) {
          const id = String(row.StudentID ?? "").trim();
          if (id) byStudentId.set(id, { ...row, StudentID: id });
        }
        setAcademicGrades(Array.from(byStudentId.values()));
        if (failedClasses > 0) {
          setAcademicGradesError(`Tải được ${successfulClasses.length}/${classResults.length} lớp; ${failedClasses} lớp lỗi API (có thể HTTP 502). Đang hiển thị dữ liệu tải thành công.`);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setAcademicGrades([]);
        setAcademicGradesError(
          error instanceof Error ? error.message : "Không thể tải điểm học tập từ API đào tạo.",
        );
      } finally {
        if (!controller.signal.aborted) setAcademicGradesLoading(false);
      }
    };

    void loadAcademicGrades();
    return () => controller.abort();
  }, [nav]);

  const pageTitle: Record<NavItem, string> = {
    overview: "Tổng quan hệ thống",
    students: "Quản lý sinh viên",
    courses: "Quản lý môn học",
    academia: "Khoa · Ngành · Lớp",
    grades: "Theo dõi kết quả học tập",
    schedule: "Quản lý lịch học",
    stats: "Thống kê & Báo cáo",
    admins: "Quản lý quản trị viên",
    profile: "Hồ sơ cá nhân",
    warnings: "Cảnh báo học vụ",
    announcements: "Gửi thông báo sinh viên",
  };

  return (
    <div className="ad-wrapper" data-dashboard-theme={theme}>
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
          <div className="ad-sidebar-logo-label">
            <span className="ad-sidebar-logo-text">
              Hệ thống theo dõi tiến độ
            </span>
            <span className="ad-sidebar-logo-sub">Admin</span>
          </div>
        </div>

        <nav className="ad-nav">
          {NAV.filter((item) =>
            isMaster ? item.id !== "profile" : item.id !== "admins",
          ).map((item) => (
            <button
              key={item.id}
              className={`ad-nav-item ${nav === item.id ? "active" : ""}`}
              onClick={() => {
                if (item.id === "announcements") setAnnouncementTarget(null);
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
              {nav !== "stats" && nav !== "overview" && <p className="ad-topbar-sub">HK1 2024–2025 · {props.students.length} SV · {props.teachers.length} GV</p>}
            </div>
          </div>
          <div className="ad-topbar-right">
            <DashboardThemeToggle theme={theme} onToggle={toggleTheme} />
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
              academicGrades={academicGrades}
              academicGradesLoading={academicGradesLoading}
              academicGradesError={academicGradesError}
              isMaster={isMaster}
              onNavigate={(page, warningTab) => {
                if (warningTab) setWarningInitialTab(warningTab);
                setNav(page);
                setSideOpen(false);
              }}
              onOpenWarningStudent={(student) => {
                setWarningInitialTab("attention");
                setNav("warnings");
              }}
            />
          )}
          {nav === "students" && (
            <StudentsPage
              students={props.students}
              academicGrades={academicGrades}
              faculties={props.faculties}
              majors={props.majors}
              classGroups={props.classGroups}
              onSendStudentNotice={(student) => {
                setAnnouncementTarget(student);
                setNav("announcements");
                setSideOpen(false);
              }}
              onAdd={props.onAddStudent}
              onUpdate={props.onUpdateStudent}
              onDelete={props.onDeleteStudent}
            />
          )}
          {nav === "warnings" && (
            <AcademicWarningsPage
              academicGrades={academicGrades}
              academicGradesLoading={academicGradesLoading}
              academicGradesError={academicGradesError}
              initialSubTab={warningInitialTab}
              onSendStudentNotice={(student) => {
                setAnnouncementTarget(student);
                setNav("announcements");
                setSideOpen(false);
              }}
            />
          )}
          {nav === "announcements" && <StudentAnnouncementsPage students={props.students} initialStudent={announcementTarget} />}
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
              classrooms={props.classrooms}
              onReloadClassrooms={props.onReloadClassrooms}
              onAdd={props.onAddCourse}
              onUpdate={props.onUpdateCourse}
              onDelete={props.onDeleteCourse}
              onAddSection={props.onAddCourseSection}
              onUpdateSection={props.onUpdateCourseSection}
              onCloseSections={props.onCloseCourseSections}
              onDeleteSection={props.onDeleteCourseSection}
            />
          )}
          {nav === "grades" && (
            <GradesPage />
          )}
          {nav === "schedule" && (
            <SchedulePage
              schedule={props.schedule}
              classrooms={props.classrooms}
              onReloadClassrooms={props.onReloadClassrooms}
              exams={props.exams}
              courses={props.courses}
              facultyCatalog={props.faculties}
              courseSections={props.courseSections}
              onReloadCourseSections={props.onReloadCourseSections}
              teachers={props.teachers}
              onAdd={props.onAddSchedule}
              onDelete={props.onDeleteSchedule}
              onAddClassroom={props.onAddClassroom}
              onAddExam={props.onAddExam}
              onUpdateExam={props.onUpdateExam}
              onDeleteExam={props.onDeleteExam}
            />
          )}
          {nav === "stats" && <StatsPage refreshKey={props.statsRefreshKey} onNavigate={setNav} />}
          {nav === "admins" && isMaster && (
            <AdminsPage
              admins={props.admins}
              currentAdminId={props.currentAdminId}
              onAdd={props.onAddAdmin}
              onUpdate={props.onUpdateAdmin}
              onDelete={props.onDeleteAdmin}
              onChangePassword={props.onChangeAdminPassword}
            />
          )}
          {nav === "profile" && !isMaster && currentAdmin && (
            <AdminProfilePage
              admin={currentAdmin}
              onChangePassword={props.onChangeAdminPassword}
            />
          )}
        </main>
      </div>
    </div>
  );
}
