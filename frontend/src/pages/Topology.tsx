import React, { useState, useEffect } from 'react';
import ReactFlow, { 
  MiniMap, Controls, Background, type Node, type Edge 
} from 'reactflow';
import 'reactflow/dist/style.css';
import { PageHeader } from '../components/PageHeader';
import { DetailDrawer } from '../components/DetailDrawer';
import { Network, Cloud, HardDrive, Smartphone, Monitor } from 'lucide-react';

// Custom Node styles
const nodeStyles = {
  router: "px-4 py-3 rounded-lg border bg-slate-800 border-blue-500 text-white font-semibold flex items-center gap-2.5 shadow-md min-w-[150px]",
  switch: "px-4 py-3 rounded-lg border bg-slate-800 border-indigo-500 text-white font-semibold flex items-center gap-2.5 shadow-md min-w-[150px]",
  server: "px-4 py-3 rounded-lg border bg-slate-800 border-emerald-500 text-white font-semibold flex items-center gap-2.5 shadow-md min-w-[150px]",
  ap: "px-4 py-3 rounded-lg border bg-slate-800 border-amber-500 text-white font-semibold flex items-center gap-2.5 shadow-md min-w-[150px]",
  cloud: "px-4 py-3 rounded-lg border bg-slate-850 border-sky-500 text-white font-semibold flex items-center gap-2.5 shadow-md min-w-[150px] justify-center rounded-full",
  endpoint: "px-3 py-2 rounded-lg border bg-slate-900 border-slate-700 text-slate-300 text-xs font-medium flex items-center gap-2 shadow min-w-[110px]"
};

export const Topology: React.FC = () => {
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [activeFault, setActiveFault] = useState<number>(0);

  useEffect(() => {
    fetch('http://localhost:8000/api/status')
      .then(res => res.json())
      .then(data => {
        setActiveFault(data.active_fault);
      })
      .catch(err => console.error(err));
  }, []);

  // Set up node structures
  const initialNodes: Node[] = [
    {
      id: 'Internet',
      type: 'input',
      data: { 
        label: (
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-sky-400" />
            <span>WAN / Cloud</span>
          </div>
        ) 
      },
      position: { x: 300, y: 30 },
      className: nodeStyles.cloud
    },
    {
      id: 'R1',
      data: { 
        label: (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-blue-400" />
              <span>Router-R1</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5">10.10.99.1</span>
          </div>
        ) 
      },
      position: { x: 300, y: 140 },
      className: nodeStyles.router
    },
    {
      id: 'SW1',
      data: { 
        label: (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-indigo-400" />
              <span>Switch-SW1</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5">10.10.99.2</span>
          </div>
        ) 
      },
      position: { x: 300, y: 260 },
      className: nodeStyles.switch
    },
    {
      id: 'SW2',
      data: { 
        label: (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-indigo-400" />
              <span>Switch-SW2</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5">10.10.99.3</span>
          </div>
        ) 
      },
      position: { x: 100, y: 380 },
      className: nodeStyles.switch
    },
    {
      id: 'SRV1',
      data: { 
        label: (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-emerald-400" />
              <span>Server-SRV1</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5">10.10.30.10</span>
          </div>
        ) 
      },
      position: { x: 500, y: 380 },
      className: nodeStyles.server
    },
    {
      id: 'AP1',
      data: { 
        label: (
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-amber-400" />
              <span>AP-AP1</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5">10.10.99.4</span>
          </div>
        ) 
      },
      position: { x: -60, y: 480 },
      className: nodeStyles.ap
    },
    // Endpoints
    {
      id: 'EMP-PC01',
      data: { 
        label: (
          <div className="flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-slate-400" />
            <div className="text-[9px] text-left leading-none">
              <p className="font-bold">EMP-PC01</p>
              <p className="text-[7px] text-slate-500">VLAN 10</p>
            </div>
          </div>
        ) 
      },
      position: { x: 120, y: 520 },
      className: nodeStyles.endpoint
    },
    {
      id: 'EMP-PC02',
      data: { 
        label: (
          <div className="flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-slate-400" />
            <div className="text-[9px] text-left leading-none">
              <p className="font-bold">EMP-PC02</p>
              <p className="text-[7px] text-slate-500">VLAN 10</p>
            </div>
          </div>
        ) 
      },
      position: { x: 250, y: 520 },
      className: nodeStyles.endpoint
    },
    {
      id: 'GUEST-PC01',
      data: { 
        label: (
          <div className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-slate-400" />
            <div className="text-[9px] text-left leading-none">
              <p className="font-bold">GUEST-PC01</p>
              <p className="text-[7px] text-slate-500">VLAN 20</p>
            </div>
          </div>
        ) 
      },
      position: { x: -160, y: 600 },
      className: nodeStyles.endpoint
    },
    {
      id: 'GUEST-PC02',
      data: { 
        label: (
          <div className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-slate-400" />
            <div className="text-[9px] text-left leading-none">
              <p className="font-bold">GUEST-PC02</p>
              <p className="text-[7px] text-slate-500">VLAN 20</p>
            </div>
          </div>
        ) 
      },
      position: { x: -30, y: 600 },
      className: nodeStyles.endpoint
    },
    {
      id: 'MGMT-PC01',
      data: { 
        label: (
          <div className="flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-slate-400" />
            <div className="text-[9px] text-left leading-none">
              <p className="font-bold">MGMT-PC</p>
              <p className="text-[7px] text-slate-500">VLAN 99</p>
            </div>
          </div>
        ) 
      },
      position: { x: 380, y: 520 },
      className: nodeStyles.endpoint
    }
  ];

  // Adjust edges colors/styling based on active faults
  const getEdgeStyle = (edgeId: string) => {
    // Fault 2 affects SW1 to SW2 guest trunk connectivity (Link SW1 -> SW2)
    if (activeFault === 2 && edgeId === 'SW1-SW2') {
      return { stroke: '#ef4444', strokeWidth: 3 };
    }
    // Default edge style
    return { stroke: '#64748b', strokeWidth: 2 };
  };

  const isAnimated = (edgeId: string) => {
    // If NAT fault is active, disable internet WAN flow animation
    if (activeFault === 5 && edgeId === 'Internet-R1') {
      return false;
    }
    // If VLAN 20 trunk broken, disable AP1 connection flows
    if (activeFault === 2 && (edgeId === 'SW1-SW2' || edgeId === 'SW2-AP1')) {
      return false;
    }
    return true;
  };

  const initialEdges: Edge[] = [
    { 
      id: 'Internet-R1', 
      source: 'Internet', 
      target: 'R1', 
      animated: isAnimated('Internet-R1'), 
      style: getEdgeStyle('Internet-R1'),
      className: isAnimated('Internet-R1') ? 'animated-edge' : ''
    },
    { 
      id: 'R1-SW1', 
      source: 'R1', 
      target: 'SW1', 
      animated: isAnimated('R1-SW1'),
      style: getEdgeStyle('R1-SW1'),
      className: 'animated-edge' 
    },
    { 
      id: 'SW1-SRV1', 
      source: 'SW1', 
      target: 'SRV1', 
      animated: true, 
      style: { stroke: '#10b981', strokeWidth: 2 },
      className: 'animated-edge' 
    },
    { 
      id: 'SW1-SW2', 
      source: 'SW1', 
      target: 'SW2', 
      animated: isAnimated('SW1-SW2'), 
      style: getEdgeStyle('SW1-SW2'),
      className: isAnimated('SW1-SW2') ? 'animated-edge' : '',
      label: activeFault === 2 ? "VLAN 20 BLOCKED" : "Trunk (802.1Q)",
      labelStyle: { fill: activeFault === 2 ? '#ef4444' : '#64748b', fontWeight: 600, fontSize: 10 }
    },
    // SW2 Access Port nodes
    { id: 'SW2-EMP1', source: 'SW2', target: 'EMP-PC01', style: { stroke: '#475569', strokeWidth: 1.5 } },
    { id: 'SW2-EMP2', source: 'SW2', target: 'EMP-PC02', style: { stroke: '#475569', strokeWidth: 1.5 } },
    { id: 'SW2-MGMT', source: 'SW2', target: 'MGMT-PC01', style: { stroke: '#475569', strokeWidth: 1.5 } },
    
    // Wireless AP nodes
    { 
      id: 'SW2-AP1', 
      source: 'SW2', 
      target: 'AP1', 
      animated: isAnimated('SW2-AP1'),
      style: getEdgeStyle('SW2-AP1'),
      className: isAnimated('SW2-AP1') ? 'animated-edge' : ''
    },
    { id: 'AP1-GUEST1', source: 'AP1', target: 'GUEST-PC01', style: { stroke: '#cbd5e1', strokeDasharray: '3 3' } },
    { id: 'AP1-GUEST2', source: 'AP1', target: 'GUEST-PC02', style: { stroke: '#cbd5e1', strokeDasharray: '3 3' } },
  ];

  const onNodeClick = (_event: React.MouseEvent, node: Node) => {
    // Only allow details drawer for primary network infrastructure nodes
    if (['R1', 'SW1', 'SW2', 'SRV1', 'AP1'].includes(node.id)) {
      setSelectedDevice(node.id);
    } else {
      setSelectedDevice(null);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
      <PageHeader 
        title="Live Network Topology Map" 
        description="Assurance diagram of core router, switches, servers, AP, and active VLAN endpoint trunks. Click infrastructure nodes to view configuration details."
      />
      
      {/* Canvas */}
      <div className="flex-1 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden relative">
        <ReactFlow
          nodes={initialNodes}
          edges={initialEdges}
          onNodeClick={onNodeClick}
          fitView
          minZoom={0.5}
          maxZoom={1.5}
        >
          <Controls />
          <MiniMap 
            nodeColor={(node) => {
              if (node.id === 'R1') return '#3b82f6';
              if (node.id.startsWith('SW')) return '#6366f1';
              if (node.id === 'SRV1') return '#10b981';
              return '#475569';
            }}
            maskColor="rgba(15, 23, 42, 0.08)"
            className="dark:bg-slate-900 bg-white border border-slate-200 dark:border-slate-800"
          />
          <Background color="#cbd5e1" gap={16} size={1} style={{ opacity: 0.1 }} />
        </ReactFlow>

        {/* Legend */}
        <div className="absolute top-4 left-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 shadow-md z-10 space-y-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          <p className="uppercase tracking-wider font-bold mb-1 border-b border-slate-100 dark:border-slate-800 pb-1">Legend</p>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-1.5 bg-blue-500 rounded" />
            <span>Router (ROAS Subinterfaces)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-1.5 bg-indigo-500 rounded" />
            <span>Catalyst Core/Access Switches</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-1.5 bg-emerald-500 rounded" />
            <span>Corporate Server (VLAN 30)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-1.5 bg-amber-500 rounded" />
            <span>Wireless AP (SSID Bridge)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-1.5 bg-slate-600 rounded" />
            <span>Trunks / Access Ethernet</span>
          </div>
          {activeFault === 2 && (
            <div className="flex items-center gap-2 text-red-500 font-bold border-t border-slate-100 dark:border-slate-800 pt-1.5 mt-1.5">
              <span className="w-3.5 h-1.5 bg-red-500 rounded animate-pulse" />
              <span>Link Fault (VLAN Permitting Error)</span>
            </div>
          )}
        </div>
      </div>

      {/* Side Details Drawer */}
      <DetailDrawer 
        deviceId={selectedDevice} 
        onClose={() => setSelectedDevice(null)} 
      />
    </div>
  );
};
