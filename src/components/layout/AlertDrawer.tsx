import React from 'react';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import { useTransit } from '../../context/TransitContext';

export const AlertDrawer: React.FC = () => {
  const {
    alertDrawerOpen,
    setAlertDrawerOpen,
    incidents,
    setSelectedIncidentId,
    setActivePage,
  } = useTransit();

  if (!alertDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[950] flex justify-end bg-slate-900/30">
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 h-full border-l border-[#E2E8F0] dark:border-slate-800 flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Centre d'alertes et diagnostics"
      >
        <div className="h-[52px] px-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#D97706]" />
            <h2 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100">
              File d’alertes et diagnostics ({incidents.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAlertDrawerOpen(false)}
            aria-label="Fermer le panneau d'alertes"
            className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
          {incidents.map((inc) => (
            <div key={inc.id} className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-slate-400">
                <span className="font-mono uppercase">{inc.priority}</span>
                <span>{inc.timestampLabel}</span>
              </div>
              <div className="font-medium text-[13px] text-[#142B38] dark:text-slate-100">
                {inc.title}
              </div>
              <p className="text-[12px] text-[#64748B] dark:text-slate-300 leading-snug">
                {inc.summary}
              </p>
              <div className="pt-1 flex items-center justify-between text-[11.5px]">
                <span className="text-[#64748B] dark:text-slate-400">{inc.source}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIncidentId(inc.id);
                    setActivePage('incidents');
                    setAlertDrawerOpen(false);
                  }}
                  className="text-[#087F73] font-medium flex items-center gap-1 hover:underline"
                >
                  Examiner <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
