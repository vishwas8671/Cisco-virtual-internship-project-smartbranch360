import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Key, Lock } from 'lucide-react';

interface SecurityRule {
  source: string;
  destination: string;
  protocol: string;
  action: string;
  reason: string;
}

export const Security: React.FC = () => {
  const [rules, setRules] = useState<SecurityRule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:8000/api/security-rules')
      .then(res => res.json())
      .then(data => {
        setRules(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Security Access Control Matrix" 
        description="Logical firewall rule configurations applied to router subinterfaces and VTY lines to isolate networks and restrict admin SSH capabilities."
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading security parameters...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Rules Table */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-700/50 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">Access Control Rules</h3>
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Interface Inbound Bindings</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="px-5 py-4">Source</th>
                    <th className="px-5 py-4">Destination</th>
                    <th className="px-5 py-4">Protocol</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 text-slate-700 dark:text-slate-300">
                  {rules.map((rule, idx) => {
                    const isDeny = rule.action === 'DENY';
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {rule.source.includes('10') ? 'VLAN 10 (Employee)' : rule.source.includes('20') ? 'VLAN 20 (Guest)' : rule.source.includes('99') ? 'VLAN 99 (Management)' : rule.source}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {rule.destination.includes('30') ? 'VLAN 30 (Servers)' : rule.destination.includes('99') ? 'VLAN 99 (Management)' : rule.destination}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono font-bold text-[10px] uppercase text-blue-500">
                          {rule.protocol}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              isDeny 
                                ? 'bg-red-500/10 text-red-500 border border-red-200/20' 
                                : 'bg-emerald-500/10 text-emerald-500 border border-emerald-200/20'
                            }`}>
                              {rule.action}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Policy Explanations Column */}
          <div className="space-y-6">
            {/* Rules context card */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-500" />
                Security Policies Explanations
              </h3>
              <div className="space-y-4">
                {rules.map((rule, idx) => (
                  <div key={idx} className="text-xs space-y-1">
                    <p className="font-bold text-slate-700 dark:text-slate-350">
                      {rule.source} → {rule.destination} ({rule.action})
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">{rule.reason}</p>
                    {idx < rules.length - 1 && <div className="border-b border-slate-100 dark:border-slate-700/40 pt-2" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Access control standard notes */}
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-500" />
                CLI Deployment Context
              </h4>
              <div className="space-y-2.5 text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                <p>
                  <strong>Extended ACL 102 (GUEST_INBOUND)</strong>: Applied <code>in</code> on interface <code>GigabitEthernet0/1.20</code> on Router-R1 to restrict guest access.
                </p>
                <p>
                  <strong>Standard ACL 99 (SSH_ACCESS)</strong>: Applied <code>in</code> on lines <code>vty 0 4</code> on network nodes to restrict SSH.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
