import React, { useMemo } from 'react';
import type { Student, Section, AttendanceRecord } from '../types';
import { CURRENT_WEEK } from '../constants';
import { CalendarIcon } from './icons';

interface CalendarViewProps {
  sections: Section[];
  students: Map<string, Student>;
  attendance: AttendanceRecord;
}

const HIGH_ABSENCE_THRESHOLD = 0.25; // 25%

const CalendarView: React.FC<CalendarViewProps> = ({ sections, students, attendance }) => {
  const weeklyData = useMemo(() => {
    const instructorStudentIds = new Set<string>();
    sections.forEach(section => {
      section.studentIds.forEach(id => instructorStudentIds.add(id));
    });

    const absentStudents = Array.from(instructorStudentIds).filter(studentId => {
      return attendance[studentId]?.[CURRENT_WEEK] === 'absent';
    }).map(id => students.get(id)?.name || 'Unknown Student');

    // Distribute absences pseudo-randomly across 5 days for visualization
    const days = [
      { name: 'Monday', absences: [] as string[] },
      { name: 'Tuesday', absences: [] as string[] },
      { name: 'Wednesday', absences: [] as string[] },
      { name: 'Thursday', absences: [] as string[] },
      { name: 'Friday', absences: [] as string[] },
    ];

    if (absentStudents.length > 0) {
      absentStudents.forEach((studentName, index) => {
        days[index % 5].absences.push(studentName);
      });
    }

    const totalStudents = instructorStudentIds.size;
    
    return { days, totalStudents, totalAbsences: absentStudents.length };
  }, [sections, students, attendance]);

  if (weeklyData.totalStudents === 0) {
    return null; // Don't render if there are no students
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <div className="flex items-center mb-4 border-b pb-3">
        <CalendarIcon className="w-6 h-6 mr-3 text-slate-500" />
        <h2 className="text-xl font-bold text-slate-800">Weekly Absence Overview - Week {CURRENT_WEEK}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        {weeklyData.days.map(day => {
          const absenceRate = weeklyData.totalStudents > 0 ? day.absences.length / weeklyData.totalStudents : 0;
          const isHighAbsence = absenceRate >= HIGH_ABSENCE_THRESHOLD;

          return (
            <div 
              key={day.name} 
              className={`p-4 rounded-lg border-2 transition-all ${isHighAbsence ? 'bg-red-50 border-red-300' : 'bg-slate-50 border-slate-200'}`}
            >
              <p className="font-bold text-slate-700">{day.name}</p>
              <div className="mt-2 text-center">
                <p className={`text-3xl font-bold ${isHighAbsence ? 'text-red-600' : 'text-slate-800'}`}>
                  {day.absences.length}
                </p>
                <p className="text-sm text-slate-500">
                  {day.absences.length === 1 ? 'Absence' : 'Absences'}
                </p>
              </div>
              {day.absences.length > 0 && (
                 <div className="mt-3 text-xs text-slate-600">
                    <p className="font-semibold truncate">Students:</p>
                    <ul className="list-disc list-inside">
                        {day.absences.map(name => <li key={name} className="truncate">{name}</li>)}
                    </ul>
                 </div>
              )}
            </div>
          );
        })}
      </div>
       <div className="text-right mt-4 text-sm text-slate-500">
        <p>Total absences for the week: <span className="font-bold">{weeklyData.totalAbsences}</span> out of <span className="font-bold">{weeklyData.totalStudents}</span> students.</p>
        <p className="text-xs italic">Daily breakdown is a simulated distribution for visualization purposes.</p>
       </div>
    </div>
  );
};

export default CalendarView;