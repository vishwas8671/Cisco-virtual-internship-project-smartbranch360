import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { FileCode, Server, Network } from 'lucide-react';

export const Requirements: React.FC = () => {
  const [reqs, setReqs] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rawYaml, setRawYaml] = useState<string>('');

  useEffect(() => {
    // Fetch parsed json
    fetch('http://localhost:8000/api/requirements')
      .then(res => res.json())
      .then(data => {
        setReqs(data);
        // Serialize back to YAML for raw display purposes, or load it
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });

    // Also fetch raw config file representation or mock it
    setRawYaml(`# SmartBranch 360 Requirements Baseline Specification
site_name: "SmartBranch 360 HQ"

devices:
  - id: "R1"
    name: "Router-R1"
    type: "Router"
    ip: "10.10.99.1"
  - id: "SW1"
    name: "Switch-SW1"
    type: "Switch"
    ip: "10.10.99.2"
  - id: "SW2"
    name: "Switch-SW2"
    type: "Switch"
    ip: "10.10.99.3"

vlans:
  - id: 10
    name: "Employee"
    subnet: "10.10.10.0/24"
    gateway: "10.10.10.1"
    dhcp_pool: "EMPLOYEE_POOL"
  - id: 20
    name: "Guest"
    subnet: "10.10.20.0/24"
    gateway: "10.10.20.1"
    dhcp_pool: "GUEST_POOL"
  - id: 30
    name: "Server"
    subnet: "10.10.30.0/24"
    gateway: "10.10.30.1"
  - id: 99
    name: "Management"
    subnet: "10.10.99.0/24"
    gateway: "10.10.99.1"`);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Parsing YAML specification file...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="YAML Requirements Specification" 
        description="The baseline standard configuration schemas specifying device properties, expected subnets, gateways, NAT configurations, and access security lists."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Parsed requirements summaries */}
        <div className="lg:col-span-2 space-y-6">
          {/* Site name info */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Assured Site Target</h3>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{reqs?.site_name || 'N/A'}</p>
          </div>

          {/* Expected Device Inventory */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-700/40 pb-2">
              <Network className="w-4 h-4 text-blue-500" />
              Expected Infrastructure Devices
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {reqs?.devices?.map((dev: any) => (
                <div key={dev.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-lg">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{dev.name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Type: {dev.type}</p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">Mgmt IP: {dev.ip}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Expected Subnets & Gateways */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-700/40 pb-2">
              <Server className="w-4 h-4 text-indigo-500" />
              VLAN & IP Addressing Specifications
            </h3>
            <div className="space-y-3 pt-1">
              {reqs?.vlans?.map((v: any) => (
                <div key={v.id} className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs p-2.5 rounded border border-slate-100 dark:border-slate-850 hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-mono font-bold">
                      {v.id}
                    </span>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">VLAN {v.id} - {v.name}</p>
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">Subnet Mask: 255.255.255.0 (/24)</p>
                    </div>
                  </div>
                  <div className="font-mono text-left md:text-right leading-normal">
                    <p className="font-semibold text-slate-700 dark:text-slate-350">Subnet: {v.subnet}</p>
                    <p className="text-[10px] text-slate-500">Gateway Interface: {v.gateway}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Raw YAML file viewer */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2">
            <FileCode className="w-4 h-4 text-emerald-500" />
            Baseline YAML Schema
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            This config is loaded by the assurance scan validator to identify any configuration drifts on network devices.
          </p>
          <div className="bg-slate-950 text-slate-300 p-4 rounded-lg font-mono text-[10px] leading-relaxed overflow-x-auto border border-slate-850 max-h-[350px]">
            <pre>{rawYaml}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
