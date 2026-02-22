import React, { useState, useCallback, useMemo, useEffect } from 'react';
import type { Student, Section, AttendanceRecord, Notification, User } from './types';
import { STUDENTS, SECTIONS, INITIAL_ATTENDANCE, USERS, CURRENT_WEEK } from './constants';
import { generateReportSummary } from './services/geminiService';
import AttendanceSheet from './components/AttendanceSheet';
import SettingsPage from './components/SettingsPage';
import LoginPage from './components/LoginPage';
import Modal from './components/Modal';
import CalendarView from './components/CalendarView';
import AttendanceQRGenerator from './components/AttendanceQRGenerator';
import StudentCheckInPage from './components/StudentCheckInPage';
import EditSectionModal from './components/EditSectionModal';
import { UsersIcon, ClipboardListIcon, BellIcon, ArrowLeftIcon, SparklesIcon, CogIcon, XIcon, ExclamationIcon, ExclamationCircleIcon, LogoutIcon, DownloadIcon, QrcodeIcon, UploadIcon } from './components/icons';

const App: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [view, setView] = useState<'dashboard' | 'settings'>('dashboard');
    const [students, setStudents] = useState<Student[]>(STUDENTS);
    const [sections, setSections] = useState<Section[]>(SECTIONS);
    const [users, setUsers] = useState<User[]>(USERS);
    const [attendance, setAttendance] = useState<AttendanceRecord>(INITIAL_ATTENDANCE);
    const [selectedSection, setSelectedSection] = useState<Section | null>(null);
    
    const [notifications, setNotifications] = useState<Notification[]>([]);
    
    const [isReportModalOpen, setReportModalOpen] = useState(false);
    const [reportContent, setReportContent] = useState('');
    const [aiSummary, setAiSummary] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);

    const [isWhatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
    const [whatsAppContent, setWhatsAppContent] = useState<{studentName: string, parentWaNumber: string} | null>(null);

    const [warningThreshold, setWarningThreshold] = useState<number>(2);
    const [criticalThreshold, setCriticalThreshold] = useState<number>(3);

    const [isHeadmasterReportModalOpen, setHeadmasterReportModalOpen] = useState(false);
    const [headmasterReportData, setHeadmasterReportData] = useState<any[]>([]);

    const [isQRModalOpen, setQRModalOpen] = useState(false);
    const [checkInMode, setCheckInMode] = useState(false);
    const [isEditSectionModalOpen, setEditSectionModalOpen] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('mode') === 'checkin') {
            setCheckInMode(true);
        }
    }, []);

    useEffect(() => {
        const handleStorageChange = () => {
            const pendingCheckinsStr = localStorage.getItem('pending_checkins');
            if (!pendingCheckinsStr) return;

            const pendingCheckins = JSON.parse(pendingCheckinsStr);
            if (pendingCheckins.length > 0) {
                setAttendance(prevAttendance => {
                    const newAttendance = JSON.parse(JSON.stringify(prevAttendance));
                    let updated = false;
                    
                    pendingCheckins.forEach((checkin: any) => {
                        if (!newAttendance[checkin.studentId]) newAttendance[checkin.studentId] = {};
                        // Only update if not already present
                        if (newAttendance[checkin.studentId][CURRENT_WEEK] !== 'present') {
                            newAttendance[checkin.studentId][CURRENT_WEEK] = 'present';
                            updated = true;
                        }
                    });
                    
                    if (updated) {
                         // Clear pending checkins to avoid re-processing
                         localStorage.removeItem('pending_checkins');
                         console.log("Updated attendance from QR scan");
                    }
                    return updated ? newAttendance : prevAttendance;
                });
            }
        };

        window.addEventListener('storage', handleStorageChange);
        // Also listen for custom events for same-tab updates
        window.addEventListener('attendance-update', handleStorageChange);
        
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('attendance-update', handleStorageChange);
        };
    }, []);

    const visibleSections = useMemo(() => {
        if (!currentUser) return [];
        if (currentUser.role === 'headmaster') return sections;
        return sections.filter(s => s.instructor === currentUser.name);
    }, [sections, currentUser]);
    
    const studentsMap = useMemo(() => {
        const map = new Map<string, Student>();
        students.forEach(s => map.set(s.id, s));
        return map;
    }, [students]);

    const calculateAbsences = useCallback((studentId: string, currentAttendance: AttendanceRecord): number => {
        const records = currentAttendance[studentId] || {};
        return Object.values(records).filter(status => status === 'absent').length;
    }, []);

    const handleLogin = (user: User) => {
        setCurrentUser(user);
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setSelectedSection(null);
        setView('dashboard');
        setNotifications([]);
        localStorage.removeItem('rememberedUserId');
    };

    const handleSaveData = useCallback((
        newAttendance: Record<string, 'present' | 'absent'>
    ) => {
        if (!selectedSection) return;

        const updatedAttendance = JSON.parse(JSON.stringify(attendance));

        Object.entries(newAttendance).forEach(([studentId, status]) => {
            if (!updatedAttendance[studentId]) updatedAttendance[studentId] = {};
            updatedAttendance[studentId][CURRENT_WEEK] = status;
        });
        
        setAttendance(updatedAttendance);

        // --- Notification Logic ---
        const newNotifications: Notification[] = [];
        const checkedStudentIds = new Set<string>();

        selectedSection?.studentIds.forEach(studentId => {
            if (checkedStudentIds.has(studentId)) return;

            const absenceCount = calculateAbsences(studentId, updatedAttendance);
            const student = studentsMap.get(studentId);

            if (student) {
                 const existingNotification = notifications.find(n => n.studentId === studentId);
                 let details: string | undefined = undefined;

                 const isAbsentThisWeek = updatedAttendance[studentId]?.[CURRENT_WEEK] === 'absent';
                 const wasAbsentLastWeek = updatedAttendance[studentId]?.[CURRENT_WEEK - 1] === 'absent';
                 if (isAbsentThisWeek && wasAbsentLastWeek) {
                     details = "This is a consecutive absence.";
                 }

                 if (absenceCount >= criticalThreshold) {
                    if(!existingNotification || existingNotification.type !== 'critical'){
                        newNotifications.push({ id: Date.now() + Math.random(), studentId, studentName: student.name, sectionName: selectedSection.name, absenceCount, type: 'critical', details });
                    }
                 } else if (absenceCount >= warningThreshold) {
                    if(!existingNotification){
                         newNotifications.push({ id: Date.now() + Math.random(), studentId, studentName: student.name, sectionName: selectedSection.name, absenceCount, type: 'warning', details });
                    }
                 }
            }
            checkedStudentIds.add(studentId);
        });

        if (newNotifications.length > 0) {
            setNotifications(prev => {
                const updated = prev.filter(p => !newNotifications.some(n => n.studentId === p.studentId));
                return [...updated, ...newNotifications];
            });
        }
    }, [selectedSection, attendance, calculateAbsences, studentsMap, notifications, warningThreshold, criticalThreshold]);


    const handleGenerateReport = (reportData: string) => {
        setReportContent(reportData);
        setAiSummary('');
        setReportModalOpen(true);
    };

    const handleAiSummary = async () => {
        setIsAiLoading(true);
        const summary = await generateReportSummary(reportContent);
        setAiSummary(summary);
        setIsAiLoading(false);
    };

    const openWhatsAppModal = (notification: Notification) => {
        const student = studentsMap.get(notification.studentId);
        if (student) {
            setWhatsAppContent({ studentName: student.name, parentWaNumber: student.parentWaNumber });
            setWhatsAppModalOpen(true);
        }
    };
    
    const handleSaveSettings = (newWarning: number, newCritical: number) => {
        setWarningThreshold(newWarning);
        setCriticalThreshold(newCritical);
    };
    
    const handleDismissNotification = (id: number) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const generateAndShowHeadmasterReport = () => {
        const reportData: any[] = [];
        sections.forEach(section => {
            section.studentIds.forEach(studentId => {
                const student = studentsMap.get(studentId);
                const absenceCount = calculateAbsences(studentId, attendance);
                if (student && absenceCount >= criticalThreshold) {
                    reportData.push({
                        studentName: student.name,
                        studentId: student.id,
                        sectionName: section.name,
                        instructor: section.instructor,
                        absenceCount: absenceCount,
                    });
                }
            });
        });
        setHeadmasterReportData(reportData.sort((a,b) => b.absenceCount - a.absenceCount));
        setHeadmasterReportModalOpen(true);
    };

    const parseCsv = (csv: string): any[] => {
        const lines = csv.replace(/\r/g, '').split('\n').filter(line => line.trim() !== '');
        if (lines.length < 2) {
            throw new Error("CSV file must contain a header row and at least one data row.");
        }
        let headersLine = lines.shift()!.trim();

        // Remove BOM (Byte Order Mark) if present, which is common in files from Excel.
        if (headersLine.charCodeAt(0) === 0xFEFF) {
            headersLine = headersLine.substring(1);
        }
        
        const headers = headersLine.split(',').map(h => h.trim());
        
        return lines.map(line => {
            // This regex handles quoted fields containing commas.
            const values = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(value => {
                let cleanValue = value.trim();
                // Remove quotes from start and end, and unescape double quotes
                if (cleanValue.startsWith('"') && cleanValue.endsWith('"')) {
                    cleanValue = cleanValue.substring(1, cleanValue.length - 1).replace(/""/g, '"');
                }
                return cleanValue;
            });

            // Ensure a row has the same number of columns as the header
            if (values.length !== headers.length) {
                console.warn("Skipping malformed CSV row:", line);
                return null;
            }

            return headers.reduce((obj, header, index) => {
                (obj as any)[header] = values[index];
                return obj;
            }, {} as any);
        }).filter(obj => obj !== null); // Filter out malformed rows
    };

    const handleImportUsers = (csv: string) => {
        try {
            const data = parseCsv(csv);
            // FIX: Explicitly type the map callback's return value as `User | null`.
            // This ensures the array is of type `(User | null)[]` before filtering,
            // making the type predicate `u is User` valid.
            const newUsers: User[] = data.map((row): User | null => {
                if (row.id && row.name && row.role && ['instructor', 'headmaster'].includes(row.role)) {
                    return { id: row.id, name: row.name, role: row.role, password: row.password || 'password123' };
                }
                return null;
            }).filter((u): u is User => u !== null);

            if (newUsers.length === 0) throw new Error("No valid user data found in CSV. Required columns: id, name, role.");
            
            setUsers(newUsers);
            alert(`${newUsers.length} users imported successfully. All previous user data has been replaced.`);
        } catch (error) {
            console.error("User Import Error:", error);
            alert(`Failed to import users. Please check the file format and console for errors. Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };
    
    const handleImportStudents = (csv: string) => {
         try {
            const data = parseCsv(csv);
            const newStudents: Student[] = data.map(row => {
                if (row.id && row.name && row.parentId && row.parentWaNumber) {
                    return { id: row.id, name: row.name, parentId: row.parentId, parentWaNumber: row.parentWaNumber };
                }
                return null;
            }).filter((s): s is Student => s !== null);

            if (newStudents.length === 0) throw new Error("No valid student data found in CSV. Required columns: id, name, parentId, parentWaNumber.");
            
            setStudents(newStudents);
            alert(`${newStudents.length} students imported successfully. All previous student data has been replaced.`);
        } catch (error) {
            console.error("Student Import Error:", error);
            alert(`Failed to import students. Please check the file format and console for errors. Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };

    const handleImportSections = (csv: string) => {
        try {
            const data = parseCsv(csv);
            const newSections: Section[] = data.map(row => {
                if (row.id && row.name && row.instructorName && row.studentIds) {
                    return { id: row.id, name: row.name, instructor: row.instructorName, studentIds: row.studentIds.split(',').map((s:string) => s.trim()) };
                }
                return null;
            }).filter((s): s is Section => s !== null);
            
            if (newSections.length === 0) throw new Error("No valid section data found in CSV. Required columns: id, name, instructorName, studentIds.");

            setSections(newSections);
            alert(`${newSections.length} sections imported successfully. All previous section data has been replaced.`);
        } catch (error) {
            console.error("Section Import Error:", error);
            alert(`Failed to import sections. Please check the file format and console for errors. Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    };
    
    if (checkInMode) {
        return <StudentCheckInPage students={students} sections={sections} />;
    }

    if (!currentUser) {
        return <LoginPage onLogin={handleLogin} users={users} />;
    }

    const Header = () => (
        <header className="bg-white shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                <h1 className="text-2xl font-bold text-slate-800">Student Attendance Tracker</h1>
                <div className="flex items-center space-x-4">
                    <div className="relative">
                        <BellIcon className="h-6 w-6 text-slate-500"/>
                        {notifications.length > 0 && <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs font-medium text-white">{notifications.length}</span>}
                    </div>
                    <button onClick={() => setView('settings')} className="text-slate-500 hover:text-slate-800" aria-label="Open settings">
                        <CogIcon className="h-6 w-6"/>
                    </button>
                    <div className="flex items-center space-x-2">
                        <div className="text-right">
                            <p className="font-semibold text-slate-700">{currentUser.name}</p>
                            <p className="text-xs text-slate-500 capitalize">{currentUser.role}</p>
                        </div>
                        <button onClick={handleLogout} className="text-slate-500 hover:text-red-600" aria-label="Logout">
                            <LogoutIcon className="h-6 w-6" />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );

    const SectionCard: React.FC<{section: Section}> = ({section}) => (
         <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 flex flex-col justify-between">
            <div>
                <div className="flex items-start justify-between">
                    <div className="flex items-center text-blue-600 mb-2">
                        <ClipboardListIcon className="w-6 h-6 mr-2 flex-shrink-0"/>
                        <h3 className="text-lg font-bold text-slate-800">{section.name}</h3>
                    </div>
                    <div className="text-right text-xs text-slate-400 pl-2">{section.instructor}</div>
                </div>
                <div className="flex items-center text-sm text-slate-500">
                    <UsersIcon className="w-4 h-4 mr-2"/>
                    <span>{section.studentIds.length} Students</span>
                </div>
            </div>
            <button onClick={() => { setSelectedSection(section); }} className="mt-6 w-full bg-blue-600 text-white font-semibold py-2 rounded-md hover:bg-blue-700 transition-colors">
                {currentUser.role === 'instructor' ? 'Manage Section' : 'View Section'}
            </button>
        </div>
    );
    
    const NotificationArea = () => {
        const warningNotifications = notifications.filter(n => n.type === 'warning');
        const criticalNotifications = notifications.filter(n => n.type === 'critical');

        const NotificationItem: React.FC<{notification: Notification}> = ({ notification: n }) => (
            <div className={`relative flex items-start p-3 rounded-md border-l-4 ${n.type === 'warning' ? 'bg-yellow-50 border-yellow-400' : 'bg-red-50 border-red-400'}`}>
                <div className="flex-shrink-0 pt-0.5">
                    {n.type === 'warning' 
                        ? <ExclamationIcon className="w-5 h-5 text-yellow-500" /> 
                        : <ExclamationCircleIcon className="w-5 h-5 text-red-500" />
                    }
                </div>
                <div className="ml-3 flex-1">
                    <p className={`text-sm font-semibold ${n.type === 'warning' ? 'text-yellow-800' : 'text-red-800'}`}>
                        {n.studentName} - {n.absenceCount} Absences
                    </p>
                    <p className="text-xs text-slate-600">
                        Section: {n.sectionName}
                    </p>
                    {n.details && <p className="text-xs text-slate-600 font-medium italic mt-1">{n.details}</p>}
                    {n.type === 'critical' && currentUser.role === 'instructor' && (
                        <button onClick={() => openWhatsAppModal(n)} className="mt-1 text-xs font-semibold text-blue-600 hover:underline">
                            Send WhatsApp Alert
                        </button>
                    )}
                </div>
                {currentUser.role !== 'headmaster' && (
                    <div className="ml-2 flex-shrink-0">
                        <button onClick={() => handleDismissNotification(n.id)} className="text-slate-400 hover:text-slate-600" aria-label={`Dismiss notification for ${n.studentName}`}>
                            <XIcon className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        );

        return (
            <div className="p-6 bg-white rounded-lg shadow-md">
                <h3 className="text-xl font-bold text-slate-800 mb-4">Notifications</h3>
                {notifications.length === 0 ? <p className="text-slate-500">No new notifications.</p> : (
                    <div className="space-y-4">
                        {criticalNotifications.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-red-700 mb-2">Critical Alerts</h4>
                                <div className="space-y-2">
                                    {criticalNotifications.map(n => <NotificationItem key={n.id} notification={n} />)}
                                </div>
                            </div>
                        )}
                         {warningNotifications.length > 0 && (
                            <div>
                                <h4 className="text-sm font-bold text-yellow-700 mb-2">Warnings</h4>
                                <div className="space-y-2">
                                    {warningNotifications.map(n => <NotificationItem key={n.id} notification={n} />)}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    }

    const handleUpdateSection = (updatedSection: Section, newStudents: Student[]) => {
        setSections(prev => prev.map(s => s.id === updatedSection.id ? updatedSection : s));
        setSelectedSection(updatedSection);
        
        if (newStudents.length > 0) {
            setStudents(prev => {
                const existingIds = new Set(prev.map(s => s.id));
                const uniqueNewStudents = newStudents.filter(s => !existingIds.has(s.id));
                return [...prev, ...uniqueNewStudents];
            });
        }
        alert("Section updated successfully!");
    };

    const renderContent = () => {
        if (selectedSection) {
            return (
                 <div>
                    <div className="flex justify-between items-center mb-6">
                        <button onClick={() => setSelectedSection(null)} className="flex items-center space-x-2 text-slate-600 hover:text-slate-900 font-semibold">
                            <ArrowLeftIcon className="w-5 h-5" />
                            <span>Back to Dashboard</span>
                        </button>
                        <div className="flex space-x-3">
                            {currentUser.role === 'instructor' && (
                                <>
                                    <button 
                                        onClick={() => setEditSectionModalOpen(true)}
                                        className="flex items-center space-x-2 bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-md hover:bg-slate-50 transition-colors shadow-sm"
                                    >
                                        <CogIcon className="w-5 h-5" />
                                        <span>Edit Section</span>
                                    </button>
                                    <button 
                                        onClick={() => setQRModalOpen(true)} 
                                        className="flex items-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors shadow-sm"
                                    >
                                        <QrcodeIcon className="w-5 h-5" />
                                        <span>Show QR Code</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                    <AttendanceSheet 
                        section={selectedSection}
                        students={students.filter(s => selectedSection.studentIds.includes(s.id))}
                        initialAttendance={attendance}
                        onSave={handleSaveData}
                        onGenerateReport={handleGenerateReport}
                        isReadOnly={currentUser.role === 'headmaster'}
                    />
                </div>
            );
        }

        switch(view) {
            case 'settings':
                return <SettingsPage 
                    initialWarning={warningThreshold} 
                    initialCritical={criticalThreshold}
                    onSave={handleSaveSettings}
                    onBack={() => setView('dashboard')}
                    currentUserRole={currentUser.role}
                    onImportUsers={handleImportUsers}
                    onImportStudents={handleImportStudents}
                    onImportSections={handleImportSections}
                />;
            case 'dashboard':
            default:
                return (
                    <div>
                        <CalendarView
                            sections={visibleSections}
                            students={studentsMap}
                            attendance={attendance}
                        />
                         {currentUser.role === 'headmaster' && (
                            <>
                                <div className="mb-8 p-4 bg-white rounded-lg shadow-md flex justify-between items-center">
                                    <h2 className="text-xl font-bold text-slate-800">Headmaster Tools</h2>
                                    <button onClick={generateAndShowHeadmasterReport} className="px-4 py-2 font-semibold text-white bg-red-600 rounded-md hover:bg-red-700">
                                        Generate Critical Absence Report
                                    </button>
                                </div>
                            </>
                         )}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="md:col-span-2">
                               <h2 className="text-2xl font-bold text-slate-800 mb-6">
                                {currentUser.role === 'instructor' ? 'My Sections' : 'All Sections'}
                               </h2>
                               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                 {visibleSections.map(section => <SectionCard key={section.id} section={section} />)}
                               </div>
                            </div>
                            <div>
                               <NotificationArea />
                            </div>
                        </div>
                    </div>
                );
        }
    };
    
    return (
        <div className="min-h-screen bg-slate-100">
            <Header />
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {renderContent()}
            </main>
            
            <Modal isOpen={isReportModalOpen} onClose={() => setReportModalOpen(false)} title={`Weekly Report - Week ${CURRENT_WEEK}`}>
                <pre className="bg-slate-100 p-4 rounded-md whitespace-pre-wrap font-mono text-sm">{reportContent}</pre>
                <div className="mt-4 border-t pt-4">
                    <button onClick={handleAiSummary} disabled={isAiLoading} className="flex items-center justify-center w-full px-4 py-2 font-semibold text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:bg-purple-400">
                        <SparklesIcon className="w-5 h-5 mr-2" />
                        {isAiLoading ? 'Generating Summary...' : 'Generate AI Summary for Head Master'}
                    </button>
                    {aiSummary && (
                        <div className="mt-4 p-4 bg-slate-50 rounded-md border">
                             <h4 className="font-bold text-slate-700 mb-2">AI Generated Summary:</h4>
                             <p className="text-slate-600 whitespace-pre-wrap">{aiSummary}</p>
                        </div>
                    )}
                </div>
            </Modal>

            <Modal isOpen={isHeadmasterReportModalOpen} onClose={() => setHeadmasterReportModalOpen(false)} title="Critical Absence Report">
                {headmasterReportData.length > 0 ? (
                    <>
                        <div className="overflow-x-auto max-h-[60vh]">
                            <table className="w-full text-sm text-left text-slate-500">
                                <thead className="text-xs text-slate-700 uppercase bg-slate-100 sticky top-0">
                                    <tr>
                                        <th scope="col" className="p-3">Student Name</th>
                                        <th scope="col" className="p-3">Section</th>
                                        <th scope="col" className="p-3">Instructor</th>
                                        <th scope="col" className="p-3 text-center">Total Absences</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {headmasterReportData.map(item => (
                                        <tr key={item.studentId + item.sectionName} className="border-b hover:bg-slate-50">
                                            <td className="p-3 font-medium text-slate-800">{item.studentName}</td>
                                            <td className="p-3">{item.sectionName}</td>
                                            <td className="p-3">{item.instructor}</td>
                                            <td className="p-3 text-center font-bold text-red-600">{item.absenceCount}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="mt-4 pt-4 border-t flex justify-end">
                             <button onClick={() => {
                                const headers = ['Student Name', 'Student ID', 'Section', 'Instructor', 'Total Absences'];
                                const rows = headmasterReportData.map(d => [d.studentName, d.studentId, d.sectionName, d.instructor, d.absenceCount].join(','));
                                const csv = [headers.join(','), ...rows].join('\n');
                                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                                const link = document.createElement("a");
                                link.href = URL.createObjectURL(blob);
                                link.download = `Critical_Absence_Report.csv`;
                                link.click();
                                URL.revokeObjectURL(link.href);
                             }} className="flex items-center px-4 py-2 font-semibold text-slate-700 bg-slate-200 rounded-md hover:bg-slate-300">
                                <DownloadIcon className="w-5 h-5 mr-2" />
                                Export CSV
                             </button>
                        </div>
                    </>
                ) : (
                    <p className="text-slate-600">No students currently meet the critical absence threshold of {criticalThreshold} or more absences.</p>
                )}
            </Modal>

            <Modal isOpen={isWhatsAppModalOpen} onClose={() => setWhatsAppModalOpen(false)} title="Simulated WhatsApp Message">
                {whatsAppContent && (
                    <div className="bg-green-50 p-4 rounded-lg" style={{backgroundImage: `url('https://i.pinimg.com/736x/8c/98/99/8c98994518b575bfd8c949e91d20548b.jpg')`}}>
                        <div className="bg-white rounded-lg p-3 shadow-sm max-w-md">
                            <p className="font-bold text-sm">To: {whatsAppContent.studentName} & Parent ({whatsAppContent.parentWaNumber})</p>
                            <p className="mt-2 text-slate-800">
                                Dear Student & Guardian,
                            </p>
                            <p className="mt-2 text-slate-800">
                                This is an urgent notification from the university regarding student <strong>{whatsAppContent.studentName}</strong>. Their attendance record has fallen below the required minimum.
                            </p>
                            <p className="mt-2 text-slate-800 font-bold text-red-600">
                                As per university policy, due to excessive absences, they will not be permitted to take the final examination for this course.
                            </p>
                            <p className="mt-2 text-slate-500 text-xs text-right">9:41 AM</p>
                        </div>
                        <p className="text-center text-xs text-slate-500 mt-4">This is a simulation. No message has been sent.</p>
                    </div>
                )}
            </Modal>

            {isQRModalOpen && selectedSection && (
                <AttendanceQRGenerator 
                    section={selectedSection} 
                    onClose={() => setQRModalOpen(false)} 
                />
            )}

            {isEditSectionModalOpen && selectedSection && (
                <EditSectionModal 
                    section={selectedSection}
                    onSave={handleUpdateSection}
                    onClose={() => setEditSectionModalOpen(false)}
                />
            )}
        </div>
    );
};

export default App;
