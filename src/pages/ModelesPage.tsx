import React from 'react';
import { ArrowRight, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MODEL_BENCHMARK_TABLE, XGBOOST_V2_DETAIL } from '../data/pilotFacts';

export const ModelesPage: React.FC = () => {
  const benchmarkChartData = MODEL_BENCHMARK_TABLE.map((row) => ({
    method: row.method
      .replace('Horaire théorique (GTFS)', 'GTFS théorique')
      .replace('Retard propagé (Delay-adjusted)', 'Retard propagé')
      .replace(' (évalué)', ''),
    'Prochain arrêt': row.nextStopMae,
    Terminus: row.terminalMae,
  }));

  const perLineChartData = XGBOOST_V2_DETAIL.byLine.map((l) => ({
    lineId: l.lineId,
    'Prochain arrêt': l.nextStopMae,
    Terminus: l.terminalMae,
  }));

  return (
    <div className="flex-1 min-h-0 bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      {/* Scope & Disclaimer */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3.5 flex items-start gap-2.5 text-[12px] text-[#64748B] dark:text-slate-300">
        <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#142B38] dark:text-slate-100">
            Évaluation sur lignes connues en simulation synthétique (graine 51002, réseau pilote réparé) :
          </strong>{' '}
          22 954 échantillons « prochain arrêt » et 23 201 échantillons « terminus ». Aucun réentraînement temps réel ni garantie de disponibilité à 120 s ou d’amélioration opérationnelle automatique : la précision ETA est distincte du gain voyageur en ligne.
        </div>
      </div>

      {/* Pipeline Chain */}
      <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4">
        <h2 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100 mb-3">
          Chaîne de traitement prédictive
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          {[
            'Télémétrie / TraCI',
            'Extraction caractéristiques',
            'XGBoost V2',
            'ETA arrêt & terminus',
            'Disponibilité estimée',
            'Aide à la décision CP-SAT / Maintien',
          ].map((step, idx, arr) => (
            <React.Fragment key={step}>
              <div className="px-3 py-1.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800 font-medium text-[#142B38] dark:text-slate-100">
                {step}
              </div>
              {idx < arr.length - 1 && <ArrowRight className="w-4 h-4 text-[#64748B]" />}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* Benchmark Comparison Table & XGBoost V2 Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800">
            <h3 className="font-display font-semibold text-[14px]">
              Comparaison MAE (secondes) : références vs XGBoost V1 et V2
            </h3>
          </div>
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
              <tr>
                <th className="py-2.5 px-3">Méthode / Modèle</th>
                <th className="py-2.5 px-3 text-right">Prochain arrêt (MAE s)</th>
                <th className="py-2.5 px-3 text-right">Terminus (MAE s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {MODEL_BENCHMARK_TABLE.map((row) => (
                <tr
                  key={row.method}
                  className={row.role === 'current' ? 'bg-teal-50/60 dark:bg-teal-950/25 font-semibold' : ''}
                >
                  <td className="py-2.5 px-3 text-[#142B38] dark:text-slate-100">{row.method}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.nextStopMae.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.terminalMae.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* XGBoost V2 Detailed Metrics */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
          <h3 className="font-display font-semibold text-[14px]">
            Distribution des erreurs — XGBoost V2
          </h3>
          <div className="grid grid-cols-2 gap-3 text-[12px]">
            <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800 space-y-1">
              <div className="font-semibold text-[#087F73]">
                Prochain arrêt (n = {XGBOOST_V2_DETAIL.nextStop.n.toLocaleString('fr-FR')})
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]" title="Erreur absolue moyenne">MAE</span>
                <span className="font-mono font-semibold">{XGBOOST_V2_DETAIL.nextStop.mae} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]" title="Racine de l'erreur quadratique moyenne">RMSE</span>
                <span className="font-mono">{XGBOOST_V2_DETAIL.nextStop.rmse} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]" title="Médiane de l'erreur absolue">Médiane abs.</span>
                <span className="font-mono">{XGBOOST_V2_DETAIL.nextStop.medAe.toFixed(2)} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]" title="90e centile de l'erreur absolue">P90 abs.</span>
                <span className="font-mono">{XGBOOST_V2_DETAIL.nextStop.p90} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]" title="Biais moyen signé (prédit - observé)">Biais</span>
                <span className="font-mono">+{XGBOOST_V2_DETAIL.nextStop.bias} s</span>
              </div>
            </div>

            <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800 space-y-1">
              <div className="font-semibold text-[#2563EB]">
                Terminus (n = {XGBOOST_V2_DETAIL.terminal.n.toLocaleString('fr-FR')})
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">MAE</span>
                <span className="font-mono font-semibold">{XGBOOST_V2_DETAIL.terminal.mae} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">RMSE</span>
                <span className="font-mono">{XGBOOST_V2_DETAIL.terminal.rmse} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Médiane abs.</span>
                <span className="font-mono">{XGBOOST_V2_DETAIL.terminal.medAe} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">P90 abs.</span>
                <span className="font-mono">{XGBOOST_V2_DETAIL.terminal.p90.toFixed(2)} s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Biais</span>
                <span className="font-mono">+{XGBOOST_V2_DETAIL.terminal.bias} s</span>
              </div>
            </div>
          </div>

          <div className="border-t border-[#E2E8F0] dark:border-slate-800 pt-2.5">
            <div className="text-[12px] font-semibold mb-1.5">Détail XGBoost V2 par ligne pilote (MAE s)</div>
            <div className="grid grid-cols-3 gap-2 text-[12px] font-mono">
              {XGBOOST_V2_DETAIL.byLine.map((l) => (
                <div key={l.lineId} className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800 text-center">
                  <div className="font-semibold text-[#142B38] dark:text-slate-100">{l.lineId}</div>
                  <div className="text-[11px] text-[#64748B]">
                    {l.nextStopMae} / {l.terminalMae} s
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Visual Comparisons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-2">
          <h3 className="font-display font-semibold text-[13.5px]">
            Comparaison graphique MAE (secondes) — Prochain arrêt vs Terminus
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={benchmarkChartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="method" interval={0} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }} width={40} />
                <Tooltip
                  formatter={(val) => [`${val} s`]}
                  contentStyle={{
                    backgroundColor: '#142B38',
                    borderColor: '#334155',
                    borderRadius: '4px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Prochain arrêt" fill="#087F73" radius={[3, 3, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Terminus" fill="#2563EB" radius={[3, 3, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-2">
          <h3 className="font-display font-semibold text-[13.5px]">
            Erreur XGBoost V2 par ligne pilote (MAE s)
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perLineChartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="lineId" tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono' }} width={40} />
                <Tooltip
                  formatter={(val) => [`${val} s`]}
                  contentStyle={{
                    backgroundColor: '#142B38',
                    borderColor: '#334155',
                    borderRadius: '4px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Prochain arrêt" fill="#087F73" radius={[3, 3, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Terminus" fill="#2563EB" radius={[3, 3, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
