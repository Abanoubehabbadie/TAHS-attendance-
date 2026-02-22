import React, { useMemo } from 'react';
// Fix: Import ProgressEntry to provide explicit types in loops.
import type { Section, Student, ProgressRecord, User, ProgressEntry } from '../types';
import { AcademicCapIcon, UsersIcon, ExclamationIcon } from './icons';

interface HeadmasterProgressDashboardProps {
  sections: Section[];
  studentsMap: Map<string, Student>;
  progress: ProgressRecord;
  users: User[];
}

const UNDERPERFORMING_THRESHOLD = 65;

const HeadmasterProgressDashboard: React.FC<HeadmasterProgressDashboardProps> = ({ sections, studentsMap, progress, users }) => {

  const analytics = useMemo(() => {
    const sectionGrades: Record<string, number[]> = {};
    const instructorGrades: Record<string, number[]> = {};
    const studentGrades: Record<string, { total: number; count: number }> = {};

    // Fix: Use Object.entries to correctly get studentId, which is a string.
    // Object.values() was previously used, incorrectly providing a numeric index instead of the student ID.
    Object.entries(progress).forEach(([studentId, studentSections]) => {
        Object.values(studentSections).forEach((sectionWeeks) => {
            // Fix on line 26 & 29: Explicitly type `entry` as ProgressEntry to resolve 'property grade does not exist on type unknown'.
            Object.values(sectionWeeks).forEach((entry: ProgressEntry) => {
                if(studentGrades[studentId]) {
                    studentGrades[studentId].total += entry.grade;
                    studentGrades[studentId].count++;
                } else {
                    studentGrades[studentId] = { total: entry.grade, count: 1 };
                }
            });
        });
    });

    sections.forEach(section => {
      section.studentIds.forEach(studentId => {
        const studentProgress = progress[studentId]?.[section.id];
        if (studentProgress) {
          // Fix on line 39: Explicitly type `p` as ProgressEntry to resolve 'property grade does not exist on type unknown'.
          const grades = Object.values(studentProgress).map((p: ProgressEntry) => p.grade);
          if (!sectionGrades[section.id]) sectionGrades[section.id] = [];
          sectionGrades[section.id].push(...grades);

          const instructor = users.find(u => u.name === section.instructor);
          if(instructor) {
             if (!instructorGrades[instructor.id]) instructorGrades[instructor.id] = [];
             instructorGrades[instructor.id].push(...grades);
          }
        }
      });
    });
    
    const calculateAverage = (arr: number[]) => arr.length > 0 ? (arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

    const sectionAverages = Object.entries(sectionGrades).map(([sectionId, grades]) => ({
      id: sectionId,
      name: sections.find(s => s.id === sectionId)?.name || 'Unknown Section',
      average: calculateAverage(grades),
    })).sort((a,b) => a.average - b.average);

    const instructorAverages = Object.entries(instructorGrades).map(([instructorId, grades]) => ({
        id: instructorId,
        name: users.find(u => u.id === instructorId)?.name || 'Unknown Instructor',
        average: calculateAverage(grades),
    })).sort((a,b) => a.average - b.average);

    const underperformingStudents = Object.entries(studentGrades).map(([studentId, data]) => {
        const average = data.count > 0 ? data.total / data.count : 0;
        return {
            id: studentId,
            name: studentsMap.get(studentId)?.name || 'Unknown Student',
            average,
        }
    }).filter(s => s.average < UNDERPERFORMING_THRESHOLD && s.average > 0)
      .sort((a,b) => a.average - b.average);

    return { sectionAverages, instructorAverages, underperformingStudents };
  }, [sections, studentsMap, progress, users]);

  const StatCard: React.FC<{ title: string; data: {name: string, average: number}[] }> = ({ title, data }) => (
    <div className="bg-slate-50 p-4 rounded-lg border">
        <h3 className="font-bold text-slate-700 mb-2">{title}</h3>
        <ul className="space-y-2 text-sm">
            {data.slice(0, 5).map(item => (
                <li key={item.name} className="flex justify-between">
                    <span className="text-slate-600 truncate pr-2">{item.name}</span>
                    <span className={`font-bold ${item.average < 70 ? 'text-yellow-600' : 'text-slate-800'}`}>{item.average.toFixed(1)}%</span>
                </li>
            ))}
        </ul>
    </div>
  );

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
       <div className="flex items-center mb-4 border-b pb-3">
        <AcademicCapIcon className="w-6 h-6 mr-3 text-slate-500" />
        <h2 className="text-xl font-bold text-slate-800">Academic Performance Overview</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Lowest Section Averages" data={analytics.sectionAverages} />
        <StatCard title="Instructor Course Averages" data={analytics.instructorAverages} />
        
        <div className="bg-red-50 p-4 rounded-lg border border-red-200">
            <h3 className="font-bold text-red-800 mb-2 flex items-center"><ExclamationIcon className="w-5 h-5 mr-2"/>Students At Risk</h3>
             <ul className="space-y-2 text-sm">
                {analytics.underperformingStudents.length > 0 ? analytics.underperformingStudents.slice(0,5).map(student => (
                    <li key={student.id} className="flex justify-between">
                        <span className="text-red-700 truncate pr-2">{student.name}</span>
                        <span className="font-bold text-red-700">{student.average.toFixed(1)}%</span>
                    </li>
                )) : <p className="text-sm text-slate-500">No students are currently below the {UNDERPERFORMING_THRESHOLD}% average threshold.</p>}
            </ul>
        </div>
      </div>
    </div>
  );
};

export default HeadmasterProgressDashboard;