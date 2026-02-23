// types/index.ts
// Core data types for PathwayAI

export type CourseStatus = "completed" | "in_progress" | "planned" | "alert" | "recommended";
export type SemesterStatus = "completed" | "current" | "planned" | "alert";
export type AlertSeverity = "critical" | "warning" | "info";
export type GraduationPriority = "speed" | "balance" | "gpa";

export interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  status: CourseStatus;
  grade?: string;
  term?: string;
  prereqs?: string[];
  onlyOfferedIn?: ("Fall" | "Spring" | "Summer")[];
  instructor?: string;
  seatsAvailable?: number;
  description?: string;
}

export interface Semester {
  id: string;
  term: "Fall" | "Spring" | "Summer";
  year: number;
  status: SemesterStatus;
  courses: Course[];
  totalCredits: number;
  gpa?: number;
}

export interface DegreeRequirement {
  id: string;
  category: string;
  description: string;
  creditsRequired: number;
  creditsCompleted: number;
  courses: Course[];
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  courseCode?: string;
  deadline?: string;
  actionLabel: string;
  dismissed?: boolean;
}

export interface AlternativePath {
  id: string;
  label: string;
  tag: string;
  description: string;
  graduationDate: string;
  semestersRemaining: number;
  creditsPerSemester: number;
  tradeoffs: string[];
  upsides: string[];
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  major: string;
  concentration?: string;
  institution: string;
  standing: "Freshman" | "Sophomore" | "Junior" | "Senior";
  creditsCompleted: number;
  creditsRequired: number;
  gpa: number;
  advisorName?: string;
  expectedGraduation: string;
}

export interface RoadmapPlan {
  generatedAt: string;
  student: Student;
  semesters: Semester[];
  requirements: DegreeRequirement[];
  alerts: Alert[];
  alternativePaths: AlternativePath[];
  graduationDate: string;
  semestersRemaining: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
