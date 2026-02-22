import React, { useState, useEffect } from 'react';
import QRCode from 'react-qr-code';
import { Section } from '../types';
import { XIcon } from './icons';

interface AttendanceQRGeneratorProps {
  section: Section;
  onClose: () => void;
}

const AttendanceQRGenerator: React.FC<AttendanceQRGeneratorProps> = ({ section, onClose }) => {
  const [token, setToken] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(30); // 30 seconds expiration
  const [qrValue, setQrValue] = useState<string>('');

  useEffect(() => {
    const generateToken = () => {
      const timestamp = Date.now();
      const randomPart = Math.random().toString(36).substring(2, 15);
      const newToken = `${section.id}-${timestamp}-${randomPart}`;
      setToken(newToken);
      
      // Construct URL for student check-in
      // In a real app, this would be a dedicated route.
      // Here we use query params to trigger the view.
      const url = `${window.location.origin}/?mode=checkin&sectionId=${section.id}&token=${newToken}&expiresAt=${timestamp + 30000}`;
      setQrValue(url);
      setTimeLeft(30);
    };

    generateToken();

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          generateToken();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [section.id]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <XIcon className="h-6 w-6" />
        </button>
        
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Scan for Attendance</h2>
          <p className="text-gray-500 mt-1">{section.name}</p>
        </div>

        <div className="flex justify-center mb-6 p-4 bg-white rounded-lg border-2 border-gray-100">
          <div style={{ height: "auto", margin: "0 auto", maxWidth: 256, width: "100%" }}>
            <QRCode
              size={256}
              style={{ height: "auto", maxWidth: "100%", width: "100%" }}
              value={qrValue}
              viewBox={`0 0 256 256`}
            />
          </div>
        </div>

        <div className="text-center space-y-4">
          <div className="inline-flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
            <span className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></span>
            Code refreshes in {timeLeft}s
          </div>
          
          <p className="text-xs text-gray-400">
            Students should scan this code to mark their attendance.
            <br />
            The code is dynamic and changes every 30 seconds.
          </p>
          
          <div className="pt-4 border-t border-gray-100">
             <a 
               href={qrValue} 
               target="_blank" 
               rel="noopener noreferrer"
               className="text-sm text-blue-600 hover:underline"
             >
               Open Check-in Link (Test)
             </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceQRGenerator;
