import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Network, Server, Shield, 
  CheckSquare, AlertTriangle, FileBarChart, FileCode, ShieldAlert
} from 'lucide-react';

interface SidebarProps {
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ className = "" }) => {
  const links = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: 'Live Topology', path: '/topology', icon: <Network className="w-5 h-5" /> },
    { name: 'VLAN & IP Plan', path: '/network/vlans', icon: <Server className="w-5 h-5" /> },
    { name: 'Security Rules', path: '/security', icon: <Shield className="w-5 h-5" /> },
    { name: 'Assurance Scan', path: '/assurance', icon: <CheckSquare className="w-5 h-5" /> },
    { name: 'Fault Lab', path: '/fault-lab', icon: <AlertTriangle className="w-5 h-5" /> },
    { name: 'Validation Reports', path: '/reports', icon: <FileBarChart className="w-5 h-5" /> },
    { name: 'YAML Requirements', path: '/requirements', icon: <FileCode className="w-5 h-5" /> },
  ];

  return (
    <aside className={`w-64 bg-slate-900 border-r border-slate-800 text-slate-400 flex flex-col h-screen fixed left-0 top-0 z-30 no-print ${className}`}>
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
        <div className="bg-blue-600 text-white p-1.5 rounded">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-white font-bold text-lg leading-tight font-sans tracking-tight">SmartBranch 360</h2>
          <span className="text-[10px] text-slate-500 font-medium tracking-wider uppercase">Cisco Assurance</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) => 
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors duration-150 ${
                isActive 
                  ? 'bg-slate-800 text-white border-l-4 border-blue-500 pl-2' 
                  : 'hover:bg-slate-800/50 hover:text-slate-200'
              }`
            }
          >
            {link.icon}
            {link.name}
          </NavLink>
        ))}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-1.5 rounded bg-slate-950/40">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-white">
            OP
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-semibold text-slate-300 truncate">Vishwas - CSE(AIML)</p>
            <p className="text-[10px] text-slate-500 font-medium">ABES Engineering College</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
