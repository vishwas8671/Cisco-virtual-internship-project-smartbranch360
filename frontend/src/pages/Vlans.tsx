import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Search, Filter, RefreshCw } from 'lucide-react';

interface VlanPlan {
  vlan_id: number;
  name: string;
  subnet: string;
  gateway: string;
  status: string;
  purpose: string;
  dhcp_range: string;
  dns: string;
  security_policy: string;
}

export const Vlans: React.FC = () => {
  const [vlans, setVlans] = useState<VlanPlan[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const fetchVlans = async () => {
    setLoading(true);
    try {
      const resStatus = await fetch('http://localhost:8000/api/vlans');
      const vlansStatus = await resStatus.json();
      
      const resReqs = await fetch('http://localhost:8000/api/requirements');
      const reqs = await resReqs.json();
      
      // Combine requirement plan details with live health status
      const combined = reqs.vlans.map((v: any) => {
        const live = vlansStatus.find((ls: any) => ls.vlan_id === v.id);
        
        let purpose = "";
        let security = "";
        if (v.id === 10) {
          purpose = "Employee workstations and corporate devices";
          security = "Allow Server access, Allow Internet access, Block SSH to network infrastructure";
        } else if (v.id === 20) {
          purpose = "Guest Wi-Fi network and untrusted endpoint traffic";
          security = "Allow Internet access, Block Server access, Block Management network access";
        } else if (v.id === 30) {
          purpose = "Local network servers (DNS, databases, internal hosting)";
          security = "Isolate from Guest subnet, Allow Employee inbound traffic";
        } else if (v.id === 99) {
          purpose = "Network infrastructure management and engineering access";
          security = "Allowed SSH target, Restricted access from standard employee subnets";
        }

        return {
          vlan_id: v.id,
          name: v.name,
          subnet: v.subnet,
          gateway: v.gateway,
          status: live?.status || 'Healthy',
          purpose: purpose,
          dhcp_range: v.dhcp_range || 'Static Addressing (No Pool)',
          dns: v.dns,
          security_policy: security
        };
      });

      setVlans(combined);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVlans();
  }, []);

  const filteredVlans = vlans.filter(v => {
    const matchesSearch = v.name.toLowerCase().includes(search.toLowerCase()) || 
                          v.subnet.includes(search) || 
                          v.vlan_id.toString().includes(search);
    const matchesFilter = statusFilter === 'ALL' || v.status.toUpperCase() === statusFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      <PageHeader 
        title="VLAN & IP Addressing Plan" 
        description="Comprehensive addressing schema defining subnets, gateways, DHCP allocation pools, DNS forwarders, and security isolation rules."
        action={
          <button
            onClick={fetchVlans}
            className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-950 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        }
      />

      {/* Filters bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-sm">
        <div className="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 max-w-sm flex-1">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by VLAN ID, Name, or Subnet..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-0 outline-none text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 flex-1"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-slate-500 font-semibold uppercase">Status Filter:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 outline-none font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="HEALTHY">Healthy</option>
            <option value="WARNING">Warning</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
      </div>

      {/* Grid of details cards */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading VLAN specifications...</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-750 bg-slate-50 dark:bg-slate-900/60 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="px-5 py-4">VLAN</th>
                  <th className="px-5 py-4">Subnet Addressing</th>
                  <th className="px-5 py-4">DHCP Range & Pools</th>
                  <th className="px-5 py-4">Primary DNS</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {filteredVlans.map((v) => (
                  <React.Fragment key={v.vlan_id}>
                    {/* Row Main Info */}
                    <tr className="bg-slate-50/10 dark:bg-slate-850/10 text-slate-800 dark:text-slate-200">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-750 flex items-center justify-center font-mono font-bold text-blue-500">
                            {v.vlan_id}
                          </span>
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-100">{v.name}</p>
                            <p className="text-[10px] text-slate-400 font-medium mt-0.5">{v.purpose}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-mono leading-relaxed">
                          <p className="font-bold text-slate-700 dark:text-slate-300">Subnet: {v.subnet}</p>
                          <p className="text-[10px] text-slate-400">Gateway: {v.gateway}</p>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-mono leading-relaxed">
                          <p className="font-semibold text-slate-700 dark:text-slate-300">{v.dhcp_range}</p>
                          <p className="text-[10px] text-slate-400">
                            {v.dhcp_range.includes('Static') ? 'Static Reservation' : 'Router DHCP Pool'}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono bg-slate-50 dark:bg-slate-950 px-2 py-1 rounded border border-slate-150 dark:border-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                          {v.dns}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={v.status as any} />
                      </td>
                    </tr>
                    {/* Row Security Policy Explanations */}
                    <tr className="bg-slate-50/20 dark:bg-slate-900/10 text-[10px]">
                      <td colSpan={5} className="px-5 py-2.5 border-b border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center gap-2">
                          <span className="bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider">
                            Policy Matrix
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">{v.security_policy}</span>
                        </div>
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
