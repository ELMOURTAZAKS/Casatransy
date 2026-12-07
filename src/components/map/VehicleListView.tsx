import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Bus, LocateFixed } from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { formatSimTime, formatSignedSeconds } from '../../utils/time';

export const VehicleListView: React.FC<{ onTrackOnMap?: () => void }> = ({ onTrackOnMap }) => {
  const {
    dataMode,
    setDataMode,
    activeVehicles,
    selectedLineId,
    selectedVehicleId,
    setSelectedVehicleId,
    trackedVehicleId,
    setTrackedVehicleId,
    setSelectedLineId,
    setSelectedPatternId,
    setSelectedStopId,
    setImportModalOpen,
  } = useTransit();

  const [filterLine, setFilterLine] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'id' | 'line' | 'occupancy' | 'delay'>('line');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const list = activeVehicles.filter((v) => {
      if (filterLine !== 'all' && v.lineId !== filterLine) return false;
      if (selectedLineId && filterLine === 'selected' && v.lineId !== selectedLineId) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'id') cmp = a.id.localeCompare(b.id);
      else if (sortBy === 'line') cmp = a.lineId.localeCompare(b.lineId);
      else if (sortBy === 'occupancy') cmp = a.occupancy - b.occupancy;
      else if (sortBy === 'delay') cmp = a.delayS - b.delayS;
      return sortAsc ? cmp : -cmp;
    });
  }, [activeVehicles, filterLine, selectedLineId, sortBy, sortAsc]);

  if (dataMode !== 'demo' && dataMode !== 'replay') {
    return (
      <div className="h-full bg-white dark:bg-slate-900 p-8 flex flex-col items-center justify-center text-center">
        <div className="max-w-md space-y-3">
          <Bus className="w-8 h-8 text-[#64748B] mx-auto" />
          <h3 className="font-display font-semibold text-[15px] text-[#142B38] dark:text-slate-100">
            Positions véhicules en temps réel non disponibles
          </h3>
          <p className="text-[12.5px] text-[#64748B] dark:text-slate-400 leading-relaxed">
            Les fichiers GTFS et agrégats pilote fournis ne contiennent ni télémétrie véhicule mesurée ni affectation physique détaillée. Aucun véhicule simultané fictif n’est affiché en mode {dataMode === 'gtfs' ? 'GTFS historique' : 'Résultats de simulation'}.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className="h-8 px-3 rounded bg-[#087F73] hover:bg-[#06695f] text-white text-[12px] font-medium"
            >
              Activer la démonstration synthétique
            </button>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] font-medium text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Importer une trace CSV
            </button>
          </div>
        </div>
      </div>
    );
  }

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  return (
    <div className="h-full bg-white dark:bg-slate-900 flex flex-col">
      <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12.5px] font-medium text-[#142B38] dark:text-slate-100">
          {filtered.length} véhicules affichés ({dataMode === 'demo' ? 'Démonstration synthétique' : 'Relecture importée'})
        </div>
        <div className="flex items-center gap-2 text-[12px]">
          <label htmlFor="veh-line-filter" className="text-[#64748B]">
            Ligne :
          </label>
          <select
            id="veh-line-filter"
            value={filterLine}
            onChange={(e) => setFilterLine(e.target.value)}
            className="h-7 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="all">Toutes lignes actives</option>
            <option value="L033">L033</option>
            <option value="L082">L082</option>
            <option value="L139">L139</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead className="sticky top-0 bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300">
            <tr>
              <th className="py-2 px-3 font-semibold">
                <button type="button" onClick={() => toggleSort('line')} className="flex items-center gap-1">
                  Ligne <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-2 px-3 font-semibold">
                <button type="button" onClick={() => toggleSort('id')} className="flex items-center gap-1">
                  ID véhicule <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-2 px-3 font-semibold">Course</th>
              <th className="py-2 px-3 font-semibold">Prochain arrêt</th>
              <th className="py-2 px-3 font-semibold text-right">ETA</th>
              <th className="py-2 px-3 font-semibold text-right">
                <button type="button" onClick={() => toggleSort('delay')} className="inline-flex items-center gap-1">
                  Écart <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-2 px-3 font-semibold text-right">
                <button type="button" onClick={() => toggleSort('occupancy')} className="inline-flex items-center gap-1">
                  Charge <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-2 px-3 font-semibold text-right">Suivi carte</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {filtered.map((v) => {
              const isTracked = trackedVehicleId === v.id;
              return (
                <tr
                  key={v.id}
                  onClick={() => {
                    setSelectedVehicleId(v.id);
                    setSelectedLineId(v.lineId);
                    setSelectedPatternId(v.patternId);
                    setSelectedStopId(null);
                  }}
                  className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    selectedVehicleId === v.id ? 'bg-teal-50/70 dark:bg-teal-950/30' : ''
                  }`}
                >
                  <td className="py-2 px-3 font-mono font-semibold text-[#142B38] dark:text-slate-100">
                    {v.lineId}
                  </td>
                  <td className="py-2 px-3 font-mono">{v.id}</td>
                  <td className="py-2 px-3 font-mono text-[11px] text-[#64748B] truncate max-w-[170px]">
                    {v.tripId}
                  </td>
                  <td className="py-2 px-3 truncate max-w-[170px]">{v.nextStopName}</td>
                  <td className="py-2 px-3 font-mono text-right tabular-nums">
                    {formatSimTime(v.predictedArrivalS, false)}
                  </td>
                  <td
                    className={`py-2 px-3 font-mono text-right tabular-nums ${
                      v.delayS > 120 ? 'text-[#DC2626]' : v.delayS > 45 ? 'text-[#D97706]' : 'text-[#16865C]'
                    }`}
                  >
                    {formatSignedSeconds(v.delayS)}
                  </td>
                  <td className="py-2 px-3 font-mono text-right tabular-nums">{v.occupancy}/100</td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedVehicleId(v.id);
                        setTrackedVehicleId(v.id);
                        setSelectedLineId(v.lineId);
                        setSelectedPatternId(v.patternId);
                        setSelectedStopId(null);
                        onTrackOnMap?.();
                      }}
                      className={`h-6 px-2 rounded text-[11px] font-medium inline-flex items-center gap-1 ${
                        isTracked
                          ? 'bg-[#142B38] text-white'
                          : 'border border-[#087F73] text-[#087F73] hover:bg-teal-50 dark:hover:bg-teal-950/30'
                      }`}
                    >
                      <LocateFixed className="w-3 h-3" />
                      {isTracked ? 'Suivi' : 'Suivre'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
