
import type { Student, Section, AttendanceRecord, User } from './types';

export const CURRENT_WEEK = 5;

export const USERS: User[] = [
  { id: 'user01', name: 'Dr. Anya Sharma', role: 'instructor', password: 'password123' },
  { id: 'user02', name: 'Dr. Ben Carter', role: 'instructor', password: 'password123' },
  { id: 'user03', name: 'Headmaster Wali', role: 'headmaster', password: 'password123' },
];

export const STUDENTS: Student[] = [
  { id: 's01', name: 'Rohan Verma', parentId: 'p01', parentWaNumber: '+919876543210' },
  { id: 's02', name: 'Priya Patel', parentId: 'p02', parentWaNumber: '+919876543211' },
  { id: 's03', name: 'Amit Singh', parentId: 'p03', parentWaNumber: '+919876543212' },
  { id: 's04', name: 'Sneha Reddy', parentId: 'p04', parentWaNumber: '+919876543213' },
  { id: 's05', name: 'Vikram Kumar', parentId: 'p05', parentWaNumber: '+919876543214' },
  { id: 's06', name: 'Anjali Desai', parentId: 'p06', parentWaNumber: '+919876543215' },
  { id: 's07', name: 'Manish Gupta', parentId: 'p07', parentWaNumber: '+919876543216' },
  { id: 's08', name: 'Kavita Joshi', parentId: 'p08', parentWaNumber: '+919876543217' },
];

export const SECTIONS: Section[] = [
  { id: 'sec01', name: 'CS101 - Intro to Programming', instructor: 'Dr. Anya Sharma', studentIds: ['s01', 's02', 's03', 's04'] },
  { id: 'sec02', name: 'MA203 - Advanced Calculus', instructor: 'Dr. Anya Sharma', studentIds: ['s05', 's06', 's07', 's08'] },
  { id: 'sec03', name: 'PY105 - Modern Physics', instructor: 'Dr. Ben Carter', studentIds: ['s01', 's05', 's08'] },
];

export const INITIAL_ATTENDANCE: AttendanceRecord = {
  's01': { 1: 'present', 2: 'present', 3: 'present', 4: 'present' },
  's02': { 1: 'present', 2: 'absent', 3: 'present', 4: 'present' },
  's03': { 1: 'absent', 2: 'present', 3: 'absent', 4: 'present' },
  's04': { 1: 'present', 2: 'present', 3: 'present', 4: 'present' },
  's05': { 1: 'present', 2: 'present', 3: 'present', 4: 'absent' },
  's06': { 1: 'absent', 2: 'absent', 3: 'absent', 4: 'present' },
  's07': { 1: 'present', 2: 'present', 3: 'present', 4: 'present' },
  's08': { 1: 'absent', 2: 'present', 3: 'present', 4: 'present' },
};
