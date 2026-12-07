import React, { useMemo, useState } from 'react';
import { Check, Download, Info, X } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { formatSignedSeconds, formatSimTime } from '../utils/time';

export const PlanificationPage: React.FC = () => {
  const { dispatchProposals, decideDispatchProposal } = useTransit();

  const [lineFilter, setLineFilter] = useState<string>('all');
  const [strategyMode, setStrategyMode] = useState<'cpsat_demo' | 'no_action'>('cpsat_demo');
  const [maxExtraS, setMaxExtraS] = useState<number>(180);
  const [rationaleText, setRationaleText] = useState<string>(
    'Validation locale du scénario illustratif sous contrainte de flotte fixe.',
  );

  const filtered = useMemo(() => {
    return dispatchProposals.filter((p) => (lineFilter === 'all' ? true : p.lineId === lineFilter));
  }, [dispatchProposals, lineFilter]);

  const exportPlanCsv = () => {
    const header = 'id,trip_id,bus_id,line,original_s,readiness_s,proposed_s,delta_s,status';
    const rows = filtered.map(
      (p) =>
        `${p.id},${p.tripId},${p.busId},${p.lineId},${p.originalDepartureS},${p.estimatedReadinessS},${p.proposedDepartureS},${p.deltaS},${p.status}`,
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'planification_departs_demo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      {/* Honesty / Scope Banner */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3 flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <div className="flex items-start gap-2 max-w-4xl">
          <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <div className="text-[#64748B] dark:text-slate-300">
            <strong className="text-[#142B38] dark:text-slate-100">
              Démonstration locale (API OR-Tools CP-SAT non connectée) :
            </strong>{' '}
            le solveur CP-SAT ajuste les heures de départ à affectation physique fixe à partir des ETA XGBoost. La refonte globale des horaires et la réaffectation dynamique de flotte sont des capacités futures. La prédiction éclaire la décision mais ne garantit pas l’optimalité terrain.
          </div>
        </div>
        <button
          type="button"
          onClick={exportPlanCsv}
          className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Exporter CSV
        </button>
      </div>

      {/* Filters & Local Scenario Controls */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3 flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label htmlFor="plan-line-filter" className="text-[#64748B]">
              Ligne :
            </label>
            <select
              id="plan-line-filter"
              value={lineFilter}
              onChange={(e) => setLineFilter(e.target.value)}
              className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800"
            >
              <option value="all">Toutes lignes pilote</option>
              <option value="L033">L033</option>
              <option value="L082">L082</option>
              <option value="L139">L139</option>
            </select>
          </div>

          <div className="flex items-center gap-1 bg-[#F5F7F9] dark:bg-slate-800 p-0.5 rounded border border-[#E2E8F0] dark:border-slate-700">
            <button
              type="button"
              onClick={() => setStrategyMode('cpsat_demo')}
              className={`px-2.5 py-1 rounded ${
                strategyMode === 'cpsat_demo'
                  ? 'bg-white dark:bg-slate-700 font-medium text-[#142B38] dark:text-white'
                  : 'text-[#64748B]'
              }`}
            >
              Proposition CP-SAT (démo)
            </button>
            <button
              type="button"
              onClick={() => setStrategyMode('no_action')}
              className={`px-2.5 py-1 rounded ${
                strategyMode === 'no_action'
                  ? 'bg-white dark:bg-slate-700 font-medium text-[#142B38] dark:text-white'
                  : 'text-[#64748B]'
              }`}
            >
              Comparaison sans action
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="max-extra-dispatch" className="text-[#64748B]">
              Décalage max autorisé :
            </label>
            <input
              id="max-extra-dispatch"
              type="number"
              min={0}
              max={300}
              step={15}
              value={maxExtraS}
              onChange={(e) => setMaxExtraS(Number(e.target.value))}
              className="w-20 h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono text-right bg-white dark:bg-slate-800"
            />
            <span className="text-[#64748B] font-mono">s</span>
          </div>
        </div>

        {/* Legend: Gray / Blue / Teal */}
        <div className="flex items-center gap-4 text-[11.5px] text-[#64748B]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-400" />
            Départ initial
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#2563EB]" />
            Disponibilité estimée (XGBoost)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#087F73]" />
            Départ proposé (démonstration)
          </span>
        </div>
      </div>

      {/* Timeline Gantt */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
        <h2 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100">
          Chronologie des départs et contraintes de disponibilité (07:20–08:00)
        </h2>
        <div className="space-y-3">
          {filtered.map((p) => {
            const minS = 1200; // 07:20
            const spanS = 2400; // 40 min
            const pos = (s: number) => Math.max(0, Math.min(98, ((s - minS) / spanS) * 100));
            const effectiveProposed =
              strategyMode === 'no_action'
                ? p.originalDepartureS
                : Math.min(p.proposedDepartureS, p.originalDepartureS + maxExtraS);
            return (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between text-[11.5px]">
                  <div>
                    <span className="font-mono font-semibold text-[#142B38] dark:text-slate-100 mr-2">
                      {p.lineId} · {p.busId}
                    </span>
                    <span className="text-[#64748B] font-mono">{p.patternId}</span>
                    {p.conflictFlag && (
                      <span className="ml-2 text-[#D97706] font-medium">· {p.conflictFlag}</span>
                    )}
                  </div>
                  <div className="font-mono tabular-nums text-[#64748B]">
                    Init {formatSimTime(p.originalDepartureS, false)} → Dispo {formatSimTime(p.estimatedReadinessS, false)} → Prop {formatSimTime(effectiveProposed, false)}
                  </div>
                </div>
                <div className="h-6 bg-[#F5F7F9] dark:bg-slate-800 rounded border border-[#E2E8F0] dark:border-slate-700 relative">
                  <div
                    title={`Départ initial ${formatSimTime(p.originalDepartureS, false)}`}
                    className="absolute top-1 bottom-1 w-2 rounded-sm bg-slate-400"
                    style={{ left: `${pos(p.originalDepartureS)}%` }}
                  />
                  <div
                    title={`Disponibilité estimée ${formatSimTime(p.estimatedReadinessS, false)}`}
                    className="absolute top-1 bottom-1 w-2 rounded-sm bg-[#2563EB]"
                    style={{ left: `${pos(p.estimatedReadinessS)}%` }}
                  />
                  <div
                    title={`Départ proposé ${formatSimTime(effectiveProposed, false)}`}
                    className="absolute top-0.5 bottom-0.5 w-2.5 rounded-sm bg-[#087F73]"
                    style={{ left: `${pos(effectiveProposed)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Decision Table */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-semibold text-[13.5px]">
            Propositions de départ (décisions enregistrées localement)
          </h3>
          <input
            type="text"
            value={rationaleText}
            onChange={(e) => setRationaleText(e.target.value)}
            aria-label="Motif d'approbation ou de rejet"
            placeholder="Motif journal d'audit..."
            className="h-7 w-80 px-2 text-[11.5px] rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
              <tr>
                <th className="py-2 px-3">Course</th>
                <th className="py-2 px-3">Véhicule</th>
                <th className="py-2 px-3 text-right">Départ initial</th>
                <th className="py-2 px-3 text-right">Disponibilité estimée</th>
                <th className="py-2 px-3 text-right">Départ proposé</th>
                <th className="py-2 px-3 text-right">Écart</th>
                <th className="py-2 px-3">Justification</th>
                <th className="py-2 px-3 text-right">Action locale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {filtered.map((p) => {
                const effProp =
                  strategyMode === 'no_action'
                    ? p.originalDepartureS
                    : Math.min(p.proposedDepartureS, p.originalDepartureS + maxExtraS);
                const effDelta = effProp - p.originalDepartureS;
                return (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-mono text-[11px]">
                      <div className="font-semibold text-[#142B38] dark:text-slate-100">{p.lineId}</div>
                      <div className="text-[#64748B] truncate max-w-[160px]">{p.tripId}</div>
                    </td>
                    <td className="py-2 px-3 font-mono">{p.busId}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {formatSimTime(p.originalDepartureS, false)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#2563EB]">
                      {formatSimTime(p.estimatedReadinessS, false)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#087F73]">
                      {formatSimTime(effProp, false)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {formatSignedSeconds(effDelta)}
                    </td>
                    <td className="py-2 px-3 max-w-[260px] text-[#64748B]">{p.justification}</td>
                    <td className="py-2 px-3 text-right">
                      {p.status === 'en_attente' ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => decideDispatchProposal(p.id, 'approuve', rationaleText)}
                            aria-label={`Approuver ${p.id}`}
                            className="h-7 px-2 rounded bg-[#087F73] text-white text-[11px] font-medium flex items-center gap-1 hover:bg-[#06695f]"
                          >
                            <Check className="w-3 h-3" />
                            Approuver
                          </button>
                          <button
                            type="button"
                            onClick={() => decideDispatchProposal(p.id, 'rejete', rationaleText)}
                            aria-label={`Rejeter ${p.id}`}
                            className="h-7 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 text-[11px] flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <X className="w-3 h-3" />
                            Rejeter
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`font-medium text-[11.5px] ${
                            p.status === 'approuve' ? 'text-[#16865C]' : 'text-[#64748B]'
                          }`}
                        >
                          {p.status === 'approuve' ? 'Approuvé (local)' : 'Rejeté'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
