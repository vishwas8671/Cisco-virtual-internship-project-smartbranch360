import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Toast, type ToastType } from '../components/Toast';
import { AlertTriangle, Wrench, ClipboardList } from 'lucide-react';

interface FaultScenario {
  id: number;
  name: string;
  symptom: string;
  root_cause: string;
  recommended_fix: string;
  affected_device: string;
  affected_vlan?: string;
  difficulty: string;
  verification_command: string;
  expected_result: string;
  is_active: boolean;
}

interface LogEntry {
  id: number;
  timestamp: string;
  fault_id: number;
  fault_name: string;
  action: string;
}

export const FaultLab: React.FC = () => {
  const [faults, setFaults] = useState<FaultScenario[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFault, setSelectedFault] = useState<FaultScenario | null>(null);
  
  // Toast notifications state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<ToastType>('success');



  const loadData = async () => {
    try {
      const [faultsRes, logsRes] = await Promise.all([
        fetch('http://localhost:8000/api/faults'),
        fetch('http://localhost:8000/api/troubleshooting-logs')
      ]);
      const faultsData = await faultsRes.json();
      const logsData = await logsRes.json();
      
      setFaults(faultsData);
      setLogs(logsData);
      
      // Keep selected fault details updated
      if (selectedFault) {
        const updated = faultsData.find((f: any) => f.id === selectedFault.id);
        if (updated) setSelectedFault(updated);
      } else if (faultsData.length > 0) {
        setSelectedFault(faultsData[0]);
      }
      
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 8000);
    return () => clearInterval(interval);
  }, [selectedFault]);

  const showToast = (msg: string, type: ToastType) => {
    setToastMessage(msg);
    setToastType(type);
  };

  const handleInjectFault = async (id: number) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/api/faults/${id}/inject`, { method: 'POST' });
      if (res.ok) {
        showToast("Fault injected successfully! The network state is now degraded.", "error");
        // Automatically run validation scan in background to update states
        await fetch('http://localhost:8000/api/validate', { method: 'POST' });
        await loadData();
      } else {
        showToast("Failed to inject fault.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleResolveFault = async (id: number) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/api/faults/${id}/fix`, { method: 'POST' });
      if (res.ok) {
        showToast("Remediation configuration applied! Network healing complete.", "success");
        // Automatically run validation scan in background to restore states
        await fetch('http://localhost:8000/api/validate', { method: 'POST' });
        await loadData();
      } else {
        showToast("Failed to resolve fault.", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error connecting to server.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Interactive Troubleshooting Fault Lab" 
        description="Inject intentional network configuration discrepancies to observe anomalies, examine parsed diagnostic findings, and apply remediation scripts."
      />

      {loading && faults.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading fault scenarios...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Fault List Cards */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider mb-2">Available Scenarios</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {faults.map((fault) => {
                const isSelected = selectedFault?.id === fault.id;
                return (
                  <div 
                    key={fault.id}
                    onClick={() => setSelectedFault(fault)}
                    className={`bg-white dark:bg-slate-800 border rounded-lg p-5 shadow-sm transition-all duration-200 cursor-pointer flex flex-col justify-between h-44 ${
                      fault.is_active 
                        ? 'border-red-500/50 bg-red-500/[0.02] ring-1 ring-red-500/20' 
                        : isSelected 
                          ? 'border-blue-500/50 bg-blue-500/[0.01]' 
                          : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-650'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 line-clamp-1">
                          {fault.id}. {fault.name}
                        </h4>
                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded tracking-wider uppercase ${
                          fault.difficulty === 'High' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                        }`}>
                          {fault.difficulty}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-3">
                        {fault.symptom}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700/50 pt-3 mt-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${fault.is_active ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`} />
                        <span className="text-[9px] font-bold text-slate-400 uppercase">
                          {fault.is_active ? 'FAULT ACTIVE' : 'Healthy'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {fault.is_active ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleResolveFault(fault.id);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] rounded uppercase transition"
                          >
                            <Wrench className="w-3 h-3" />
                            Apply Fix
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleInjectFault(fault.id);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold text-[9px] rounded uppercase transition"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Inject
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Diagnostics Workflow Guide */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-blue-500" />
                Guided Troubleshooting Workflow
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded border border-slate-100 dark:border-slate-850">
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center justify-center mx-auto text-slate-600 dark:text-slate-400">1</span>
                  <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300 mt-2">Select Scenario</p>
                  <p className="text-[8px] text-slate-400 mt-1">Review the symptoms and device impact</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded border border-slate-100 dark:border-slate-850">
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center justify-center mx-auto text-slate-600 dark:text-slate-400">2</span>
                  <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300 mt-2">Inject Drift</p>
                  <p className="text-[8px] text-slate-400 mt-1">Click Inject to modify device running config</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded border border-slate-100 dark:border-slate-850">
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center justify-center mx-auto text-slate-600 dark:text-slate-400">3</span>
                  <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300 mt-2">Run Diagnostics</p>
                  <p className="text-[8px] text-slate-400 mt-1">Scan compliance checks to locate evidence</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded border border-slate-100 dark:border-slate-850">
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center justify-center mx-auto text-slate-600 dark:text-slate-400">4</span>
                  <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300 mt-2">Remediate Link</p>
                  <p className="text-[8px] text-slate-400 mt-1">Apply fix script to restore network health</p>
                </div>
              </div>
            </div>
          </div>

          {/* Fault Detail Sidebar Panel */}
          <div className="space-y-6">
            {selectedFault && (
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">Scenario Specifications</h3>
                  <StatusBadge status={selectedFault.is_active ? 'CRITICAL' : 'Online'} />
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Affected Interface Scope</span>
                    <p className="text-slate-700 dark:text-slate-250 font-semibold mt-0.5">
                      {selectedFault.affected_device} {selectedFault.affected_vlan ? `• ${selectedFault.affected_vlan}` : ''}
                    </p>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Failure Symptom</span>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed mt-0.5">{selectedFault.symptom}</p>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Diagnostic Root Cause</span>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed mt-0.5">{selectedFault.root_cause}</p>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Verification Command (CLI)</span>
                    <pre className="bg-slate-950 text-slate-300 p-2.5 rounded font-mono text-[9px] leading-normal overflow-x-auto mt-1 border border-slate-850">
                      {selectedFault.verification_command}
                    </pre>
                  </div>

                  <div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Expected Operational Output</span>
                    <p className="font-mono text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {selectedFault.expected_result}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Remediation Fix Instructions</span>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-normal mt-0.5 mb-2">{selectedFault.recommended_fix}</p>
                    
                    {selectedFault.is_active && (
                      <button
                        onClick={() => handleResolveFault(selectedFault.id)}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow transition flex items-center justify-center gap-1.5 uppercase"
                      >
                        <Wrench className="w-4 h-4" />
                        Apply Remediation Fix
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Troubleshooting Audit Logs */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">Remediation Audit Logs</h3>
                <span className="text-[9px] text-slate-400 font-semibold uppercase">Latest Actions</span>
              </div>
              
              <div className="divide-y divide-slate-100 dark:divide-slate-700/50 overflow-y-auto max-h-[220px] pr-1">
                {logs.length > 0 ? (
                  logs.map((log) => {
                    const isInject = log.action === 'INJECTED';
                    return (
                      <div key={log.id} className="py-2.5 text-[11px] flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-slate-700 dark:text-slate-300 line-clamp-1">{log.fault_name}</p>
                          <span className="text-[9px] text-slate-400 mt-0.5 inline-block">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase shrink-0 ${
                          isInject ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          {log.action}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-center py-6 text-slate-400 text-xs">No troubleshooting logs recorded.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast feedback */}
      {toastMessage && (
        <Toast 
          message={toastMessage} 
          type={toastType} 
          onClose={() => setToastMessage(null)} 
        />
      )}
    </div>
  );
};
