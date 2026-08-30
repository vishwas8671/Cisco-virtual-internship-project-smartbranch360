import React from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  description?: string;
  statusColor?: 'emerald' | 'amber' | 'red' | 'blue' | 'purple';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon,
  description,
  statusColor = 'blue'
}) => {
  const colorMap = {
    emerald: 'border-emerald-500/25 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5',
    amber: 'border-amber-500/25 text-amber-600 dark:text-amber-400 bg-amber-500/5',
    red: 'border-red-500/25 text-red-600 dark:text-red-400 bg-red-500/5',
    blue: 'border-blue-500/25 text-blue-600 dark:text-blue-400 bg-blue-500/5',
    purple: 'border-purple-500/25 text-purple-600 dark:text-purple-400 bg-purple-500/5',
  };

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg p-5 shadow-sm transition-all duration-200">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2 font-mono">{value}</h3>
        </div>
        {icon && (
          <div className={`p-2.5 rounded-lg border ${colorMap[statusColor]}`}>
            {icon}
          </div>
        )}
      </div>
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 flex items-center gap-1">
          {description}
        </p>
      )}
    </div>
  );
};
