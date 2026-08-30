import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Terminal, Network, Shield, Settings, CheckSquare, FileText, Moon, AlertTriangle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useDemo } from '../context/DemoContext';

interface CommandCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();
  const { isDemoMode, setDemoMode } = useDemo();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const items = [
    { name: 'Check Network Health Dashboard', category: 'Navigation', route: '/dashboard', icon: <Settings className="w-4 h-4" /> },
    { name: 'View live Network Topology', category: 'Navigation', route: '/topology', icon: <Network className="w-4 h-4" /> },
    { name: 'Validate VLAN & IP Plans', category: 'Navigation', route: '/network/vlans', icon: <Terminal className="w-4 h-4" /> },
    { name: 'Show Security Firewall ACL Rules', category: 'Navigation', route: '/security', icon: <Shield className="w-4 h-4" /> },
    { name: 'Run compliance assurance scan', category: 'Assurance Action', action: 'validate', icon: <CheckSquare className="w-4 h-4 font-bold" /> },
    { name: 'Open troubleshooting Fault Lab', category: 'Navigation', route: '/fault-lab', icon: <AlertTriangle className="w-4 h-4" /> },
    { name: 'Generate and Export audit report', category: 'Navigation', route: '/reports', icon: <FileText className="w-4 h-4" /> },
    { name: 'Toggle Dark / Light Theme', category: 'System Action', action: 'theme', icon: <Moon className="w-4 h-4" /> },
    { name: 'Toggle guided presentation Demo Mode', category: 'System Action', action: 'demo', icon: <Terminal className="w-4 h-4" /> },
    { name: 'Reset configs to baseline', category: 'Assurance Action', action: 'reset', icon: <Terminal className="w-4 h-4" /> }
  ];

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleAction = async (item: typeof items[0]) => {
    if (item.route) {
      navigate(item.route);
      onClose();
    } else if (item.action) {
      if (item.action === 'theme') {
        toggleTheme();
      } else if (item.action === 'demo') {
        setDemoMode(!isDemoMode);
      } else if (item.action === 'validate') {
        onClose();
        navigate('/assurance');
        await fetch('http://localhost:8000/api/validate', { method: 'POST' });
        window.location.reload();
      } else if (item.action === 'reset') {
        onClose();
        await fetch('http://localhost:8000/api/faults/reset', { method: 'POST' });
        await fetch('http://localhost:8000/api/validate', { method: 'POST' });
        window.location.reload();
      }
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-start justify-center pt-24 px-4 no-print">
      <div 
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[500px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or page destination..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-0 outline-none text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm"
          />
          <button 
            onClick={onClose}
            className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredItems.length > 0 ? (
            <div className="space-y-1">
              {filteredItems.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAction(item)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="text-slate-400 group-hover:text-blue-500 transition-colors">
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{item.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{item.category}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-300 dark:text-slate-600 font-mono group-hover:text-blue-400">Jump ↵</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">No matching commands found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
