// Shared data store — lifted to App.tsx, passed via props

export type AdminAccount = {
  id: string;
  name: string;
  username: string;
  password: string;
  createdAt: string;
  role: "master" | "staff";
};

export const INITIAL_ADMINS: AdminAccount[] = [];

export type StudentAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
  dateOfBirth?: string;
  gender?: "Nam" | "Nữ" | "Khác";
  major: string;
  faculty: string;
  year: number;
  gpa: number;
  hasGradedCourses?: boolean;
  credits: number;
  attendance: number;
  class?: string;
  failedCourses?: number;
  debtCredits?: number;
  dGrades?: number;
  /** Mức cảnh báo học vụ hiện tại, lấy từ CANHBAOHOCTV (0 = chưa cảnh báo). */
  warningLevel?: number;
  status:
    | "active"
    | "warning"
    | "suspended"
    | "reserved"
    | "graduated"
    | "dropout";
  createdAt: string;
};

export type TeacherAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
  faculty: string;
  title: string;
  activeCourses: number;
  status: "active" | "suspended";
  createdAt: string;
  dateOfBirth?: string;
  phone?: string;
};

export type Course = {
  code: string;
  name: string;
  credits: number;
  faculty: string;
  teacher: string;
  teacherId: string;
  students: number;
  semester: string;
  status: "ongoing" | "completed" | "planned";
};

export type ScheduleEntry = {
  id: string;
  maLhp?: number;
  maLop?: string;
<<<<<<< HEAD
=======
  faculty?: string;
  facultyCode?: string;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  courseCode: string;
  courseName: string;
  class: string;
  teacher: string;
  day: string;
  date?: string;
  shift?: string;
  startTime: string;
  endTime: string;
  room: string;
  type: "LT" | "TH" | "BT";
  semester: string;
};

export type Classroom = {
  code: string;
  name: string;
  building: string;
  capacity: number;
  type: "Lý thuyết" | "Thực hành" | "Phòng máy" | "Phòng thí nghiệm";
  status: "Hoạt động" | "Bảo trì" | "Ngừng sử dụng";
};

export type ExamEntry = {
  id: string;
  maLhp?: number;
<<<<<<< HEAD
=======
  semesterCode?: string;
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
  courseCode: string;
  courseName: string;
  class: string;
  date: string;
  day: string;
  startTime: string;
  endTime: string;
  room: string;
  format: "trac_nghiem" | "tu_luan" | "thuc_hanh";
  semester: string;
  note: string;
};

export const INITIAL_EXAMS: ExamEntry[] = [];

export const INITIAL_STUDENTS: StudentAccount[] = [];

export const INITIAL_TEACHERS: TeacherAccount[] = [];

export const INITIAL_COURSES: Course[] = [
  {
    code: "IT3040",
    name: "Trí tuệ nhân tạo",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "Giảng viên mẫu",
    teacherId: "GV002",
    students: 73,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "IT3055",
    name: "Mạng máy tính",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "Giảng viên mẫu",
    teacherId: "GV003",
    students: 65,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "IT3062",
    name: "Cơ sở dữ liệu nâng cao",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "Giảng viên mẫu",
    teacherId: "GV001",
    students: 80,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "IT3071",
    name: "Phát triển ứng dụng Web",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "Giảng viên mẫu",
    teacherId: "GV004",
    students: 58,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "MA2021",
    name: "Xác suất thống kê",
    credits: 3,
    faculty: "Khoa Toán-Tin",
    teacher: "Giảng viên mẫu",
    teacherId: "GV005",
    students: 120,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "IT4080",
    name: "Học máy",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "Giảng viên mẫu",
    teacherId: "GV002",
    students: 40,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "EN2010",
    name: "Tiếng Anh chuyên ngành",
    credits: 2,
    faculty: "Khoa Ngoại ngữ",
    teacher: "Giảng viên mẫu",
    teacherId: "GV006",
    students: 95,
    semester: "HK1 2024-2025",
    status: "ongoing",
  },
  {
    code: "IT4092",
    name: "Xử lý ngôn ngữ tự nhiên",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "Giảng viên mẫu",
    teacherId: "GV002",
    students: 29,
    semester: "HK2 2023-2024",
    status: "completed",
  },
];

export type FacultyRole = {
  teacherId: string;
  teacherName: string;
  position: "dean" | "vice_dean";
};

export type Faculty = {
  id: string;
  name: string;
  code: string;
  description?: string;
  createdAt: string;
  roles?: FacultyRole[];
};

export type Major = {
  id: string;
  name: string;
  code: string;
  facultyId: string;
  credits: number;
  duration: number;
  note?: string;
};

export type ClassGroup = {
  id: string;
  name: string;
  cohort: string;
  facultyId: string;
  majorId: string;
  studentCount: number;
  adviser?: string;
};

export type CourseSection = {
  id: string;
  courseCode: string;
  courseName: string;
  teacherIds: string[];
  teacherNames: string[];
  maxStudents: number;
  enrolled: number;
  semester: string;
  room?: string;
  note?: string;
  status: "open" | "closed" | "completed";
  createdAt: string;
};

export type StudentGrade = {
  id: string;
  studentId: string;
  studentName: string;
  courseCode: string;
  courseName: string;
  sectionId: string;
  midterm: number;
  final: number;
  total: number | null;
  semester: string;
  credits: number;
};

export function calculateStudentGpa(grades: StudentGrade[]) {
  const gradedCourses = grades.filter(
    (grade) =>
      grade.total != null &&
      Number.isFinite(Number(grade.total)) &&
      Number(grade.credits) > 0,
  );
  const credits = gradedCourses.reduce(
    (total, grade) => total + Number(grade.credits),
    0,
  );
  const weightedPoints = gradedCourses.reduce((total, grade) => {
    const score = Number(grade.total);
    const gradePoint =
      score >= 8.5
        ? 4
        : score >= 8
          ? 3.5
          : score >= 7
            ? 3
            : score >= 6.5
              ? 2.5
              : score >= 5.5
                ? 2
                : score >= 5
                  ? 1.5
                  : score >= 4
                    ? 1
                    : 0;
    return total + gradePoint * Number(grade.credits);
  }, 0);

  return {
    gpa: credits ? weightedPoints / credits : null,
    credits,
    courseCount: gradedCourses.length,
  };
}

export const INITIAL_FACULTIES: Faculty[] = [
  {
    id: "F001",
    name: "Khoa Công nghệ Thông tin",
    code: "CNTT",
    description: "Đào tạo kỹ sư CNTT và các chuyên ngành liên quan",
    createdAt: "01/01/2005",
  },
  {
    id: "F002",
    name: "Khoa Toán – Tin học",
    code: "MTH",
    description: "Đào tạo cử nhân Toán ứng dụng và Tin học",
    createdAt: "01/01/2005",
  },
  {
    id: "F003",
    name: "Khoa Ngoại ngữ",
    code: "ENG",
    description: "Đào tạo cử nhân Ngôn ngữ Anh và Nhật",
    createdAt: "01/01/2006",
  },
  {
    id: "F004",
    name: "Khoa Kỹ thuật Điện – Điện tử",
    code: "EEE",
    description: "Đào tạo kỹ sư Điện và Điện tử",
    createdAt: "01/01/2007",
  },
];

export const INITIAL_MAJORS: Major[] = [
  {
    id: "M001",
    name: "Công nghệ Thông tin",
    code: "CNTT",
    facultyId: "F001",
    credits: 150,
    duration: 4,
  },
  {
    id: "M002",
    name: "Khoa học Máy tính",
    code: "KHMT",
    facultyId: "F001",
    credits: 150,
    duration: 4,
  },
  {
    id: "M003",
    name: "Hệ thống Thông tin",
    code: "HTTT",
    facultyId: "F001",
    credits: 148,
    duration: 4,
  },
  {
    id: "M004",
    name: "Kỹ thuật Phần mềm",
    code: "KTPM",
    facultyId: "F001",
    credits: 152,
    duration: 4,
  },
  {
    id: "M005",
    name: "Toán Ứng dụng",
    code: "TUD",
    facultyId: "F002",
    credits: 140,
    duration: 4,
  },
  {
    id: "M006",
    name: "Tin học",
    code: "TH",
    facultyId: "F002",
    credits: 138,
    duration: 4,
  },
  {
    id: "M007",
    name: "Ngôn ngữ Anh",
    code: "NNA",
    facultyId: "F003",
    credits: 135,
    duration: 4,
  },
  {
    id: "M008",
    name: "Kỹ thuật Điện",
    code: "KTD",
    facultyId: "F004",
    credits: 155,
    duration: 4,
  },
];

export const INITIAL_CLASS_GROUPS: ClassGroup[] = [
  {
    id: "CL001",
    name: "CNTT2022A",
    cohort: "K22",
    facultyId: "F001",
    majorId: "M001",
    studentCount: 45,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "CL002",
    name: "CNTT2022B",
    cohort: "K22",
    facultyId: "F001",
    majorId: "M001",
    studentCount: 43,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "CL003",
    name: "KHMT2022A",
    cohort: "K22",
    facultyId: "F001",
    majorId: "M002",
    studentCount: 38,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "CL004",
    name: "CNTT2021A",
    cohort: "K21",
    facultyId: "F001",
    majorId: "M001",
    studentCount: 48,
    adviser: "Giảng viên mẫu",
  },
  {
    id: "CL005",
    name: "MTH2022A",
    cohort: "K22",
    facultyId: "F002",
    majorId: "M005",
    studentCount: 35,
  },
  {
    id: "CL006",
    name: "ENG2023A",
    cohort: "K23",
    facultyId: "F003",
    majorId: "M007",
    studentCount: 40,
  },
];

export const INITIAL_COURSE_SECTIONS: CourseSection[] = [
  {
    id: "CS001",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    teacherIds: ["GV002"],
    teacherNames: ["Giảng viên mẫu"],
    maxStudents: 80,
    enrolled: 73,
    semester: "HK1 2024-2025",
    room: "B1-301",
    status: "open",
    createdAt: "01/09/2024",
  },
  {
    id: "CS002",
    courseCode: "IT3055",
    courseName: "Mạng máy tính",
    teacherIds: ["GV003"],
    teacherNames: ["Giảng viên mẫu"],
    maxStudents: 75,
    enrolled: 65,
    semester: "HK1 2024-2025",
    room: "A2-205",
    status: "open",
    createdAt: "01/09/2024",
  },
  {
    id: "CS003",
    courseCode: "IT3062",
    courseName: "Cơ sở dữ liệu nâng cao",
    teacherIds: ["GV001", "GV003"],
    teacherNames: ["Giảng viên mẫu"],
    maxStudents: 90,
    enrolled: 80,
    semester: "HK1 2024-2025",
    room: "C3-102",
    status: "open",
    createdAt: "01/09/2024",
  },
  {
    id: "CS004",
    courseCode: "IT4080",
    courseName: "Học máy",
    teacherIds: ["GV002"],
    teacherNames: ["Giảng viên mẫu"],
    maxStudents: 50,
    enrolled: 40,
    semester: "HK1 2024-2025",
    room: "Lab AI",
    status: "open",
    createdAt: "01/09/2024",
  },
  {
    id: "CS005",
    courseCode: "IT4092",
    courseName: "Xử lý ngôn ngữ tự nhiên",
    teacherIds: ["GV002"],
    teacherNames: ["Giảng viên mẫu"],
    maxStudents: 40,
    enrolled: 29,
    semester: "HK2 2023-2024",
    room: "Lab AI",
    status: "completed",
    createdAt: "15/01/2024",
  },
];

export const INITIAL_GRADES: StudentGrade[] = [
  {
    id: "G001",
    studentId: "SV-MAU-001",
    studentName: "Sinh viên mẫu 01",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    sectionId: "CS001",
    midterm: 7.5,
    final: 8.0,
    total: 7.8,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G002",
    studentId: "SV-MAU-001",
    studentName: "Sinh viên mẫu 01",
    courseCode: "IT3055",
    courseName: "Mạng máy tính",
    sectionId: "CS002",
    midterm: 8.0,
    final: 8.5,
    total: 8.3,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G003",
    studentId: "SV-MAU-001",
    studentName: "Sinh viên mẫu 01",
    courseCode: "IT3062",
    courseName: "Cơ sở dữ liệu nâng cao",
    sectionId: "CS003",
    midterm: 7.0,
    final: 7.5,
    total: 7.3,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G004",
    studentId: "SV-MAU-002",
    studentName: "Sinh viên mẫu 02",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    sectionId: "CS001",
    midterm: 5.5,
    final: 6.0,
    total: 5.8,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G005",
    studentId: "SV-MAU-002",
    studentName: "Sinh viên mẫu 02",
    courseCode: "IT3062",
    courseName: "Cơ sở dữ liệu nâng cao",
    sectionId: "CS003",
    midterm: 4.5,
    final: 5.0,
    total: 4.8,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G006",
    studentId: "SV-MAU-004",
    studentName: "Sinh viên mẫu 04",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    sectionId: "CS001",
    midterm: 3.5,
    final: 4.0,
    total: 3.8,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G007",
    studentId: "SV-MAU-004",
    studentName: "Sinh viên mẫu 04",
    courseCode: "IT3055",
    courseName: "Mạng máy tính",
    sectionId: "CS002",
    midterm: 4.0,
    final: 4.5,
    total: 4.3,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G008",
    studentId: "SV-MAU-003",
    studentName: "Sinh viên mẫu 03",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    sectionId: "CS001",
    midterm: 9.0,
    final: 9.5,
    total: 9.3,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G009",
    studentId: "SV-MAU-003",
    studentName: "Sinh viên mẫu 03",
    courseCode: "IT3062",
    courseName: "Cơ sở dữ liệu nâng cao",
    sectionId: "CS003",
    midterm: 8.5,
    final: 9.0,
    total: 8.8,
    semester: "HK1 2024-2025",
    credits: 3,
  },
  {
    id: "G010",
    studentId: "SV-MAU-007",
    studentName: "Sinh viên mẫu 07",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    sectionId: "CS001",
    midterm: 2.5,
    final: 3.0,
    total: 2.8,
    semester: "HK1 2024-2025",
    credits: 3,
  },
];

export const INITIAL_SCHEDULE: ScheduleEntry[] = [
  {
    id: "s1",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 2",
    startTime: "7:00",
    endTime: "9:30",
    room: "B1-301",
    type: "LT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s2",
    courseCode: "IT3040",
    courseName: "Trí tuệ nhân tạo",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 5",
    startTime: "13:00",
    endTime: "15:30",
    room: "Lab AI",
    type: "TH",
    semester: "HK1 2024-2025",
  },
  {
    id: "s3",
    courseCode: "IT3055",
    courseName: "Mạng máy tính",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 2",
    startTime: "13:00",
    endTime: "15:30",
    room: "A2-205",
    type: "BT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s4",
    courseCode: "IT3062",
    courseName: "Cơ sở dữ liệu nâng cao",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 3",
    startTime: "9:45",
    endTime: "12:15",
    room: "C3-102",
    type: "LT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s5",
    courseCode: "IT3071",
    courseName: "Phát triển ứng dụng Web",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 4",
    startTime: "7:00",
    endTime: "9:30",
    room: "Lab CNTT",
    type: "TH",
    semester: "HK1 2024-2025",
  },
  {
    id: "s6",
    courseCode: "MA2021",
    courseName: "Xác suất thống kê",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 4",
    startTime: "13:00",
    endTime: "15:30",
    room: "B2-401",
    type: "LT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s7",
    courseCode: "EN2010",
    courseName: "Tiếng Anh chuyên ngành",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 5",
    startTime: "9:45",
    endTime: "12:15",
    room: "A1-108",
    type: "LT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s8",
    courseCode: "IT3062",
    courseName: "Cơ sở dữ liệu nâng cao",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 6",
    startTime: "7:00",
    endTime: "9:30",
    room: "Lab DB",
    type: "TH",
    semester: "HK1 2024-2025",
  },
  {
    id: "s9",
    courseCode: "IT3071",
    courseName: "Phát triển ứng dụng Web",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 7",
    startTime: "7:00",
    endTime: "9:30",
    room: "B1-302",
    type: "BT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s10",
    courseCode: "IT4080",
    courseName: "Học máy",
    class: "CNTT2021A",
    teacher: "Giảng viên mẫu",
    day: "Thứ 7",
    startTime: "9:45",
    endTime: "12:15",
    room: "Lab AI",
    type: "LT",
    semester: "HK1 2024-2025",
  },
  {
    id: "s11",
    courseCode: "MA2021",
    courseName: "Xác suất thống kê",
    class: "CNTT2022A",
    teacher: "Giảng viên mẫu",
    day: "CN",
    startTime: "7:00",
    endTime: "9:30",
    room: "B2-401",
    type: "BT",
    semester: "HK1 2024-2025",
  },
];
