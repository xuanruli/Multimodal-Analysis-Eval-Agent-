'use client';

import { View } from '@/types';
import { MessageSquare, FolderOpen, FileText, Settings } from 'lucide-react';
import { ModelEvalLogo } from './Logo';

interface NavigationProps {
  currentView: View;
  onViewChange: (view: View) => void;
}

export function Navigation({ currentView, onViewChange }: NavigationProps) {
  const navItems = [
    { id: View.CHAT, label: 'Chat', icon: MessageSquare },
    { id: View.FILES, label: 'Files', icon: FolderOpen },
    { id: View.REPORTS, label: 'Reports', icon: FileText },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <nav className="hidden sm:flex flex-col h-full w-16 lg:w-64 glass-panel border-r border-white/40 transition-all duration-300 z-20">
        <div className="p-4 lg:p-6 mb-6">
          <ModelEvalLogo variant="branded" />
        </div>

        <div className="flex-1 px-2 lg:px-4 space-y-2">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider px-2 mb-2 hidden lg:block">
            Workspace
          </div>
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-3 rounded-xl transition-all duration-200 group ${isActive
                  ? 'bg-white shadow-md text-indigo-900 font-medium'
                  : 'text-slate-500 hover:bg-white/40 hover:text-indigo-800'
                  }`}
              >
                <item.icon size={20} className={isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'} />
                <span className="hidden lg:block">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-2 lg:p-4 border-t border-white/20">
          <button className="w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-3 rounded-xl text-slate-500 hover:bg-white/40 transition-all">
            <Settings size={20} />
            <span className="hidden lg:block">Settings</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-50 glass-panel border-t border-white/40 px-2 py-2 safe-area-bottom">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${isActive
                  ? 'bg-white shadow-md text-indigo-600'
                  : 'text-slate-500'
                  }`}
              >
                <item.icon size={20} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
          <button className="flex flex-col items-center gap-1 px-4 py-2 rounded-xl text-slate-500">
            <Settings size={20} />
            <span className="text-[10px] font-medium">Settings</span>
          </button>
        </div>
      </nav>
    </>
  );
}
