import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { DemoProvider } from './context/DemoContext';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { CommandCenter } from './components/CommandCenter';

// Import Pages
import { Dashboard } from './pages/Dashboard';
import { Topology } from './pages/Topology';
import { Vlans } from './pages/Vlans';
import { Security } from './pages/Security';
import { Assurance } from './pages/Assurance';
import { FaultLab } from './pages/FaultLab';
import { Reports } from './pages/Reports';
import { Requirements } from './pages/Requirements';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isCommandCenterOpen, setCommandCenterOpen] = useState(false);

  // Command center Ctrl+K hotkey binding
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandCenterOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      {/* Sidebar Layout */}
      <Sidebar />

      {/* Main Area Layout */}
      <div className="pl-64 flex flex-col min-h-screen">
        <Topbar onOpenCommandCenter={() => setCommandCenterOpen(true)} />

        {/* Dynamic page container */}
        <main className="flex-1 p-6 mt-16 pb-20 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Command Search Console */}
      <CommandCenter 
        isOpen={isCommandCenterOpen} 
        onClose={() => setCommandCenterOpen(false)} 
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <DemoProvider>
          <Routes>
            <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
            <Route path="/topology" element={<Layout><Topology /></Layout>} />
            <Route path="/network/vlans" element={<Layout><Vlans /></Layout>} />
            <Route path="/security" element={<Layout><Security /></Layout>} />
            <Route path="/assurance" element={<Layout><Assurance /></Layout>} />
            <Route path="/fault-lab" element={<Layout><FaultLab /></Layout>} />
            <Route path="/reports" element={<Layout><Reports /></Layout>} />
            <Route path="/requirements" element={<Layout><Requirements /></Layout>} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </DemoProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
