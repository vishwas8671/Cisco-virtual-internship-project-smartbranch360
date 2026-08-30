import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';

type StatusType = 'PASS' | 'WARNING' | 'CRITICAL' | 'Online' | 'Offline' | 'Healthy' | 'Warning' | 'Critical';

interface StatusBadgeProps {
  status: StatusType;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const normStatus = status.toUpperCase();

  if (normStatus === 'PASS' || normStatus === 'ONLINE' || normStatus === 'HEALTHY') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {status}
      </span>
    );
  }

  if (normStatus === 'WARNING') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/50 dark:border-amber-900/30">
        <AlertTriangle className="w-3.5 h-3.5" />
        {status}
      </span>
    );
  }

  if (normStatus === 'CRITICAL' || normStatus === 'OFFLINE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-200/50 dark:border-red-900/30">
        <XCircle className="w-3.5 h-3.5" />
        {status}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200/50 dark:border-blue-900/30">
      <Info className="w-3.5 h-3.5" />
      {status}
    </span>
  );
};
