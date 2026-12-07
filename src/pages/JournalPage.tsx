import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { AuditEntry } from '../types/transit';

export const JournalPage: React.FC = () => {
  const { auditLog, resetLocalData } = useTransit();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | AuditEntry['type']>('all');
  const [selectedId, setSelectedId] = useState<string | null>(auditLog[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLog.filter((a) => {
      if (typeFilter !== 'all' && a.type !== typeFilter) return false;
      if (!q) return true;
      return (
        a.summary.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        (a.lineId ?? '').toLowerCase().includes(q) ||
        (a.vehicleId ?? '').toLowerCase().includes(q)
      );
    });
  }, [auditLog, search, typeFilter]);

  const activeEntry = filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  const exportCsv = () => {
    const header = 'id,timestamp,source,type,line_id,vehicle_id,summary,status,operator_role';
    const rows = filtered.map((e) =>
      [
        e.id,
        e.timestamp,
        `"${e.source.replace(/"/g, '""')}"`,
        e.type,
        e.lineId ?? '',
        e.vehicleId ?? '',
        `"${e.summary.replace(/"/g, '""')}"`,
        `"${e.status}"`,
        `"${e.operatorRole}"`,
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'journal_exploitation_casa.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 min-h-0 flex bg-[#F5F7F9] dark:bg-slate-950 overflow-hidden">
      <div className="flex-1 min-w-0 flex flex-col bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800">
        <div className="p-3 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer par événement, ligne, véhicule..."
                aria-label="Rechercher dans le journal d'exploitation"
                className="w-full h-8 pl-8 pr-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800"
              />
            </div>
            <select
              aria-label="Type d'événement"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | AuditEntry['type'])}
              className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="all">Tous types ({auditLog.length})</option>
              <option value="regulation">Régulation</option>
              <option value="planification">Planification</option>
              <option value="incident">Incident</option>
              <option value="simulation">Simulation</option>
              <option value="import">Import</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              Exporter CSV
            </button>
            <button
              type="button"
              onClick={resetLocalData}
              className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[#DC2626] font-medium flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser (local)
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="sticky top-0 bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
              <tr>
                <th className="py-2 px-3">Horodatage</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Ligne / Véhicule</th>
                <th className="py-2 px-3">Décision / Événement</th>
                <th className="py-2 px-3">Statut</th>
                <th className="py-2 px-3">Rôle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {filtered.map((entry) => (
                <tr
                  key={entry.id}
                  onClick={() => setSelectedId(entry.id)}
                  className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                    activeEntry?.id === entry.id ? 'bg-teal-50/70 dark:bg-teal-950/25' : ''
                  }`}
                >
                  <td className="py-2 px-3 font-mono text-[11px] whitespace-nowrap text-[#64748B]">
                    {entry.timestamp}
                  </td>
                  <td className="py-2 px-3 uppercase font-mono text-[11px]">{entry.type}</td>
                  <td className="py-2 px-3 font-mono text-[11.5px]">
                    {[entry.lineId, entry.vehicleId].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td className="py-2 px-3 font-medium text-[#142B38] dark:text-slate-100">
                    {entry.summary}
                  </td>
                  <td className="py-2 px-3 text-[#087F73] font-medium">{entry.status}</td>
                  <td className="py-2 px-3 text-[#64748B]">{entry.operatorRole}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Pane */}
      <aside className="w-[340px] shrink-0 bg-white dark:bg-slate-900 p-4 space-y-3 overflow-y-auto text-[12.5px]">
        <h2 className="font-display font-semibold text-[14px] border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
          Détail de l’entrée d’audit
        </h2>
        {activeEntry ? (
          <div className="space-y-3">
            <div className="font-mono text-[11px] text-[#64748B]">
              {activeEntry.id} · {activeEntry.timestamp}
            </div>
            <div className="font-semibold text-[#142B38] dark:text-slate-100">
              {activeEntry.summary}
            </div>
            <dl className="space-y-1.5 text-[12px] border-t border-[#E2E8F0] dark:border-slate-800 pt-2">
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Source</dt>
                <dd className="font-medium text-right">{activeEntry.source}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Rôle opérateur</dt>
                <dd>{activeEntry.operatorRole}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Statut</dt>
                <dd className="font-semibold text-[#087F73]">{activeEntry.status}</dd>
              </div>
              {activeEntry.beforeValue && (
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">Avant</dt>
                  <dd className="font-mono">{activeEntry.beforeValue}</dd>
                </div>
              )}
              {activeEntry.afterValue && (
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">Après</dt>
                  <dd className="font-mono">{activeEntry.afterValue}</dd>
                </div>
              )}
            </dl>
            {activeEntry.rationale && (
              <div className="p-2.5 rounded bg-[#F5F7F9] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800 text-[12px] text-[#64748B] dark:text-slate-300">
                <div className="font-semibold text-[#142B38] dark:text-slate-200 mb-0.5">
                  Justification
                </div>
                {activeEntry.rationale}
              </div>
            )}
            <div className="text-[11px] text-[#64748B]">
              Persistance locale via <code className="font-mono">localStorage</code> (aucune modification du réseau réel).
            </div>
          </div>
        ) : (
          <div className="text-[#64748B]">Aucune entrée sélectionnée.</div>
        )}
      </aside>
    </div>
  );
};
