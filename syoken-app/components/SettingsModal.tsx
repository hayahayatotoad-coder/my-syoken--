
import React, { useState, useEffect } from 'react';
import { AppSettings, TermSystem, TermConfig } from '../types';
import { getSubjectUnitsFromAI } from '../services/geminiService';
import { SUBJECTS as ALL_AVAILABLE_SUBJECTS, STORAGE_KEY } from '../constants';

interface SettingsModalProps {
  initialSettings: AppSettings | null;
  onSave: (settings: AppSettings) => void;
  isMandatory?: boolean;
}

const PRIMARY_PUBLISHERS = ['光村図書', '東京書籍', '教育出版', '啓林館', '日本文教出版'];
const GRADE_OPTIONS = ['第1学年', '第2学年', '第3学年', '第4学年', '第5学年', '第6学年'];

const DEFAULT_INSTRUCTION = `【基本スタイル】
・「～ができる」という能力評価ではなく「～することができました」「～する姿が見られました」と、具体的な行動や姿勢を肯定的に記述してください。
・「～の場面では…」といった、具体的なエピソードを必ず1つは盛り込んでください。
・学習面は、具体的な単元名（例：算数「図形」など）を出して、その中での頑張りを書きます。
・生活面は、係活動、掃除、行事、友達への思いやりなど、日常のきらりと光る姿に触れたりしてください。

【禁止事項】
・否定的な言葉（「課題がある」「～ができない」）は使わないでください。
・「今後は～を期待します」という指導的助言は、前向きな文脈でのみ使用してください。`;

const DEFAULT_TERMS_3: TermConfig[] = [
  { id: 't1', name: '第1学期', startDate: '2024-04-01', endDate: '2024-07-31' },
  { id: 't2', name: '第2学期', startDate: '2024-09-01', endDate: '2024-12-25' },
  { id: 't3', name: '第3学期', startDate: '2025-01-01', endDate: '2025-03-31' },
];

const DEFAULT_TERMS_2: TermConfig[] = [
  { id: 'early', name: '前期', startDate: '2024-04-01', endDate: '2024-10-15' },
  { id: 'late', name: '後期', startDate: '2024-10-16', endDate: '2025-03-31' },
];

const SettingsModal: React.FC<SettingsModalProps> = ({ initialSettings, onSave, isMandatory = false }) => {
  const [grade, setGrade] = useState(initialSettings?.grade || '');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(initialSettings?.subjects || ALL_AVAILABLE_SUBJECTS);
  const [subjectPublishers, setSubjectPublishers] = useState<Record<string, string>>(initialSettings?.subjectPublishers || {});
  const [subjectUnits, setSubjectUnits] = useState<Record<string, string[]>>(initialSettings?.subjectUnits || {});
  const [termSystem, setTermSystem] = useState<TermSystem>(initialSettings?.termSystem || '3-semester');
  const [terms, setTerms] = useState<TermConfig[]>(initialSettings?.terms || DEFAULT_TERMS_3);
  const [customInstruction, setCustomInstruction] = useState(initialSettings?.customInstruction || DEFAULT_INSTRUCTION);
  const [loadingState, setLoadingState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [loadingMessage, setLoadingMessage] = useState('');

  const loadingMessages = [
    'AIが教科書会社の情報を横断検索中...',
    '単元の並び順を学習時期に合わせて調整中...',
    '最新の教育課程に基づいて精査しています...',
    'もうすぐ完了します。しばらくお待ちください...'
  ];

  useEffect(() => {
    let interval: number;
    if (loadingState === 'loading') {
      let i = 0;
      setLoadingMessage(loadingMessages[0]);
      interval = window.setInterval(() => {
        i = (i + 1) % loadingMessages.length;
        setLoadingMessage(loadingMessages[i]);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [loadingState]);

  const toggleSubject = (subject: string) => {
    setSelectedSubjects(prev => 
      prev.includes(subject) ? prev.filter(s => s !== subject) : [...prev, subject]
    );
  };

  const handleTermSystemChange = (system: TermSystem) => {
    setTermSystem(system);
    setTerms(system === '3-semester' ? DEFAULT_TERMS_3 : DEFAULT_TERMS_2);
  };

  const updateTerm = (id: string, field: keyof TermConfig, value: string) => {
    setTerms(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const handleFetchUnits = async () => {
    if (!grade) {
      alert('学年を選択してください。');
      return;
    }
    setLoadingState('loading');
    try {
      const activePublishers: Record<string, string> = {};
      selectedSubjects.forEach(s => { activePublishers[s] = subjectPublishers[s] || ''; });
      const units = await getSubjectUnitsFromAI(grade, activePublishers);
      setSubjectUnits(units);
      setLoadingState('done');
      setTimeout(() => setLoadingState('idle'), 3000);
    } catch (err) {
      alert('単元の取得に失敗しました。');
      setLoadingState('idle');
    }
  };

  const addUnit = (subject: string) => {
    setSubjectUnits(prev => ({
      ...prev,
      [subject]: [...(prev[subject] || []), '新単元名']
    }));
  };

  const updateUnit = (subject: string, index: number, value: string) => {
    setSubjectUnits(prev => {
      const newUnits = [...(prev[subject] || [])];
      newUnits[index] = value;
      return { ...prev, [subject]: newUnits };
    });
  };

  const deleteUnit = (subject: string, index: number) => {
    setSubjectUnits(prev => {
      const newUnits = (prev[subject] || []).filter((_, i) => i !== index);
      return { ...prev, [subject]: newUnits };
    });
  };

  const handleExportData = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return;
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `所見サポート_バックアップ_${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.settings || json.logs) {
          if (window.confirm('データを復元しますか？現在の記録はすべて上書きされます。')) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
            window.location.reload();
          }
        }
      } catch (err) { alert('読み込みに失敗しました。'); }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grade) { alert('学年を選択してください。'); return; }
    if (selectedSubjects.length === 0) { alert('記録対象の教科を1つ以上選択してください。'); return; }
    onSave({ grade, subjects: selectedSubjects, subjectPublishers, subjectUnits, termSystem, terms, customInstruction });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
        <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-8 text-white">
          <h2 className="text-2xl font-black tracking-tight flex items-center">
            <svg className="mr-3" xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            初期設定とデータ管理
          </h2>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 md:p-10 space-y-10 max-h-[75vh] overflow-y-auto bg-slate-50 custom-scrollbar">
          <section className="bg-rose-50 p-6 rounded-[2rem] border-2 border-rose-100 space-y-4">
            <h3 className="text-sm font-black text-rose-800 flex items-center uppercase tracking-widest">
              <svg className="mr-2" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              データ管理
            </h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleExportData} className="bg-rose-600 text-white px-5 py-2.5 rounded-xl text-[12px] font-black shadow-lg hover:bg-rose-700 transition-colors">今の記録を保存</button>
              <label className="bg-white text-rose-600 px-5 py-2.5 rounded-xl text-[12px] font-black shadow border border-rose-200 cursor-pointer hover:bg-rose-50 transition-colors">
                データを読み込む
                <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
              </label>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">1</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">学年を選択</h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {GRADE_OPTIONS.map(opt => (
                <button 
                  key={opt} type="button" 
                  onClick={() => setGrade(opt)} 
                  className={`py-3.5 rounded-xl text-[12px] font-black border-2 transition-all ${grade === opt ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-slate-600 border-slate-100 hover:border-indigo-200'}`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">2</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">記録する教科を選択</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_AVAILABLE_SUBJECTS.map(s => (
                <button 
                  key={s} type="button" 
                  onClick={() => toggleSubject(s)} 
                  className={`px-4 py-2.5 rounded-full text-[12px] font-black border-2 transition-all ${selectedSubjects.includes(s) ? 'bg-indigo-50 text-indigo-700 border-indigo-300 shadow-sm' : 'bg-white text-slate-600 border-slate-100 hover:border-slate-200'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">3</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">教科書・単元の設定</h3>
            </div>
            
            <div className="space-y-4">
              {selectedSubjects.map(s => (
                <div key={s} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-50 pb-3">
                    <span className="text-sm font-black text-slate-800">{s}</span>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {PRIMARY_PUBLISHERS.map(pub => (
                        <button
                          key={pub} type="button"
                          onClick={() => setSubjectPublishers(prev => ({ ...prev, [s]: pub }))}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${subjectPublishers[s] === pub ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'}`}
                        >
                          {pub}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">単元リスト</span>
                      <button 
                        type="button" 
                        onClick={() => addUnit(s)}
                        className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 flex items-center"
                      >
                        <svg className="mr-1" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        単元を追加
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(subjectUnits[s] || []).map((unit, idx) => (
                        <div key={`${s}-${idx}`} className="flex items-center gap-1 group">
                          <input 
                            type="text" 
                            value={unit} 
                            onChange={(e) => updateUnit(s, idx, e.target.value)}
                            className="flex-1 p-2 bg-slate-50 rounded-lg text-[11px] font-bold text-slate-900 border border-slate-100 focus:border-indigo-300 outline-none"
                          />
                          <button 
                            type="button" 
                            onClick={() => deleteUnit(s, idx)}
                            className="p-1.5 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                          </button>
                        </div>
                      ))}
                      {(subjectUnits[s] || []).length === 0 && (
                        <div className="col-span-full py-4 text-center border-2 border-dashed border-slate-100 rounded-2xl text-[10px] font-bold text-slate-300">
                          単元が設定されていません
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="pt-2">
              <button 
                type="button" 
                onClick={handleFetchUnits} 
                disabled={loadingState === 'loading' || !grade || selectedSubjects.length === 0} 
                className={`w-full py-6 rounded-2xl text-[13px] font-black shadow-lg border-2 flex flex-col items-center justify-center gap-2 transition-all ${loadingState === 'loading' ? 'bg-slate-100 border-slate-200 text-slate-500' : loadingState === 'done' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-indigo-100 border-indigo-200 text-indigo-800 hover:bg-indigo-200'}`}
              >
                <div className="flex items-center gap-2">
                  <svg className={loadingState === 'loading' ? "animate-spin" : ""} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    {loadingState === 'done' ? <polyline points="20 6 9 17 4 12"/> : <path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>}
                  </svg>
                  <span>{loadingState === 'loading' ? loadingMessage : loadingState === 'done' ? '単元の自動更新が完了しました！' : 'AIによる単元リストの自動作成'}</span>
                </div>
                {loadingState === 'loading' && <span className="text-[9px] opacity-70 font-bold px-4 text-center">※AIが教科書情報を解析して単元を生成するため、10〜15秒ほどかかる場合があります。</span>}
              </button>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">4</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">学期制と期間の設定</h3>
            </div>
            <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl">
              <button 
                type="button"
                onClick={() => handleTermSystemChange('3-semester')} 
                className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${termSystem === '3-semester' ? 'bg-white shadow-md text-indigo-700' : 'text-slate-500'}`}
              >
                3学期制
              </button>
              <button 
                type="button"
                onClick={() => handleTermSystemChange('2-semester')} 
                className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${termSystem === '2-semester' ? 'bg-white shadow-md text-indigo-700' : 'text-slate-500'}`}
              >
                2学期制
              </button>
            </div>
            <div className="space-y-3">
              {terms.map((term) => (
                <div key={term.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                    <input 
                      type="text" 
                      value={term.name} 
                      onChange={(e) => updateTerm(term.id, 'name', e.target.value)}
                      className="text-sm font-black text-slate-900 bg-transparent outline-none focus:ring-b focus:ring-indigo-400"
                    />
                    <span className="text-[10px] font-black text-slate-300">期間設定</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1">開始日</label>
                      <input 
                        type="date" 
                        value={term.startDate} 
                        onChange={(e) => updateTerm(term.id, 'startDate', e.target.value)}
                        className="w-full p-2 bg-slate-50 rounded-lg text-xs font-black text-slate-900 border border-slate-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1">終了日</label>
                      <input 
                        type="date" 
                        value={term.endDate} 
                        onChange={(e) => updateTerm(term.id, 'endDate', e.target.value)}
                        className="w-full p-2 bg-slate-50 rounded-lg text-xs font-black text-slate-900 border border-slate-100 outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-sm">5</span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">文章作成ルール</h3>
            </div>
            <div className="relative">
              <textarea 
                value={customInstruction} 
                onChange={(e) => setCustomInstruction(e.target.value)} 
                className="w-full h-64 p-6 bg-white border-2 border-slate-200 rounded-3xl text-[13px] font-bold text-slate-900 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-400 outline-none transition-all leading-relaxed shadow-inner" 
                placeholder="AIに守ってほしいルールを入力..."
              />
            </div>
          </section>

          <button 
            type="submit" 
            className="w-full py-7 bg-indigo-600 text-white rounded-[2.5rem] font-black text-xl shadow-2xl hover:bg-indigo-700 transition-all active:scale-[0.98] flex items-center justify-center gap-3 mb-4"
          >
            設定を保存して開始
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default SettingsModal;
