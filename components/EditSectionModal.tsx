import React, { useState } from 'react';
import { Section, Student } from '../types';
import { XIcon, UploadIcon } from './icons';

interface EditSectionModalProps {
    section: Section;
    onSave: (updatedSection: Section, newStudents: Student[]) => void;
    onClose: () => void;
}

const EditSectionModal: React.FC<EditSectionModalProps> = ({ section, onSave, onClose }) => {
    const [name, setName] = useState(section.name);
    const [csvFile, setCsvFile] = useState<File | null>(null);
    const [previewStudents, setPreviewStudents] = useState<Student[]>([]);
    const [error, setError] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setCsvFile(e.target.files[0]);
            parseFile(e.target.files[0]);
        }
    };

    const parseFile = (file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            try {
                const lines = text.replace(/\r/g, '').split('\n').filter(line => line.trim() !== '');
                if (lines.length < 2) throw new Error("Invalid CSV format. Header required.");
                
                let headersLine = lines[0].trim();
                if (headersLine.charCodeAt(0) === 0xFEFF) {
                    headersLine = headersLine.substring(1);
                }
                const headers = headersLine.split(',').map(h => h.trim().toLowerCase());
                
                const required = ['id', 'name'];
                if (!required.every(r => headers.includes(r))) {
                     throw new Error(`Missing required columns: ${required.join(', ')}`);
                }

                const newStudents: Student[] = [];
                
                for (let i = 1; i < lines.length; i++) {
                    // Handle quoted values if simple split fails, but for now simple split
                    // Using the regex from App.tsx for better parsing
                    const values = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(value => {
                        let cleanValue = value.trim();
                        if (cleanValue.startsWith('"') && cleanValue.endsWith('"')) {
                            cleanValue = cleanValue.substring(1, cleanValue.length - 1).replace(/""/g, '"');
                        }
                        return cleanValue;
                    });

                    if (values.length < headers.length) continue;
                    
                    const student: any = {};
                    headers.forEach((h, index) => {
                        student[h] = values[index];
                    });
                    
                    if (student.id && student.name) {
                         newStudents.push({
                             id: student.id,
                             name: student.name,
                             parentId: student.parentid || `p_${student.id}`,
                             parentWaNumber: student.parentwanumber || ''
                         });
                    }
                }
                setPreviewStudents(newStudents);
                setError('');
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to parse CSV");
                setPreviewStudents([]);
            }
        };
        reader.readAsText(file);
    };

    const handleSave = () => {
        if (!name.trim()) {
            setError("Section name cannot be empty");
            return;
        }

        const updatedSection = {
            ...section,
            name: name,
            studentIds: csvFile ? previewStudents.map(s => s.id) : section.studentIds
        };
        
        onSave(updatedSection, previewStudents);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-slate-800">Edit Section</h2>
                    <button onClick={onClose}><XIcon className="w-6 h-6 text-slate-400 hover:text-slate-600" /></button>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Section Name</label>
                        <input 
                            type="text" 
                            value={name} 
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Update Roster (CSV)</label>
                        <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:bg-slate-50 transition-colors">
                            <div className="space-y-1 text-center">
                                <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
                                <div className="flex text-sm text-gray-600 justify-center">
                                    <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                        <span>Upload a file</span>
                                        <input id="file-upload" name="file-upload" type="file" className="sr-only" accept=".csv" onChange={handleFileChange} />
                                    </label>
                                    <p className="pl-1">or drag and drop</p>
                                </div>
                                <p className="text-xs text-gray-500">CSV with columns: id, name, [parentId], [parentWaNumber]</p>
                            </div>
                        </div>
                        {csvFile && <p className="text-sm text-green-600 mt-2">Selected: {csvFile.name}</p>}
                    </div>

                    {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

                    {previewStudents.length > 0 && (
                        <div className="bg-slate-50 p-3 rounded-md max-h-40 overflow-y-auto border border-slate-200">
                            <p className="text-sm font-medium text-slate-700 mb-2 sticky top-0 bg-slate-50">Preview ({previewStudents.length} students):</p>
                            <ul className="text-xs text-slate-600 space-y-1">
                                {previewStudents.map(s => (
                                    <li key={s.id} className="flex justify-between">
                                        <span>{s.name}</span>
                                        <span className="font-mono text-slate-400">{s.id}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                        <button onClick={onClose} className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md font-medium">Cancel</button>
                        <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium shadow-sm">Save Changes</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditSectionModal;
