import React, { useMemo } from 'react';
import { Bus, AlertCircle } from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { formatSecondsSinceMidnight, PILOT_START_MIDNIGHT_S } from '../../utils/time';

export const SynopticView: React.FC = () => {
  const {
    network,
    pilot,
    dataMode,
    selectedLineId,
    setSelectedLineId,
    selectedDirection,
    setSelectedDirection,
    selectedPatternId,
    setSelectedPatternId,
    selectedStopId,
    setSelectedStopId,
    selectedVehicleId,
    setSelectedVehicleId,
    activeVehicles,
    simTimeS,
  } = useTransit();

  const lineId = selectedLineId ?? 'L033';
  const line = network?.lineById.get(lineId);

  const linePatterns = useMemo(() => {
    if (!network) return [];
    const all = network.patternsByLine.get(lineId) ?? [];
    if (selectedDirection === 'both') return all;
    return all.filter((p) => p.direction === selectedDirection);
  }, [network, lineId, selectedDirection]);

  const activePattern = useMemo(() => {
    if (selectedPatternId) {
      const found = linePatterns.find((p) => p.id === selectedPatternId);
      if (found) return found;
    }
    return linePatterns[0] ?? null;
  }, [linePatterns, selectedPatternId]);

  const vehiclesOnPattern = useMemo(() => {
    if (dataMode !== 'demo' && dataMode !== 'replay') return [];
    if (!activePattern) return [];
    return activeVehicles.filter(
      (v) => v.lineId === lineId && (v.patternId === activePattern.id || v.direction === activePattern.direction),
    );
  }, [activeVehicles, activePattern, dataMode, lineId]);

  // Scheduled trips for time-distance diagram
  const scheduledTrips = useMemo(() => {
    if (!network || !activePattern) return [];
    const isPilotPattern = pilot?.patterns.some((p) => p.id === activePattern.id);
    if (isPilotPattern && pilot) {
      return pilot.trips
        .filter((t) => t.pattern_id === activePattern.id)
        .map((t) => ({
          id: t.gtfs_trip_id,
          times: t.stops.map((s) => PILOT_START_MIDNIGHT_S + s.arrival_s),
        }));
    }
    const trips = network.tripsByPattern.get(activePattern.id) ?? [];
    return trips.slice(0, 14).map((t) => ({
      id: t.gtfs_trip_id,
      times: t.arrival_s,
    }));
  }, [network, pilot, activePattern]);

  if (!network || !line) {
    return (
      <div className="p-6 text-[13px] text-[#64748B]">
        Sélectionnez une ligne dans l’arborescence pour afficher son synoptique.
      </div>
    );
  }

  const stopIds = activePattern?.stop_ids ?? [];
  const lineColor = line.scope === 'validated_pilot_scenario' ? line.color : '#087F73';

  // Time-Distance bounds
  const minTimeS = 7 * 3600; // 07:00
  const maxTimeS = 9.5 * 3600; // 09:30
  const chartW = 720;
  const chartH = 260;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const mapX = (t: number) => padL + Math.max(0, Math.min(1, (t - minTimeS) / (maxTimeS - minTimeS))) * innerW;
  const mapY = (idx: number) =>
    stopIds.length <= 1 ? padT + innerH / 2 : padT + (idx / (stopIds.length - 1)) * innerH;

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-slate-900 p-4 space-y-5">
      {/* Header & Pattern Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            {!selectedLineId && (
              <button
                type="button"
                onClick={() => setSelectedLineId('L033')}
                className="text-[11.5px] text-[#087F73] hover:underline"
              >
                Aperçu par défaut : L033
              </button>
            )}
            <span
              className="font-mono font-bold text-[13px] px-2 py-0.5 rounded text-white"
              style={{ backgroundColor: lineColor }}
            >
              {line.short_name}
            </span>
            <h2 className="font-display font-semibold text-[15px] text-[#142B38] dark:text-slate-100">
              {line.name}
            </h2>
          </div>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-0.5">
            {activePattern
              ? `Variante ${activePattern.id} · Sens ${activePattern.direction} (${activePattern.origin} → ${activePattern.destination}) · ${stopIds.length} arrêts ordonnés`
              : 'Aucune variante disponible pour ce filtre.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#F5F7F9] dark:bg-slate-800 p-0.5 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px]">
            {(['both', 0, 1] as const).map((dir) => (
              <button
                key={String(dir)}
                type="button"
                onClick={() => {
                  setSelectedDirection(dir);
                  setSelectedPatternId(null);
                }}
                className={`px-2.5 py-1 rounded transition-colors ${
                  selectedDirection === dir
                    ? 'bg-white dark:bg-slate-700 text-[#142B38] dark:text-white font-medium'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                {dir === 'both' ? 'Tous sens' : `Sens ${dir}`}
              </button>
            ))}
          </div>

          <select
            aria-label="Variante de parcours"
            value={activePattern?.id ?? ''}
            onChange={(e) => setSelectedPatternId(e.target.value)}
            className="h-8 px-2 text-[12px] rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-100"
          >
            {linePatterns.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} (Sens {p.direction} · {p.stop_ids.length} arrêts)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode honesty banner */}
      {dataMode !== 'demo' && dataMode !== 'replay' && (
        <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/60 text-[12px] text-[#64748B] dark:text-slate-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#64748B] shrink-0" />
          <span>
            Mode <strong className="text-[#142B38] dark:text-slate-100">{dataMode === 'gtfs' ? 'GTFS historique' : 'Résultats de simulation'}</strong> :
            les positions véhicules instantanées et intervalles en ligne sont « Non disponible ». Activez la{' '}
            <em>Démonstration interactive</em> pour visualiser le mouvement synthétique sur l’échelle de ligne.
          </span>
        </div>
      )}

      {/* Route Ladder */}
      <section aria-label="Échelle de ligne ordonnée">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[13px] font-semibold text-[#142B38] dark:text-slate-100">
            Échelle de ligne (arrêts ordonnés)
          </h3>
          {activePattern && (
            <span className="text-[11.5px] text-[#64748B] dark:text-slate-400 font-mono">
              Départs 07:00–08:00 : {activePattern.weekday_0700_0800_count}
            </span>
          )}
        </div>

        <div className="overflow-x-auto pb-3 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 bg-[#F5F7F9]/60 dark:bg-slate-950/40">
          {stopIds.length === 0 ? (
            <div className="text-[12.5px] text-[#64748B]">Aucun arrêt ordonné pour cette variante.</div>
          ) : (
            <div className="relative min-w-max flex items-start gap-0 pt-7 pb-2">
              {stopIds.map((sid, idx) => {
                const stop = network.stopById.get(sid);
                const isSelected = selectedStopId === sid;
                const isFirst = idx === 0;
                const isLast = idx === stopIds.length - 1;
                // Find demo vehicles near this stop segment
                const segRatio = stopIds.length > 1 ? idx / (stopIds.length - 1) : 0;
                const nextRatio = stopIds.length > 1 ? (idx + 1) / (stopIds.length - 1) : 1;
                const segVehicles = vehiclesOnPattern.filter(
                  (v) => v.progress >= segRatio && v.progress < nextRatio,
                );

                return (
                  <div key={`${sid}-${idx}`} className="relative flex flex-col items-center w-[96px] shrink-0">
                    {/* Connecting line to next stop */}
                    {!isLast && (
                      <div
                        className="absolute top-[9px] left-1/2 w-full h-[3px]"
                        style={{ backgroundColor: lineColor, opacity: 0.45 }}
                      />
                    )}

                    {/* Synthetic vehicles on segment */}
                    {segVehicles.map((v, vIdx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVehicleId(v.id)}
                        title={`${v.id} · ${v.occupancy}/100 · Retard ${v.delayS >= 0 ? '+' : ''}${v.delayS}s`}
                        className={`absolute -top-7 left-3/4 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded border text-[10px] font-mono flex items-center gap-1 whitespace-nowrap ${
                          selectedVehicleId === v.id
                            ? 'bg-[#142B38] text-white border-[#142B38]'
                            : 'bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-100 border-slate-400'
                        }`}
                        style={{ marginTop: `${vIdx * -18}px` }}
                      >
                        <Bus className="w-3 h-3" style={{ color: lineColor }} />
                        <span>{v.id}</span>
                      </button>
                    ))}

                    {/* Stop node */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStopId(sid);
                        setSelectedVehicleId(null);
                      }}
                      className={`relative z-10 w-[18px] h-[18px] rounded-full border-2 transition-transform ${
                        isSelected
                          ? 'scale-125 bg-[#087F73] border-[#142B38]'
                          : isFirst || isLast
                            ? 'bg-white dark:bg-slate-900 border-[#142B38] dark:border-slate-200'
                            : 'bg-white dark:bg-slate-900 border-[#087F73]'
                      }`}
                      aria-label={`Arrêt ${idx + 1} : ${stop?.name ?? sid}`}
                    />
                    <span className="mt-1.5 font-mono text-[10px] text-[#64748B] dark:text-slate-400">
                      #{idx + 1}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] text-center leading-tight px-1 line-clamp-2 ${
                        isSelected
                          ? 'font-semibold text-[#087F73]'
                          : isFirst || isLast
                            ? 'font-semibold text-[#142B38] dark:text-slate-100'
                            : 'text-[#64748B] dark:text-slate-300'
                      }`}
                      title={stop?.name ?? sid}
                    >
                      {stop?.name ?? sid}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Time-Distance Diagram */}
      <section aria-label="Diagramme espace-temps">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="text-[13px] font-semibold text-[#142B38] dark:text-slate-100">
            Diagramme espace-temps (arrêts ordonnés × horaire)
          </h3>
          <div className="flex items-center gap-4 text-[11px] text-[#64748B] dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-5 border-t-2 border-dashed border-slate-500" />
              Horaire théorique / planifié
            </span>
            {(dataMode === 'demo' || dataMode === 'replay') && (
              <>
                <span className="flex items-center gap-1.5">
                  <span className="w-5 border-t-2 border-[#087F73]" />
                  Trajet synthétique / observé
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-5 border-t-2 border-dotted border-[#2563EB]" />
                  Prévision ETA
                </span>
              </>
            )}
          </div>
        </div>

        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded p-3 bg-white dark:bg-slate-950">
          {scheduledTrips.length === 0 ? (
            <div className="py-10 text-center text-[12.5px] text-[#64748B]">
              Aucun départ détaillé entre 07:00 et 08:00 pour la variante {activePattern?.id} dans le jeu fourni.
            </div>
          ) : (
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-[260px]">
              {/* Vertical time gridlines */}
              {[7 * 3600, 7.5 * 3600, 8 * 3600, 8.5 * 3600, 9 * 3600, 9.5 * 3600].map((t) => {
                const x = mapX(t);
                return (
                  <g key={t}>
                    <line x1={x} y1={padT} x2={x} y2={chartH - padB} stroke="#E2E8F0" strokeWidth={1} />
                    <text
                      x={x}
                      y={chartH - 8}
                      textAnchor="middle"
                      className="fill-[#64748B] text-[10px] font-mono"
                    >
                      {formatSecondsSinceMidnight(t)}
                    </text>
                  </g>
                );
              })}

              {/* Y axis stop markers */}
              <text x={padL - 8} y={padT + 8} textAnchor="end" className="fill-[#64748B] text-[10px] font-mono">
                Arrêt 1
              </text>
              <text
                x={padL - 8}
                y={chartH - padB - 2}
                textAnchor="end"
                className="fill-[#64748B] text-[10px] font-mono"
              >
                Arrêt {stopIds.length}
              </text>

              {/* Scheduled dashed trajectories */}
              {scheduledTrips.map((trip) => {
                const pts = trip.times
                  .map((t, idx) => `${mapX(t).toFixed(1)},${mapY(Math.min(idx, stopIds.length - 1)).toFixed(1)}`)
                  .join(' ');
                return (
                  <polyline
                    key={trip.id}
                    fill="none"
                    stroke="#64748B"
                    strokeWidth={1.3}
                    strokeDasharray="4 3"
                    opacity={0.75}
                    points={pts}
                  />
                );
              })}

              {/* Current simulation cursor in demo/replay */}
              {(dataMode === 'demo' || dataMode === 'replay') && (
                <line
                  x1={mapX(PILOT_START_MIDNIGHT_S + simTimeS)}
                  y1={padT}
                  x2={mapX(PILOT_START_MIDNIGHT_S + simTimeS)}
                  y2={chartH - padB}
                  stroke="#087F73"
                  strokeWidth={1.5}
                />
              )}

              {/* Active vehicles dot + dotted forecast to terminus */}
              {vehiclesOnPattern.map((v) => {
                const nowT = PILOT_START_MIDNIGHT_S + simTimeS;
                const xNow = mapX(nowT);
                const yNow = padT + v.progress * innerH;
                const xEnd = mapX(PILOT_START_MIDNIGHT_S + v.terminalEtaS);
                return (
                  <g key={v.id}>
                    <line
                      x1={xNow}
                      y1={yNow}
                      x2={xEnd}
                      y2={chartH - padB}
                      stroke="#2563EB"
                      strokeWidth={1.6}
                      strokeDasharray="2 3"
                    />
                    <circle cx={xNow} cy={yNow} r={4} fill={lineColor} stroke="#FFFFFF" strokeWidth={1.5} />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </section>
    </div>
  );
};
