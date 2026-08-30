import React, { useState, useEffect } from 'react';
import { X, Network, FileCode, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

interface DetailDrawerProps {
  deviceId: string | null;
  onClose: () => void;
}

interface DeviceConfig {
  device_id: string;
  device_name: string;
  config_content: string;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({ deviceId, onClose }) => {
  const [deviceConfig, setDeviceConfig] = useState<DeviceConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  useEffect(() => {
    if (!deviceId) return;
    setLoading(true);
    setShowConfig(false);
    fetch(`http://localhost:8000/api/devices/${deviceId}/config`)
      .then(res => res.json())
      .then(data => {
        setDeviceConfig(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [deviceId]);

  if (!deviceId) return null;

  // Static metadata definitions for details representation
  const deviceMetadata: Record<string, any> = {
    R1: {
      type: "Core Router",
      interfaces: [
        { name: "GigabitEthernet0/0 (WAN)", ip: "203.0.113.2/30", nat: "Outside", acl: "None" },
        { name: "GigabitEthernet0/1.10 (Employee)", ip: "10.10.10.1/24", nat: "Inside", acl: "EMPLOYEE_INBOUND" },
        { name: "GigabitEthernet0/1.20 (Guest)", ip: "10.10.20.1/24", nat: "Inside", acl: "GUEST_INBOUND" },
        { name: "GigabitEthernet0/1.30 (Server)", ip: "10.10.30.1/24", nat: "Inside", acl: "None" },
        { name: "GigabitEthernet0/1.99 (Management)", ip: "10.10.99.1/24", nat: "None", acl: "None" }
      ],
      features: ["DHCP Server (EMPLOYEE_POOL, GUEST_POOL)", "NAT Overload", "Inter-VLAN Routing (ROAS)", "SSH Enabled", "Inbound ACL Firewall"],
      uptime: "14 days, 3 hours, 21 minutes"
    },
    SW1: {
      type: "Core Catalyst Switch",
      interfaces: [
        { name: "GigabitEthernet0/1 (Trunk to R1)", mode: "Trunk", allowed: "10,20,30,99" },
        { name: "GigabitEthernet0/2 (Trunk to SW2)", mode: "Trunk", allowed: "10,20,30,99" },
        { name: "FastEthernet0/10 (to Server SRV1)", mode: "Access", vlan: "30" },
        { name: "Vlan99 SVI (Management IP)", ip: "10.10.99.2/24", mode: "Static" }
      ],
      features: ["VLAN Definition (10, 20, 30, 99)", "802.1Q Trunking", "Spanning Tree Protocol (PVST+)", "Management Access (SSH)"],
      uptime: "32 days, 1 hour, 44 minutes"
    },
    SW2: {
      type: "Access Catalyst Switch",
      interfaces: [
        { name: "GigabitEthernet0/2 (Trunk to SW1)", mode: "Trunk", allowed: "10,20,30,99" },
        { name: "FastEthernet0/1 (to Employee PC1)", mode: "Access", vlan: "10" },
        { name: "FastEthernet0/2 (to Employee PC2)", mode: "Access", vlan: "10" },
        { name: "FastEthernet0/4 (to Wireless AP1)", mode: "Access", vlan: "20" },
        { name: "FastEthernet0/8 (to Management PC)", mode: "Access", vlan: "99" },
        { name: "Vlan99 SVI (Management IP)", ip: "10.10.99.3/24", mode: "Static" }
      ],
      features: ["VLAN Access Ports Assignment", "Trunk uplink link", "PortFast enabled", "SSH administrative client restriction"],
      uptime: "32 days, 1 hour, 40 minutes"
    },
    SRV1: {
      type: "Local Corporate Server",
      ip: "10.10.30.10/24",
      gateway: "10.10.30.1",
      services: ["DNS Resolver (Port 53)", "HTTP Web Server (Port 80)", "SQL Database (Port 1433)"],
      status: "Online",
      uptime: "90 days, 18 hours"
    },
    AP1: {
      type: "Aironet Wireless AP",
      ip: "10.10.99.4/24 (Management)",
      ssid: "SmartBranch-Guest",
      vlan: "VLAN 20 (Guest Bridge)",
      uptime: "14 days, 2 hours"
    }
  };

  const meta = deviceMetadata[deviceId];

  return (
    <div className="fixed inset-y-0 right-0 w-[450px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-40 flex flex-col no-print">
      {/* Drawer Header */}
      <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Network className="w-5 h-5 text-blue-500" />
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100">
              {deviceConfig?.device_name || deviceId}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {meta?.type || 'Endpoint Device'}
            </p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading configurations...</p>
          </div>
        ) : (
          <>
            {/* Health / Uptime */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Uptime</span>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5 truncate">{meta?.uptime || 'N/A'}</p>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Status</span>
                <div className="mt-0.5">
                  <StatusBadge status="Online" />
                </div>
              </div>
            </div>

            {/* IP addressing details */}
            {meta?.ip && (
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Addressing</span>
                <p className="text-sm font-mono font-semibold text-slate-700 dark:text-slate-200 mt-0.5">IP: {meta.ip}</p>
                {meta.gateway && <p className="text-xs text-slate-500 mt-0.5">Gateway: {meta.gateway}</p>}
              </div>
            )}

            {/* Features / Roles */}
            {meta?.features && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Capabilities</h4>
                <ul className="space-y-1.5">
                  {meta.features.map((feat: string, idx: number) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Services (Server Specific) */}
            {meta?.services && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Running Services</h4>
                <ul className="space-y-1.5">
                  {meta.services.map((srv: string, idx: number) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      {srv}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Interfaces List */}
            {meta?.interfaces && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-3">
                  Interface Profiles
                </h4>
                <div className="space-y-2.5">
                  {meta.interfaces.map((inf: any, idx: number) => (
                    <div 
                      key={idx} 
                      className="p-3 border border-slate-100 dark:border-slate-800 rounded-lg hover:bg-slate-50/50 dark:hover:bg-slate-950/40 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{inf.name}</p>
                        {inf.mode && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase">
                            {inf.mode}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {inf.ip && <div>IP: {inf.ip}</div>}
                        {inf.nat && <div>NAT: {inf.nat}</div>}
                        {inf.vlan && <div>VLAN: {inf.vlan}</div>}
                        {inf.allowed && <div>Allowed VLANs: {inf.allowed}</div>}
                        {inf.acl && inf.acl !== "None" && (
                          <div className="col-span-2 text-amber-600 dark:text-amber-400 flex items-center gap-1 font-sans">
                            <AlertTriangle className="w-3 h-3" />
                            ACL: {inf.acl}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Configuration Viewer Section */}
            {deviceConfig && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setShowConfig(!showConfig)}
                  className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-750 transition-colors text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-blue-500" />
                    {showConfig ? 'Hide Running Configuration' : 'View Running Configuration'}
                  </span>
                  <span>{showConfig ? '▼' : '►'}</span>
                </button>

                {showConfig && (
                  <div className="mt-3 bg-slate-950 text-slate-300 p-4 rounded-lg font-mono text-[10px] leading-relaxed overflow-x-auto max-h-[300px] border border-slate-800">
                    <pre className="whitespace-pre-wrap">{deviceConfig.config_content}</pre>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
