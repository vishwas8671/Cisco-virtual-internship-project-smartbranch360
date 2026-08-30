import React, { useState, useEffect } from 'react';
import { Sun, Moon, Search, RefreshCw, Radio } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useDemo } from '../context/DemoContext';

interface TopbarProps {
  onOpenCommandCenter: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenCommandCenter }) => {
  const { theme, toggleTheme } = useTheme();
  const { isDemoMode, setDemoMode, currentStep, steps, nextStep, prevStep } = useDemo();
  const [apiOnline, setApiOnline] = useState<boolean>(true);
  const [resetting, setResetting] = useState<boolean>(false);

  // Check API health on interval
  useEffect(() => {
    const checkApi = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/requirements');
        setApiOnline(res.ok);
      } catch (err) {
        setApiOnline(false);
      }
    };
    checkApi();
    const interval = setInterval(checkApi, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleResetNetwork = async () => {
    setResetting(true);
    try {
      await fetch('http://localhost:8000/api/faults/reset', { method: 'POST' });
      await fetch('http://localhost:8000/api/validate', { method: 'POST' });
      window.location.reload();
    } catch (err) {
      console.error(err);
    } finally {
      setResetting(false);
    }
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 fixed top-0 right-0 left-64 z-20 transition-colors duration-200 no-print">
      {/* Search / Command Center button */}
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenCommandCenter}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs w-60 text-left transition-all"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="flex-1">Search command center...</span>
          <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] font-mono text-slate-500 dark:text-slate-400">Ctrl+K</kbd>
        </button>

        {/* API connection status */}
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <span className={`w-2 h-2 rounded-full ${apiOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-slate-500 dark:text-slate-400">
            {apiOnline ? 'Assurance API: Connected' : 'Assurance API: Offline'}
          </span>
        </div>
      </div>

      {/* Global Actions */}
      <div className="flex items-center gap-4">
        {/* Reset Network Configs button */}
        <button
          onClick={handleResetNetwork}
          disabled={resetting}
          title="Reset configurations to baseline"
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors flex items-center gap-1 text-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
          Reset Configs
        </button>

        {/* Demo Mode Toggle */}
        <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-4 mr-2">
          <button
            onClick={() => setDemoMode(!isDemoMode)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              isDemoMode 
                ? 'bg-purple-600 text-white border-purple-600 hover:bg-purple-700' 
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-950'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            {isDemoMode ? 'Demo Mode: ON' : 'Demo Mode: OFF'}
          </button>
        </div>

        {/* Dark Mode Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </div>

      {/* Guided Tour Banner Overlay */}
      {isDemoMode && (
        <div className="absolute top-16 left-0 right-0 bg-purple-600 text-white px-6 py-2.5 flex items-center justify-between z-40 shadow-md">
          <div className="flex items-center gap-3">
            <span className="bg-purple-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
              Step {currentStep + 1} of {steps.length}
            </span>
            <div className="text-xs font-medium">
              <strong className="mr-1">{steps[currentStep].title}:</strong>
              <span className="opacity-90">{steps[currentStep].description}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={prevStep}
              disabled={currentStep === 0}
              className="px-2.5 py-1 rounded bg-purple-700 hover:bg-purple-800 text-[11px] font-semibold disabled:opacity-50 transition-colors"
            >
              Back
            </button>
            <button
              onClick={nextStep}
              className="px-3 py-1 rounded bg-white text-purple-700 hover:bg-slate-100 text-[11px] font-bold shadow transition-colors"
            >
              {steps[currentStep].actionLabel || 'Next'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
