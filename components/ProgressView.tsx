
import React from 'react';
import type { Student, Section, ProgressRecord } from '../types';
import { CURRENT_WEEK } from '../constants';

interface ProgressViewProps {
  section: Section;
  students: Student[];
  progressData: ProgressRecord;
}

const SparklineChart: React.FC<{ data: number[] }> = ({ data }) => {
  if (data.length < 2) {
    return <span className="text-xs text-slate-400">Not enough data</span>;
  }

  const width = 100;
  const height = 20;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min === 0 ? 1 : max - min;

  const points = data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((d - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  const firstPoint = points.split(' ')[0];
  const lastPoint = points.split(' ').pop();

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-24 h-5" preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke="#475569"
        strokeWidth="1"
        points={points}
      />
      <circle cx={firstPoint.split(',')[0]} cy={firstPoint.split(',')[1]} r="1.5" fill="#059669" />
      <circle cx={lastPoint.split(',')[0]} cy={lastPoint.split(',')[1]} r="1.5" fill="#dc2626" />
    </svg>
  );
};

const ProgressView: React.FC<ProgressViewProps> = ({ section, students, progressData }) => {
  const weeks = Array.from({ length: CURRENT_WEEK }, (_, i) => i + 1);

  const getStudentProgress = (studentId: string) => {
    return weeks.map(week => progressData[studentId]?.[section.id]?.[week]?.grade);
  };
  
  const getAverageGrade = (grades: (number | undefined)[]) => {
      const validGrades = grades.filter(g => typeof g === 'number') as number[];
      if (validGrades.length === 0) return 'N/A';
      const sum = validGrades.reduce((acc, grade) => acc + grade, 0);
      return (sum / validGrades.length).toFixed(1);
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Progress for {section.name}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-500">
          <thead className="text-xs text-slate-700 uppercase bg-slate-100">
            <tr>
              <th scope="col" className="p-4">Student Name</th>
              {weeks.map(week => (
                <th key={week} scope="col" className="p-4 text-center">Week {week}</th>
              ))}
              <th scope="col" className="p-4 text-center">Average</th>
               <th scope="col" className="p-4 text-center">Trend</th>
            </tr>
          </thead>
          <tbody>
            {students.map(student => {
              const grades = getStudentProgress(student.id);
              const average = getAverageGrade(grades);
              const trendData = grades.filter(g => typeof g === 'number') as number[];
              
              return (
                <tr key={student.id} className="border-b hover:bg-slate-50">
                  <td className="p-4 font-medium text-slate-800">{student.name}</td>
                  {weeks.map((week, index) => {
                    const grade = grades[index];
                    const gradeColor = grade === undefined ? 'text-slate-400' : grade >= 85 ? 'text-green-600' : grade >= 70 ? 'text-blue-600' : grade >= 60 ? 'text-yellow-600' : 'text-red-600';
                    return (
                        <td key={week} className={`p-4 text-center font-mono font-semibold ${gradeColor}`}>
                            {grade ?? '–'}
                        </td>
                    );
                  })}
                  <td className={`p-4 text-center font-bold font-mono ${average === 'N/A' ? '' : (parseFloat(average) < 60 ? 'text-red-600' : 'text-slate-700')}`}>
                    {average}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center items-center h-full">
                        <SparklineChart data={trendData} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProgressView;
