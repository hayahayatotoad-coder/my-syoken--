
import React, { useState, useCallback, useEffect } from 'react';
import { CategoryType, ObservationLog, AppSettings } from '../types';
import { INITIAL_STUDENTS } from '../constants';
import { useSpeechToText } from '../hooks/useSpeechToText';

interface LogFormProps {
  settings: AppSettings;
  onSave: (log: Omit<ObservationLog, 'id' | 'timestamp'>) => void;
  onSaveMultiple: (studentIds: number[], logData: Omit<ObservationLog, 'id' | 'timestamp' | 'studentId'>) => void;
}

const LogForm: React.FC<LogFormProps> = ({ settings, onSave, onSaveMultiple }) => {
  const [category, setCategory] = useState<CategoryType>(CategoryType.SUBJECT);
  const [selectedSubject, setSelectedSubject] = useState(settings.subjects[0] || '国語');
  const [unitName, setUnitName] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [selectedTermId, setSelectedTermId] = useState<string>('');
  const [content, setContent] = useState('');
  const [isSavedRecently, setIsSavedRecently] = useState(false);

  useEffect(() => {
    if (settings.terms.length > 0) {
      const now = new Date().toISOString().split('T')[0];
      const currentTerm = settings.terms.find(t => now >= t.startDate && now <= t.endDate);
      if (currentTerm) {
        setSelectedTermId(currentTerm.id);
      } else if (!selectedTermId) {
        setSelectedTermId(settings.terms[0].id);
      }
    }
  }, [settings.terms, selectedTermId]);

  const toggleStudent = (id: number) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const handleFinalResult = useCallback((text: string) => {
    setContent(prev => {
      const trimmedText = text.trim();
      if (!trimmedText) return prev;
      return prev.trim() ? `${prev.trim()} ${trimmedText}` : trimmedText;
    });
  }, []);

  const { isListening, interimTranscript, startListening, stopListening } = useSpeechToText(handleFinalResult);

  const handleSave = () => {
    if (selectedStudentIds.length === 0 || !content.trim() || !selectedTermId) return;

    onSaveMultiple(selectedStudentIds, {
      category,
      subjectName: category === CategoryType.SUBJECT ? selectedSubject : undefined,
      unitName: category === CategoryType.SUBJECT ? unitName : undefined,
      termId: selectedTermId,
      content: content.trim()
    });

    setContent('');
    setSelectedStudentIds([]);
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2000);
  };

  const displayContent = isListening 
    ? (content + (interimTranscript ? (content ? ' ' : '') + interimTranscript : ''))
    : content;

  return (
    <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 max-w-2xl mx-auto border border-indigo-50 fade-in-up">
      <div className="flex justify-between items-center mb-6 border-b-2 border-indigo-50 pb-4">
        <h2 className="text-xl font-black text-slate-800 flex items-center">
          <svg className="mr-3 text-indigo-600" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          看取りの記録
        </h2>
        <select 
          value={selectedTermId} 
          onChange={(e) => setSelectedTermId(e.target.value)} 
          className="text-xs font-black text-indigo-900 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100 outline-none"
        >
          {settings.terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      
      <div className="space-y-6">
        <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl">
          <button onClick={() => setCategory(CategoryType.SUBJECT)} className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${category === CategoryType.SUBJECT ? 'bg-white shadow-md text-indigo-700' : 'text-slate-500'}`}>学習面</button>
          <button onClick={() => setCategory(CategoryType.LIFE)} className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${category === CategoryType.LIFE ? 'bg-white shadow-md text-indigo-700' : 'text-slate-500'}`}>生活面</button>
        </div>

        {category === CategoryType.SUBJECT && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase">教科</label>
              <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className="w-full p-3 bg-slate-50 rounded-xl text-[13px] font-black border-2 border-transparent focus:border-indigo-400 outline-none">
                {settings.subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 ml-1 uppercase">単元</label>
              <input type="text" list="units-list" value={unitName} onChange={(e) => setUnitName(e.target.value)} placeholder="単元名..." className="w-full p-3 bg-slate-50 rounded-xl text-[13px] font-black border-2 border-transparent focus:border-indigo-400 outline-none" />
              <datalist id="units-list">{(settings.subjectUnits[selectedSubject] || []).map(u => <option key={u} value={u} />)}</datalist>
            </div>
          </div>
        )}

        <div>
          <label className="flex justify-between text-[10px] font-black text-slate-400 ml-1 mb-1.5">
            <span>対象の出席番号 (複数選択可)</span>
            <span>選択中: {selectedStudentIds.length}名</span>
          </label>
          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 p-3 border-2 border-slate-100 rounded-2xl bg-slate-50 max-h-48 overflow-y-auto custom-scrollbar shadow-inner">
            {INITIAL_STUDENTS.map(student => (
              <button
                key={student.id}
                onClick={() => toggleStudent(student.id)}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${selectedStudentIds.includes(student.id) ? 'bg-indigo-600 border-indigo-600 scale-105' : 'bg-white border-slate-100 hover:border-indigo-200'}`}
              >
                <span className={`text-[12px] font-black ${selectedStudentIds.includes(student.id) ? 'text-white' : 'text-slate-700'}`}>{student.id}</span>
                <span className={`text-[8px] font-bold ${selectedStudentIds.includes(student.id) ? 'text-indigo-200' : 'text-slate-500'}`}>番</span>
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <textarea 
            value={displayContent}
            onChange={(e) => setContent(e.target.value)}
            className={`w-full h-40 p-6 border-2 rounded-3xl outline-none resize-none text-sm font-bold shadow-inner transition-all duration-300 ${isListening ? 'border-red-400 bg-red-50 ring-4 ring-red-100' : 'border-slate-100 bg-slate-50 focus:border-indigo-300 focus:bg-white'}`}
            placeholder="ここに音声またはキーボードで入力..."
          />
          <button 
            type="button"
            onClick={isListening ? stopListening : startListening} 
            className={`absolute -bottom-4 -right-2 p-4 rounded-full shadow-xl transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-indigo-600 text-white hover:scale-110'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
          </button>
        </div>

        <div className="pt-6">
          <button 
            onClick={handleSave} 
            disabled={selectedStudentIds.length === 0 || (!content.trim() && !interimTranscript) || isSavedRecently} 
            className={`w-full py-5 rounded-2xl font-black shadow-lg transition-all flex items-center justify-center space-x-2 ${isSavedRecently ? 'bg-green-500 text-white shadow-green-200 scale-[0.98]' : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-30'}`}
          >
            <span>{isSavedRecently ? '保存完了！' : (selectedStudentIds.length > 1 ? `${selectedStudentIds.length}名分を一括保存` : '看取りを保存')}</span>
            {!isSavedRecently && <svg className="ml-1" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12 5 5L20 7"/></svg>}
            {isSavedRecently && <svg className="ml-1" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogForm;
