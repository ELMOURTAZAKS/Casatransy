import React, { useMemo, useState } from 'react';
import { AlertTriangle, Bus, Check, Info, X } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { evaluateHoldingCandidates } from '../utils/regulationMath';

export const RegulationPage: React.FC = () => {
  const {
    holdingRecommendations,
    decideHoldingRecommendation,
    settings,
    appendAudit,
  } = useTransit();

  const [selectedRecId, setSelectedRecId] = useState<string>(holdingRecommendations[0]?.id ?? '');
  const selectedRec =
    holdingRecommendations.find((r) => r.id === selectedRecId) ?? holdingRecommendations[0];

  // Editable parameters for the interactive 3-bus demonstration calculator
  const [frontGapS, setFrontGapS] = useState<number>(selectedRec?.frontGapS ?? 240);
  const [rearGapS, setRearGapS] = useState<number>(selectedRec?.rearGapS ?? 840);
  const [targetGapS, setTargetGapS] = useState<number>(selectedRec?.targetGapS ?? 540);
  const [hourlyDemand, setHourlyDemand] = useState<number>(selectedRec?.hourlyDemand ?? 480);
  const [onboardLoad, setOnboardLoad] = useState<number>(selectedRec?.occupancy ?? 28);
  const [rationale, setRationale] = useState<string>(
    'Décision locale après comparaison du coût d’attente C(h) et du maintien nul C(0).',
  );

  const selectRec = (recId: string) => {
    setSelectedRecId(recId);
    const found = holdingRecommendations.find((r) => r.id === recId);
    if (found) {
      setFrontGapS(found.frontGapS);
      setRearGapS(found.rearGapS);
      setTargetGapS(found.targetGapS);
      setHourlyDemand(found.hourlyDemand);
      setOnboardLoad(found.occupancy);
    }
  };

  const evalResult = useMemo(
    () =>
      evaluateHoldingCandidates({
        frontGapS,
        rearGapS,
        targetGapS,
        hourlyDemand,
        onboardLoad,
        maxHoldS: settings.maxHoldS,
        minRearGapS: settings.minRearGapS,
      }),
    [frontGapS, rearGapS, targetGapS, hourlyDemand, onboardLoad, settings.maxHoldS, settings.minRearGapS],
  );

  const handleLogCustomCalc = (action: 'approuve' | 'aucune_action') => {
    appendAudit({
      source: 'Calculateur local C(h) (démonstration)',
      type: 'regulation',
      lineId: selectedRec?.lineId ?? 'L082',
      vehicleId: selectedRec?.vehicleId ?? 'BUS-P17',
      summary:
        action === 'approuve'
          ? `Maintien démonstration +${evalResult.recommendedHoldS} s validé localement (C=${evalResult.costAtRecommended})`
          : 'Décision locale : maintien nul (0 s) retenu',
      status: action === 'approuve' ? 'Validé localement' : 'Aucune action',
      operatorRole: 'Régulateur',
      beforeValue: `C(0)=${evalResult.costAtZero}`,
      afterValue: `C(${action === 'approuve' ? evalResult.recommendedHoldS : 0})=${
        action === 'approuve' ? evalResult.costAtRecommended : evalResult.costAtZero
      }`,
      rationale,
    });
  };

  const capacityAlert = onboardLoad >= 85;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      {/* Honesty Banner */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3 flex items-start gap-2 text-[12px] text-[#64748B] dark:text-slate-300">
        <Info className="w-4 h-4 text-[#087F73] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#142B38] dark:text-slate-100">
            Calculateur de démonstration locale (non connecté au contrôleur CP-SAT / TraCI) :
          </strong>{' '}
          évalue les candidats par pas de 5 s selon <code className="font-mono">C(h) = (λ/7200)·((front+h)²+(back−h)²) + charge·h</code> sous hypothèses simplificatrices (demande constante, arrivée suivante fixe, sans rétroaction capacité). Le maintien nul (0 s) est une décision valide ; une saturation de capacité déclenche une enquête, jamais un maintien automatique.
        </div>
      </div>

      {/* 3 Coordinated Panes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Pane 1: Situation Opérationnelle */}
        <section className="xl:col-span-3 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3.5 space-y-3">
          <h2 className="font-display font-semibold text-[13.5px] text-[#142B38] dark:text-slate-100">
            1. Situation opérationnelle
          </h2>
          <div className="space-y-2 text-[12px]">
            <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
              <div className="text-[#64748B] text-[11px]">Constat pilote (graine 51002)</div>
              <div className="font-semibold mt-0.5">0 maintien prédictif positif sur 49 évaluations</div>
              <div className="text-[11.5px] text-[#64748B] mt-0.5">
                Stratégies FULL et DISPATCH identiques sur la graine 51002 ; la régulation réactive réduit l’irrégularité (8,53 %) mais augmente l’attente moyenne (+26,8 s).
              </div>
            </div>
            <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800">
              <div className="text-[#64748B] text-[11px]">Contrainte critique identifiée</div>
              <div className="font-semibold text-[#DC2626] mt-0.5">L139 P7 — Saturation capacité</div>
              <div className="text-[11.5px] text-[#64748B] mt-0.5">
                248 voyageurs non servis (83,5 %). Action requise : analyse d’offre / affectation, pas de maintien.
              </div>
            </div>
            <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 space-y-1">
              <div className="font-semibold text-[11.5px] text-[#64748B]">
                Capacités futures (hors périmètre actuel)
              </div>
              <ul className="text-[11.5px] text-[#64748B] list-disc pl-4 space-y-0.5">
                <li>Injection de véhicule de réserve</li>
                <li>Réaffectation dynamique inter-lignes</li>
                <li>Service partiel / demi-tour / déviation</li>
                <li>Communication directe conducteur</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Pane 2: Recommendations Queue */}
        <section className="xl:col-span-4 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3.5 space-y-3">
          <h2 className="font-display font-semibold text-[13.5px] text-[#142B38] dark:text-slate-100">
            2. File de recommandations (démonstration)
          </h2>
          <div className="space-y-2">
            {holdingRecommendations.map((rec) => {
              const isSelected = rec.id === selectedRec?.id;
              return (
                <div
                  key={rec.id}
                  className={`p-3 rounded border transition-colors ${
                    isSelected
                      ? 'border-[#087F73] bg-teal-50/40 dark:bg-teal-950/20'
                      : 'border-[#E2E8F0] dark:border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectRec(rec.id)}
                    className="w-full text-left space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-mono font-semibold text-[#142B38] dark:text-slate-100">
                        {rec.lineId} · {rec.vehicleId}
                      </span>
                      <span className="font-mono text-[#64748B]">
                        {rec.recommendedHoldS > 0 ? `+${rec.recommendedHoldS} s` : '0 s'}
                      </span>
                    </div>
                    <div className="font-medium text-[12.5px]">{rec.stopName}</div>
                    <p className="text-[11.5px] text-[#64748B] leading-snug">{rec.justification}</p>
                  </button>

                  <div className="pt-2 mt-2 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-[11.5px]">
                    <span className="text-[#64748B]">
                      Statut :{' '}
                      <strong className="text-[#142B38] dark:text-slate-200">
                        {rec.status.replace('_', ' ')}
                      </strong>
                    </span>
                    {rec.status === 'en_attente' && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => decideHoldingRecommendation(rec.id, 'approuve', rationale)}
                          className="h-6 px-2 rounded bg-[#087F73] text-white flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Approuver
                        </button>
                        <button
                          type="button"
                          onClick={() => decideHoldingRecommendation(rec.id, 'rejete', rationale)}
                          className="h-6 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Rejeter
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pane 3: Three-Bus Diagram & Interactive C(h) Analysis */}
        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-[13.5px] text-[#142B38] dark:text-slate-100">
              3. Analyse décisionnelle — Schéma à 3 bus & coût C(h)
            </h2>
            <span className="font-mono text-[11px] text-[#64748B]">
              Pas 5 s · Max {settings.maxHoldS} s · Arrière min {settings.minRearGapS} s
            </span>
          </div>

          {/* 3-Bus Diagram */}
          <div className="p-3.5 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/50">
            <div className="flex items-center justify-between gap-2 text-[11.5px]">
              <div className="text-center w-16 shrink-0">
                <Bus className="w-5 h-5 mx-auto text-slate-500" />
                <div className="font-mono font-semibold mt-0.5">Suivant</div>
              </div>

              <div className="flex-1 min-w-0 text-center">
                <div className="text-[10.5px] text-[#64748B]">Écart arrière</div>
                <div className="font-mono text-[11px] whitespace-nowrap">
                  <strong>{rearGapS} s</strong> →{' '}
                  <span className="text-[#087F73] font-semibold">
                    {rearGapS - evalResult.recommendedHoldS} s
                  </span>
                </div>
                <div className="h-0.5 bg-slate-300 dark:bg-slate-600 my-1.5" />
              </div>

              <div className="text-center w-24 shrink-0 p-1.5 rounded bg-white dark:bg-slate-900 border border-[#087F73]">
                <Bus className="w-5 h-5 mx-auto text-[#087F73]" />
                <div className="font-mono font-semibold text-[#087F73] truncate">
                  {selectedRec?.vehicleId ?? 'Courant'}
                </div>
                <div className="font-mono text-[10.5px] whitespace-nowrap">{onboardLoad}/100 pax</div>
              </div>

              <div className="flex-1 min-w-0 text-center">
                <div className="text-[10.5px] text-[#64748B]">Écart avant</div>
                <div className="font-mono text-[11px] whitespace-nowrap">
                  <strong>{frontGapS} s</strong> →{' '}
                  <span className="text-[#2563EB] font-semibold">
                    {frontGapS + evalResult.recommendedHoldS} s
                  </span>
                </div>
                <div className="h-0.5 bg-slate-300 dark:bg-slate-600 my-1.5" />
              </div>

              <div className="text-center w-18 shrink-0">
                <Bus className="w-5 h-5 mx-auto text-slate-500" />
                <div className="font-mono font-semibold mt-0.5">Précédent</div>
              </div>
            </div>
          </div>

          {/* Editable Parameters */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[12px]">
            <label className="space-y-1">
              <span className="text-[#64748B] block text-[11px]">Écart avant observé (s)</span>
              <input
                type="number"
                min={30}
                max={1800}
                step={10}
                value={frontGapS}
                onChange={(e) => setFrontGapS(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#64748B] block text-[11px]">Écart arrière prédit (s)</span>
              <input
                type="number"
                min={60}
                max={2400}
                step={10}
                value={rearGapS}
                onChange={(e) => setRearGapS(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#64748B] block text-[11px]">Intervalle cible (s)</span>
              <input
                type="number"
                min={120}
                max={1800}
                step={30}
                value={targetGapS}
                onChange={(e) => setTargetGapS(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#64748B] block text-[11px]">Demande horaire λ (pax/h)</span>
              <input
                type="number"
                min={10}
                max={2000}
                step={20}
                value={hourlyDemand}
                onChange={(e) => setHourlyDemand(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#64748B] block text-[11px]">Charge à bord (max 100)</span>
              <input
                type="number"
                min={0}
                max={100}
                step={2}
                value={onboardLoad}
                onChange={(e) => setOnboardLoad(Number(e.target.value))}
                className="w-full h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono bg-white dark:bg-slate-800"
              />
            </label>
          </div>

          {capacityAlert && (
            <div className="p-2.5 rounded border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-[12px] text-[#DC2626] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Charge critique ({onboardLoad}/100) : privilégier l’enquête capacité plutôt qu’un maintien prolongé à l’arrêt.
              </span>
            </div>
          )}

          {/* Cost Comparison Result */}
          <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800 space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] text-[#64748B]">Coût sans action C(0)</div>
                <div className="font-mono text-[15px] font-semibold tabular-nums">
                  {evalResult.costAtZero.toLocaleString('fr-FR')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Maintien calculé (démo)</div>
                <div className="font-mono text-[16px] font-bold text-[#087F73] tabular-nums">
                  +{evalResult.recommendedHoldS} s
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Coût C(h*) / Gain</div>
                <div className="font-mono text-[15px] font-semibold tabular-nums">
                  {evalResult.costAtRecommended.toLocaleString('fr-FR')}{' '}
                  <span className="text-[11px] text-[#16865C]">(-{evalResult.costSavings})</span>
                </div>
              </div>
            </div>

            {evalResult.noActionReason && (
              <div className="text-[11.5px] text-[#64748B] border-t border-[#E2E8F0] dark:border-slate-800 pt-2">
                {evalResult.noActionReason}
              </div>
            )}
          </div>

          {/* Decision confirmation */}
          <div className="space-y-2 pt-1 border-t border-[#E2E8F0] dark:border-slate-800">
            <input
              type="text"
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              aria-label="Justification de la décision"
              className="w-full h-8 px-2.5 text-[12px] rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800"
            />
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleLogCustomCalc('aucune_action')}
                className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Confirmer maintien nul (0 s)
              </button>
              <button
                type="button"
                disabled={!evalResult.actionRequired}
                onClick={() => handleLogCustomCalc('approuve')}
                className="h-8 px-3 rounded bg-[#087F73] hover:bg-[#06695f] text-white text-[12px] font-medium disabled:opacity-40"
              >
                Valider localement (+{evalResult.recommendedHoldS} s)
              </button>
            </div>
            <div className="text-[11px] text-[#64748B] text-right">
              Enregistrement local dans le journal d’exploitation uniquement — aucune commande envoyée aux autobus réels.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
