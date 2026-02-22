
export interface Student {
  id: string;
  name: string;
  parentId: string;
  parentWaNumber: string;
}

export interface Section {
  id:string;
  name: string;
  instructor: string;
  studentIds: string[];
}

export interface AttendanceRecord {
  [studentId: string]: {
    [week: number]: 'present' | 'absent';
  };
}

export interface Notification {
  id: number;
  studentId: string;
  studentName: string;
  sectionName: string;
  absenceCount: number;
  type: 'warning' | 'critical';
  details?: string;
}

export interface User {
  id: string;
  name: string;
  role: 'instructor' | 'headmaster';
  password?: string;
}

// FIX: Add ProgressEntry and ProgressRecord types for academic progress tracking.
export interface ProgressEntry {
  grade: number;
  notes?: string;
}

export interface ProgressRecord {
  [studentId: string]: {
    [sectionId: string]: {
      [week: number]: ProgressEntry;
    };
  };
}
