import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Bus, Info, X } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { Assignment } from '../types/transit';
import { formatDuration, formatSimTime } from '../utils/time';

export const FlottePage: React.FC = () => {
  const { pilot, dataMode, setDataMode, activeVehicles, setImportModalOpen } = useTransit();

  const [sortBy, setSortBy] = useState<'busId' | 'lineId' | 'departure'>('busId');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);

  // Build illustrative rotation schedule ONLY for demonstration when no fleet plan imported
  const illustrativeAssignments = useMemo<Assignment[]>(() => {
    if (!pilot) return [];
    return pilot.trips.map((t, idx) => {
      const busNumber = (idx % pilot.experiment.physical_buses) + 1;
      const busId = `BUS-P${String(busNumber).padStart(2, '0')}`;
      const lineId = t.pattern_id.split('_')[0];
      const direction = t.pattern_id.includes('_dir1_') ? (1 as const) : (0 as const);
      const dep = t.stops[0]?.departure_s ?? 0;
      const arr = t.stops[t.stops.length - 1]?.arrival_s ?? dep + 1800;
      return {
        busId,
        tripId: t.gtfs_trip_id,
        lineId,
        patternId: t.pattern_id,
        direction,
        plannedDepartureS: dep,
        plannedArrivalS: arr,
        turnaroundDurationS: 360,
        rotationIndex: Math.floor(idx / pilot.experiment.physical_buses) + 1,
      };
    });
  }, [pilot]);

  const sortedRows = useMemo(() => {
    const base = [...illustrativeAssignments];
    base.sort((a, b) => {
      const cmp =
        sortBy === 'busId'
          ? a.busId.localeCompare(b.busId)
          : sortBy === 'lineId'
            ? a.lineId.localeCompare(b.lineId)
            : a.plannedDepartureS - b.plannedDepartureS;
      return sortAsc ? cmp : -cmp;
    });
    return base;
  }, [illustrativeAssignments, sortBy, sortAsc]);

  if (!pilot) {
    return <div className="p-6 text-[13px] text-[#64748B]">Chargement de la flotte pilote...</div>;
  }

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  const selectedBusTrips = selectedBusId
    ? illustrativeAssignments.filter((a) => a.busId === selectedBusId)
    : [];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      {/* Fleet Architecture Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3">
          <div className="text-[11.5px] text-[#64748B]">Autobus physiques (pilote)</div>
          <div className="font-mono text-[22px] font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
            {pilot.experiment.physical_buses}
          </div>
          <div className="text-[11px] text-[#64748B]">Flotte fixe, sans véhicules de réserve</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3">
          <div className="text-[11.5px] text-[#64748B]">Courses programmées (L033/L082/L139)</div>
          <div className="font-mono text-[22px] font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
            {pilot.experiment.scheduled_trips}
          </div>
          <div className="text-[11px] text-[#64748B]">Sur l’horizon 07:00–10:00 (10 800 s)</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3">
          <div className="text-[11.5px] text-[#64748B]">Rotations / réutilisations</div>
          <div className="font-mono text-[22px] font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
            {pilot.experiment.scheduled_trips - pilot.experiment.physical_buses}
          </div>
          <div className="text-[11px] text-[#64748B]">Arrivée terminus ≠ disponibilité immédiate</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3">
          <div className="text-[11.5px] text-[#64748B]">Capacité modélisée maximale</div>
          <div className="font-mono text-[22px] font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
            {pilot.capacity.max_per_bus} pax/bus
          </div>
          <div className="text-[11px] text-[#64748B]">
            {pilot.capacity.full_bus_services} services complets observés
          </div>
        </div>
      </div>

      {/* Explicit Provenance / Missing Fleet Plan Notice */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3 flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <div className="flex items-start gap-2 max-w-3xl">
          <Info className="w-4 h-4 text-[#087F73] shrink-0 mt-0.5" />
          <div className="text-[#64748B] dark:text-slate-300">
            <strong className="text-[#142B38] dark:text-slate-100">
              {dataMode === 'demo'
                ? 'Affectations illustratives de démonstration (52 bus / 66 courses) :'
                : 'Plan de flotte physique détaillé non inclus dans le jeu JSON :'}
            </strong>{' '}
            {dataMode === 'demo'
              ? 'chaque bus suit une affectation fixe illustrative avec 6 min de retournement requis avant réutilisation.'
              : 'les fichiers fournis confirment les totaux (52 autobus, 66 courses, 14 réutilisations) sans table nominative véhicule-course. Activez la démonstration ou importez un plan CSV.'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dataMode !== 'demo' && (
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className="h-8 px-3 rounded bg-[#087F73] text-white font-medium hover:bg-[#06695f]"
            >
              Afficher sous-ensemble démo
            </button>
          )}
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Importer plan de flotte
          </button>
        </div>
      </div>

      {/* Fleet Table + Rotation Drawer */}
      <div className="flex gap-4 min-h-0 flex-1">
        <div className="flex-1 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden flex flex-col">
          <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display font-semibold text-[13.5px] text-[#142B38] dark:text-slate-100">
              Registre d’affectation et rotations ({dataMode === 'demo' ? 'Démonstration illustrative' : 'Structure horaire pilote'})
            </h2>
            <span className="text-[11px] text-[#64748B]">
              Cliquer une ligne pour afficher le Gantt de rotation du bus
            </span>
          </div>

          <div className="overflow-auto flex-1">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead className="sticky top-0 bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                <tr>
                  <th className="py-2 px-3">
                    <button type="button" onClick={() => toggleSort('busId')} className="flex items-center gap-1">
                      ID véhicule <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2 px-3">
                    <button type="button" onClick={() => toggleSort('lineId')} className="flex items-center gap-1">
                      Ligne <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2 px-3">Course</th>
                  <th className="py-2 px-3">Sens</th>
                  <th className="py-2 px-3 text-right">
                    <button type="button" onClick={() => toggleSort('departure')} className="inline-flex items-center gap-1">
                      Départ prévu <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2 px-3 text-right">ETA terminus</th>
                  <th className="py-2 px-3 text-right">Disponibilité estimée</th>
                  <th className="py-2 px-3 text-right">Charge</th>
                  <th className="py-2 px-3">État</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {sortedRows.map((row) => {
                  const liveDemo = dataMode === 'demo' ? activeVehicles.find((v) => v.id === row.busId) : undefined;
                  return (
                    <tr
                      key={row.tripId}
                      onClick={() => setSelectedBusId(row.busId)}
                      className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                        selectedBusId === row.busId ? 'bg-teal-50/70 dark:bg-teal-950/30' : ''
                      }`}
                    >
                      <td className="py-2 px-3 font-mono font-semibold text-[#142B38] dark:text-slate-100">
                        {row.busId}
                        {row.rotationIndex > 1 && (
                          <span className="ml-1.5 text-[10px] text-[#087F73]">(Rot. #{row.rotationIndex})</span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold">{row.lineId}</td>
                      <td className="py-2 px-3 font-mono text-[11px] text-[#64748B] truncate max-w-[190px]">
                        {row.tripId}
                      </td>
                      <td className="py-2 px-3 font-mono">{row.direction}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatSimTime(row.plannedDepartureS, false)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatSimTime(row.plannedArrivalS, false)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[#2563EB]">
                        {formatSimTime(row.plannedArrivalS + row.turnaroundDurationS, false)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {liveDemo ? `${liveDemo.occupancy}/100` : 'Non disponible'}
                      </td>
                      <td className="py-2 px-3 text-[#64748B]">
                        {liveDemo ? liveDemo.status.replace('_', ' ') : 'Planifié (pilote)'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Rotation Gantt Drawer */}
        {selectedBusId && (
          <aside className="w-[340px] shrink-0 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Bus className="w-4 h-4 text-[#087F73]" />
                <h3 className="font-display font-semibold text-[14px]">
                  Rotation {selectedBusId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBusId(null)}
                aria-label="Fermer le détail véhicule"
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[12px] text-[#64748B]">
              Chronologie 07:00–10:00 (service commercial, retournement de 6 min, battement avant course suivante).
            </div>

            <div className="space-y-3">
              {selectedBusTrips.map((t, idx) => {
                const startPct = Math.max(0, Math.min(100, (t.plannedDepartureS / 10800) * 100));
                const durPct = Math.max(4, Math.min(100 - startPct, ((t.plannedArrivalS - t.plannedDepartureS) / 10800) * 100));
                const turnPct = Math.min(100 - startPct - durPct, (t.turnaroundDurationS / 10800) * 100);
                return (
                  <div key={t.tripId} className="space-y-1 text-[11.5px]">
                    <div className="flex justify-between font-mono">
                      <span className="font-semibold">
                        Course {idx + 1} · {t.lineId} (Sens {t.direction})
                      </span>
                      <span>
                        {formatSimTime(t.plannedDepartureS, false)} → {formatSimTime(t.plannedArrivalS, false)}
                      </span>
                    </div>
                    <div className="h-4 w-full bg-[#F5F7F9] dark:bg-slate-800 rounded relative overflow-hidden border border-[#E2E8F0] dark:border-slate-700">
                      <div
                        title="Service commercial"
                        className="absolute top-0 bottom-0 bg-[#087F73]"
                        style={{ left: `${startPct}%`, width: `${durPct}%` }}
                      />
                      <div
                        title="Retournement / battement technique (360 s)"
                        className="absolute top-0 bottom-0 bg-[#D97706]/70"
                        style={{ left: `${startPct + durPct}%`, width: `${turnPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Durée commerciale : {formatDuration(t.plannedArrivalS - t.plannedDepartureS)} · Dispo estimée :{' '}
                      <span className="font-mono">{formatSimTime(t.plannedArrivalS + t.turnaroundDurationS, false)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
