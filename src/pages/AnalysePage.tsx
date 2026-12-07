import React, { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Download, Table2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTransit } from '../context/TransitContext';
import {
  ANALYSIS_METRIC_DEFINITIONS,
  MEASURED_STRATEGIES_51002,
  STRATEGY_LABELS,
} from '../data/pilotFacts';

const STRATEGY_COLORS: Record<string, string> = {
  fixed: '#64748B',
  reactive: '#D97706',
  dispatch: '#2563EB',
  full: '#087F73',
};

export const AnalysePage: React.FC = () => {
  const { pilot } = useTransit();

  const [viewMode, setViewMode] = useState<'tableau' | 'graphique'>('tableau');
  const [selectedMetricKey, setSelectedMetricKey] = useState<
    'mean_wait_s' | 'completed_only_journey_s' | 'arrival_mae_s' | 'headway_mae_s' | 'irregular_pair_pct'
  >('mean_wait_s');

  const rankedDemand = useMemo(() => {
    if (!pilot) return [];
    return [...pilot.demand_by_pattern].sort(
      (a, b) => b.unserved - a.unserved || b.mean_wait_s - a.mean_wait_s,
    );
  }, [pilot]);

  const strategyChartData = useMemo(
    () =>
      MEASURED_STRATEGIES_51002.map((s) => ({
        mode: s.mode,
        code: STRATEGY_LABELS[s.mode].code,
        value: Number(s[selectedMetricKey]),
        color: STRATEGY_COLORS[s.mode] ?? '#087F73',
      })),
    [selectedMetricKey],
  );

  if (!pilot) return <div className="p-6 text-[13px] text-[#64748B]">Chargement des résultats...</div>;

  const exportCsv = () => {
    const header =
      'strategy,completed_passengers,unserved,mean_wait_s,p90_wait_s,completed_only_journey_s,completed_only_in_vehicle_s,mean_elapsed_journey_s,arrival_mae_s,headway_mae_s,irregular_pair_pct,order_reversals,interventions,hold_s';
    const rows = MEASURED_STRATEGIES_51002.map((r) =>
      [
        r.mode,
        r.completed_passengers,
        r.unserved,
        r.mean_wait_s,
        r.p90_wait_s,
        r.completed_only_journey_s,
        r.completed_only_in_vehicle_s,
        r.mean_elapsed_journey_s,
        r.arrival_mae_s,
        r.headway_mae_s,
        r.irregular_pair_pct,
        r.order_reversals,
        r.interventions,
        r.hold_s,
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'comparaison_strategies_graine_51002.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const metricUnit = selectedMetricKey === 'irregular_pair_pct' ? '%' : 's';

  return (
    <div className="flex-1 min-h-0 bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      {/* Explicit Technical Synthesis Header */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-4xl">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-semibold text-[15px] text-[#142B38] dark:text-slate-100">
              Comparaison mesurée des stratégies — Graine 51002 (L033, L082, L139)
            </h2>
            <span className="font-mono text-[11px] text-[#D97706] font-semibold">
              · Optimisation en cours d’amélioration
            </span>
          </div>
          <p className="text-[12px] text-[#64748B] dark:text-slate-300 leading-relaxed">
            Résultats agrégés sur une seule graine (10 800 s, 66 courses, 1 359 passages arrêts, 0 collision). <strong>FIXED</strong> obtient la plus faible attente moyenne (1 135,27 s). <strong>REACTIVE</strong> améliore la régularité (8,53 % paires irrégulières) au prix d’une attente accrue (1 162,09 s). <strong>DISPATCH</strong> et <strong>FULL</strong> produisent des résultats identiques (0 maintien prédictif positif retenu sur 49 évaluations, 4 groupes de décision de départ).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-[#F5F7F9] dark:bg-slate-800 p-0.5 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px]">
            <button
              type="button"
              onClick={() => setViewMode('tableau')}
              className={`px-2.5 py-1 rounded flex items-center gap-1.5 ${
                viewMode === 'tableau' ? 'bg-white dark:bg-slate-700 font-medium' : 'text-[#64748B]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Tableau
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graphique')}
              className={`px-2.5 py-1 rounded flex items-center gap-1.5 ${
                viewMode === 'graphique' ? 'bg-white dark:bg-slate-700 font-medium' : 'text-[#64748B]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Graphique
            </button>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            Exporter CSV
          </button>
        </div>
      </div>

      {/* Measured Table OR Recharts BarChart */}
      {viewMode === 'tableau' ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
              <tr>
                <th className="py-2.5 px-3">Indicateur mesuré (graine 51002)</th>
                <th className="py-2.5 px-3 text-right font-mono">FIXED</th>
                <th className="py-2.5 px-3 text-right font-mono">REACTIVE</th>
                <th className="py-2.5 px-3 text-right font-mono">DISPATCH</th>
                <th className="py-2.5 px-3 text-right font-mono">FULL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 font-mono tabular-nums">
              {[
                ['Passagers arrivés (completed)', 'completed_passengers'],
                ['Non servis (unserved)', 'unserved'],
                ['Attente moyenne observée s (censurée à l’horizon)', 'mean_wait_s'],
                ['Attente P90 observée s', 'p90_wait_s'],
                ['Temps de parcours moyen (trajets achevés) s', 'completed_only_journey_s'],
                ['Temps à bord moyen (trajets achevés) s', 'completed_only_in_vehicle_s'],
                ['Temps écoulé moyen à l’horizon s', 'mean_elapsed_journey_s'],
                ['Erreur d’arrivée (Arrival MAE) s', 'arrival_mae_s'],
                ['Erreur d’intervalle (Headway MAE) s', 'headway_mae_s'],
                ['Paires de services programmés irrégulières %', 'irregular_pair_pct'],
                ['Inversions d’ordre (order reversals)', 'order_reversals'],
                ['Interventions positives', 'interventions'],
                ['Maintien cumulé total s', 'hold_s'],
              ].map(([label, key]) => (
                <tr key={key} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2 px-3 font-sans font-medium text-[#142B38] dark:text-slate-100">
                    {label}
                  </td>
                  {MEASURED_STRATEGIES_51002.map((row) => (
                    <td key={row.mode} className="py-2 px-3 text-right">
                      {row[key as keyof typeof row]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-[13.5px]">
                Comparaison des stratégies (graine 51002)
              </h3>
              <select
                aria-label="Choisir l'indicateur graphique"
                value={selectedMetricKey}
                onChange={(e) => setSelectedMetricKey(e.target.value as typeof selectedMetricKey)}
                className="h-8 px-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] bg-white dark:bg-slate-800"
              >
                <option value="mean_wait_s">Attente moyenne observée (s)</option>
                <option value="completed_only_journey_s">Temps de parcours achevé (s)</option>
                <option value="arrival_mae_s">Arrival MAE (s)</option>
                <option value="headway_mae_s">Headway MAE (s)</option>
                <option value="irregular_pair_pct">Paires irrégulières (%)</option>
              </select>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={strategyChartData} margin={{ top: 12, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }} width={52} />
                  <Tooltip
                    formatter={(val) => [`${val} ${metricUnit}`, 'Valeur mesurée']}
                    contentStyle={{
                      backgroundColor: '#142B38',
                      borderColor: '#334155',
                      borderRadius: '4px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                  />
                  <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={52}>
                    {strategyChartData.map((entry) => (
                      <Cell key={entry.mode} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
            <h3 className="font-display font-semibold text-[13.5px]">
              Goulot d’étranglement par variante (voyageurs non servis)
            </h3>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rankedDemand} margin={{ top: 12, right: 16, left: 4, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="pattern_id"
                    tick={{ fontSize: 10, fill: '#64748B', fontFamily: 'IBM Plex Mono' }}
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }} width={40} />
                  <Tooltip
                    formatter={(val) => [`${val} pax`, 'Non servis']}
                    contentStyle={{
                      backgroundColor: '#142B38',
                      borderColor: '#334155',
                      borderRadius: '4px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                  />
                  <Bar dataKey="unserved" radius={[3, 3, 0, 0]} maxBarSize={36}>
                    {rankedDemand.map((d) => (
                      <Cell key={d.pattern_id} fill={d.unserved >= 200 ? '#DC2626' : '#087F73'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Demand by Pattern & Capacity Bottleneck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display font-semibold text-[13.5px]">
              Demande et attente classées par variante (demand_by_pattern)
            </h3>
            <span className="font-mono text-[11px] text-[#64748B]">
              {pilot.capacity.full_bus_services} bus complets · {pilot.capacity.capacity_queues} files à capacité (100 pax)
            </span>
          </div>
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
              <tr>
                <th className="py-2 px-3">Variante</th>
                <th className="py-2 px-3 text-right">Voyageurs générés</th>
                <th className="py-2 px-3 text-right">Attente moyenne</th>
                <th className="py-2 px-3 text-right">Non servis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 font-mono tabular-nums">
              {rankedDemand.map((d) => (
                <tr
                  key={d.pattern_id}
                  className={d.pattern_id === 'L139_dir1_p7' ? 'bg-red-50/60 dark:bg-red-950/20' : ''}
                >
                  <td className="py-2 px-3 font-semibold">{d.pattern_id}</td>
                  <td className="py-2 px-3 text-right">{d.generated.toLocaleString('fr-FR')}</td>
                  <td className="py-2 px-3 text-right">{d.mean_wait_s.toFixed(2)} s</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      d.unserved >= 200 ? 'text-[#DC2626]' : ''
                    }`}
                  >
                    {d.unserved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Definitions & Epistemic Scope */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3 text-[12px]">
          <div className="flex items-center gap-2 font-semibold text-[#142B38] dark:text-slate-100">
            <AlertTriangle className="w-4 h-4 text-[#D97706]" />
            Définitions méthodologiques et limites
          </div>
          <div className="space-y-2 text-[#64748B] dark:text-slate-300">
            {ANALYSIS_METRIC_DEFINITIONS.map((m) => (
              <div key={m.key}>
                <strong className="text-[#142B38] dark:text-slate-100">{m.label} :</strong> {m.definition}
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-[11.5px] text-[#64748B]">
            Ces chiffres proviennent d’une graine unique (51002) sur 3 lignes à demande synthétique : ils ne constituent pas une conclusion statistique multi-graines ni une validation des 59 autres lignes.
          </div>
        </div>
      </div>
    </div>
  );
};
