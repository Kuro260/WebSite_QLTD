// Shared data store — lifted to App.tsx, passed via props

export type AdminAccount = {
  id: string;
  name: string;
  username: string;
  password: string;
  createdAt: string;
  role: "master" | "staff";
};

export const INITIAL_ADMINS: AdminAccount[] = [
  {
    id: "admin001",
    name: "Quản trị viên hệ thống",
    username: "admin",
    password: "admin123",
    createdAt: "01/01/2024",
    role: "master",
  },
];

export type StudentAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
  dateOfBirth?: string;
  major: string;
  faculty: string;
  year: number;
  gpa: number;
  credits: number;
  attendance: number;
  class?: string;
  failedCourses?: number;
  debtCredits?: number;
  dGrades?: number;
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
  courseCode: string;
  courseName: string;
  class: string;
  teacher: string;
  day: string;
  startTime: string;
  endTime: string;
  room: string;
  type: "LT" | "TH" | "BT";
  semester: string;
};

export type ExamEntry = {
  id: string;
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

export const INITIAL_STUDENTS: StudentAccount[] = [
  {
    id: "22520012",
    name: "Nguyễn Văn An",
    email: "22520012@student.edu.vn",
    password: "sv123",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    year: 3,
    gpa: 3.42,
    credits: 87,
    attendance: 95,
    status: "active",
    createdAt: "01/09/2022",
  },
  {
    id: "22520034",
    name: "Trần Thị Bình",
    email: "22520034@student.edu.vn",
    password: "sv123",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    year: 3,
    gpa: 2.85,
    credits: 72,
    attendance: 78,
    status: "warning",
    createdAt: "01/09/2022",
  },
  {
    id: "22520056",
    name: "Lê Hoàng Cường",
    email: "22520056@student.edu.vn",
    password: "sv123",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    year: 3,
    gpa: 3.78,
    credits: 92,
    attendance: 100,
    status: "active",
    createdAt: "01/09/2022",
  },
  {
    id: "22520078",
    name: "Phạm Thị Dung",
    email: "22520078@student.edu.vn",
    password: "sv123",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    year: 3,
    gpa: 2.1,
    credits: 60,
    attendance: 65,
    status: "warning",
    createdAt: "01/09/2022",
  },
  {
    id: "21520100",
    name: "Hoàng Văn Em",
    email: "21520100@student.edu.vn",
    password: "sv123",
    major: "Hệ thống Thông tin",
    faculty: "Khoa CNTT",
    year: 4,
    gpa: 3.2,
    credits: 105,
    attendance: 88,
    status: "active",
    createdAt: "01/09/2021",
  },
  {
    id: "22521001",
    name: "Vũ Thị Fương",
    email: "22521001@student.edu.vn",
    password: "sv123",
    major: "Toán Ứng dụng",
    faculty: "Khoa Toán-Tin",
    year: 3,
    gpa: 3.55,
    credits: 90,
    attendance: 92,
    status: "active",
    createdAt: "01/09/2022",
  },
  {
    id: "22520125",
    name: "Đặng Văn Giang",
    email: "22520125@student.edu.vn",
    password: "sv123",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    year: 3,
    gpa: 1.9,
    credits: 55,
    attendance: 58,
    status: "warning",
    createdAt: "01/09/2022",
  },
  {
    id: "23520001",
    name: "Bùi Thị Hoa",
    email: "23520001@student.edu.vn",
    password: "sv123",
    major: "Khoa học Máy tính",
    faculty: "Khoa CNTT",
    year: 2,
    gpa: 3.1,
    credits: 45,
    attendance: 85,
    status: "active",
    createdAt: "01/09/2023",
  },
];

export const INITIAL_TEACHERS: TeacherAccount[] = [
  {
    id: "GV001",
    name: "PGS. Nguyễn Hữu Quỳnh",
    email: "nguyenhuquynh@university.edu.vn",
    password: "gv123",
    faculty: "Khoa CNTT",
    title: "Phó giáo sư",
    activeCourses: 3,
    status: "active",
    createdAt: "01/01/2015",
    dateOfBirth: "12/03/1972",
  },
  {
    id: "GV002",
    name: "TS. Lê Minh Phương",
    email: "leminhhphuong@university.edu.vn",
    password: "gv123",
    faculty: "Khoa CNTT",
    title: "Tiến sĩ",
    activeCourses: 4,
    status: "active",
    createdAt: "01/01/2018",
    dateOfBirth: "25/07/1985",
  },
  {
    id: "GV003",
    name: "ThS. Trần Thị Lan",
    email: "tranthilan@university.edu.vn",
    password: "gv123",
    faculty: "Khoa CNTT",
    title: "Thạc sĩ",
    activeCourses: 3,
    status: "active",
    createdAt: "15/08/2019",
    dateOfBirth: "08/11/1990",
  },
  {
    id: "GV004",
    name: "ThS. Phạm Đức Thành",
    email: "phamducthanh@university.edu.vn",
    password: "gv123",
    faculty: "Khoa CNTT",
    title: "Thạc sĩ",
    activeCourses: 2,
    status: "active",
    createdAt: "01/01/2020",
    dateOfBirth: "14/02/1993",
  },
  {
    id: "GV005",
    name: "TS. Hoàng Văn Minh",
    email: "hoangvanminh@university.edu.vn",
    password: "gv123",
    faculty: "Khoa Toán-Tin",
    title: "Tiến sĩ",
    activeCourses: 3,
    status: "active",
    createdAt: "01/09/2017",
    dateOfBirth: "30/06/1982",
  },
  {
    id: "GV006",
    name: "ThS. Nguyễn Thị Hoa",
    email: "nguyenthihoa@university.edu.vn",
    password: "gv123",
    faculty: "Khoa Ngoại ngữ",
    title: "Thạc sĩ",
    activeCourses: 5,
    status: "active",
    createdAt: "01/09/2021",
    dateOfBirth: "19/09/1995",
  },
];

export const INITIAL_COURSES: Course[] = [
  {
    code: "IT3040",
    name: "Trí tuệ nhân tạo",
    credits: 3,
    faculty: "Khoa CNTT",
    teacher: "TS. Lê Minh Phương",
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
    teacher: "ThS. Trần Thị Lan",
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
    teacher: "PGS. Nguyễn Hữu Quỳnh",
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
    teacher: "ThS. Phạm Đức Thành",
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
    teacher: "TS. Hoàng Văn Minh",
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
    teacher: "TS. Lê Minh Phương",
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
    teacher: "ThS. Nguyễn Thị Hoa",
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
    teacher: "TS. Lê Minh Phương",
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
  total: number;
  semester: string;
  credits: number;
};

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
    adviser: "TS. Lê Minh Phương",
  },
  {
    id: "CL002",
    name: "CNTT2022B",
    cohort: "K22",
    facultyId: "F001",
    majorId: "M001",
    studentCount: 43,
    adviser: "ThS. Trần Thị Lan",
  },
  {
    id: "CL003",
    name: "KHMT2022A",
    cohort: "K22",
    facultyId: "F001",
    majorId: "M002",
    studentCount: 38,
    adviser: "PGS. Nguyễn Hữu Quỳnh",
  },
  {
    id: "CL004",
    name: "CNTT2021A",
    cohort: "K21",
    facultyId: "F001",
    majorId: "M001",
    studentCount: 48,
    adviser: "TS. Lê Minh Phương",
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
    teacherNames: ["TS. Lê Minh Phương"],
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
    teacherNames: ["ThS. Trần Thị Lan"],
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
    teacherNames: ["PGS. Nguyễn Hữu Quỳnh", "ThS. Trần Thị Lan"],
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
    teacherNames: ["TS. Lê Minh Phương"],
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
    teacherNames: ["TS. Lê Minh Phương"],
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
    studentId: "22520012",
    studentName: "Nguyễn Văn An",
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
    studentId: "22520012",
    studentName: "Nguyễn Văn An",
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
    studentId: "22520012",
    studentName: "Nguyễn Văn An",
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
    studentId: "22520034",
    studentName: "Trần Thị Bình",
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
    studentId: "22520034",
    studentName: "Trần Thị Bình",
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
    studentId: "22520078",
    studentName: "Phạm Thị Dung",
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
    studentId: "22520078",
    studentName: "Phạm Thị Dung",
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
    studentId: "22520056",
    studentName: "Lê Hoàng Cường",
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
    studentId: "22520056",
    studentName: "Lê Hoàng Cường",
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
    studentId: "22520125",
    studentName: "Đặng Văn Giang",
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
    teacher: "TS. Lê Minh Phương",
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
    teacher: "TS. Lê Minh Phương",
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
    teacher: "ThS. Trần Thị Lan",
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
    teacher: "PGS. Nguyễn Hữu Quỳnh",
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
    teacher: "ThS. Phạm Đức Thành",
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
    teacher: "TS. Hoàng Văn Minh",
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
    teacher: "ThS. Nguyễn Thị Hoa",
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
    teacher: "PGS. Nguyễn Hữu Quỳnh",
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
    teacher: "ThS. Phạm Đức Thành",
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
    teacher: "TS. Lê Minh Phương",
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
    teacher: "TS. Hoàng Văn Minh",
    day: "CN",
    startTime: "7:00",
    endTime: "9:30",
    room: "B2-401",
    type: "BT",
    semester: "HK1 2024-2025",
  },
];
