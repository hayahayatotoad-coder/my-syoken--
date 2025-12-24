
import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import LogForm from './components/LogForm';
import StudentList from './components/StudentList';
import SettingsModal from './components/SettingsModal';
import { ObservationLog, AppState, AppSettings } from './types';
import { INITIAL_STUDENTS, STORAGE_KEY } from './constants';

const App: React.FC = () => {
  const [view, setView] = useState<'record' | 'list'>('record');
  const [showSettings, setShowSettings] = useState(false);
  const [appState, setAppState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : { students: INITIAL_STUDENTS, logs: [], settings: null };
  });

  // 初期設定がない場合は強制的に設定画面を開く
  useEffect(() => {
    if (!appState.settings) {
      setShowSettings(true);
    }
  }, [appState.settings]);

  // 状態が変化するたびにローカルストレージに保存
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  }, [appState]);

  const handleSaveMultiple = useCallback((studentIds: number[], logData: Omit<ObservationLog, 'id' | 'timestamp' | 'studentId'>) => {
    const newLogs: ObservationLog[] = studentIds.map(sid => ({
      ...logData,
      studentId: sid,
      id: crypto.randomUUID(),
      timestamp: Date.now()
    }));
    setAppState(prev => ({ ...prev, logs: [...prev.logs, ...newLogs] }));
  }, []);

  const handleDeleteLog = useCallback((id: string) => {
    setAppState(prev => ({ ...prev, logs: prev.logs.filter(l => l.id !== id) }));
  }, []);

  const handleDeleteLogs = useCallback((ids: string[]) => {
    setAppState(prev => ({ ...prev, logs: prev.logs.filter(l => !ids.includes(l.id)) }));
  }, []);

  return (
    <div className="min-h-screen pb-10 bg-slate-50 selection:bg-indigo-100">
      <Header 
        currentView={view} 
        onNavChange={setView} 
        onOpenSettings={() => setShowSettings(true)} 
        grade={appState.settings?.grade} 
      />

      {showSettings && (
        <SettingsModal 
          initialSettings={appState.settings} 
          onSave={(s) => {
            setAppState(prev => ({ ...prev, settings: s }));
            setShowSettings(false);
          }} 
        />
      )}

      <main className="max-w-4xl mx-auto px-4 mt-6">
        {appState.settings ? (
          view === 'record' ? (
            <LogForm 
              settings={appState.settings} 
              onSaveMultiple={handleSaveMultiple} 
              onSave={() => {}} 
            />
          ) : (
            <StudentList 
              students={appState.students} 
              logs={appState.logs} 
              settings={appState.settings}
              onDeleteLog={handleDeleteLog}
              onDeleteLogs={handleDeleteLogs}
            />
          )
        ) : (
          <div className="text-center py-20 text-slate-300 font-black animate-pulse">
            設定をロード中...
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
