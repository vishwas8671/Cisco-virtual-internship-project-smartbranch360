import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Printer, Download, ShieldAlert, Award } from 'lucide-react';

interface ReportData {
  title: string;
  timestamp: string;
  health_score: number;
  summary: {
    total_checks: number;
    passed_checks: number;
    failed_checks: number;
    warnings: number;
  };
  active_fault_id: number;
  checks: Array<{
    status: string;
    check_name: string;
    device: string;
    evidence: string;
    expected: string;
    actual: string;
    severity: string;
  }>;
  troubleshooting_logs: Array<{
    id: number;
    timestamp: string;
    fault_id: number;
    fault_name: string;
    action: string;
  }>;
  device_inventory: Array<{
    id: string;
    name: string;
    type: string;
    ip: string;
    status: string;
  }>;
}

export const Reports: React.FC = () => {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/reports');
      const report = await res.json();
      setData(report);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartbranch360-report-${new Date().toISOString().slice(0,10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Compiling validation report...</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6 print-container">
      {/* Action panel header */}
      <PageHeader 
        title="Compliance & Assurance Audit Reports" 
        description="Review compiled audit validation metrics, device inventories, and troubleshooting logs. Export a PDF checklist report or download JSON validation schemas."
        action={
          <div className="flex items-center gap-3 no-print">
            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-950 transition"
            >
              <Download className="w-4 h-4" />
              Download JSON
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow transition"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>
        }
      />

      {/* Printed Header (Hidden on Web Screen, Shown on Print layout) */}
      <div className="hidden print:flex flex-col border-b border-slate-400 pb-6 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">SmartBranch 360 Network Assurance Audit Report</h1>
        <p className="text-xs text-slate-500 mt-1">
          Date Compiled: {new Date(data.timestamp).toLocaleString()} • Scope: CISCO Virtual Internship Submission
        </p>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Score box */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-blue-500/5 text-blue-600 dark:text-blue-400 rounded-lg border border-blue-500/10 shrink-0">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Overall Health Score</span>
            <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono mt-1">{data.health_score} / 100</p>
          </div>
        </div>

        {/* Verification Summary */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 rounded-lg border border-emerald-500/10 shrink-0">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Passed Validations</span>
            <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1">
              {data.summary.passed_checks} / {data.summary.total_checks}
            </p>
          </div>
        </div>

        {/* Audit Details */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm flex items-center gap-5">
          <div className="p-3 bg-red-500/5 text-red-600 dark:text-red-400 rounded-lg border border-red-500/10 shrink-0">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Configuration Errors</span>
            <p className="text-3xl font-bold text-red-500 font-mono mt-1">
              {data.summary.failed_checks} Critical
            </p>
          </div>
        </div>
      </div>

      {/* Infrastructure Node Inventory */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider mb-4">Device Inventory Profile</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold uppercase">
                <th className="py-2.5">Hostname</th>
                <th className="py-2.5">Type</th>
                <th className="py-2.5">Management IP</th>
                <th className="py-2.5">Connectivity Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 text-slate-700 dark:text-slate-300">
              {data.device_inventory.map((dev) => (
                <tr key={dev.id}>
                  <td className="py-3 font-semibold">{dev.name}</td>
                  <td className="py-3">{dev.type}</td>
                  <td className="py-3 font-mono">{dev.ip}</td>
                  <td className="py-3">
                    <StatusBadge status={dev.status as any} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compliance Validations Checklist */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm print-page-break">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider mb-4">Compliance Checks Checklist</h3>
        <div className="space-y-4">
          {data.checks.map((chk, idx) => {
            const isPass = chk.status === 'PASS';
            return (
              <div 
                key={idx} 
                className="p-3 border border-slate-100 dark:border-slate-800 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${isPass ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{chk.check_name}</p>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                    Device: <span className="font-semibold text-slate-500 dark:text-slate-350">{chk.device}</span> • Standard: {chk.expected}
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-3">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 italic">Severity: {chk.severity}</span>
                  <StatusBadge status={chk.status as any} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* System change log history */}
      {data.troubleshooting_logs.length > 0 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm no-print">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider mb-4">Troubleshooting Action Log</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {data.troubleshooting_logs.map((log) => {
              const isInject = log.action === 'INJECTED';
              return (
                <div key={log.id} className="py-3 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{log.fault_name}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{new Date(log.timestamp).toLocaleString()}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                    isInject ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'
                  }`}>
                    {log.action}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
