
import React from 'react';

interface HeaderProps {
  onNavChange: (view: 'record' | 'list') => void;
  onOpenSettings: () => void;
  currentView: 'record' | 'list';
  grade?: string;
}

const Header: React.FC<HeaderProps> = ({ onNavChange, onOpenSettings, currentView, grade }) => {
  return (
    <header className="bg-indigo-600 text-white shadow-md sticky top-0 z-50">
      <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <h1 className="text-xl font-bold flex items-center">
            <span className="bg-white text-indigo-600 p-1 rounded mr-2">所見</span>
            <span className="hidden sm:inline">サポート</span>
          </h1>
          {grade && (
            <span className="hidden md:inline bg-indigo-500/50 px-2 py-0.5 rounded text-xs font-medium border border-indigo-400/30">
              {grade}
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <nav className="flex space-x-1">
            <button 
              onClick={() => onNavChange('record')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${currentView === 'record' ? 'bg-white text-indigo-600' : 'hover:bg-indigo-500'}`}
            >
              記録
            </button>
            <button 
              onClick={() => onNavChange('list')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${currentView === 'list' ? 'bg-white text-indigo-600' : 'hover:bg-indigo-500'}`}
            >
              一覧
            </button>
          </nav>
          <button 
            onClick={onOpenSettings}
            className="p-1.5 hover:bg-indigo-500 rounded-lg transition"
            title="設定"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
