
import React, { useState, useEffect } from 'react';
import type { Student, Section, AttendanceRecord } from '../types';
import { CURRENT_WEEK } from '../constants';
import { DownloadIcon } from './icons';

interface AttendanceSheetProps {
  section: Section;
  students: Student[];
  initialAttendance: AttendanceRecord;
  onSave: (
    newAttendance: Record<string, 'present' | 'absent'>,
  ) => void;
  onGenerateReport: (reportData: string) => void;
  isReadOnly: boolean;
}

const StudentRow: React.FC<{
    student: Student;
    attendanceStatus: 'present' | 'absent' | undefined;
    totalAbsences: number;
    onAttendanceChange: (status: 'present' | 'absent') => void;
    isReadOnly: boolean;
}> = ({ student, attendanceStatus, totalAbsences, onAttendanceChange, isReadOnly }) => {
    const absenceColor = totalAbsences === 2 ? 'text-yellow-600 font-bold' : totalAbsences >= 3 ? 'text-red-600 font-bold' : 'text-slate-600';

    return (
        <tr className="border-b hover:bg-slate-50">
            <td className="p-4">
                <div className="font-medium text-slate-800">{student.name}</div>
                <div className="text-sm text-slate-500">{student.id}</div>
            </td>
            <td className={`p-4 text-center font-mono ${absenceColor}`}>{totalAbsences}</td>
            <td className="p-4">
                <div className="flex justify-center space-x-4">
                    <label className={`flex items-center space-x-2 ${isReadOnly ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                        <input
                            type="radio"
                            name={`attendance-${student.id}`}
                            checked={attendanceStatus === 'present'}
                            onChange={() => onAttendanceChange('present')}
                            className="form-radio h-5 w-5 text-teal-600"
                            disabled={isReadOnly}
                        />
                        <span className={`text-green-700 ${isReadOnly ? 'opacity-50' : ''}`}>Present</span>
                    </label>
                    <label className={`flex items-center space-x-2 ${isReadOnly ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                        <input
                            type="radio"
                            name={`attendance-${student.id}`}
                            checked={attendanceStatus === 'absent'}
                            onChange={() => onAttendanceChange('absent')}
                            className="form-radio h-5 w-5 text-red-600"
                            disabled={isReadOnly}
                        />
                        <span className={`text-red-700 ${isReadOnly ? 'opacity-50' : ''}`}>Absent</span>
                    </label>
                </div>
            </td>
        </tr>
    );
}


const AttendanceSheet: React.FC<AttendanceSheetProps> = ({ section, students, initialAttendance, onSave, onGenerateReport, isReadOnly }) => {
  const [localAttendance, setLocalAttendance] = useState<Record<string, 'present' | 'absent'>>({});

  useEffect(() => {
    const currentWeekAttendance: Record<string, 'present' | 'absent'> = {};
    students.forEach(student => {
        currentWeekAttendance[student.id] = initialAttendance[student.id]?.[CURRENT_WEEK];
    });
    setLocalAttendance(currentWeekAttendance);
  }, [section, students, initialAttendance]);

  const calculateTotalAbsences = (studentId: string) => {
    const records = initialAttendance[studentId] || {};
    let count = 0;
    for (const week in records) {
      if (parseInt(week) < CURRENT_WEEK && records[week] === 'absent') {
        count++;
      }
    }
    return count;
  };

  const handleAttendanceChange = (studentId: string, status: 'present' | 'absent') => {
    if (isReadOnly) return;
    setLocalAttendance(prev => ({ ...prev, [studentId]: status }));
  };
  
  const handleBulkAction = (status: 'present' | 'absent') => {
    if (isReadOnly) return;
    const newAttendance = { ...localAttendance };
    students.forEach(student => {
        newAttendance[student.id] = status;
    });
    setLocalAttendance(newAttendance);
  };

  const handleSave = () => {
    onSave(localAttendance);
    alert('Attendance saved successfully!');
  };

  const handleReportGeneration = () => {
    let report = `Attendance Report for ${section.name} - Week ${CURRENT_WEEK}\n`;
    report += `Instructor: ${section.instructor}\n\n`;
    report += `--- CURRENT WEEK (${CURRENT_WEEK}) SUMMARY ---\n`;
    let absentCount = 0;
    
    students.forEach(student => {
        const status = localAttendance[student.id] || 'Not Marked';
        if (status === 'absent') {
            absentCount++;
        }
    });

    report += `Total Students: ${students.length}\n`;
    report += `Absent Students: ${absentCount}\n`;
    report += `Present Students: ${students.length - absentCount}\n\n`;

    report += `--- 4-WEEK ATTENDANCE TREND ---\n`;
    const trendWeeks = Array.from({ length: 4 }, (_, i) => CURRENT_WEEK - 3 + i).filter(w => w > 0);
    const weekHeaders = trendWeeks.map(w => `Week ${w}`).join(' | ');
    report += `Student Name         | ${weekHeaders}\n`;
    report += `---------------------+${'-'.repeat(weekHeaders.length + 2)}\n`;

    students.forEach(student => {
        let studentRow = `${student.name.padEnd(20)} | `;
        trendWeeks.forEach(week => {
            let status = 'N/A';
            if (week === CURRENT_WEEK) {
                status = localAttendance[student.id] === 'present' ? 'Present' : localAttendance[student.id] === 'absent' ? 'ABSENT' : 'Not Marked';
            } else {
                status = initialAttendance[student.id]?.[week] === 'present' ? 'Present' : initialAttendance[student.id]?.[week] === 'absent' ? 'ABSENT' : 'N/A';
            }
            studentRow += ` ${status.padEnd(7)} |`;
        });
        report += `${studentRow}\n`;
    });

    onGenerateReport(report);
  };

  const handleExportCSV = () => {
    const headers = ['Student ID', 'Student Name', 'Status'];

    const rows = students.map(student => {
        const status = localAttendance[student.id] || 'Not Marked';
        const escape = (value: string) => {
            if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
        };
        return [student.id, escape(student.name), status].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    const filename = `${section.name.replace(/\s+/g, '_')}_Week_${CURRENT_WEEK}_Attendance.csv`;
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const allMarked = students.every(s => localAttendance[s.id]);

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6 border-b pb-4">
          <div>
              <h2 className="text-2xl font-bold text-slate-800">{section.name}</h2>
              <p className="text-slate-500">Week {CURRENT_WEEK} Attendance</p>
          </div>
           <div className="flex space-x-2">
            {!isReadOnly && (
                <>
                    <button onClick={() => handleBulkAction('present')} className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700">Mark All Present</button>
                    <button onClick={() => handleBulkAction('absent')} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Mark All Absent</button>
                </>
            )}
           </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-500">
          <thead className="text-xs text-slate-700 uppercase bg-slate-100">
            <tr>
              <th scope="col" className="p-4">Student Name</th>
              <th scope="col" className="p-4 text-center">Total Absences (Prior)</th>
              <th scope="col" className="p-4 text-center">Mark Attendance</th>
            </tr>
          </thead>
          <tbody>
            {students.map(student => (
              <StudentRow 
                key={student.id}
                student={student}
                attendanceStatus={localAttendance[student.id]}
                totalAbsences={calculateTotalAbsences(student.id)}
                onAttendanceChange={(status) => handleAttendanceChange(student.id, status)}
                isReadOnly={isReadOnly}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
          <button onClick={handleReportGeneration} disabled={!allMarked} className="px-6 py-2 font-semibold text-slate-700 bg-slate-200 rounded-md hover:bg-slate-300 disabled:opacity-50 disabled:cursor-not-allowed">
              Generate Weekly Report
          </button>
          <button onClick={handleExportCSV} disabled={!allMarked} className="flex items-center px-6 py-2 font-semibold text-slate-700 bg-slate-200 rounded-md hover:bg-slate-300 disabled:opacity-50 disabled:cursor-not-allowed">
              <DownloadIcon className="w-5 h-5 mr-2" />
              Export CSV
          </button>
          {!isReadOnly && (
            <button onClick={handleSave} disabled={!allMarked} className="px-6 py-2 font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
                Save Data
            </button>
          )}
      </div>
       {!allMarked && !isReadOnly && <p className="text-right mt-2 text-sm text-yellow-600">Please mark attendance for all students to enable actions.</p>}
    </div>
  );
};

export default AttendanceSheet;
