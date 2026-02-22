import React, { useState, useEffect } from 'react';
import { Student, Section } from '../types';
import { CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/solid'; // Assuming heroicons exist or I'll use custom icons
import { ExclamationCircleIcon } from './icons';

// Simple check icon since I might not have heroicons installed
const CheckIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-16 h-16 text-green-500" {...props}>
    <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
  </svg>
);

const ErrorIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-16 h-16 text-red-500" {...props}>
      <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-1.72 6.97a.75.75 0 10-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 101.06 1.06L12 13.06l1.72 1.72a.75.75 0 101.06-1.06L13.06 12l1.72-1.72a.75.75 0 10-1.06-1.06L12 10.94l-1.72-1.72z" clipRule="evenodd" />
    </svg>
);

interface StudentCheckInPageProps {
  students: Student[];
  sections: Section[];
}

const StudentCheckInPage: React.FC<StudentCheckInPageProps> = ({ students, sections }) => {
  const [status, setStatus] = useState<'loading' | 'input' | 'success' | 'error' | 'expired'>('loading');
  const [message, setMessage] = useState('');
  const [studentId, setStudentId] = useState('');
  const [sectionData, setSectionData] = useState<{id: string, name: string} | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sectionId = params.get('sectionId');
    const token = params.get('token');
    const expiresAtStr = params.get('expiresAt');

    if (!sectionId || !token || !expiresAtStr) {
      setStatus('error');
      setMessage('Invalid QR Code. Missing parameters.');
      return;
    }

    const expiresAt = parseInt(expiresAtStr, 10);
    if (Date.now() > expiresAt) {
      setStatus('expired');
      setMessage('This QR code has expired. Please scan a new one.');
      return;
    }

    const section = sections.find(s => s.id === sectionId);
    if (!section) {
      setStatus('error');
      setMessage('Section not found.');
      return;
    }

    setSectionData({ id: section.id, name: section.name });
    setStatus('input');

  }, [sections]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate student ID
    const student = students.find(s => s.id === studentId);
    if (!student) {
        alert("Student ID not found!");
        return;
    }

    // Check if student belongs to section
    const section = sections.find(s => s.id === sectionData?.id);
    if (section && !section.studentIds.includes(studentId)) {
        alert("You are not enrolled in this section.");
        return;
    }

    // Simulate API call / Save to local storage for sync
    try {
        const checkInData = {
            studentId,
            sectionId: sectionData?.id,
            timestamp: Date.now(),
            week: 5 // Hardcoded current week for demo
        };
        
        // Use a custom event or local storage to communicate back to the main app tab
        // Since this might be opened in a new tab, localStorage event is best.
        const existingCheckins = JSON.parse(localStorage.getItem('pending_checkins') || '[]');
        existingCheckins.push(checkInData);
        localStorage.setItem('pending_checkins', JSON.stringify(existingCheckins));
        
        // Trigger storage event manually for same-tab testing (though storage event only fires on other tabs)
        window.dispatchEvent(new Event('storage'));

        setStatus('success');
        setMessage(`Welcome, ${student.name}! You have been marked present.`);
    } catch (err) {
        setStatus('error');
        setMessage('Failed to check in. Please try again.');
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="flex justify-center mb-4">
            <CheckIcon />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Checked In!</h1>
          <p className="text-gray-600">{message}</p>
          <button 
            onClick={() => window.close()}
            className="mt-8 w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-medium transition-colors"
          >
            Close Window
          </button>
        </div>
      </div>
    );
  }

  if (status === 'error' || status === 'expired') {
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="flex justify-center mb-4">
            <ErrorIcon />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {status === 'expired' ? 'Code Expired' : 'Error'}
          </h1>
          <p className="text-gray-600 mb-6">{message}</p>
          {status === 'expired' && (
             <p className="text-sm text-gray-400">Please ask your instructor to refresh the code.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Student Check-In</h1>
          <p className="text-gray-500 mt-1">{sectionData?.name}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="studentId" className="block text-sm font-medium text-gray-700 mb-1">
              Enter Student ID
            </label>
            <input
              type="text"
              id="studentId"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="block w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="e.g., s01"
              required
            />
            <p className="mt-2 text-xs text-gray-400">
              (For demo: Try 's01', 's02', etc.)
            </p>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-md transition-all transform hover:scale-[1.02]"
          >
            Mark Present
          </button>
        </form>
      </div>
    </div>
  );
};

export default StudentCheckInPage;
