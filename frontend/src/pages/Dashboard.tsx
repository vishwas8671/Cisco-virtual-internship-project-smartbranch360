import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Activity,
  Server,
  Shield,
  CheckCircle,
  List,
  ArrowRight
} from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge } from '../components/StatusBadge';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

interface SystemStatus {
  network_health: number;
  devices_online: number;
  total_devices: number;
  vlans_operational: number;
  total_vlans: number;
  security_rules_passing: number;
  total_security_rules: number;
  checks_passing: number;
  total_checks: number;
  active_fault: number;
  last_scan: string;
}

interface Device {
  id: string;
  name: string;
  type: string;
  ip: string;
  status: string;
}

interface Vlan {
  vlan_id: number;
  name: string;
  subnet: string;
  gateway: string;
  status: string;
}

interface SecurityRule {
  source: string;
  destination: string;
  protocol: string;
  action: string;
  reason: string;
}

interface HistoryItem {
  timestamp: string;
  score: number;
}

export const Dashboard: React.FC = () => {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [vlans, setVlans] = useState<Vlan[]>([]);
  const [securityRules, setSecurityRules] = useState<SecurityRule[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      const [
        statusRes,
        devicesRes,
        vlansRes,
        securityRes,
        historyRes
      ] = await Promise.all([
        fetch('/api/status'),
        fetch('/api/devices'),
        fetch('/api/vlans'),
        fetch('/api/security-rules'),
        fetch('/api/validate/history')
      ]);

      if (!statusRes.ok) {
        throw new Error(`Status API failed: ${statusRes.status}`);
      }

      if (!devicesRes.ok) {
        throw new Error(`Devices API failed: ${devicesRes.status}`);
      }

      if (!vlansRes.ok) {
        throw new Error(`VLAN API failed: ${vlansRes.status}`);
      }

      if (!securityRes.ok) {
        throw new Error(`Security API failed: ${securityRes.status}`);
      }

      if (!historyRes.ok) {
        throw new Error(`History API failed: ${historyRes.status}`);
      }

      const statusData = await statusRes.json();
      const devicesData = await devicesRes.json();
      const vlansData = await vlansRes.json();
      const securityData = await securityRes.json();
      const historyData = await historyRes.json();

      setStatus(statusData);
      setDevices(devicesData);
      setVlans(vlansData);
      setSecurityRules(securityData);

      const historyChart = historyData
        .map((h: any) => ({
          timestamp: new Date(h.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          }),
          score: h.score
        }))
        .reverse();

      if (historyChart.length === 0) {
        historyChart.push({
          timestamp: 'Baseline',
          score: 100
        });
      }

      setHistory(historyChart);
      setLoading(false);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const interval = setInterval(fetchData, 8000);

    return () => clearInterval(interval);
  }, []);

  const handleScanNow = async () => {
    setLoading(true);

    try {
      const response = await fetch('/api/validate', {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`Validation API failed: ${response.status}`);
      }

      await fetchData();
    } catch (err) {
      console.error('Compliance scan failed:', err);
      setLoading(false);
    }
  };

  if (loading && !status) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-8rem)] gap-4">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          Gathering network metrics...
        </p>
      </div>
    );
  }

  const getHealthMessage = (score: number) => {
    if (score >= 95) {
      return {
        label: 'Optimal Assurance',
        color: 'text-emerald-500'
      };
    }

    if (score >= 80) {
      return {
        label: 'Degraded State',
        color: 'text-amber-500'
      };
    }

    return {
      label: 'Critical Errors Detected',
      color: 'text-red-500'
    };
  };

  const healthState = getHealthMessage(
    status?.network_health ?? 100
  );

  return (
    <div className="space-y-6">

      {/* Header Summary Panel */}
      <div className="bg-slate-900 text-white rounded-lg p-6 shadow flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-sans">
            Branch Network Assurance Center
          </h2>

          <p className="text-xs text-slate-400 mt-1">
            Site: SmartBranch 360 HQ • Last Compliance Check:{' '}
            {status?.last_scan
              ? new Date(status.last_scan).toLocaleString()
              : 'Just now'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleScanNow}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow transition"
          >
            <Activity className="w-4 h-4" />
            Run Compliance Scan
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

        <MetricCard
          title="Network Health"
          value={`${status?.network_health ?? 0}%`}
          statusColor={
            (status?.network_health ?? 0) >= 90
              ? 'emerald'
              : (status?.network_health ?? 0) >= 70
                ? 'amber'
                : 'red'
          }
          icon={<Activity className="w-5 h-5" />}
          description={healthState.label}
        />

        <MetricCard
          title="Active Devices"
          value={`${status?.devices_online ?? 0} / ${status?.total_devices ?? 0}`}
          statusColor="blue"
          icon={<Server className="w-5 h-5" />}
          description="All core nodes online"
        />

        <MetricCard
          title="Operational VLANs"
          value={`${status?.vlans_operational ?? 0} / ${status?.total_vlans ?? 0}`}
          statusColor={
            status?.vlans_operational === status?.total_vlans
              ? 'emerald'
              : 'red'
          }
          icon={<List className="w-5 h-5" />}
          description="IP ranges defined"
        />

        <MetricCard
          title="Assurance Checks"
          value={`${status?.checks_passing ?? 0} / ${status?.total_checks ?? 0}`}
          statusColor={
            status?.checks_passing === status?.total_checks
              ? 'emerald'
              : 'amber'
          }
          icon={<Shield className="w-5 h-5" />}
          description={`${status?.total_checks
            ? status.total_checks - status.checks_passing
            : 0} warnings / alerts`}
        />

      </div>

      {/* Health Graph + Device Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Health Score History */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">

          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">
              Health Score History
            </h3>

            <span className="text-[10px] text-slate-400 font-semibold uppercase">
              Real-Time Validation Scans
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={history}
                margin={{
                  left: -20,
                  right: 10,
                  top: 10,
                  bottom: 5
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  opacity={0.1}
                />

                <XAxis
                  dataKey="timestamp"
                  stroke="#94a3b8"
                  fontSize={10}
                />

                <YAxis
                  domain={[0, 100]}
                  stroke="#94a3b8"
                  fontSize={10}
                />

                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#f8fafc'
                  }}
                  labelStyle={{
                    fontWeight: 'bold',
                    fontSize: '12px'
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{
                    r: 4,
                    stroke: '#3b82f6',
                    strokeWidth: 2,
                    fill: '#ffffff'
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Device Inventory */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">

          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">
              Device Inventory
            </h3>

            <button
              onClick={() => navigate('/topology')}
              className="text-[10px] text-blue-500 font-bold hover:underline flex items-center gap-0.5"
            >
              Topology
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-700/50">

            {devices.map((dev) => (
              <div
                key={dev.id}
                className="py-3 flex justify-between items-center"
              >
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {dev.name}
                  </p>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    {dev.ip}
                  </p>
                </div>

                <div className="flex items-center gap-2">

                  <span className="text-[10px] bg-slate-100 dark:bg-slate-700/60 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400 font-medium">
                    {dev.type}
                  </span>

                  <StatusBadge status="Online" />

                </div>
              </div>
            ))}

          </div>
        </div>
      </div>

      {/* VLAN Overview + Security Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* VLAN Overview */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">

          <div className="flex justify-between items-center mb-4">

            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">
              VLAN Configuration
            </h3>

            <button
              onClick={() => navigate('/network/vlans')}
              className="text-[10px] text-blue-500 font-bold hover:underline flex items-center gap-0.5"
            >
              IP Plan
              <ArrowRight className="w-3 h-3" />
            </button>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left text-xs">

              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700 text-slate-400 font-semibold uppercase">
                  <th className="py-2.5">VLAN ID</th>
                  <th className="py-2.5">VLAN Name</th>
                  <th className="py-2.5">Subnet</th>
                  <th className="py-2.5">Gateway</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">

                {vlans.map((v) => (
                  <tr
                    key={v.vlan_id}
                    className="text-slate-700 dark:text-slate-300"
                  >
                    <td className="py-3 font-mono font-bold">
                      {v.vlan_id}
                    </td>

                    <td className="py-3 font-semibold">
                      {v.name}
                    </td>

                    <td className="py-3 font-mono text-[11px]">
                      {v.subnet}
                    </td>

                    <td className="py-3 font-mono text-[11px]">
                      {v.gateway}
                    </td>

                    <td className="py-3">
                      <StatusBadge status={v.status as any} />
                    </td>
                  </tr>
                ))}

              </tbody>
            </table>

          </div>
        </div>

        {/* Security Rules Checklist */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">

          <div className="flex justify-between items-center mb-4">

            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider">
              Security Access Matrix
            </h3>

            <button
              onClick={() => navigate('/security')}
              className="text-[10px] text-blue-500 font-bold hover:underline flex items-center gap-0.5"
            >
              Security Policy
              <ArrowRight className="w-3 h-3" />
            </button>

          </div>

          <div className="space-y-3">

            {securityRules.map((rule, idx) => {

              const isBlocked = rule.action === 'DENY';

              const isPass = !(
                status?.active_fault === 4 &&
                rule.source === '20' &&
                rule.protocol === 'UDP'
              );

              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-2.5 rounded border border-slate-100 dark:border-slate-850 hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all"
                >

                  <div className="mt-0.5">

                    {isPass ? (
                      <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                    )}

                  </div>

                  <div className="flex-1">

                    <div className="flex justify-between items-start">

                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">

                        {rule.source === '10'
                          ? 'Employee VLAN 10'
                          : rule.source === '20'
                            ? 'Guest VLAN 20'
                            : rule.source === '99'
                              ? 'Management VLAN 99'
                              : rule.source}

                        <span className="mx-1.5 font-normal text-slate-400">
                          →
                        </span>

                        {rule.destination === '30'
                          ? 'Server VLAN 30'
                          : rule.destination === '99'
                            ? 'Management VLAN 99'
                            : rule.destination}

                      </p>

                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono ${
                          isBlocked
                            ? 'bg-red-500/10 text-red-500'
                            : 'bg-emerald-500/10 text-emerald-500'
                        }`}
                      >
                        {rule.action}
                      </span>

                    </div>

                    <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                      {rule.reason}
                    </p>

                  </div>
                </div>
              );
            })}

          </div>
        </div>
      </div>
    </div>
  );
};