import React, { createContext, useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export interface TourStep {
  title: string;
  description: string;
  route: string;
  actionLabel?: string;
}

interface DemoContextType {
  isDemoMode: boolean;
  setDemoMode: (val: boolean) => void;
  currentStep: number;
  steps: TourStep[];
  nextStep: () => void;
  prevStep: () => void;
  resetTour: () => void;
  setStep: (stepIndex: number) => void;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

export const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to SmartBranch 360",
    description: "This is a guided presentation tour. Use this panel to walk through the system features. Let's start with the Operations Dashboard.",
    route: "/dashboard",
    actionLabel: "Next Step"
  },
  {
    title: "1. Operations Dashboard",
    description: "Monitor overall network health scoring, device online status, active VLANs, and recent validation run history.",
    route: "/dashboard",
    actionLabel: "Go to Topology"
  },
  {
    title: "2. Live Network Topology",
    description: "Visualize the core topology. Click devices (Router-R1, Switch-SW1, SW2, Wireless AP, Server) to inspect interfaces, IP plans, and settings.",
    route: "/topology",
    actionLabel: "View VLANs & IP Plan"
  },
  {
    title: "3. VLANs & Addressing Schema",
    description: "Inspect subnets, default gateways, static mappings, and DHCP pools. Search and filter to verify IP distribution details.",
    route: "/network/vlans",
    actionLabel: "Verify Security Policies"
  },
  {
    title: "4. Security ACL Policies",
    description: "Check the firewall rules. Verify that guest subnets are denied access to servers and management ranges, while SSH is restricted.",
    route: "/security",
    actionLabel: "Read System Requirements"
  },
  {
    title: "5. Base Network Requirements",
    description: "Review the system YAML requirements template (`smartbranch360.yaml`). The assurance engine uses this standard to check configurations.",
    route: "/requirements",
    actionLabel: "Run Validation Scan"
  },
  {
    title: "6. Configuration Assurance Scans",
    description: "Run automated compliance scans. The Python backend reads current device configurations, runs parses, and reports discrepancies.",
    route: "/assurance",
    actionLabel: "Open Troubleshooting Lab"
  },
  {
    title: "7. Fault Injection Laboratory",
    description: "This laboratory allows you to inject five different configurations faults (wrong gateway, missing trunk VLAN, DHCP error, ACL block, NAT fault).",
    route: "/fault-lab",
    actionLabel: "Inject Fault Scenario"
  },
  {
    title: "8. Troubleshooting: Fault Injection",
    description: "Select a fault card (e.g. 'Missing VLAN on Trunk' or 'ACL Blocking DNS') and click 'Inject Fault' to simulate a live outage.",
    route: "/fault-lab",
    actionLabel: "Verify Impact"
  },
  {
    title: "9. Observe Outage Impact",
    description: "Go to the Assurance page or Topology to see the health score drop, red error warnings, and the detailed diagnostics report.",
    route: "/assurance",
    actionLabel: "Resolve Fault"
  },
  {
    title: "10. Diagnostics & Auto Remediation",
    description: "Return to the Fault Lab, review the evidence, root cause, and suggested Cisco CLI commands. Click 'Apply Fix' to update R1/SW configs.",
    route: "/fault-lab",
    actionLabel: "Verify Healing"
  },
  {
    title: "11. Verify Healing Status",
    description: "Run a validation scan again to see the network health score return to 100/100 and see all checks turn Green.",
    route: "/assurance",
    actionLabel: "Generate Compliance Report"
  },
  {
    title: "12. Export Validation Reports",
    description: "Generate a print-ready report for the client or audit team. You can save as PDF via browser print, or download the raw JSON verification files.",
    route: "/reports",
    actionLabel: "Finish Tour"
  }
];

export const DemoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDemoMode, setDemoModeState] = useState<boolean>(() => {
    return localStorage.getItem('demo_mode') === 'true';
  });
  const [currentStep, setCurrentStep] = useState<number>(0);
  const navigate = useNavigate();

  const setDemoMode = (val: boolean) => {
    setDemoModeState(val);
    localStorage.setItem('demo_mode', String(val));
    if (val) {
      setCurrentStep(0);
      navigate(TOUR_STEPS[0].route);
    }
  };

  const nextStep = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      const nextIdx = currentStep + 1;
      setCurrentStep(nextIdx);
      navigate(TOUR_STEPS[nextIdx].route);
    } else {
      setDemoModeState(false);
      localStorage.setItem('demo_mode', 'false');
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      const prevIdx = currentStep - 1;
      setCurrentStep(prevIdx);
      navigate(TOUR_STEPS[prevIdx].route);
    }
  };

  const setStep = (stepIndex: number) => {
    if (stepIndex >= 0 && stepIndex < TOUR_STEPS.length) {
      setCurrentStep(stepIndex);
      navigate(TOUR_STEPS[stepIndex].route);
    }
  };

  const resetTour = () => {
    setCurrentStep(0);
    navigate(TOUR_STEPS[0].route);
  };

  return (
    <DemoContext.Provider value={{
      isDemoMode,
      setDemoMode,
      currentStep,
      steps: TOUR_STEPS,
      nextStep,
      prevStep,
      resetTour,
      setStep
    }}>
      {children}
    </DemoContext.Provider>
  );
};

export const useDemo = () => {
  const context = useContext(DemoContext);
  if (!context) throw new Error('useDemo must be used within a DemoProvider');
  return context;
};
