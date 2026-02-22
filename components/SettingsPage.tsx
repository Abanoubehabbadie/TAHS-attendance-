import React, { useState, useEffect } from 'react';
import { ArrowLeftIcon, CogIcon, CheckIcon, UploadIcon, InformationCircleIcon } from './icons';

interface SettingsPageProps {
  initialWarning: number;
  initialCritical: number;
  onSave: (newWarning: number, newCritical: number) => void;
  onBack: () => void;
  currentUserRole: 'instructor' | 'headmaster';
  onImportUsers: (csv: string) => void;
  onImportStudents: (csv: string) => void;
  onImportSections: (csv: string) => void;
}

const Tooltip: React.FC<{text: React.ReactNode; children: React.ReactNode}> = ({ text, children }) => {
    const [show, setShow] = useState(false);
    return (
        <div className="relative inline-block" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
            {children}
            {show && (
                <div className="absolute bottom-full mb-2 w-72 bg-slate-800 text-white text-xs rounded-lg p-3 z-10 shadow-lg">
                    {text}
                </div>
            )}
        </div>
    )
}

const ImportSection: React.FC<{
    title: string;
    description: string;
    tooltipText: React.ReactNode;
    onImport: (csv: string) => void;
}> = ({ title, description, tooltipText, onImport }) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            setSelectedFile(event.target.files[0]);
        } else {
            setSelectedFile(null);
        }
    };

    const handleImport = () => {
        if (!selectedFile) {
            alert("Please select a file to import.");
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            onImport(text);
            setSelectedFile(null); 
            // Reset the file input visually
            const fileInput = document.getElementById(`file-input-${title}`) as HTMLInputElement;
            if (fileInput) fileInput.value = "";
        };
        reader.readAsText(selectedFile);
    };
    
    return (
        <div className="mt-6 pt-6 border-t">
             <h4 className="text-md font-semibold text-slate-700 flex items-center">
                 {title}
                 <Tooltip text={tooltipText}>
                    <InformationCircleIcon className="w-5 h-5 ml-2 text-slate-400 cursor-pointer"/>
                 </Tooltip>
            </h4>
            <p className="text-sm text-slate-500 mt-1 mb-4">{description}</p>
            <div className="flex items-center space-x-4">
                 <label className="w-full">
                    <span className="sr-only">Choose file for {title}</span>
                    <input id={`file-input-${title}`} type="file" onChange={handleFileChange} accept=".csv" className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                 </label>
                 <button
                    onClick={handleImport}
                    disabled={!selectedFile}
                    className="flex-shrink-0 flex items-center px-4 py-2 font-semibold text-white bg-slate-600 rounded-md hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                    <UploadIcon className="w-5 h-5 mr-2"/>
                    Import
                 </button>
            </div>
        </div>
    );
};


const SettingsPage: React.FC<SettingsPageProps> = ({ initialWarning, initialCritical, onSave, onBack, currentUserRole, onImportUsers, onImportStudents, onImportSections }) => {
  const [warning, setWarning] = useState(initialWarning);
  const [critical, setCritical] = useState(initialCritical);
  const [isSaved, setIsSaved] = useState(false);

  const hasChanges = warning !== initialWarning || critical !== initialCritical;

  useEffect(() => {
    if (isSaved && hasChanges) {
      setIsSaved(false);
    }
  }, [warning, critical, isSaved, hasChanges]);

  const handleSave = () => {
    if (warning >= critical) {
      alert("Warning threshold must be less than the critical threshold.");
      return;
    }
    onSave(warning, critical);
    setIsSaved(true);
  };

  const userCsvFormat = (
    <>
      <p className="font-bold mb-1">Users CSV Format</p>
      <p>Required columns:</p>
      <p className="mt-2 font-mono text-xs">id,name,role,password</p>
      <p className="mt-1">`role` must be 'instructor' or 'headmaster'.</p>
    </>
  );
  const studentCsvFormat = (
    <>
      <p className="font-bold mb-1">Students CSV Format</p>
      <p>Required columns:</p>
      <p className="mt-2 font-mono text-xs">id,name,parentId,parentWaNumber</p>
       <p className="mt-1">`parentWaNumber` should be the full number with country code.</p>
    </>
  );
  const sectionCsvFormat = (
    <>
      <p className="font-bold mb-1">Sections CSV Format</p>
      <p>Required columns:</p>
      <p className="mt-2 font-mono text-xs">id,name,instructorName,studentIds</p>
      <p className="mt-1">`instructorName` must match a name from the Users file.</p>
      <p className="mt-1">`studentIds` should be a comma-separated list, e.g., "s01,s02".</p>
    </>
  );

  return (
    <div>
      <button onClick={onBack} className="flex items-center space-x-2 text-slate-600 hover:text-slate-900 font-semibold mb-6">
          <ArrowLeftIcon className="w-5 h-5" />
          <span>Back to Dashboard</span>
      </button>

      <div className="bg-white p-6 rounded-lg shadow-md max-w-2xl mx-auto">
          <div className="flex items-center mb-6 border-b pb-4">
              <CogIcon className="w-8 h-8 mr-3 text-slate-500"/>
              <h2 className="text-2xl font-bold text-slate-800">Application Settings</h2>
          </div>
          <div className="space-y-6">
              <h3 className="text-lg font-semibold text-slate-700">Notification Thresholds</h3>
              <div className="flex items-center justify-between">
                  <label htmlFor="warning-threshold" className="text-slate-600">
                      Warning Threshold
                      <p className="text-xs text-slate-400">Absences for a warning notification.</p>
                  </label>
                  <input
                      id="warning-threshold"
                      type="number"
                      value={warning}
                      onChange={(e) => setWarning(Math.max(1, Number(e.target.value)))}
                      className="w-24 p-2 text-center border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      aria-label="Warning threshold"
                  />
              </div>
              <div className="flex items-center justify-between">
                  <label htmlFor="critical-threshold" className="text-slate-600">
                      Critical Threshold
                      <p className="text-xs text-slate-400">Absences for a critical alert.</p>
                  </label>
                  <input
                      id="critical-threshold"
                      type="number"
                      value={critical}
                      onChange={(e) => setCritical(Math.max(1, Number(e.target.value)))}
                      className="w-24 p-2 text-center border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      min="1"
                      aria-label="Critical threshold"
                  />
              </div>
          </div>
          <div className="mt-8 pt-6 border-t flex justify-end items-center">
             {isSaved && !hasChanges && (
                <div className="flex items-center text-green-600 mr-4">
                    <CheckIcon className="w-5 h-5 mr-2" />
                    <span className="font-semibold">Saved!</span>
                </div>
             )}
              <button
                  onClick={handleSave}
                  disabled={!hasChanges}
                  className="px-6 py-2 font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                  Save Changes
              </button>
          </div>

          {currentUserRole === 'headmaster' && (
             <div className="mt-8 pt-6 border-t">
                 <h3 className="text-lg font-semibold text-slate-700">Data Management</h3>
                 <p className="text-sm text-slate-500 mt-1">Import data from CSV files. Each import will replace the existing data for that category.</p>
                 
                 <ImportSection
                    title="Import Users"
                    description="Upload a CSV of all instructors and headmasters."
                    tooltipText={userCsvFormat}
                    onImport={onImportUsers}
                 />

                 <ImportSection
                    title="Import Students"
                    description="Upload a CSV of all students and their parent details."
                    tooltipText={studentCsvFormat}
                    onImport={onImportStudents}
                 />

                 <ImportSection
                    title="Import Sections"
                    description="Upload a CSV of all sections and their student/instructor assignments."
                    tooltipText={sectionCsvFormat}
                    onImport={onImportSections}
                 />
             </div>
          )}
      </div>
    </div>
  );
};

export default SettingsPage;