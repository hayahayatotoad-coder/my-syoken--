
import React, { useState, useMemo, useEffect } from 'react';
import { ObservationLog, Student, AppSettings, CategoryType } from '../types';
import { generateShokenSummary } from '../services/geminiService';

interface StudentListProps {
  students: Student[];
  logs: ObservationLog[];
  settings: AppSettings;
  onDeleteLog: (id: string) => void;
  onDeleteLogs: (ids: string[]) => void;
}

const StudentList: React.FC<StudentListProps> = ({ students, logs, settings, onDeleteLog, onDeleteLogs }) => {
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [activeTermId, setActiveTermId] = useState<string>('all');
  const [summary, setSummary] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [selectedLogIds, setSelectedLogIds] = useState<string[]>([]);

  const filteredLogs = useMemo(() => {
    let result = selectedStudentId ? logs.filter(l => l.studentId === selectedStudentId) : [];
    if (activeTermId !== 'all') {
      result = result.filter(l => l.termId === activeTermId);
    }
    return result.sort((a, b) => b.timestamp - a.timestamp);
  }, [selectedStudentId, activeTermId, logs]);

  useEffect(() => {
    setSelectedLogIds([]);
    setSummary('');
  }, [selectedStudentId, activeTermId]);

  const handleGenerateSummary = async () => {
    if (!selectedStudentId || filteredLogs.length === 0) return;

    let logsForAi: ObservationLog[] = [];

    if (selectedLogIds.length > 0) {
      // 1. 選択がある場合：選択された全てのログを使用
      logsForAi = filteredLogs.filter(l => selectedLogIds.includes(l.id));
    } else {
      // 2. 選択がない場合：教科から最大2つ、生活から最大1つをランダム抽出
      const subjectLogs = filteredLogs.filter(l => l.category === CategoryType.SUBJECT);
      const lifeLogs = filteredLogs.filter(l => l.category === CategoryType.LIFE);

      // シャッフルして抽出
      const shuffledSubjects = [...subjectLogs].sort(() => Math.random() - 0.5);
      const shuffledLife = [...lifeLogs].sort(() => Math.random() - 0.5);

      logsForAi = [
        ...shuffledSubjects.slice(0, 2),
        ...shuffledLife.slice(0, 1)
      ];
      
      if (logsForAi.length === 0) {
        alert('抽出できる記録がありません。');
        return;
      }
    }

    setIsGenerating(true);
    try {
      const studentName = `${selectedStudentId}番の児童`;
      const result = await generateShokenSummary(studentName, logsForAi, settings.customInstruction);
      setSummary(result);
    } catch (err) { 
      alert('生成に失敗しました。'); 
    } finally { 
      setIsGenerating(false); 
    }
  };

  const handleCopy = () => {
    if (!summary) return;
    navigator.clipboard.writeText(summary);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const getCountColor = (count: number) => {
    if (count === 0) return 'bg-slate-50 text-slate-300';
    if (count < 3) return 'bg-indigo-50 text-indigo-400';
    if (count < 6) return 'bg-indigo-100 text-indigo-600';
    return 'bg-indigo-600 text-white shadow-sm';
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-6 fade-in-up">
      {/* 左側：児童リスト */}
      <div className="w-full md:w-1/3 bg-white rounded-[2.5rem] shadow-xl p-6 border border-indigo-50 flex flex-col">
        <h3 className="font-black text-slate-800 mb-4 flex justify-between items-center text-[10px] uppercase tracking-widest border-b border-slate-50 pb-2">
          <span>出席番号</span>
          <span className="text-slate-300 font-bold normal-case">全{students.length}名</span>
        </h3>
        <div className="grid grid-cols-4 md:grid-cols-2 gap-2 overflow-y-auto pr-1 max-h-[60vh] custom-scrollbar">
          {students.map(s => {
            const count = logs.filter(l => l.studentId === s.id).length;
            const isSelected = selectedStudentId === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedStudentId(s.id)}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all border-2 ${isSelected ? 'border-indigo-600 bg-indigo-50 shadow-md scale-105 z-10' : 'border-transparent hover:bg-slate-50'}`}
              >
                <span className={`text-sm font-black ${isSelected ? 'text-indigo-900' : 'text-slate-600'}`}>{s.id}</span>
                <span className={`px-2 py-0.5 mt-1 rounded-full text-[9px] font-black ${isSelected ? 'bg-indigo-600 text-white' : getCountColor(count)}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 右側：記録・生成エリア */}
      <div className="flex-1 space-y-4">
        {!selectedStudentId ? (
          <div className="bg-white rounded-[2.5rem] shadow-xl p-16 flex flex-col items-center justify-center text-slate-300 border border-slate-50 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-30"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            </div>
            <p className="font-black text-sm text-slate-400">出席番号をタップして<br/>記録の集約を開始</p>
          </div>
        ) : (
          <div className="bg-white rounded-[2.5rem] shadow-xl p-6 sm:p-8 border border-indigo-50">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
              <h3 className="text-xl font-black text-slate-800 flex items-center">
                <span className="bg-indigo-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm mr-3 shadow-md">{selectedStudentId}</span>
                の記録
              </h3>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                <button onClick={() => setActiveTermId('all')} className={`px-3 py-1.5 text-[10px] font-black rounded-lg ${activeTermId === 'all' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>通年</button>
                {settings.terms.map(t => (
                  <button key={t.id} onClick={() => setActiveTermId(t.id)} className={`px-3 py-1.5 text-[10px] font-black rounded-lg whitespace-nowrap ${activeTermId === t.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>{t.name}</button>
                ))}
              </div>
            </div>

            <div className="mb-6 space-y-3">
              <button 
                onClick={handleGenerateSummary}
                disabled={isGenerating || filteredLogs.length === 0}
                className={`w-full px-6 py-4 rounded-2xl text-sm font-black shadow-lg transition-all flex flex-col items-center justify-center gap-1 ${isGenerating ? 'bg-slate-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-[0.98]'}`}
              >
                <div className="flex items-center gap-2">
                  <svg className={isGenerating ? 'animate-spin' : ''} xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <span>{isGenerating ? 'AIが文章を構成中...' : (selectedLogIds.length > 0 ? `選択した${selectedLogIds.length}件から所見案を作成` : 'お任せ抽出で所見案を自動生成')}</span>
                </div>
                {!isGenerating && selectedLogIds.length === 0 && filteredLogs.length > 0 && <span className="text-[8px] opacity-70 font-bold uppercase tracking-widest">教科から2件、生活から1件を自動選定します</span>}
              </button>
              
              {filteredLogs.length > 0 && (
                <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl border border-slate-100">
                  <button onClick={() => { if(selectedLogIds.length === filteredLogs.length) setSelectedLogIds([]); else setSelectedLogIds(filteredLogs.map(l => l.id)); }} className="text-[10px] font-black text-slate-500 flex items-center gap-2 px-3 py-1">
                    <div className={`w-4 h-4 rounded border-2 ${selectedLogIds.length === filteredLogs.length ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-300'}`}>
                      {selectedLogIds.length === filteredLogs.length && <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    すべて選択
                  </button>
                  {selectedLogIds.length > 0 && (
                    <button onClick={() => { if(window.confirm('選択した記録を削除しますか？')) { onDeleteLogs(selectedLogIds); setSelectedLogIds([]); } }} className="text-[10px] font-black text-rose-600 bg-rose-50 px-4 py-1.5 rounded-lg border border-rose-100">
                      {selectedLogIds.length}件削除
                    </button>
                  )}
                </div>
              )}
            </div>

            {summary && (
              <div className="mb-8 p-6 bg-gradient-to-br from-indigo-900 to-indigo-800 text-white rounded-[2rem] shadow-2xl relative overflow-hidden animate-in zoom-in duration-300 border border-indigo-400/30">
                <div className="relative z-10">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">AIによる所見集約案</span>
                      <span className="text-[8px] text-indigo-400 font-bold">{selectedLogIds.length > 0 ? '※選択された記録から作成' : '※教科2・生活1を自動抽出'}</span>
                    </div>
                    <button onClick={handleCopy} className={`text-[10px] font-black px-4 py-2 rounded-full transition-all flex items-center gap-1.5 ${isCopied ? 'bg-green-500 scale-105' : 'bg-white/10 hover:bg-white/20'}`}>
                      {isCopied ? 'コピー完了' : 'コピー'}
                    </button>
                  </div>
                  <p className="text-sm font-bold leading-relaxed whitespace-pre-wrap">{summary}</p>
                </div>
              </div>
            )}

            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
              {filteredLogs.length === 0 ? (
                <div className="text-center py-10 text-slate-300 text-xs font-bold">記録がありません</div>
              ) : (
                filteredLogs.map(log => (
                  <div 
                    key={log.id} 
                    onClick={() => { if(selectedLogIds.includes(log.id)) setSelectedLogIds(prev => prev.filter(i => i !== log.id)); else setSelectedLogIds(prev => [...prev, log.id]); }}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-4 ${selectedLogIds.includes(log.id) ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-transparent hover:border-slate-100'}`}
                  >
                    <div className={`mt-1 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 ${selectedLogIds.includes(log.id) ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-200'}`}>
                      {selectedLogIds.includes(log.id) && <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1.5">
                        <div className="flex flex-wrap gap-1.5">
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${log.category === CategoryType.SUBJECT ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>{log.subjectName || log.category}</span>
                          {log.unitName && <span className="text-[9px] font-bold text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded-md truncate max-w-[100px]">{log.unitName}</span>}
                        </div>
                        <span className="text-[9px] font-bold text-slate-300">{new Date(log.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-900 text-[13px] font-bold leading-relaxed">{log.content}</p>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); if(window.confirm('この記録を削除しますか？')) onDeleteLog(log.id); }} 
                      className="p-1.5 text-slate-200 hover:text-rose-500 transition-all flex-shrink-0"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentList;
