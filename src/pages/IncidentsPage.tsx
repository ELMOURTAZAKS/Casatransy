import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { IncidentPriority, IncidentStatus } from '../types/transit';

export const IncidentsPage: React.FC = () => {
  const {
    incidents,
    updateIncident,
    selectedIncidentId,
    setSelectedIncidentId,
    setSelectedLineId,
    setActivePage,
  } = useTransit();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | IncidentPriority>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [newNote, setNewNote] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (priorityFilter !== 'all' && inc.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inc.title.toLowerCase().includes(q) ||
        inc.summary.toLowerCase().includes(q) ||
        (inc.affectedLineId ?? '').toLowerCase().includes(q) ||
        (inc.edgeId ?? '').toLowerCase().includes(q)
      );
    });
  }, [incidents, search, priorityFilter, statusFilter]);

  const activeIncident =
    filtered.find((i) => i.id === selectedIncidentId) ?? filtered[0] ?? null;

  const handleAddNote = () => {
    if (!activeIncident || !newNote.trim()) return;
    updateIncident(
      activeIncident.id,
      { notes: [...activeIncident.notes, newNote.trim()] },
      `Note ajoutée sur ${activeIncident.id} : ${newNote.trim()}`,
    );
    setNewNote('');
  };

  return (
    <div className="flex-1 min-h-0 flex bg-[#F5F7F9] dark:bg-slate-950 overflow-hidden">
      {/* Left Table & Filters */}
      <div className="flex-1 min-w-0 flex flex-col bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800">
        <div className="p-3 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center gap-2.5 text-[12px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher tronçon, ligne, diagnostic..."
              aria-label="Rechercher un incident"
              className="w-full h-8 pl-8 pr-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800"
            />
          </div>
          <select
            aria-label="Filtrer par priorité"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | IncidentPriority)}
            className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="all">Toutes priorités</option>
            <option value="critique">Critique</option>
            <option value="majeur">Majeur</option>
            <option value="attention">Attention</option>
            <option value="information">Information</option>
          </select>
          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | IncidentStatus)}
            className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="all">Tous statuts</option>
            <option value="nouveau">Nouveau</option>
            <option value="en_analyse">En analyse</option>
            <option value="pris_en_charge">Pris en charge</option>
            <option value="resolu">Résolu</option>
            <option value="archive">Archivé</option>
          </select>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="sticky top-0 bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
              <tr>
                <th className="py-2 px-3">Priorité</th>
                <th className="py-2 px-3">Événement / Diagnostic</th>
                <th className="py-2 px-3">Catégorie</th>
                <th className="py-2 px-3">Ligne / Tronçon</th>
                <th className="py-2 px-3">Horodatage</th>
                <th className="py-2 px-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {filtered.map((inc) => (
                <tr
                  key={inc.id}
                  onClick={() => setSelectedIncidentId(inc.id)}
                  className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                    activeIncident?.id === inc.id ? 'bg-teal-50/70 dark:bg-teal-950/25' : ''
                  }`}
                >
                  <td
                    className={`py-2.5 px-3 font-semibold uppercase text-[11px] ${
                      inc.priority === 'critique'
                        ? 'text-[#DC2626]'
                        : inc.priority === 'majeur'
                          ? 'text-[#D97706]'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {inc.priority}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#142B38] dark:text-slate-100">
                    {inc.title}
                  </td>
                  <td className="py-2.5 px-3 text-[#64748B]">{inc.category.replace('_', ' ')}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px]">
                    {inc.affectedLineId ?? inc.edgeId ?? 'Réseau'}
                  </td>
                  <td className="py-2.5 px-3 text-[#64748B] whitespace-nowrap">{inc.timestampLabel}</td>
                  <td className="py-2.5 px-3">{inc.status.replace('_', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Detail Inspector */}
      <aside className="w-[380px] shrink-0 bg-white dark:bg-slate-900 overflow-y-auto p-4 space-y-4 text-[12.5px]">
        {activeIncident ? (
          <>
            <div className="space-y-1.5 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                <span>{activeIncident.id}</span>
                <span>{activeIncident.timestampLabel}</span>
              </div>
              <h2 className="font-display font-semibold text-[15px] text-[#142B38] dark:text-slate-100">
                {activeIncident.title}
              </h2>
              <div className="text-[11.5px] text-[#64748B]">Source : {activeIncident.source}</div>
            </div>

            <p className="text-[#142B38] dark:text-slate-200 leading-relaxed">
              {activeIncident.summary}
            </p>

            {!activeIncident.coordinatesAvailable && (
              <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/50 text-[11.5px] text-[#64748B]">
                Localisation carte : Non disponible (coordonnées géographiques non fournies pour cet événement ; suivi par chronologie et liste).
              </div>
            )}

            {activeIncident.affectedLineId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedLineId(activeIncident.affectedLineId!);
                  setActivePage('lignes');
                }}
                className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Inspecter la ligne {activeIncident.affectedLineId} →
              </button>
            )}

            {/* Workflow controls */}
            <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11.5px]">
                  <span className="text-[#64748B] block mb-1">Statut</span>
                  <select
                    value={activeIncident.status}
                    onChange={(e) =>
                      updateIncident(
                        activeIncident.id,
                        { status: e.target.value as IncidentStatus },
                        `Statut ${activeIncident.id} → ${e.target.value}`,
                      )
                    }
                    className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="nouveau">Nouveau</option>
                    <option value="en_analyse">En analyse</option>
                    <option value="pris_en_charge">Pris en charge</option>
                    <option value="resolu">Résolu</option>
                    <option value="archive">Archivé</option>
                  </select>
                </label>

                <label className="text-[11.5px]">
                  <span className="text-[#64748B] block mb-1">Rôle assigné</span>
                  <select
                    value={activeIncident.assignedRole ?? ''}
                    onChange={(e) =>
                      updateIncident(
                        activeIncident.id,
                        { assignedRole: e.target.value },
                        `Assignation ${activeIncident.id} → ${e.target.value}`,
                      )
                    }
                    className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="">Non assigné</option>
                    <option value="Régulateur secteur">Régulateur secteur</option>
                    <option value="Responsable d'exploitation">Responsable d'exploitation</option>
                    <option value="Analyste transport">Analyste transport</option>
                  </select>
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateIncident(
                      activeIncident.id,
                      { status: 'pris_en_charge' },
                      `Acquittement local de ${activeIncident.id}`,
                    )
                  }
                  className="flex-1 h-8 px-2.5 rounded bg-[#087F73] text-white text-[12px] font-medium flex items-center justify-center gap-1.5 hover:bg-[#06695f]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Prendre en charge
                </button>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <div className="font-semibold text-[12px]">Journal de suivi ({activeIncident.notes.length})</div>
              <ul className="space-y-1.5 text-[12px] text-[#64748B] dark:text-slate-300">
                {activeIncident.notes.map((n, i) => (
                  <li key={i} className="p-2 rounded bg-[#F5F7F9] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-800">
                    {n}
                  </li>
                ))}
              </ul>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Ajouter une note d'analyse..."
                  className="flex-1 h-8 px-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12px]"
                />
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 font-medium text-[12px] hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Ajouter
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-[#64748B]">
            <AlertTriangle className="w-6 h-6 mx-auto mb-2" />
            Aucun incident ne correspond aux filtres.
          </div>
        )}
      </aside>
    </div>
  );
};
