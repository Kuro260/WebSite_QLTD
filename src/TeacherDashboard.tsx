import { useState } from 'react'
import './teacher-dashboard.css'
import type { TeacherAccount, Faculty } from './store'

type NavItem = 'overview' | 'classes' | 'schedule' | 'warnings' | 'reports' | 'account' | 'faculty-students' | 'faculty-courses'

function makeAvatar(name: string) {
  const parts = name.replace(/^(GS|PGS|TS|ThS)\.\s*/i, '').trim().split(' ')
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase()
}

function buildTeacher(account?: TeacherAccount) {
  return {
    name:        account?.name        ?? 'TS. Lê Minh Phương',
    id:          account?.id          ?? 'GV002',
    faculty:     account?.faculty     ?? 'Khoa Công nghệ Thông tin',
    email:       account?.email       ?? 'leminhhphuong@university.edu.vn',
    avatar:      makeAvatar(account?.name ?? 'TS. Lê Minh Phương'),
    courses:     account?.activeCourses ?? 4,
    students:    142,
    semester:    'HK1 2024–2025',
    dateOfBirth: account?.dateOfBirth ?? '25/07/1985',
    title:       account?.title       ?? 'Tiến sĩ',
  }
}

const TEACHER_SCHEDULE = [
  { courseCode: 'IT3040', courseName: 'Trí tuệ nhân tạo', class: 'CNTT2022A', day: 'Thứ 2', startTime: '7:00',  endTime: '9:30',  room: 'B1-301', type: 'LT' },
  { courseCode: 'IT4080', courseName: 'Học máy',           class: 'CNTT2021A', day: 'Thứ 2', startTime: '13:00', endTime: '15:30', room: 'Lab AI', type: 'BT' },
  { courseCode: 'IT3040', courseName: 'Trí tuệ nhân tạo', class: 'CNTT2022B', day: 'Thứ 3', startTime: '7:00',  endTime: '9:30',  room: 'B2-201', type: 'LT' },
  { courseCode: 'IT4080', courseName: 'Học máy',           class: 'CNTT2021A', day: 'Thứ 4', startTime: '9:45',  endTime: '12:15', room: 'Lab AI', type: 'LT' },
  { courseCode: 'IT3040', courseName: 'Trí tuệ nhân tạo', class: 'CNTT2022A', day: 'Thứ 5', startTime: '7:00',  endTime: '9:30',  room: 'B1-301', type: 'LT' },
  { courseCode: 'IT3040', courseName: 'Trí tuệ nhân tạo', class: 'CNTT2022A', day: 'Thứ 5', startTime: '13:00', endTime: '15:30', room: 'Lab AI', type: 'TH' },
  { courseCode: 'IT3040', courseName: 'Trí tuệ nhân tạo', class: 'CNTT2022B', day: 'Thứ 6', startTime: '9:45',  endTime: '12:15', room: 'B2-201', type: 'TH' },
  { courseCode: 'IT4080', courseName: 'Học máy',           class: 'CNTT2021A', day: 'Thứ 7', startTime: '9:45',  endTime: '12:15', room: 'Lab AI', type: 'TH' },
]

const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN']
const BASE_WEEK_START = new Date('2024-11-11')

const COURSE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'IT3040': { bg: '#ede9fe', text: '#6d28d9', border: '#c4b5fd' },
  'IT4080': { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' },
  'IT4092': { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
}

const COURSES = [
  { code: 'IT3040', name: 'Trí tuệ nhân tạo',          credits: 3, class: 'CNTT2022A', students: 38, status: 'ongoing',   room: 'B1-301', midtermDone: true },
  { code: 'IT3040', name: 'Trí tuệ nhân tạo',          credits: 3, class: 'CNTT2022B', students: 35, status: 'ongoing',   room: 'B2-201', midtermDone: false },
  { code: 'IT4080', name: 'Học máy',                    credits: 3, class: 'CNTT2021A', students: 40, status: 'ongoing',   room: 'Lab AI', midtermDone: true },
  { code: 'IT4092', name: 'Xử lý ngôn ngữ tự nhiên',   credits: 3, class: 'CNTT2021B', students: 29, status: 'completed', room: 'B3-102', midtermDone: true },
]

const STUDENTS_BY_CLASS: Record<string, { id: string; name: string; midterm: number; attendance: number; gpa: number; final: number | null }[]> = {
  'CNTT2022A': [
    { id: '22520012', name: 'Nguyễn Văn An',   midterm: 8.5, attendance: 95,  gpa: 3.42, final: null },
    { id: '22520034', name: 'Trần Thị Bình',   midterm: 6.0, attendance: 78,  gpa: 2.85, final: null },
    { id: '22520056', name: 'Lê Hoàng Cường',  midterm: 9.2, attendance: 100, gpa: 3.78, final: null },
    { id: '22520078', name: 'Phạm Thị Dung',   midterm: 5.0, attendance: 65,  gpa: 2.10, final: null },
    { id: '22520099', name: 'Hoàng Văn Em',    midterm: 7.8, attendance: 88,  gpa: 3.20, final: null },
  ],
  'CNTT2022B': [
    { id: '22520110', name: 'Vũ Thị Fương',    midterm: 8.0, attendance: 92, gpa: 3.55, final: null },
    { id: '22520125', name: 'Đặng Văn Giang',  midterm: 4.5, attendance: 58, gpa: 1.90, final: null },
    { id: '22520138', name: 'Bùi Thị Hoa',     midterm: 7.2, attendance: 85, gpa: 3.10, final: null },
  ],
  'CNTT2021A': [
    { id: '21520001', name: 'Đinh Văn Khoa',   midterm: 8.8, attendance: 97, gpa: 3.65, final: null },
    { id: '21520015', name: 'Lý Thị Lan',      midterm: 7.5, attendance: 82, gpa: 3.22, final: null },
    { id: '21520030', name: 'Mai Văn Minh',    midterm: 6.2, attendance: 75, gpa: 2.70, final: null },
  ],
  'CNTT2021B': [
    { id: '21521001', name: 'Ngô Thị Nam',     midterm: 9.0, attendance: 98, gpa: 3.80, final: 8.5  },
    { id: '21521018', name: 'Ông Văn Ổn',      midterm: 7.0, attendance: 80, gpa: 3.00, final: 7.0  },
  ],
}

const WARNINGS_DATA = [
  { id: '22520034', name: 'Trần Thị Bình',  class: 'CNTT2022A', type: 'attendance', detail: 'Điểm danh dưới 80% (78%)',               severity: 'warning', course: 'IT3040' },
  { id: '22520078', name: 'Phạm Thị Dung',  class: 'CNTT2022A', type: 'grade',      detail: 'GPA tích lũy 2.10 — nguy cơ cảnh báo học vụ', severity: 'danger',  course: 'IT3040' },
  { id: '22520125', name: 'Đặng Văn Giang', class: 'CNTT2022B', type: 'grade',      detail: 'Điểm giữa kỳ 4.5 / Điểm danh 58%',       severity: 'danger',  course: 'IT3040' },
]

const FACULTY_CLASSES = [
  { id: 'CNTT2022A', name: 'CNTT2022A', cohort: 'K22', major: 'Công nghệ Thông tin', studentCount: 45, adviser: 'TS. Lê Minh Phương' },
  { id: 'CNTT2022B', name: 'CNTT2022B', cohort: 'K22', major: 'Công nghệ Thông tin', studentCount: 43, adviser: 'ThS. Trần Thị Lan' },
  { id: 'KHMT2022A', name: 'KHMT2022A', cohort: 'K22', major: 'Khoa học Máy tính',   studentCount: 38, adviser: 'PGS. Nguyễn Hữu Quỳnh' },
  { id: 'CNTT2021A', name: 'CNTT2021A', cohort: 'K21', major: 'Công nghệ Thông tin', studentCount: 48, adviser: 'TS. Lê Minh Phương' },
]

const FACULTY_COURSES = [
  { code: 'IT3040', name: 'Trí tuệ nhân tạo',        credits: 3, teacher: 'TS. Lê Minh Phương',     status: 'ongoing',   sections: 2 },
  { code: 'IT3055', name: 'Mạng máy tính',            credits: 3, teacher: 'ThS. Trần Thị Lan',      status: 'ongoing',   sections: 1 },
  { code: 'IT3062', name: 'Cơ sở dữ liệu nâng cao',  credits: 3, teacher: 'PGS. Nguyễn Hữu Quỳnh', status: 'ongoing',   sections: 1 },
  { code: 'IT3071', name: 'Phát triển ứng dụng Web',  credits: 3, teacher: 'ThS. Phạm Đức Thành',   status: 'ongoing',   sections: 1 },
  { code: 'IT4080', name: 'Học máy',                  credits: 3, teacher: 'TS. Lê Minh Phương',     status: 'ongoing',   sections: 1 },
  { code: 'IT4092', name: 'Xử lý ngôn ngữ tự nhiên', credits: 3, teacher: 'TS. Lê Minh Phương',     status: 'completed', sections: 1 },
]

function Icon({ path, size = 20 }: { path: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

function StatCard({ label, value, sub, color, percent, icon }: { label: string; value: string; sub: string; color: string; percent?: number; icon?: string }) {
  return (
    <div className="td-stat-card">
      {icon && (
        <div className="td-stat-icon" style={{ background: color + '15', color }}>
          <Icon path={icon} size={18} />
        </div>
      )}
      <p className="td-stat-label">{label}</p>
      <p className="td-stat-value" style={{ color }}>{value}</p>
      <p className="td-stat-sub">{sub}</p>
      {percent !== undefined && (
        <div className="td-stat-bar">
          <div className="td-stat-bar-fill" style={{ width: `${percent}%`, background: color }} />
        </div>
      )}
    </div>
  )
}

const TODAY_DAY_NAME = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][new Date().getDay()]

function OverviewPage({ onNavigate }: { onNavigate: (nav: NavItem, classKey?: string) => void }) {
  const todaySessions = TEACHER_SCHEDULE.filter(s => s.day === TODAY_DAY_NAME)

  return (
    <div className="td-page">
      <div className="td-stats-grid">
        <StatCard label="Môn đang dạy" value="4" sub="học kỳ này" color="#16a34a"
          icon="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        <StatCard label="Tổng sinh viên" value="142" sub="tất cả lớp học" color="#3b4fd8"
          icon="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        <StatCard label="Cảnh báo học vụ" value="3" sub="cần xử lý" color="#ef4444"
          icon="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        <StatCard label="Điểm TB lớp" value="7.6" sub="/ 10 — IT3040 A" color="#f59e0b"
          icon="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </div>

      {/* Today's schedule */}
      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Lịch dạy hôm nay <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 400 }}>— {TODAY_DAY_NAME}</span></h3>
          <button className="td-action-btn" onClick={() => onNavigate('schedule')}>Xem đầy đủ</button>
        </div>
        {todaySessions.length === 0 ? (
          <p style={{ fontSize: '0.83rem', color: '#94a3b8', padding: '12px 0 4px' }}>Hôm nay không có lịch giảng dạy.</p>
        ) : (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', padding: '4px 0 8px' }}>
            {todaySessions.map((s, i) => {
              const color = COURSE_COLORS[s.courseCode] ?? { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' }
              return (
                <div key={i} style={{ background: color.bg, borderLeft: `3px solid ${color.border}`, borderRadius: 8, padding: '10px 14px', minWidth: 180 }}>
                  <p style={{ fontWeight: 700, fontSize: '0.82rem', color: color.text, margin: '0 0 3px' }}>{s.courseName}</p>
                  <p style={{ fontSize: '0.72rem', color: '#64748b', margin: '0 0 2px' }}>{s.startTime}–{s.endTime} · {s.room}</p>
                  <p style={{ fontSize: '0.72rem', color: '#64748b', margin: 0 }}>{s.class} · {s.type === 'LT' ? 'Lý thuyết' : s.type === 'TH' ? 'Thực hành' : 'Bài tập'}</p>
                </div>
              )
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
                  <tr key={i} style={{ cursor: 'pointer' }} onClick={() => onNavigate('classes', c.class + 'IT' + c.code)}
                    className="td-row-hover">
                    <td>
                      <span className="td-course-name">{c.name}</span>
                      <span className="td-code-inline">{c.code} · {c.credits}TC</span>
                    </td>
                    <td><span className="td-code">{c.class}</span></td>
                    <td>{c.students}</td>
                    <td style={{ fontSize: '0.78rem', color: '#64748b' }}>{c.room}</td>
                    <td>
                      {c.midtermDone
                        ? <span className="td-pill good">Đã chấm</span>
                        : <span className="td-pill warn">Chưa có</span>
                      }
                    </td>
                    <td>
                      <span className={`td-pill ${c.status === 'ongoing' ? 'active' : 'done'}`}>
                        {c.status === 'ongoing' ? 'Đang học' : 'Kết thúc'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="td-col-right">
          <div className="td-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('warnings')}>
            <div className="td-card-header">
              <h3 className="td-card-title">Cảnh báo nổi bật</h3>
              <span className="td-badge td-badge-red">3</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {WARNINGS_DATA.map((w, i) => (
                <div key={i} className={`td-warn-row ${w.severity}`}>
                  <div className="td-warn-dot" />
                  <div>
                    <p className="td-warn-name">{w.name} <span style={{ fontWeight: 400, color: '#94a3b8' }}>· {w.id}</span></p>
                    <p className="td-warn-detail">{w.detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.75rem', color: '#6366f1', margin: '10px 0 0', textAlign: 'right' }}>Xem tất cả →</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function addDays(date: Date, days: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function formatDate(d: Date) {
  return `${d.getDate()}/${d.getMonth() + 1}`
}

const SEMESTERS_LIST = ['HK1 2024–2025', 'HK2 2023–2024', 'HK1 2023–2024']

function SchedulePage() {
  const [weekOffset, setWeekOffset] = useState(0)
  const [semester, setSemester] = useState(SEMESTERS_LIST[0])

  const weekStart = addDays(BASE_WEEK_START, weekOffset * 7)
  const weekEnd   = addDays(weekStart, 6)

  const isCurrent = semester === SEMESTERS_LIST[0]
  const displayData = DAYS.map((day, idx) => {
    const date = addDays(weekStart, idx)
    const sessions = (isCurrent && weekOffset === 0) ? TEACHER_SCHEDULE.filter(s => s.day === day) : []
    const isToday = isCurrent && weekOffset === 0 && day === TODAY_DAY_NAME
    return { day, date, sessions, isToday }
  })

  const typeColor: Record<string, string> = { LT: '#4f46e5', TH: '#10b981', BT: '#f59e0b' }
  const typeLabel: Record<string, string> = { LT: 'Lý thuyết', TH: 'Thực hành', BT: 'Bài tập' }

  return (
    <div className="td-page">
      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Lịch giảng dạy</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select className="td-select-sm" value={semester} onChange={e => { setSemester(e.target.value); setWeekOffset(0) }}>
              {SEMESTERS_LIST.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {isCurrent && <>
              <button className="td-week-btn" onClick={() => setWeekOffset(o => o - 1)}>‹</button>
              <span className="td-badge" style={{ whiteSpace: 'nowrap', minWidth: 140, textAlign: 'center' }}>
                Tuần {weekOffset === 0 ? 'hiện tại' : weekOffset > 0 ? `+${weekOffset}` : weekOffset} · {formatDate(weekStart)}–{formatDate(weekEnd)}
              </span>
              <button className="td-week-btn" onClick={() => setWeekOffset(o => o + 1)}>›</button>
              {weekOffset !== 0 && <button className="td-action-btn" onClick={() => setWeekOffset(0)}>Hôm nay</button>}
            </>}
          </div>
        </div>

        {!isCurrent && (
          <div style={{ padding: '18px 20px', textAlign: 'center', color: '#94a3b8', fontSize: '0.83rem', borderBottom: '1px solid #f1f5f9' }}>
            Không có dữ liệu lịch giảng dạy cho {semester}
          </div>
        )}

        <div className="td-schedule-grid">
          {displayData.map(({ day, date, sessions, isToday }) => (
            <div key={day} className={`td-schedule-col${isToday ? ' td-today' : ''}`}>
              <div className="td-sched-day-header">
                <span className="td-sched-day">{day}</span>
                <span className="td-sched-date">{formatDate(date)}</span>
                {isToday && <span className="td-sched-today-badge">Hôm nay</span>}
              </div>
              <div className="td-sched-sessions">
                {sessions.length === 0
                  ? (isCurrent && weekOffset === 0 ? <div className="td-sched-no-class">Không có lịch</div> : null)
                  : sessions.map((s, i) => {
                    const color = typeColor[s.type] ?? '#4f46e5'
                    return (
                      <div key={i} className="td-sched-session" style={{ background: color + '11', borderLeftColor: color }}>
                        <p className="td-sched-session-time">{s.startTime}–{s.endTime}</p>
                        <p className="td-sched-session-name">{s.courseName}</p>
                        <div className="td-sched-session-meta">
                          <span className="td-sched-session-room">📍 {s.room}</span>
                          <span className="td-sched-session-type" style={{ background: color + '22', color }}>
                            {typeLabel[s.type]}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: 3 }}>{s.class}</div>
                      </div>
                    )
                  })
                }
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

type AttStatus = 'present' | 'late' | 'absent' | null
type AttSession = { date: string; label: string }
// Per-class attendance: sessions list + per-student status array + lock state
type AttState = {
  sessions: Record<string, AttSession[]>
  records: Record<string, Record<string, AttStatus[]>>  // cKey -> studentId -> status[]
  locked: Record<string, boolean>
}

type ClassGradeState = {
  students: Record<string, { id: string; name: string; midterm: number; attendance: number; gpa: number; final: number | null }[]>
  locked: Record<string, boolean>
  formula: Record<string, { gkPct: number; ckPct: number }>
}

const INIT_ATT_SESSIONS: Record<string, AttSession[]> = {
  'CNTT2022AITIT3040': [
    { date: '04/11', label: 'B1' }, { date: '11/11', label: 'B2' }, { date: '18/11', label: 'B3' },
    { date: '25/11', label: 'B4' }, { date: '02/12', label: 'B5' },
  ],
  'CNTT2022BITIT3040': [
    { date: '05/11', label: 'B1' }, { date: '12/11', label: 'B2' }, { date: '19/11', label: 'B3' },
    { date: '26/11', label: 'B4' }, { date: '03/12', label: 'B5' },
  ],
  'CNTT2021AITIT4080': [
    { date: '06/11', label: 'B1' }, { date: '13/11', label: 'B2' }, { date: '20/11', label: 'B3' }, { date: '27/11', label: 'B4' },
  ],
  'CNTT2021BITIT4092': [
    { date: '07/11', label: 'B1' }, { date: '14/11', label: 'B2' }, { date: '21/11', label: 'B3' },
  ],
}

// present=1, late=0.5, absent/null=0; % over total sessions
function attPct(statuses: AttStatus[]) {
  if (!statuses.length) return 0
  const score = statuses.reduce((a, s) => a + (s === 'present' ? 1 : s === 'late' ? 0.5 : 0), 0)
  return Math.round(score / statuses.length * 100)
}

function cycleStatus(s: AttStatus): AttStatus {
  if (s === null) return 'present'
  if (s === 'present') return 'late'
  if (s === 'late') return 'absent'
  return null
}

function buildInitialAttRecords(): AttState['records'] {
  const result: AttState['records'] = {}
  for (const [cKey, sessions] of Object.entries(INIT_ATT_SESSIONS)) {
    const cls = Object.keys(STUDENTS_BY_CLASS).find(k => cKey.startsWith(k)) ?? ''
    if (!cls) continue
    result[cKey] = {}
    for (const s of STUDENTS_BY_CLASS[cls] ?? []) {
      const presentCount = Math.round(s.attendance / 100 * sessions.length)
      result[cKey][s.id] = sessions.map((_, i) =>
        i < presentCount ? 'present' : i < presentCount + Math.round((1 - s.attendance / 100) * sessions.length * 0.3) ? 'late' : 'absent'
      ) as AttStatus[]
    }
  }
  return result
}

function ClassesPage({ initialTarget }: { initialTarget?: string }) {
  const [expandedClass, setExpandedClass] = useState<string | null>(initialTarget ?? null)
  const [classTab, setClassTab] = useState<Record<string, 'grades' | 'attendance'>>({})
  const [state, setState] = useState<ClassGradeState>({
    students: STUDENTS_BY_CLASS,
    locked: { 'CNTT2022AITIT3040': true, 'CNTT2022BITIT3040': true, 'CNTT2021AITIT4080': true, 'CNTT2021BITIT4092': true },
    formula: {},
  })
  const [att, setAtt] = useState<AttState>({
    sessions: {},
    records: {},
    locked: {},
  })
  const [addSessionForm, setAddSessionForm] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)
  const [attSaved, setAttSaved] = useState<string | null>(null)
  const [search, setSearch] = useState<Record<string, string>>({})
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; studentId: string; cls: string } | null>(null)
  const [warnSent, setWarnSent] = useState<Set<string>>(new Set())

  const cycleAttStatus = (cKey: string, studentId: string, sessionIdx: number) => {
    setAtt(prev => {
      const row = prev.records[cKey]?.[studentId]
      const cur: AttStatus = (row && sessionIdx < row.length) ? row[sessionIdx] : null
      const next = cycleStatus(cur)
      const newRow = [...(prev.records[cKey]?.[studentId] ?? [])]
      newRow[sessionIdx] = next
      const newRecs = { ...prev.records, [cKey]: { ...prev.records[cKey], [studentId]: newRow } }
      // Sync pct to grade state
      const cls = Object.keys(STUDENTS_BY_CLASS).find(k => cKey.startsWith(k)) ?? ''
      if (cls) {
        setState(gs => ({
          ...gs,
          students: {
            ...gs.students,
            [cls]: gs.students[cls]?.map(s => s.id === studentId ? { ...s, attendance: attPct(newRow) } : s) ?? [],
          },
        }))
      }
      return { ...prev, records: newRecs }
    })
  }

  const addSession = (cKey: string) => {
    const dateVal = (addSessionForm[cKey] ?? '').trim()
    if (!dateVal) return
    const cls = Object.keys(STUDENTS_BY_CLASS).find(k => cKey.startsWith(k)) ?? ''
    setAtt(prev => {
      const existing = prev.sessions[cKey] ?? []
      const label = `B${existing.length + 1}`
      const newSessions = [...existing, { date: dateVal, label }]
      // Add null (empty) for all students for new session
      const newRecs = { ...prev.records, [cKey]: { ...prev.records[cKey] } }
      for (const s of STUDENTS_BY_CLASS[cls] ?? []) {
        newRecs[cKey][s.id] = [...(newRecs[cKey]?.[s.id] ?? []), null]
      }
      return { ...prev, sessions: { ...prev.sessions, [cKey]: newSessions }, records: newRecs }
    })
    setAddSessionForm(prev => ({ ...prev, [cKey]: '' }))
  }

  const lockAtt = (cKey: string) => {
    setAtt(prev => ({ ...prev, locked: { ...prev.locked, [cKey]: true } }))
    setAttSaved(cKey); setTimeout(() => setAttSaved(null), 2200)
  }
  const unlockAtt = (cKey: string) => setAtt(prev => ({ ...prev, locked: { ...prev.locked, [cKey]: !prev.locked[cKey] } }))

  const getKey = (cls: string, code: string) => cls + 'IT' + code
  const isLocked = (k: string) => state.locked[k] !== false

  const updateFinal = (cls: string, id: string, val: string) => {
    const num = parseFloat(val)
    setState(prev => ({
      ...prev,
      students: { ...prev.students, [cls]: prev.students[cls].map(s => s.id === id ? { ...s, final: isNaN(num) ? null : Math.min(10, Math.max(0, num)) } : s) },
    }))
    setSaved(null)
  }

  const updateMidterm = (cls: string, id: string, val: string) => {
    const num = parseFloat(val)
    setState(prev => ({
      ...prev,
      students: { ...prev.students, [cls]: prev.students[cls].map(s => s.id === id ? { ...s, midterm: isNaN(num) ? s.midterm : Math.min(10, Math.max(0, num)) } : s) },
    }))
    setSaved(null)
  }

  const handleSave = (k: string) => {
    setState(prev => ({ ...prev, locked: { ...prev.locked, [k]: true } }))
    setSaved(k); setTimeout(() => setSaved(null), 2500)
  }

  const toggleLock = (k: string) => {
    setState(prev => ({ ...prev, locked: { ...prev.locked, [k]: !prev.locked[k] } }))
  }

  const sendWarning = (id: string) => {
    setWarnSent(prev => new Set([...prev, id]))
    setCtxMenu(null)
  }

  const handleExport = (courseName: string, cls: string) => {
    alert(`Xuất bảng điểm: ${courseName} — ${cls}\n(Chức năng xuất Excel/PDF sẽ tải file về)`)
  }

  return (
    <div className="td-page" onClick={() => setCtxMenu(null)}>
      {ctxMenu && (
        <div style={{ position: 'fixed', top: ctxMenu.y, left: ctxMenu.x, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 1000, minWidth: 200, padding: 6 }}>
          <button
            style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: warnSent.has(ctxMenu.studentId) ? '#10b981' : '#ef4444', borderRadius: 8 }}
            onClick={() => sendWarning(ctxMenu.studentId)}
          >
            {warnSent.has(ctxMenu.studentId) ? '✓ Đã gửi cảnh báo' : '⚠ Gửi cảnh báo điểm'}
          </button>
          <button
            style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: '#475569', borderRadius: 8 }}
            onClick={() => setCtxMenu(null)}
          >
            Xem hồ sơ sinh viên
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Course search bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            className="td-search"
            style={{ maxWidth: 340, fontSize: '0.85rem' }}
            placeholder="🔍 Tìm môn học, mã môn, lớp..."
            value={search['__course__'] ?? ''}
            onChange={e => setSearch(prev => ({ ...prev, '__course__': e.target.value }))}
          />
          {(search['__course__'] ?? '') && (
            <button style={{ fontSize: '0.75rem', color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}
              onClick={() => setSearch(prev => ({ ...prev, '__course__': '' }))}>✕ Xóa</button>
          )}
        </div>
        {COURSES.filter(course => {
          const q = (search['__course__'] ?? '').toLowerCase()
          return !q || course.name.toLowerCase().includes(q) || course.code.toLowerCase().includes(q) || course.class.toLowerCase().includes(q)
        }).map((course, i) => {
          const key = course.class
          const cKey = getKey(key, course.code)
          const isOpen = expandedClass === cKey
          const activeTab = classTab[cKey] ?? 'grades'
          const locked = isLocked(cKey)
          const gkPct = state.formula[cKey]?.gkPct ?? 30
          const ckPct = state.formula[cKey]?.ckPct ?? 70
          const students = (state.students[key] ?? []).filter(s => {
            const q = (search[cKey] ?? '').toLowerCase()
            return !q || s.name.toLowerCase().includes(q) || s.id.includes(q)
          })
          const attSessions = att.sessions[cKey] ?? []
          const attLocked = att.locked[cKey] === true

          return (
            <div key={i} className="td-card" style={{ overflow: 'visible' }}>
              <div className="td-card-header" style={{ cursor: 'pointer' }} onClick={() => setExpandedClass(isOpen ? null : cKey)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div>
                    <span className="td-course-name" style={{ fontSize: '0.9rem' }}>{course.name}</span>
                    <span className="td-code-inline" style={{ display: 'block' }}>{course.code} · {course.class} · {course.credits} TC</span>
                  </div>
                  <span className={`td-pill ${course.status === 'ongoing' ? 'active' : 'done'}`}>
                    {course.status === 'ongoing' ? 'Đang học' : 'Kết thúc'}
                  </span>
                  {locked && <span className="td-pill warn" style={{ fontSize: '0.7rem' }}>🔒 Đã khóa</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{state.students[key]?.length ?? 0} SV · {course.room}</span>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{isOpen ? '▲' : '▼'}</span>
                </div>
              </div>

              {isOpen && (
                <div style={{ borderTop: '1px solid #f1f5f9', paddingBottom: 4 }}>
                  {/* Tab switcher */}
                  <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #f1f5f9', paddingLeft: 16 }}>
                    {(['grades', 'attendance'] as const).map(tab => (
                      <button key={tab}
                        onClick={e => { e.stopPropagation(); setClassTab(prev => ({ ...prev, [cKey]: tab })) }}
                        style={{ padding: '9px 18px', fontSize: '0.8rem', fontWeight: activeTab === tab ? 700 : 500, color: activeTab === tab ? '#6366f1' : '#64748b', background: 'none', border: 'none', borderBottom: activeTab === tab ? '2px solid #6366f1' : '2px solid transparent', cursor: 'pointer', transition: 'color 0.15s' }}>
                        {tab === 'grades' ? '📋 Bảng điểm' : '✅ Điểm danh'}
                      </button>
                    ))}
                  </div>

                  {/* Attendance view */}
                  {activeTab === 'attendance' && (
                    <div style={{ padding: '8px 4px 4px' }}>
                      {/* Attendance toolbar */}
                      <div style={{ padding: '6px 16px 10px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderBottom: '1px solid #f1f5f9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.75rem', color: '#475569', flexWrap: 'wrap' }}>
                          {([
                            { bg: '#f1f5f9', color: '#94a3b8', label: '—', text: 'Chưa điểm' },
                            { bg: '#dcfce7', color: '#16a34a', label: '✓', text: 'Có mặt' },
                            { bg: '#fef3c7', color: '#d97706', label: 'T',  text: 'Đi trễ' },
                            { bg: '#fee2e2', color: '#dc2626', label: '✗', text: 'Vắng' },
                          ] as const).map(item => (
                            <span key={item.text} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <span style={{ width: 22, height: 22, borderRadius: 6, border: '1px solid #e2e8f0', background: item.bg, color: item.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.74rem', fontWeight: 700 }}>{item.label}</span>
                              {item.text}
                            </span>
                          ))}
                          <span style={{ color: '#cbd5e1' }}>·</span>
                          <span style={{ color: '#94a3b8' }}>Click ô để thay đổi</span>
                        </div>
                        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
                          {!attLocked && (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <input
                                placeholder="dd/mm" value={addSessionForm[cKey] ?? ''}
                                onChange={e => setAddSessionForm(p => ({ ...p, [cKey]: e.target.value }))}
                                onKeyDown={e => e.key === 'Enter' && addSession(cKey)}
                                style={{ width: 68, border: '1px solid #c7d2fe', borderRadius: 7, padding: '4px 8px', fontSize: '0.78rem', outline: 'none' }}
                              />
                              <button className="td-btn-primary" style={{ fontSize: '0.75rem', padding: '5px 10px' }}
                                onClick={e => { e.stopPropagation(); addSession(cKey) }}>
                                + Thêm buổi
                              </button>
                            </div>
                          )}
                          <button className={attLocked ? 'td-btn-outline' : 'td-btn-primary'} style={{ fontSize: '0.75rem', padding: '5px 12px' }}
                            onClick={e => { e.stopPropagation(); attLocked ? unlockAtt(cKey) : lockAtt(cKey) }}>
                            {attLocked ? '🔓 Mở khóa' : attSaved === cKey ? '✓ Đã lưu' : '🔒 Khóa điểm danh'}
                          </button>
                        </div>
                      </div>

                      {attSessions.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: '0.83rem' }}>Chưa có buổi học nào. Nhập ngày và nhấn "+ Thêm buổi".</div>
                      ) : (
                        <div className="td-table-wrap">
                          <table className="td-table">
                            <thead>
                              <tr>
                                <th>MSSV</th>
                                <th>Họ và tên</th>
                                {attSessions.map((sess, idx) => (
                                  <th key={idx} style={{ textAlign: 'center', fontSize: '0.7rem', minWidth: 42 }}>
                                    {sess.label}<br /><span style={{ fontWeight: 400, color: '#94a3b8' }}>{sess.date}</span>
                                  </th>
                                ))}
                                <th style={{ textAlign: 'center', minWidth: 90 }}>Tỉ lệ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(state.students[key] ?? []).map(s => {
                                const row: AttStatus[] = att.records[cKey]?.[s.id] ?? attSessions.map(() => 'present')
                                const pct = attPct(row)
                                return (
                                  <tr key={s.id}>
                                    <td><span className="td-code">{s.id}</span></td>
                                    <td style={{ fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap' }}>{s.name}</td>
                                    {row.map((status, idx) => {
                                      const cfg = status === 'present'
                                        ? { bg: '#dcfce7', color: '#16a34a', label: '✓' }
                                        : status === 'late'
                                        ? { bg: '#fef3c7', color: '#d97706', label: 'T' }
                                        : status === 'absent'
                                        ? { bg: '#fee2e2', color: '#dc2626', label: '✗' }
                                        : { bg: '#f1f5f9', color: '#94a3b8', label: '—' }
                                      return (
                                        <td key={idx} style={{ textAlign: 'center', padding: '6px 4px' }}>
                                          <button
                                            disabled={attLocked}
                                            onClick={e => { e.stopPropagation(); cycleAttStatus(cKey, s.id, idx) }}
                                            style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid #e2e8f0', cursor: attLocked ? 'default' : 'pointer', fontSize: '0.75rem', fontWeight: 700, background: cfg.bg, color: cfg.color, transition: 'background 0.12s', opacity: attLocked ? 0.75 : 1 }}
                                            title="Click để điểm danh: — → Có mặt → Đi trễ → Vắng → —"
                                          >{cfg.label}</button>
                                        </td>
                                      )
                                    })}
                                    <td style={{ textAlign: 'center' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                                        <div style={{ width: 52, height: 6, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                                          <div style={{ height: '100%', width: `${pct}%`, background: pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444', borderRadius: 4, transition: 'width 0.2s' }} />
                                        </div>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444', minWidth: 32 }}>{pct}%</span>
                                      </div>
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Grades view */}
                  {activeTab === 'grades' && (
                  <div>
                  {/* Toolbar */}
                  <div style={{ padding: '10px 20px 8px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {/* Formula editor */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#475569', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '5px 10px' }}>
                      <span>Điểm tổng = GK ×</span>
                      <input
                        type="number" min="0" max="100" disabled={locked}
                        value={gkPct}
                        onChange={e => setState(prev => ({ ...prev, formula: { ...prev.formula, [cKey]: { gkPct: +e.target.value, ckPct: 100 - +e.target.value } } }))}
                        style={{ width: 44, border: locked ? 'none' : '1px solid #c7d2fe', borderRadius: 6, padding: '2px 6px', fontSize: '0.8rem', background: locked ? 'transparent' : '#fff', textAlign: 'center' }}
                      />
                      <span>% + CK ×</span>
                      <input
                        type="number" min="0" max="100" disabled={locked}
                        value={ckPct}
                        onChange={e => setState(prev => ({ ...prev, formula: { ...prev.formula, [cKey]: { gkPct: 100 - +e.target.value, ckPct: +e.target.value } } }))}
                        style={{ width: 44, border: locked ? 'none' : '1px solid #c7d2fe', borderRadius: 6, padding: '2px 6px', fontSize: '0.8rem', background: locked ? 'transparent' : '#fff', textAlign: 'center' }}
                      />
                      <span>%</span>
                    </div>

                    <input
                      className="td-search"
                      placeholder="Tìm tên, MSSV..."
                      value={search[cKey] ?? ''}
                      onChange={e => setSearch(prev => ({ ...prev, [cKey]: e.target.value }))}
                      onClick={e => e.stopPropagation()}
                      style={{ maxWidth: 200 }}
                    />

                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                      <button className="td-btn-outline" style={{ fontSize: '0.78rem', padding: '6px 12px' }} onClick={e => { e.stopPropagation(); handleExport(course.name, course.class) }}>
                        ↓ Xuất file
                      </button>
                      <button
                        className={locked ? 'td-btn-outline' : 'td-btn-primary'}
                        style={{ fontSize: '0.78rem', padding: '6px 14px' }}
                        onClick={e => { e.stopPropagation(); toggleLock(cKey) }}
                      >
                        {locked ? '🔓 Mở khóa' : '🔒 Khóa điểm'}
                      </button>
                      {!locked && (
                        <button
                          className="td-btn-primary"
                          style={{ background: saved === cKey ? '#10b981' : undefined, fontSize: '0.78rem', padding: '6px 14px' }}
                          onClick={e => { e.stopPropagation(); handleSave(cKey) }}
                        >
                          {saved === cKey ? '✓ Đã lưu' : 'Lưu điểm'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="td-table-wrap" style={{ padding: '0 4px' }}>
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
                        {students.map(s => {
                          const total = s.final !== null ? (s.midterm * gkPct / 100 + s.final * ckPct / 100) : null
                          const letter = total !== null
                            ? total >= 9 ? 'A+' : total >= 8.5 ? 'A' : total >= 8 ? 'B+' : total >= 7 ? 'B' : total >= 6 ? 'C+' : total >= 5 ? 'C' : 'F'
                            : '—'
                          const scoreClass = total !== null ? (total >= 8 ? 'good' : total >= 5 ? 'ok' : 'bad') : 'na'
                          return (
                            <tr key={s.id} onContextMenu={e => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, studentId: s.id, cls: key }) }} style={{ cursor: 'context-menu' }}>
                              <td><span className="td-code">{s.id}</span></td>
                              <td style={{ fontWeight: 600, color: '#0f172a' }}>
                                {s.name}
                                {warnSent.has(s.id) && <span style={{ marginLeft: 6, fontSize: '0.68rem', color: '#f59e0b', background: '#fef3c7', borderRadius: 4, padding: '1px 5px' }}>⚠ Đã cảnh báo</span>}
                              </td>
                              <td>
                                <div className="td-prog-wrap">
                                  <div className="td-prog-bar">
                                    <div className="td-prog-fill" style={{ width: `${s.attendance}%`, background: s.attendance >= 80 ? '#10b981' : '#ef4444' }} />
                                  </div>
                                  <span className="td-prog-pct">{s.attendance}%</span>
                                </div>
                              </td>
                              <td>
                                {locked
                                  ? <span className={`td-score ${s.midterm >= 8 ? 'good' : s.midterm >= 5 ? 'ok' : 'bad'}`}>{s.midterm}</span>
                                  : <input className="td-grade-input" type="number" min="0" max="10" step="0.5" value={s.midterm} onChange={e => updateMidterm(key, s.id, e.target.value)} />
                                }
                              </td>
                              <td>
                                {locked
                                  ? <span className={s.final !== null ? `td-score ${s.final >= 8 ? 'good' : s.final >= 5 ? 'ok' : 'bad'}` : 'td-score na'}>{s.final ?? '—'}</span>
                                  : <input className="td-grade-input" type="number" min="0" max="10" step="0.5" placeholder="—" value={s.final ?? ''} onChange={e => updateFinal(key, s.id, e.target.value)} />
                                }
                              </td>
                              <td>{total !== null ? <span className={`td-score ${scoreClass}`}>{total.toFixed(1)}</span> : <span className="td-score na">—</span>}</td>
                              <td><span className={`td-score ${scoreClass}`}>{letter}</span></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const WARN_TYPES = [
  { value: 'all',        label: 'Tất cả loại' },
  { value: 'attendance', label: '📋 Điểm danh' },
  { value: 'grade',      label: '📉 Điểm thấp' },
  { value: 'gpa',        label: '⚠ GPA tích lũy' },
  { value: 'debt',       label: '💳 Nợ học phí' },
]

function WarningsPage() {
  const [warnList, setWarnList] = useState(WARNINGS_DATA)
  const [warnCounts, setWarnCounts] = useState<Record<string, number>>({})
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; id: string; name: string } | null>(null)

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  const sendWarning = (id: string, name: string) => {
    const next = (warnCounts[id] ?? 0) + 1
    setWarnCounts(prev => ({ ...prev, [id]: next }))
    showToast(`Đã gửi cảnh báo đợt ${next} đến ${name}`)
    setCtxMenu(null)
  }

  const removeWarning = (id: string, name: string) => {
    setWarnList(prev => prev.filter(w => w.id !== id))
    showToast(`Đã bỏ cảnh báo cho sinh viên ${name}`)
    setCtxMenu(null)
  }

  const sendAll = () => {
    const updates: Record<string, number> = {}
    warnList.forEach(w => { updates[w.id] = (warnCounts[w.id] ?? 0) + 1 })
    setWarnCounts(prev => ({ ...prev, ...updates }))
    showToast('Đã gửi cảnh báo đồng loạt đến tất cả sinh viên trong danh sách')
  }

  const filtered = warnList.filter(w => {
    const q = search.toLowerCase()
    const matchSearch = !q || w.name.toLowerCase().includes(q) || w.id.includes(q) || w.class.toLowerCase().includes(q)
    const matchType = typeFilter === 'all' || w.type === typeFilter
    return matchSearch && matchType
  })

  return (
    <div className="td-page" onClick={() => setCtxMenu(null)}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 28, right: 28, background: '#0f172a', color: '#fff', borderRadius: 10, padding: '10px 18px', fontSize: '0.83rem', zIndex: 9999, boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}>
          {toast}
        </div>
      )}

      {ctxMenu && (
        <div style={{ position: 'fixed', top: ctxMenu.y, left: ctxMenu.x, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 1000, minWidth: 200, padding: 6 }}>
          <button style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: '#ef4444', borderRadius: 8 }}
            onClick={() => sendWarning(ctxMenu.id, ctxMenu.name)}>
            ⚠ Gửi cảnh báo tiếp theo
          </button>
          <button style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: '#10b981', borderRadius: 8 }}
            onClick={() => removeWarning(ctxMenu.id, ctxMenu.name)}>
            ✓ Bỏ cảnh báo
          </button>
        </div>
      )}

      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Sinh viên có cảnh báo học vụ <span className="td-badge td-badge-red">{warnList.length}</span></h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input className="td-search" placeholder="Tìm tên, MSSV, lớp..." value={search} onChange={e => setSearch(e.target.value)} />
            <select className="td-select-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
              {WARN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <button className="td-btn-primary" style={{ background: '#ef4444' }} onClick={sendAll}>Gửi tất cả</button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((w, i) => {
            const count = warnCounts[w.id] ?? 0
            return (
              <div key={i} className={`td-warning-full ${w.severity}`}
                onContextMenu={e => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, id: w.id, name: w.name }) }}
                style={{ cursor: 'context-menu' }}>
                <div className="td-wf-icon">{w.severity === 'danger' ? '⚠' : '📋'}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                    <p className="td-warn-name" style={{ fontSize: '0.9rem', margin: 0 }}>{w.name}</p>
                    <span className="td-code">{w.id}</span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{w.class}</span>
                    {count > 0 && (
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, background: '#fef3c7', color: '#92400e', borderRadius: 6, padding: '1px 7px' }}>
                        Đợt {count} đã gửi
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>{w.detail}</p>
                  <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0' }}>Môn: {w.course}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <span className={`td-pill ${w.severity}`}>{w.severity === 'danger' ? 'Nguy cơ' : 'Chú ý'}</span>
                  <button className="td-action-btn" style={{ color: count >= 2 ? '#f59e0b' : undefined }}
                    onClick={() => sendWarning(w.id, w.name)}>
                    {count === 0 ? 'Gửi đợt 1' : `Gửi đợt ${count + 1}`}
                  </button>
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: 32, color: '#94a3b8', fontSize: '0.85rem' }}>Không có sinh viên nào trong danh sách cảnh báo</div>
          )}
        </div>
      </div>
    </div>
  )
}

function CircleRing({ value, label, color, pct, unit = '' }: { value: string | number; label: string; color: string; pct: number; unit?: string }) {
  const r = 40
  const circ = 2 * Math.PI * r
  const dash = circ * Math.min(pct / 100, 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 50 50)" />
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="700" fill={color}>{value}{unit}</text>
      </svg>
      <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600, textAlign: 'center' }}>{label}</span>
    </div>
  )
}

const REPORTS_DATA: Record<string, { avgScore: number; passRate: number; attendance: number; students: number }> = {
  'IT3040-CNTT2022A-HK1 2024–2025': { avgScore: 7.6, passRate: 97, attendance: 87, students: 38 },
  'IT3040-CNTT2022B-HK1 2024–2025': { avgScore: 7.1, passRate: 94, attendance: 83, students: 35 },
  'IT4080-CNTT2021A-HK1 2024–2025': { avgScore: 8.1, passRate: 100, attendance: 92, students: 40 },
  'IT4092-CNTT2021B-HK2 2023–2024': { avgScore: 7.8, passRate: 96, attendance: 89, students: 29 },
}

function ReportsPage() {
  const [semFilter, setSemFilter] = useState('HK1 2024–2025')
  const [classFilter, setClassFilter] = useState('all')

  const semesters = ['HK1 2024–2025', 'HK2 2023–2024']
  const classes = COURSES.map(c => ({ label: `${c.code} — ${c.class}`, value: `${c.code}-${c.class}` }))

  const selectedCourse = classFilter !== 'all' ? COURSES.find(c => `${c.code}-${c.class}` === classFilter) : COURSES[0]
  const dataKey = selectedCourse ? `${selectedCourse.code}-${selectedCourse.class}-${semFilter}` : ''
  const data = REPORTS_DATA[dataKey] ?? { avgScore: 7.6, passRate: 96, attendance: 87, students: 38 }

  const bars = [
    { label: 'A+ / A', count: Math.round(data.students * 0.19), color: '#10b981' },
    { label: 'B+ / B', count: Math.round(data.students * 0.45), color: '#3b4fd8' },
    { label: 'C+ / C', count: Math.round(data.students * 0.23), color: '#f59e0b' },
    { label: 'D+ / D', count: Math.round(data.students * 0.09), color: '#fb923c' },
    { label: 'F',      count: Math.round(data.students * 0.04), color: '#ef4444' },
  ]
  const barsTotal = bars.reduce((a, b) => a + b.count, 0)

  return (
    <div className="td-page">
      {/* Filters */}
      <div className="td-card" style={{ padding: '14px 20px', marginBottom: 0 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Lọc:</span>
          <select className="td-select-sm" value={semFilter} onChange={e => setSemFilter(e.target.value)}>
            {semesters.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="td-select-sm" value={classFilter} onChange={e => setClassFilter(e.target.value)}>
            <option value="all">Tất cả lớp</option>
            {classes.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          {selectedCourse && (
            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              {selectedCourse.name} — {selectedCourse.class} · {data.students} sinh viên
            </span>
          )}
        </div>
      </div>

      {/* Circular rings */}
      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Tổng quan lớp học</h3>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-around', padding: '16px 0 8px', flexWrap: 'wrap', gap: 16 }}>
          <CircleRing value={data.avgScore.toFixed(1)} label="Điểm trung bình" color="#3b4fd8" pct={data.avgScore * 10} />
          <CircleRing value={`${data.passRate}%`} label="Tỉ lệ đạt" color="#10b981" pct={data.passRate} />
          <CircleRing value={`${data.attendance}%`} label="Điểm danh TB" color="#f59e0b" pct={data.attendance} />
          <CircleRing value={data.students} label="Sinh viên" color="#8b5cf6" pct={Math.min(data.students / 50 * 100, 100)} />
        </div>
      </div>

      <div className="td-two-col">
        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">Phân phối điểm</h3>
            <span className="td-badge">{barsTotal} sinh viên</span>
          </div>
          <div className="td-report-bars">
            {bars.map((b, i) => (
              <div key={i} className="td-report-bar-row">
                <span className="td-report-bar-label">{b.label}</span>
                <div className="td-report-bar-bg">
                  <div className="td-report-bar-fill" style={{ width: `${(b.count / barsTotal) * 100}%`, background: b.color }} />
                </div>
                <span className="td-report-bar-val">{b.count}</span>
                <span className="td-report-bar-pct" style={{ color: b.color }}>{Math.round((b.count / barsTotal) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">Xuất báo cáo</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {COURSES.map((c, i) => (
              <div key={i} className="td-export-row">
                <div>
                  <p style={{ fontSize: '0.83rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>Bảng điểm {c.name} — {c.class}</p>
                  <p style={{ fontSize: '0.72rem', color: '#94a3b8', margin: 0 }}>Excel · {semFilter}</p>
                </div>
                <button className="td-action-btn">↓ Tải xuống</button>
              </div>
            ))}
            <div className="td-export-row">
              <div>
                <p style={{ fontSize: '0.83rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>Báo cáo tổng hợp học kỳ</p>
                <p style={{ fontSize: '0.72rem', color: '#94a3b8', margin: 0 }}>PDF · {semFilter}</p>
              </div>
              <button className="td-action-btn">↓ Tải xuống</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// All students flattened with class info for global search
const ALL_FACULTY_STUDENTS = Object.entries(STUDENTS_BY_CLASS).flatMap(([cls, studs]) =>
  studs.map(s => ({ ...s, cls }))
)

function FacultyStudentsPage() {
  const [expandedClass, setExpandedClass] = useState<string | null>(null)
  const [classSearch, setClassSearch] = useState('')
  const [cohortFilter, setCohortFilter] = useState('all')
  const [globalSearch, setGlobalSearch] = useState('')
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; id: string; name: string } | null>(null)
  const [warnSent, setWarnSent] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState('')

  const cohorts = Array.from(new Set(FACULTY_CLASSES.map(c => c.cohort)))
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2800) }

  const sendWarn = (id: string, name: string) => {
    setWarnSent(prev => new Set([...prev, id]))
    showToast(`Đã gửi cảnh báo đến sinh viên ${name}`)
    setCtxMenu(null)
  }

  // Global search mode
  if (globalSearch.trim()) {
    const q = globalSearch.toLowerCase()
    const results = ALL_FACULTY_STUDENTS.filter(s =>
      s.name.toLowerCase().includes(q) || s.id.includes(q)
    )
    return (
      <div className="td-page" onClick={() => setCtxMenu(null)}>
        {toast && <div style={{ position: 'fixed', bottom: 28, right: 28, background: '#0f172a', color: '#fff', borderRadius: 10, padding: '10px 18px', fontSize: '0.83rem', zIndex: 9999, boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}>{toast}</div>}
        {ctxMenu && (
          <div style={{ position: 'fixed', top: ctxMenu.y, left: ctxMenu.x, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 1000, minWidth: 200, padding: 6 }}>
            <button style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: warnSent.has(ctxMenu.id) ? '#10b981' : '#ef4444', borderRadius: 8 }}
              onClick={() => sendWarn(ctxMenu.id, ctxMenu.name)}>
              {warnSent.has(ctxMenu.id) ? '✓ Đã gửi cảnh báo' : '⚠ Gửi cảnh báo học vụ'}
            </button>
          </div>
        )}
        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">Kết quả tìm kiếm "{globalSearch}" <span className="td-badge">{results.length} SV</span></h3>
            <input className="td-search" placeholder="Tìm sinh viên toàn khoa..." value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} autoFocus />
          </div>
          {results.length > 0 ? (
            <div className="td-table-wrap">
              <table className="td-table">
                <thead><tr><th>MSSV</th><th>Họ và tên</th><th>Lớp</th><th>Điểm danh</th><th>GPA</th><th>Trạng thái</th></tr></thead>
                <tbody>
                  {results.map(s => (
                    <tr key={s.id} onContextMenu={e => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, id: s.id, name: s.name }) }} style={{ cursor: 'context-menu' }}>
                      <td><span className="td-code">{s.id}</span></td>
                      <td style={{ fontWeight: 600, color: '#0f172a' }}>
                        {s.name}
                        {warnSent.has(s.id) && <span style={{ marginLeft: 6, fontSize: '0.68rem', color: '#f59e0b', background: '#fef3c7', borderRadius: 4, padding: '1px 5px' }}>⚠ Đã cảnh báo</span>}
                      </td>
                      <td><span className="td-code">{s.cls}</span></td>
                      <td>
                        <div className="td-prog-wrap">
                          <div className="td-prog-bar"><div className="td-prog-fill" style={{ width: `${s.attendance}%`, background: s.attendance >= 80 ? '#10b981' : '#ef4444' }} /></div>
                          <span className="td-prog-pct">{s.attendance}%</span>
                        </div>
                      </td>
                      <td><span className={`td-score ${s.gpa >= 3.2 ? 'good' : s.gpa >= 2.5 ? 'ok' : 'bad'}`}>{s.gpa}</span></td>
                      <td><span className={`td-pill ${s.gpa < 2.0 ? 'danger' : s.gpa < 2.5 || s.attendance < 80 ? 'warning' : 'good'}`}>{s.gpa < 2.0 ? 'Nguy cơ' : s.gpa < 2.5 || s.attendance < 80 ? 'Chú ý' : 'Bình thường'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>Không tìm thấy sinh viên nào</div>
          )}
        </div>
      </div>
    )
  }

  const filteredClasses = FACULTY_CLASSES.filter(c =>
    (cohortFilter === 'all' || c.cohort === cohortFilter) &&
    (c.name.toLowerCase().includes(classSearch.toLowerCase()) || c.major.toLowerCase().includes(classSearch.toLowerCase()))
  )

  return (
    <div className="td-page" onClick={() => setCtxMenu(null)}>
      {toast && <div style={{ position: 'fixed', bottom: 28, right: 28, background: '#0f172a', color: '#fff', borderRadius: 10, padding: '10px 18px', fontSize: '0.83rem', zIndex: 9999, boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}>{toast}</div>}
      {ctxMenu && (
        <div style={{ position: 'fixed', top: ctxMenu.y, left: ctxMenu.x, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 1000, minWidth: 200, padding: 6 }}>
          <button style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.82rem', color: warnSent.has(ctxMenu.id) ? '#10b981' : '#ef4444', borderRadius: 8 }}
            onClick={() => sendWarn(ctxMenu.id, ctxMenu.name)}>
            {warnSent.has(ctxMenu.id) ? '✓ Đã gửi cảnh báo' : '⚠ Gửi cảnh báo học vụ'}
          </button>
        </div>
      )}

      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Sinh viên khoa — theo lớp</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="td-search" placeholder="🔍 Tìm sinh viên toàn khoa..." value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} style={{ minWidth: 220 }} />
            <input className="td-search" placeholder="Lọc lớp, ngành..." value={classSearch} onChange={e => setClassSearch(e.target.value)} style={{ maxWidth: 180 }} />
            <select className="td-select-sm" value={cohortFilter} onChange={e => setCohortFilter(e.target.value)}>
              <option value="all">Tất cả khóa</option>
              {cohorts.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredClasses.map((cls, i) => {
            const isOpen = expandedClass === cls.id
            const students = STUDENTS_BY_CLASS[cls.id] ?? []
            return (
              <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', cursor: 'pointer', background: isOpen ? '#f8faff' : '#fff' }}
                  onClick={() => setExpandedClass(isOpen ? null : cls.id)}
                >
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.78rem', color: '#6d28d9' }}>
                      {cls.cohort}
                    </div>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', margin: 0 }}>{cls.name}</p>
                      <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>{cls.major} · GVCN: {cls.adviser ?? 'Chưa có'}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span className="td-badge">{cls.studentCount} SV</span>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{isOpen ? '▲' : '▼'}</span>
                  </div>
                </div>
                {isOpen && (
                  <div style={{ borderTop: '1px solid #f1f5f9' }}>
                    {students.length > 0 ? (
                      <div className="td-table-wrap">
                        <table className="td-table">
                          <thead><tr><th>MSSV</th><th>Họ và tên</th><th>Điểm danh</th><th>GPA</th><th>Trạng thái</th></tr></thead>
                          <tbody>
                            {students.map(s => (
                              <tr key={s.id} onContextMenu={e => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, id: s.id, name: s.name }) }} style={{ cursor: 'context-menu' }}>
                                <td><span className="td-code">{s.id}</span></td>
                                <td style={{ fontWeight: 600, color: '#0f172a' }}>
                                  {s.name}
                                  {warnSent.has(s.id) && <span style={{ marginLeft: 6, fontSize: '0.68rem', color: '#f59e0b', background: '#fef3c7', borderRadius: 4, padding: '1px 5px' }}>⚠ Đã cảnh báo</span>}
                                </td>
                                <td>
                                  <div className="td-prog-wrap">
                                    <div className="td-prog-bar"><div className="td-prog-fill" style={{ width: `${s.attendance}%`, background: s.attendance >= 80 ? '#10b981' : '#ef4444' }} /></div>
                                    <span className="td-prog-pct">{s.attendance}%</span>
                                  </div>
                                </td>
                                <td><span className={`td-score ${s.gpa >= 3.2 ? 'good' : s.gpa >= 2.5 ? 'ok' : 'bad'}`}>{s.gpa}</span></td>
                                <td><span className={`td-pill ${s.gpa < 2.0 ? 'danger' : s.gpa < 2.5 || s.attendance < 80 ? 'warning' : 'good'}`}>{s.gpa < 2.0 ? 'Nguy cơ' : s.gpa < 2.5 || s.attendance < 80 ? 'Chú ý' : 'Bình thường'}</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8', fontSize: '0.83rem' }}>Chưa có dữ liệu sinh viên cho lớp này</div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function FacultyCoursesPage() {
  const [search, setSearch] = useState('')
  const [courses, setCourses] = useState(FACULTY_COURSES)
  const [editIdx, setEditIdx] = useState<number | null>(null)
  const [editForm, setEditForm] = useState<typeof FACULTY_COURSES[0] | null>(null)
  const [toast, setToast] = useState('')

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3500) }

  const filtered = courses.map((c, i) => ({ ...c, _idx: i })).filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.code.toLowerCase().includes(search.toLowerCase()) ||
    c.teacher.toLowerCase().includes(search.toLowerCase())
  )

  const handleEdit = (idx: number) => {
    setEditIdx(idx)
    setEditForm({ ...courses[idx] })
  }

  const handleSave = () => {
    if (editForm === null || editIdx === null) return
    setCourses(prev => prev.map((c, i) => i === editIdx ? editForm : c))
    showToast(`Đã cập nhật môn "${editForm.name}" — thông báo đã gửi đến Admin hệ thống`)
    setEditIdx(null)
    setEditForm(null)
  }

  return (
    <div className="td-page">
      {toast && (
        <div style={{ position: 'fixed', bottom: 28, right: 28, background: '#0f172a', color: '#fff', borderRadius: 10, padding: '10px 18px', fontSize: '0.83rem', zIndex: 9999, boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}>
          {toast}
        </div>
      )}

      {editForm !== null && editIdx !== null && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div style={{ background: '#fff', borderRadius: 16, width: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Chỉnh sửa thông tin môn học</h3>
              <button onClick={() => { setEditIdx(null); setEditForm(null) }} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#94a3b8' }}>×</button>
            </div>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: '0.77rem', fontWeight: 700, color: '#374151' }}>Mã môn</label>
                  <input className="td-search" value={editForm.code} disabled style={{ background: '#f8fafc', color: '#94a3b8' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: '0.77rem', fontWeight: 700, color: '#374151' }}>Số tín chỉ</label>
                  <input className="td-search" type="number" min="1" max="10" value={editForm.credits} onChange={e => setEditForm(f => f ? { ...f, credits: +e.target.value } : f)} />
                </div>
                <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: '0.77rem', fontWeight: 700, color: '#374151' }}>Tên môn học</label>
                  <input className="td-search" value={editForm.name} onChange={e => setEditForm(f => f ? { ...f, name: e.target.value } : f)} style={{ width: '100%' }} />
                </div>
                <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: '0.77rem', fontWeight: 700, color: '#374151' }}>Giảng viên phụ trách</label>
                  <input className="td-search" value={editForm.teacher} onChange={e => setEditForm(f => f ? { ...f, teacher: e.target.value } : f)} style={{ width: '100%' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: '0.77rem', fontWeight: 700, color: '#374151' }}>Số lớp</label>
                  <input className="td-search" type="number" min="0" value={editForm.sections} onChange={e => setEditForm(f => f ? { ...f, sections: +e.target.value } : f)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ fontSize: '0.77rem', fontWeight: 700, color: '#374151' }}>Trạng thái</label>
                  <select className="td-select-sm" value={editForm.status} onChange={e => setEditForm(f => f ? { ...f, status: e.target.value } : f)} style={{ width: '100%' }}>
                    <option value="ongoing">Đang học</option>
                    <option value="completed">Kết thúc</option>
                    <option value="planned">Lên kế hoạch</option>
                  </select>
                </div>
              </div>
              <div style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 8, padding: '8px 12px', fontSize: '0.77rem', color: '#92400e' }}>
                ⚠ Sau khi lưu, thông báo thay đổi sẽ được gửi tự động đến Admin hệ thống để xét duyệt.
              </div>
            </div>
            <div style={{ padding: '12px 24px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="td-btn-outline" onClick={() => { setEditIdx(null); setEditForm(null) }}>Hủy</button>
              <button className="td-btn-primary" onClick={handleSave}>Lưu & gửi thông báo</button>
            </div>
          </div>
        </div>
      )}

      <div className="td-card">
        <div className="td-card-header">
          <h3 className="td-card-title">Môn học của khoa</h3>
          <input className="td-search" placeholder="Tìm môn học, giảng viên..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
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
              {filtered.map((c) => (
                <tr key={c.code + c._idx}>
                  <td><span className="td-code">{c.code}</span></td>
                  <td style={{ fontWeight: 600, color: '#0f172a' }}>{c.name}</td>
                  <td>{c.credits}</td>
                  <td style={{ fontSize: '0.82rem', color: '#475569' }}>{c.teacher}</td>
                  <td>{c.sections}</td>
                  <td>
                    <span className={`td-pill ${c.status === 'ongoing' ? 'active' : 'done'}`}>
                      {c.status === 'ongoing' ? 'Đang học' : 'Kết thúc'}
                    </span>
                  </td>
                  <td><button className="td-action-btn" onClick={() => handleEdit(c._idx)}>Sửa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

type TeacherInfo = ReturnType<typeof buildTeacher>
function AccountPage({ TEACHER }: { TEACHER: TeacherInfo }) {
  const [toggles, setToggles] = useState({ grade: true, attendance: true, email: false })
  const toggle = (k: keyof typeof toggles) => setToggles(prev => ({ ...prev, [k]: !prev[k] }))

  return (
    <div className="td-page">
      <div className="td-two-col">
        <div className="td-card">
          <div className="td-card-header">
            <h3 className="td-card-title">Thông tin cá nhân</h3>
            <button className="td-action-btn">Cập nhật</button>
          </div>
          <div className="td-profile-avatar-wrap">
            <div className="td-profile-avatar">{TEACHER.avatar}</div>
            <div>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>{TEACHER.name}</p>
              <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: 0 }}>Mã GV: {TEACHER.id}</p>
            </div>
          </div>
          <div className="td-profile-fields">
            {[
              ['Họ và tên',       TEACHER.name],
              ['Ngày sinh',       TEACHER.dateOfBirth],
              ['Mã giảng viên',   TEACHER.id],
              ['Học hàm/Học vị',  TEACHER.title],
              ['Khoa',            TEACHER.faculty],
              ['Email',           TEACHER.email],
              ['Điện thoại',      '0901 234 567'],
              ['Học hàm / Học vị','Tiến sĩ'],
              ['Học kỳ hiện tại', TEACHER.semester],
              ['Số lớp đang dạy', `${TEACHER.courses} lớp`],
              ['Tổng sinh viên',  `${TEACHER.students} SV`],
            ].map(([label, value]) => (
              <div key={label} className="td-profile-row">
                <span className="td-profile-label">{label}</span>
                <span className="td-profile-value">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="td-card">
            <div className="td-card-header">
              <h3 className="td-card-title">Bảo mật tài khoản</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {['Đổi mật khẩu', 'Cập nhật thông tin cá nhân'].map(label => (
                <button key={label} className="td-btn-outline">{label}</button>
              ))}
            </div>
          </div>
          <div className="td-card">
            <div className="td-card-header">
              <h3 className="td-card-title">Thông báo hệ thống</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {([
                { key: 'grade' as const,      label: 'Nhắc nhập điểm cuối kỳ' },
                { key: 'attendance' as const, label: 'Cảnh báo điểm danh' },
                { key: 'email' as const,      label: 'Thông báo qua email' },
              ]).map(item => (
                <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.83rem', color: '#374151' }}>{item.label}</span>
                  <div className={`td-toggle ${toggles[item.key] ? 'on' : ''}`} onClick={() => toggle(item.key)} style={{ cursor: 'pointer' }}>
                    <div className="td-toggle-knob" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const NAV_REGULAR: { id: NavItem; label: string; icon: string; badge?: number }[] = [
  { id: 'overview',  label: 'Tổng quan',         icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { id: 'classes',   label: 'Lớp học phần',      icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
  { id: 'schedule',  label: 'Lịch giảng dạy',    icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { id: 'warnings',  label: 'Cảnh báo học vụ',   icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z', badge: 3 },
  { id: 'reports',   label: 'Thống kê',           icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { id: 'account',   label: 'Hồ sơ cá nhân',       icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
]

const NAV_DEAN_EXTRA: { id: NavItem; label: string; icon: string }[] = [
  { id: 'faculty-students', label: 'Sinh viên khoa', icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z' },
  { id: 'faculty-courses',  label: 'Môn học',         icon: 'M4 6h16M4 10h16M4 14h16M4 18h16' },
]

const PAGE_TITLE: Record<NavItem, string> = {
  'overview':          'Tổng quan',
  'classes':           'Lớp học phần',
  'schedule':          'Lịch giảng dạy',
  'warnings':          'Cảnh báo học vụ',
  'reports':           'Thống kê',
  'account':           'Hồ sơ cá nhân',
  'faculty-students':  'Sinh viên khoa',
  'faculty-courses':   'Môn học',
}

const TEACHER_NOTIFICATIONS = [
  { icon: '📋', color: '#ede9fe', message: 'Sinh viên Nguyễn Văn A (20210001) nộp đơn xin điểm lại môn IT3040', time: '10 phút trước', unread: true },
  { icon: '⚠️', color: '#fef3c7', message: 'Có 3 sinh viên lớp CNTT2022A có nguy cơ cảnh báo học vụ học kỳ này', time: '1 giờ trước', unread: true },
  { icon: '✅', color: '#dcfce7', message: 'Điểm học kỳ lớp CNTT2021A đã được phê duyệt bởi phòng đào tạo', time: '3 giờ trước', unread: false },
  { icon: '📅', color: '#e0f2fe', message: 'Nhắc nhở: Hạn nộp điểm học phần IT4080 là 15/09/2026', time: 'Hôm qua', unread: false },
  { icon: '📢', color: '#fce7f3', message: 'Thông báo từ phòng đào tạo: Lịch thi HK1 2024-2025 đã được cập nhật', time: '2 ngày trước', unread: false },
]

export default function TeacherDashboard({
  onLogout,
  backLabel,
  account,
  faculties = [],
}: {
  onLogout: () => void
  backLabel?: string
  account?: TeacherAccount
  faculties?: Faculty[]
}) {
  const TEACHER = buildTeacher(account)
  const [nav, setNav] = useState<NavItem>('overview')
  const [sideOpen, setSideOpen] = useState(false)
  const [targetClass, setTargetClass] = useState<string | undefined>(undefined)
  const [showNotif, setShowNotif] = useState(false)

  const onNavigate = (page: NavItem, classKey?: string) => {
    setTargetClass(classKey)
    setNav(page)
    setSideOpen(false)
  }

  const myRole = faculties.flatMap(f => f.roles ?? []).find(r => r.teacherId === TEACHER.id)
  const isDean = myRole?.position === 'dean' || myRole?.position === 'vice_dean'
  const roleLabel = myRole?.position === 'dean' ? 'Trưởng khoa' : myRole?.position === 'vice_dean' ? 'Phó khoa' : 'Giảng viên'

  const navItems = isDean
    ? [...NAV_REGULAR.slice(0, 5), ...NAV_DEAN_EXTRA, NAV_REGULAR[5]]
    : NAV_REGULAR

  return (
    <div className="td-wrapper">
      <aside className={`td-sidebar ${sideOpen ? 'open' : ''}`}>
        <div className="td-sidebar-logo">
          <div className="td-sidebar-logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c0 0 2 3 6 3s6-3 6-3v-5"/>
            </svg>
          </div>
          <span className="td-sidebar-logo-text">StudentHub</span>
        </div>

        <div className="td-sidebar-user">
          <div className="td-sidebar-avatar">{TEACHER.avatar}</div>
          <div className="td-sidebar-user-info">
            <p className="td-sidebar-user-name">{TEACHER.name}</p>
            <p className="td-sidebar-user-role">{roleLabel}</p>
          </div>
        </div>

        <nav className="td-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`td-nav-item ${nav === item.id ? 'active' : ''}`}
              onClick={() => { setNav(item.id); setSideOpen(false) }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              <span>{item.label}</span>
              {('badge' in item) && (item as { badge?: number }).badge ? <span className="td-nav-badge">{(item as { badge?: number }).badge}</span> : null}
            </button>
          ))}
        </nav>

        <button className="td-logout" onClick={onLogout}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>
          </svg>
          {backLabel ?? 'Đăng xuất'}
        </button>
      </aside>

      {sideOpen && <div className="td-overlay" onClick={() => setSideOpen(false)} />}

      <div className="td-main">
        <header className="td-topbar">
          <div className="td-topbar-left">
            <button className="td-hamburger" onClick={() => setSideOpen(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/>
              </svg>
            </button>
            <div>
              <h1 className="td-topbar-title">{PAGE_TITLE[nav]}</h1>
              <p className="td-topbar-sub">{TEACHER.faculty} · {TEACHER.semester}</p>
            </div>
          </div>
          <div className="td-topbar-right">
            <div className="td-topbar-role-badge">{roleLabel}</div>
            <div style={{ position: 'relative' }}>
              <button className="td-icon-btn" onClick={() => setShowNotif(v => !v)}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                <span className="td-notif-dot" />
              </button>
              {showNotif && (
                <div style={{ position: 'absolute', top: 44, right: 0, width: 320, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.14)', zIndex: 500, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                  <div style={{ padding: '14px 18px 10px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Thông báo</span>
                    <button style={{ fontSize: '0.72rem', color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }} onClick={() => setShowNotif(false)}>Đóng</button>
                  </div>
                  <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                    {TEACHER_NOTIFICATIONS.map((n, i) => (
                      <div key={i} style={{ padding: '12px 18px', borderBottom: '1px solid #f8fafc', display: 'flex', gap: 12, alignItems: 'flex-start', background: n.unread ? '#f8faff' : '#fff' }}>
                        <div style={{ width: 34, height: 34, borderRadius: 10, background: n.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', flexShrink: 0 }}>{n.icon}</div>
                        <div>
                          <p style={{ margin: 0, fontSize: '0.81rem', fontWeight: n.unread ? 700 : 500, color: '#0f172a', lineHeight: 1.4 }}>{n.message}</p>
                          <p style={{ margin: '3px 0 0', fontSize: '0.7rem', color: '#94a3b8' }}>{n.time}</p>
                        </div>
                        {n.unread && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366f1', marginLeft: 'auto', marginTop: 6, flexShrink: 0 }} />}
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
          {nav === 'overview'         && <OverviewPage onNavigate={onNavigate} />}
          {nav === 'classes'          && <ClassesPage initialTarget={targetClass} />}
          {nav === 'schedule'         && <SchedulePage />}
          {nav === 'warnings'         && <WarningsPage />}
          {nav === 'reports'          && <ReportsPage />}
          {nav === 'account'          && <AccountPage TEACHER={TEACHER} />}
          {nav === 'faculty-students' && <FacultyStudentsPage />}
          {nav === 'faculty-courses'  && <FacultyCoursesPage />}
        </main>
      </div>
    </div>
  )
}
