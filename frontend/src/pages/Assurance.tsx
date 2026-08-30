import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Play, Terminal, ChevronDown, ChevronUp } from 'lucide-react';

interface CheckResult {
  status: string;
  check_name: string;
  device: string;
  evidence: string;
  expected: string;
  actual: string;
  severity: string;
  recommendation?: string;
}

interface ValidationRun {
  score: number;
  total_checks: number;
  passed_checks: number;
  failed_checks: number;
  warnings: number;
  results: CheckResult[];
}

export const Assurance: React.FC = () => {
  const [run, setRun] = useState<ValidationRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedCheck, setExpandedCheck] = useState<number | null>(null);

  const executeScan = async (triggerScan: boolean = false) => {
    setLoading(true);
    try {
      const endpoint = triggerScan ? 'http://localhost:8000/api/validate' : 'http://localhost:8000/api/validate/history';
      const res = await fetch(endpoint, { method: triggerScan ? 'POST' : 'GET' });
      const data = await res.json();
      
      if (triggerScan) {
        setRun(data);
      } else {
        // GET returns a history list; select the latest entry or trigger validation if list is empty
        if (data.length > 0) {
          setRun(data[0]);
        } else {
          // No history, trigger first validation
          const postRes = await fetch('http://localhost:8000/api/validate', { method: 'POST' });
          const postData = await postRes.json();
          setRun(postData);
        }
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    executeScan(false);
  }, []);

  const toggleCheck = (idx: number) => {
    setExpandedCheck(prev => (prev === idx ? null : idx));
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Network Configuration Assurance" 
        description="Run automated audits against Cisco IOS configurations using the Python-based assurance validator to detect drifts from site-spec requirements."
        action={
          <button
            onClick={() => executeScan(true)}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white font-semibold text-xs rounded-lg shadow transition"
          >
            <Play className={`w-4 h-4 ${loading ? 'animate-pulse' : ''}`} />
            Run Compliance Scan
          </button>
        }
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Running parsing validator engine...</p>
        </div>
      ) : run ? (
        <div className="space-y-6">
          {/* Summary Panel */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-slate-900 dark:bg-slate-950 flex items-center justify-center border-2 border-blue-500">
                <span className="font-mono text-xl font-bold text-blue-500">{run.score}%</span>
              </div>
              <div>
                <h3 className="font-bold text-slate-850 dark:text-slate-100">Assurance Audit Score</h3>
                <p className="text-xs text-slate-400 mt-0.5">Proportional rating of compliance validations</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 text-center text-xs border-l border-slate-100 dark:border-slate-700/80 pl-6">
              <div>
                <p className="text-slate-400 font-medium">Passed</p>
                <p className="text-xl font-bold text-emerald-500 mt-1">{run.passed_checks}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Warnings</p>
                <p className="text-xl font-bold text-amber-500 mt-1">{run.warnings}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Critical</p>
                <p className="text-xl font-bold text-red-500 mt-1">{run.failed_checks}</p>
              </div>
            </div>
          </div>

          {/* Validation Checks List */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-700/50">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">Validation Checks Results</h3>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {run.results.map((result, idx) => {
                const isOpen = expandedCheck === idx;
                const isPass = result.status === 'PASS';
                
                return (
                  <div key={idx} className="transition-all duration-150">
                    {/* Check Row */}
                    <button
                      onClick={() => toggleCheck(idx)}
                      className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-950/20 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="mt-0.5 shrink-0">
                          <StatusBadge status={result.status as any} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {result.check_name}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Device: <span className="font-semibold text-slate-500 dark:text-slate-350">{result.device}</span> • Severity: {result.severity}
                          </p>
                        </div>
                      </div>
                      <div className="text-slate-400">
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {/* Expand Details */}
                    {isOpen && (
                      <div className="bg-slate-50 dark:bg-slate-900/60 p-5 border-t border-b border-slate-100 dark:border-slate-800 space-y-4 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Expected Schema</span>
                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1 font-sans">{result.expected}</p>
                          </div>
                          <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 rounded">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Actual Parsed Configuration</span>
                            <p className={`text-xs font-bold mt-1 font-sans ${isPass ? 'text-emerald-500' : 'text-red-500'}`}>{result.actual}</p>
                          </div>
                        </div>

                        {/* Evidence extracted CLI snippet */}
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Extracted Running CLI Evidence</span>
                          <div className="bg-slate-950 text-slate-300 p-3 rounded font-mono text-[10px] leading-relaxed overflow-x-auto mt-1 border border-slate-800">
                            <pre>{result.evidence}</pre>
                          </div>
                        </div>

                        {/* Suggested Remediation Fix */}
                        {!isPass && result.recommendation && (
                          <div className="p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200/50 dark:border-red-900/30 rounded-lg text-slate-700 dark:text-slate-300">
                            <h4 className="font-bold flex items-center gap-1.5 text-xs text-red-700 dark:text-red-400 mb-2">
                              <Terminal className="w-4 h-4 shrink-0" />
                              Suggested CLI Remediation Script
                            </h4>
                            <p className="text-[11px] mb-2 leading-relaxed text-slate-500 dark:text-slate-400">
                              Paste the following configuration blocks onto the device terminal CLI to repair:
                            </p>
                            <pre className="bg-slate-950 text-slate-300 p-3 rounded font-mono text-[10px] leading-relaxed overflow-x-auto border border-slate-850">
                              {result.recommendation}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg">
          <p className="text-slate-500">No validation runs completed yet. Click "Run Compliance Scan" to start.</p>
        </div>
      )}
    </div>
  );
};
