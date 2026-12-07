import React, { useState } from 'react';
import { FlaskConical, Info, Play, Save } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { STRATEGY_LABELS } from '../data/pilotFacts';
import { Scenario, StrategyMode } from '../types/transit';

export const SimulationPage: React.FC = () => {
  const { pilot, scenarios, addScenario, setDataMode, setActivePage, setNetworkScope } = useTransit();

  const [name, setName] = useState('Scénario exploratoire L033/L082/L139');
  const [type, setType] = useState<Scenario['type']>('disruption');
  const [seed, setSeed] = useState(51002);
  const [horizonS, setHorizonS] = useState(10800);
  const [demandMult, setDemandMult] = useState(1.0);
  const [trafficInt, setTrafficInt] = useState(1.0);
  const [strategy, setStrategy] = useState<StrategyMode>('full');
  const [incidentDurationS, setIncidentDurationS] = useState(600);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (!pilot) return <div className="p-6 text-[13px] text-[#64748B]">Chargement...</div>;

  const handleSaveScenarioPreview = (e: React.FormEvent) => {
    e.preventDefault();
    const scn: Scenario = {
      id: `SCN-${String(Date.now()).slice(-5)}`,
      name: name.trim() || 'Scénario local sans nom',
      type,
      seed,
      horizonS,
      lineIds: ['L033', 'L082', 'L139'],
      demandMultiplier: demandMult,
      trafficIntensity: trafficInt,
      strategy,
      incidentDurationS,
      validated: false,
      sourceLabel: 'Prévisualisation locale (SUMO/TraCI non connecté)',
      createdAt: new Date().toLocaleString('fr-FR'),
    };
    addScenario(scn);
    setSavedNotice(
      `Configuration "${scn.name}" enregistrée localement (non exécutée dans SUMO — backend TraCI déconnecté).`,
    );
  };

  return (
    <div className="flex-1 min-h-0 bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      {/* Validated Reference Card: Seed 51002 */}
      <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-semibold text-[15px] text-[#142B38] dark:text-slate-100">
              Expérimentation pilote validée — Réseau SUMO réparé (graine 51002)
            </h2>
            <p className="text-[12px] text-[#64748B]">
              Preuve pilote sur 3 lignes (L033, L082, L139) à demande synthétique — ne constitue pas une validation à l’échelle des 62 lignes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setNetworkScope('pilot');
                setDataMode('demo');
                setActivePage('supervision');
              }}
              className="h-8 px-3 rounded bg-[#087F73] hover:bg-[#06695f] text-white text-[12px] font-medium flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              Rejouer (démo synthétique)
            </button>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-[12px]">
          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
            <dt className="text-[11px] text-[#64748B]">Horizon complet</dt>
            <dd className="font-mono font-semibold tabular-nums">{pilot.experiment.horizon_s.toLocaleString('fr-FR')} s</dd>
          </div>
          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
            <dt className="text-[11px] text-[#64748B]">Courses achevées</dt>
            <dd className="font-mono font-semibold tabular-nums">66 / {pilot.experiment.scheduled_trips}</dd>
          </div>
          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
            <dt className="text-[11px] text-[#64748B]">Services arrêts</dt>
            <dd className="font-mono font-semibold tabular-nums">1 359 / {pilot.experiment.stop_services}</dd>
          </div>
          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
            <dt className="text-[11px] text-[#64748B]">Flotte / Trafic fond</dt>
            <dd className="font-mono font-semibold tabular-nums">
              {pilot.experiment.physical_buses} bus / {pilot.experiment.background_vehicles} véh.
            </dd>
          </div>
          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
            <dt className="text-[11px] text-[#64748B]">Voyageurs générés</dt>
            <dd className="font-mono font-semibold tabular-nums">
              {pilot.experiment.generated_passengers.toLocaleString('fr-FR')}
            </dd>
          </div>
          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
            <dt className="text-[11px] text-[#64748B]">Sûreté (4 stratégies)</dt>
            <dd className="font-mono font-semibold text-[#16865C]">0 acc. / 0 télép. / 0 viol.</dd>
          </div>
        </dl>
      </section>

      {/* Scenario Configurator + Run History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleSaveScenarioPreview}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3 text-[12px]"
        >
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-2">
            <FlaskConical className="w-4 h-4 text-[#087F73]" />
            <h3 className="font-display font-semibold text-[14px]">
              Configurer un scénario (prévisualisation locale)
            </h3>
          </div>

          <label className="block space-y-1">
            <span className="text-[#64748B]">Nom du scénario</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-8 px-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[#64748B]">Type de scénario</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Scenario['type'])}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="normal">Nominal</option>
                <option value="dense_traffic">Trafic dense</option>
                <option value="disruption">Perturbation programmée</option>
                <option value="high_demand">Demande accrue</option>
                <option value="immobilisation">Immobilisation (futur / non validé)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[#64748B]">Stratégie de régulation</span>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value as StrategyMode)}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="fixed">FIXED — Horaire fixe</option>
                <option value="reactive">REACTIVE — Régulation conventionnelle</option>
                <option value="dispatch">DISPATCH — Départs prédictifs</option>
                <option value="full">FULL — Départs + maintien prédictif</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[#64748B]">Graine aléatoire</span>
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#64748B]">Horizon (s)</span>
              <input
                type="number"
                min={1800}
                max={21600}
                step={900}
                value={horizonS}
                onChange={(e) => setHorizonS(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#64748B]">Multiplicateur demande</span>
              <input
                type="number"
                min={0.5}
                max={2.0}
                step={0.1}
                value={demandMult}
                onChange={(e) => setDemandMult(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#64748B]">Durée perturbation (s)</span>
              <input
                type="number"
                min={0}
                max={3600}
                step={60}
                value={incidentDurationS}
                onChange={(e) => setIncidentDurationS(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>
          </div>

          <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/50 text-[11.5px] text-[#64748B] flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 text-[#087F73] mt-0.5" />
            <span>
              <strong>{STRATEGY_LABELS[strategy].code} :</strong> {STRATEGY_LABELS[strategy].desc}
            </span>
          </div>

          {savedNotice && (
            <div className="p-2.5 rounded border border-teal-200 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/30 text-[11.5px] text-[#087F73]">
              {savedNotice}
            </div>
          )}

          <button
            type="submit"
            className="w-full h-8 rounded bg-[#087F73] hover:bg-[#06695f] text-white font-medium flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Enregistrer la configuration (API SUMO déconnectée)
          </button>
        </form>

        {/* Scenario History Table */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800">
            <h3 className="font-display font-semibold text-[14px]">
              Historique et configurations de scénarios
            </h3>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                <tr>
                  <th className="py-2 px-3">Scénario</th>
                  <th className="py-2 px-3">Graine</th>
                  <th className="py-2 px-3">Stratégie</th>
                  <th className="py-2 px-3 text-right">Horizon</th>
                  <th className="py-2 px-3">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {scenarios.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-[#142B38] dark:text-slate-100">{s.name}</div>
                      <div className="text-[11px] text-[#64748B]">{s.sourceLabel}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono">{s.seed}</td>
                    <td className="py-2.5 px-3 font-mono uppercase">{s.strategy}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{s.horizonS} s</td>
                    <td className="py-2.5 px-3">
                      {s.validated ? (
                        <span className="text-[#16865C] font-medium">Mesuré (66/66)</span>
                      ) : (
                        <span className="text-[#64748B]">Non exécuté (local)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
