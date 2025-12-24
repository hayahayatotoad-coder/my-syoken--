
export enum CategoryType {
  SUBJECT = '教科',
  LIFE = '生活'
}

export type TermSystem = '3-semester' | '2-semester';

export interface TermConfig {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface Student {
  id: number;
  name: string;
}

export interface ObservationLog {
  id: string;
  studentId: number;
  category: CategoryType;
  subjectName?: string;
  unitName?: string;
  termId: string;
  content: string;
  timestamp: number;
}

export interface AppSettings {
  grade: string;
  subjects: string[];
  subjectPublishers: Record<string, string>;
  subjectUnits: Record<string, string[]>;
  termSystem: TermSystem;
  terms: TermConfig[];
  customInstruction: string;
}

export interface AppState {
  students: Student[];
  logs: ObservationLog[];
  settings: AppSettings | null;
}
