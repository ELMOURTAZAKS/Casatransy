import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  List,
  LocateFixed,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  SlidersHorizontal,
  Waypoints,
} from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { NetworkMap } from '../components/map/NetworkMap';
import { SynopticView } from '../components/map/SynopticView';
import { VehicleListView } from '../components/map/VehicleListView';
import { formatDuration, formatSecondsSinceMidnight, formatSignedSeconds, formatSimTime } from '../utils/time';

export const SupervisionPage: React.FC = () => {
  const {
    network,
    pilot,
    networkScope,
    setNetworkScope,
    dataMode,
    selectedLineId,
    setSelectedLineId,
    setSelectedDirection,
    selectedPatternId,
    setSelectedPatternId,
    selectedStopId,
    setSelectedStopId,
    selectedVehicleId,
    setSelectedVehicleId,
    trackedVehicleId,
    setTrackedVehicleId,
    hoveredLineId,
    setHoveredLineId,
    startDemoTracking,
    visibleLineIds,
    toggleLineVisibility,
    isolateLine,
    showAllLines,
    triggerMapFit,
    simTimeS,
    setSimTimeS,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    activeVehicles,
    incidents,
    auditLog,
    setActivePage,
    setSelectedIncidentId,
  } = useTransit();

  const [centerTab, setCenterTab] = useState<'carte' | 'synoptique' | 'liste'>('carte');
  const [searchQuery, setSearchQuery] = useState('');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [expandedLines, setExpandedLines] = useState<Record<string, boolean>>({ L033: true, L139: true });

  const filteredLines = useMemo(() => {
    if (!network) return [];
    const q = searchQuery.trim().toLowerCase();
    return network.lines.filter((line) => {
      if (networkScope === 'pilot' && line.scope !== 'validated_pilot_scenario') return false;
      if (networkScope === 'studied' && line.scope !== 'previous_simulation_not_revalidated') return false;
      if (!q) return true;
      if (line.short_name.toLowerCase().includes(q) || line.name.toLowerCase().includes(q)) return true;
      const pats = network.patternsByLine.get(line.id) ?? [];
      return pats.some(
        (p) =>
          p.origin.toLowerCase().includes(q) ||
          p.destination.toLowerCase().includes(q) ||
          p.stop_ids.some((sid) => network.stopById.get(sid)?.name.toLowerCase().includes(q)),
      );
    });
  }, [network, networkScope, searchQuery]);

  const selectedLine = selectedLineId ? network?.lineById.get(selectedLineId) ?? null : null;
  const selectedStop = selectedStopId ? network?.stopById.get(selectedStopId) ?? null : null;
  const selectedVehicle = selectedVehicleId
    ? activeVehicles.find((v) => v.id === selectedVehicleId) ?? null
    : null;

  // Upcoming 07:00-08:00 departures at selected stop
  const stopSchedulePreview = useMemo(() => {
    if (!network || !selectedStop) return [];
    const rows: Array<{ lineId: string; headsign: string; timeS: number; direction: 0 | 1 }> = [];
    for (const lineId of selectedStop.servedLines ?? []) {
      const trips = network.tripsByLine.get(lineId) ?? [];
      for (const t of trips) {
        const pat = network.patternById.get(t.pattern_id);
        if (!pat) continue;
        const idx = pat.stop_ids.indexOf(selectedStop.id);
        if (idx >= 0 && t.arrival_s[idx] !== undefined) {
          rows.push({
            lineId,
            headsign: t.headsign,
            timeS: t.arrival_s[idx],
            direction: t.direction,
          });
        }
      }
    }
    return rows.sort((a, b) => a.timeS - b.timeS).slice(0, 14);
  }, [network, selectedStop]);

  if (!network || !pilot) {
    return (
      <div className="p-6 space-y-3">
        <div className="h-14 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  const scopeBadge = (scope: string) => {
    if (scope === 'validated_pilot_scenario') return 'Pilote';
    if (scope === 'previous_simulation_not_revalidated') return 'Étudiée';
    return 'GTFS';
  };

  const toggleExpand = (lineId: string) => {
    setExpandedLines((prev) => ({ ...prev, [lineId]: !prev[lineId] }));
  };

  const replayEnabled = dataMode === 'demo' || dataMode === 'replay';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F5F7F9] dark:bg-slate-950">
      {/* Contextual KPI Strip (56–64px) */}
      <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-3 text-[12px]">
        {networkScope === 'pilot' || dataMode === 'simulation' ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div>
              <span className="text-[#64748B] dark:text-slate-400 mr-1.5">Périmètre pilote :</span>
              <span className="font-mono font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
                3 lignes (L033, L082, L139)
              </span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-slate-400 mr-1.5">Flotte scénario :</span>
              <span className="font-mono font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
                52 bus · 66 courses · 14 rotations
              </span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-slate-400 mr-1.5">Totaux graine 51002 (07:00–10:00) :</span>
              <span className="font-mono font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
                9 594 voyageurs générés · 1 359 passages arrêts
              </span>
            </div>
            {dataMode === 'demo' && (
              <div>
                <span className="text-[#087F73] font-medium mr-1">Actifs synthétiques à {formatSimTime(simTimeS, false)} :</span>
                <span className="font-mono font-semibold tabular-nums">{activeVehicles.length} bus</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div>
              <span className="text-[#64748B] dark:text-slate-400 mr-1.5">Réseau historique :</span>
              <span className="font-mono font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
                {network.summary.lines} lignes · {network.summary.stops.toLocaleString('fr-FR')} arrêts · {network.summary.patterns} tracés
              </span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-slate-400 mr-1.5">Échantillon ouvré 07:00–08:00 :</span>
              <span className="font-mono font-semibold tabular-nums text-[#142B38] dark:text-slate-100">
                {network.summary.weekday_sample_trips.toLocaleString('fr-FR')} départs
              </span>
            </div>
            <div>
              <span className="text-[#64748B] dark:text-slate-400 mr-1.5">Positions temps réel :</span>
              <span className="font-medium text-[#64748B] dark:text-slate-300">
                {dataMode === 'demo'
                  ? `${activeVehicles.length} véhicules (démonstration synthétique)`
                  : dataMode === 'replay'
                    ? `${activeVehicles.length} véhicules (relecture)`
                    : 'Non disponible'}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-[11.5px] text-[#64748B] dark:text-slate-400 shrink-0">
          <span>Réf. GTFS 11/05/2026</span>
          {dataMode !== 'demo' ? (
            <button
              type="button"
              onClick={startDemoTracking}
              className="text-[#087F73] font-medium hover:underline whitespace-nowrap"
            >
              Démo synthétique · Suivre un bus
            </button>
          ) : !trackedVehicleId ? (
            <button
              type="button"
              onClick={startDemoTracking}
              className="text-[#087F73] font-medium hover:underline whitespace-nowrap"
            >
              Suivre un bus actif
            </button>
          ) : null}
        </div>
      </div>

      {/* Main 3-Pane Operational Area */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Searchable Network Tree */}
        {leftCollapsed ? (
          <div className="w-9 shrink-0 bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 flex flex-col items-center py-2">
            <button
              type="button"
              onClick={() => setLeftCollapsed(false)}
              aria-label="Ouvrir l'arborescence réseau"
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#142B38] dark:text-slate-200"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <aside
            aria-label="Catalogue des lignes et variantes"
            className="w-[280px] shrink-0 bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 flex flex-col min-h-0"
          >
            <div className="p-2.5 border-b border-[#E2E8F0] dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display font-semibold text-[12.5px] text-[#142B38] dark:text-slate-100">
                  Réseau ({filteredLines.length}/{network.lines.length})
                </span>
                <button
                  type="button"
                  onClick={() => setLeftCollapsed(true)}
                  aria-label="Réduire le panneau réseau"
                  className="p-1 rounded text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Code ligne, terminus, arrêt..."
                  aria-label="Rechercher une ligne, un terminus ou un arrêt"
                  className="w-full h-8 pl-8 pr-2.5 text-[12px] rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800 text-[#142B38] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#087F73]"
                />
              </div>

              {/* Scope & Selection Quick Actions */}
              <div className="flex flex-wrap gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={showAllLines}
                  className={`px-2 py-1 rounded border transition-colors ${
                    networkScope === 'full'
                      ? 'bg-[#142B38] text-white border-[#142B38]'
                      : 'border-[#E2E8F0] dark:border-slate-700 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  Tout afficher
                </button>
                <button
                  type="button"
                  onClick={() => setNetworkScope('pilot')}
                  className={`px-2 py-1 rounded border transition-colors ${
                    networkScope === 'pilot'
                      ? 'bg-[#087F73] text-white border-[#087F73]'
                      : 'border-[#E2E8F0] dark:border-slate-700 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  Pilote (3)
                </button>
                <button
                  type="button"
                  onClick={() => setNetworkScope('studied')}
                  className={`px-2 py-1 rounded border transition-colors ${
                    networkScope === 'studied'
                      ? 'bg-[#64748B] text-white border-[#64748B]'
                      : 'border-[#E2E8F0] dark:border-slate-700 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  Étudiées (4)
                </button>
                {selectedLineId && (
                  <button
                    type="button"
                    onClick={() => isolateLine(selectedLineId)}
                    className="px-2 py-1 rounded border border-[#087F73] text-[#087F73] hover:bg-teal-50 dark:hover:bg-teal-950/30"
                  >
                    Isoler {selectedLineId}
                  </button>
                )}
              </div>
            </div>

            {/* Line List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {filteredLines.length === 0 ? (
                <div className="p-4 text-[12px] text-[#64748B] text-center">
                  Aucune ligne ne correspond à « {searchQuery} ».
                </div>
              ) : (
                filteredLines.map((line) => {
                  const isSelected = selectedLineId === line.id;
                  const isVisible = visibleLineIds.includes(line.id);
                  const isExpanded = Boolean(expandedLines[line.id]);
                  const patterns = network.patternsByLine.get(line.id) ?? [];
                  const swatchColor =
                    line.scope === 'validated_pilot_scenario'
                      ? line.color
                      : line.scope === 'previous_simulation_not_revalidated'
                        ? '#64748B'
                        : '#94A3B8';

                  return (
                    <div
                      key={line.id}
                      onMouseEnter={() => setHoveredLineId(line.id)}
                      onMouseLeave={() => setHoveredLineId(null)}
                      className={
                        isSelected
                          ? 'bg-teal-50/70 dark:bg-teal-950/30'
                          : hoveredLineId === line.id
                            ? 'bg-slate-50 dark:bg-slate-800/60'
                            : ''
                      }
                    >
                      <div className="px-2.5 py-2 flex items-start gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <input
                          type="checkbox"
                          checked={isVisible}
                          onChange={() => toggleLineVisibility(line.id)}
                          aria-label={`Afficher la ligne ${line.short_name} sur la carte`}
                          className="mt-1 shrink-0 accent-[#087F73]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLineId(line.id);
                            setSelectedPatternId(null);
                            setSelectedStopId(null);
                            setSelectedVehicleId(null);
                            triggerMapFit();
                          }}
                          className="flex-1 min-w-0 text-left"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-sm shrink-0"
                                style={{ backgroundColor: swatchColor }}
                              />
                              <span className="font-mono font-semibold text-[12.5px] text-[#142B38] dark:text-slate-100">
                                {line.short_name}
                              </span>
                              <span className="text-[10.5px] text-[#64748B] dark:text-slate-400">
                                · {scopeBadge(line.scope)}
                              </span>
                            </div>
                            <span className="font-mono text-[10.5px] text-[#64748B] dark:text-slate-400">
                              {patterns.length} tr.
                            </span>
                          </div>
                          <div className="text-[11.5px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                            {line.name}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExpand(line.id)}
                          aria-label={`Déplier les variantes de ${line.short_name}`}
                          aria-expanded={isExpanded}
                          className="p-0.5 rounded text-[#64748B] hover:bg-slate-200/70 dark:hover:bg-slate-700"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="pl-7 pr-2.5 pb-2 space-y-1">
                          {patterns.map((pat) => (
                            <button
                              key={pat.id}
                              type="button"
                              onClick={() => {
                                setSelectedLineId(line.id);
                                setSelectedDirection(pat.direction);
                                setSelectedPatternId(pat.id);
                                setSelectedStopId(null);
                                triggerMapFit();
                              }}
                              className={`w-full text-left px-2 py-1 rounded text-[11px] border transition-colors ${
                                selectedPatternId === pat.id
                                  ? 'border-[#087F73] bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-100 font-medium'
                                  : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-[#64748B] dark:text-slate-400'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono">
                                  Sens {pat.direction} · {pat.id}
                                </span>
                                <span className="font-mono">{pat.stop_ids.length} arr.</span>
                              </div>
                              <div className="truncate text-[10.5px]">
                                {pat.origin} → {pat.destination}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Center Workspace: Carte | Synoptique | Liste */}
        <main className="flex-1 min-w-0 flex flex-col min-h-0">
          <div className="h-9 shrink-0 bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 px-3 flex items-center justify-between">
            <div className="flex items-center gap-1" role="tablist" aria-label="Vues centrales de supervision">
              <button
                type="button"
                role="tab"
                aria-selected={centerTab === 'carte'}
                onClick={() => setCenterTab('carte')}
                className={`h-7 px-2.5 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                  centerTab === 'carte'
                    ? 'bg-[#142B38] text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                Carte
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={centerTab === 'synoptique'}
                onClick={() => setCenterTab('synoptique')}
                className={`h-7 px-2.5 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                  centerTab === 'synoptique'
                    ? 'bg-[#142B38] text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Waypoints className="w-3.5 h-3.5" />
                Synoptique
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={centerTab === 'liste'}
                onClick={() => setCenterTab('liste')}
                className={`h-7 px-2.5 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                  centerTab === 'liste'
                    ? 'bg-[#142B38] text-white'
                    : 'text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Liste
              </button>
            </div>

            {selectedLine && (
              <div className="flex items-center gap-2 text-[11.5px] text-[#64748B] dark:text-slate-300 truncate">
                <span className="font-mono font-semibold text-[#142B38] dark:text-slate-100">
                  {selectedLine.short_name}
                </span>
                <span className="truncate hidden md:inline">{selectedLine.name}</span>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 relative">
            {centerTab === 'carte' && <NetworkMap />}
            {centerTab === 'synoptique' && <SynopticView />}
            {centerTab === 'liste' && <VehicleListView onTrackOnMap={() => setCenterTab('carte')} />}
          </div>
        </main>

        {/* Right Contextual Inspector */}
        {rightCollapsed ? (
          <div className="w-9 shrink-0 bg-white dark:bg-slate-900 border-l border-[#E2E8F0] dark:border-slate-800 flex flex-col items-center py-2">
            <button
              type="button"
              onClick={() => setRightCollapsed(false)}
              aria-label="Ouvrir l'inspecteur contextuel"
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-[#142B38] dark:text-slate-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <aside
            aria-label="Inspecteur contextuel"
            className="w-[320px] shrink-0 bg-white dark:bg-slate-900 border-l border-[#E2E8F0] dark:border-slate-800 flex flex-col min-h-0"
          >
            <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-semibold text-[12.5px] text-[#142B38] dark:text-slate-100">
                {selectedVehicle
                  ? `Véhicule ${selectedVehicle.id}`
                  : selectedStop
                    ? `Arrêt ${selectedStop.id}`
                    : selectedLine
                      ? `Ligne ${selectedLine.short_name}`
                      : 'Synthèse opérationnelle'}
              </span>
              <button
                type="button"
                onClick={() => setRightCollapsed(true)}
                aria-label="Réduire l'inspecteur"
                className="p-1 rounded text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-[12px]">
              {/* 1. Vehicle Inspector */}
              {selectedVehicle && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[13px] text-[#142B38] dark:text-slate-100">
                        {selectedVehicle.id}
                      </span>
                      <span className="font-mono text-[11px] text-[#087F73]">
                        {selectedVehicle.source === 'demo_synthetique' ? 'Démo synthétique' : 'Relecture importée'}
                      </span>
                    </div>
                    <div className="text-[#64748B] dark:text-slate-300">
                      Ligne <strong className="font-mono text-[#142B38] dark:text-slate-100">{selectedVehicle.lineId}</strong> · Sens {selectedVehicle.direction}
                    </div>
                    <div className="font-mono text-[11px] text-[#64748B] truncate">
                      Course : {selectedVehicle.tripId}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const isCurrentlyTracked = trackedVehicleId === selectedVehicle.id;
                        if (isCurrentlyTracked) {
                          setTrackedVehicleId(null);
                        } else {
                          setTrackedVehicleId(selectedVehicle.id);
                          setCenterTab('carte');
                        }
                      }}
                      className={`w-full h-7 mt-1 px-2 rounded text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                        trackedVehicleId === selectedVehicle.id
                          ? 'bg-[#142B38] text-white hover:bg-[#1e3d4f]'
                          : 'bg-[#087F73] text-white hover:bg-[#06695f]'
                      }`}
                    >
                      <LocateFixed className="w-3.5 h-3.5" />
                      {trackedVehicleId === selectedVehicle.id
                        ? 'Suivi actif · Arrêter le suivi'
                        : 'Suivre sur la carte'}
                    </button>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-[12px]">
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[11px] text-[#64748B]">Vitesse</dt>
                      <dd className="font-mono font-semibold tabular-nums">{selectedVehicle.speedKmh} km/h</dd>
                    </div>
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[11px] text-[#64748B]">Charge modélisée</dt>
                      <dd className="font-mono font-semibold tabular-nums">{selectedVehicle.occupancy} / 100</dd>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.min(100, selectedVehicle.occupancy)}%`,
                            backgroundColor:
                              selectedVehicle.occupancy >= 85
                                ? '#DC2626'
                                : selectedVehicle.occupancy >= 65
                                  ? '#D97706'
                                  : '#087F73',
                          }}
                        />
                      </div>
                    </div>
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[11px] text-[#64748B]">Écart horaire</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {formatSignedSeconds(selectedVehicle.delayS)}
                      </dd>
                    </div>
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[11px] text-[#64748B]">Distance restante</dt>
                      <dd className="font-mono font-semibold tabular-nums">{selectedVehicle.remainingDistanceKm} km</dd>
                    </div>
                  </dl>

                  <div className="space-y-1.5 border-t border-[#E2E8F0] dark:border-slate-800 pt-2.5">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Prochain arrêt</span>
                      <span className="font-medium text-right truncate max-w-[165px]">{selectedVehicle.nextStopName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Passage prévu / prédit</span>
                      <span className="font-mono tabular-nums">
                        {formatSimTime(selectedVehicle.scheduledArrivalS, false)} /{' '}
                        <span className="text-[#2563EB] font-semibold">
                          {formatSimTime(selectedVehicle.predictedArrivalS, false)}
                        </span>
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">ETA terminus</span>
                      <span className="font-mono tabular-nums">{formatSimTime(selectedVehicle.terminalEtaS, false)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Battement / dispo. estimée</span>
                      <span className="font-mono tabular-nums">
                        {formatDuration(selectedVehicle.turnaroundS)} → {formatSimTime(selectedVehicle.predictedReadinessS, false)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Dernière observation</span>
                      <span className="font-mono tabular-nums">{formatSimTime(selectedVehicle.lastObservationS, true)}</span>
                    </div>
                  </div>

                  {/* Upcoming stops along current trip */}
                  {selectedVehicle.upcomingStops && selectedVehicle.upcomingStops.length > 0 && (
                    <div className="border-t border-[#E2E8F0] dark:border-slate-800 pt-2.5">
                      <div className="text-[11px] font-semibold text-[#64748B] mb-1.5">
                        Prochains arrêts de la course
                      </div>
                      <div className="space-y-1">
                        {selectedVehicle.upcomingStops.map((us, idx) => (
                          <button
                            key={us.stopId}
                            type="button"
                            onClick={() => {
                              setSelectedStopId(us.stopId);
                              setSelectedVehicleId(null);
                              setTrackedVehicleId(null);
                            }}
                            className="w-full text-left flex items-center justify-between gap-2 px-1.5 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-800/60 text-[11.5px]"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  idx === 0 ? 'bg-[#087F73]' : 'bg-slate-400'
                                }`}
                              />
                              <span className="truncate text-[#142B38] dark:text-slate-100">{us.stopName}</span>
                            </div>
                            <span className="font-mono tabular-nums text-[11px] shrink-0">
                              <span className="text-[#64748B] mr-1">{formatSimTime(us.scheduledS, false)}</span>
                              <span className="text-[#2563EB] font-semibold">
                                {formatSimTime(us.predictedS, false)}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setCenterTab('synoptique');
                      }}
                      className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Voir la course
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage('regulation')}
                      className="h-8 px-2 rounded bg-[#087F73] hover:bg-[#06695f] text-white font-medium flex items-center justify-center gap-1"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Régulation
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage('incidents')}
                      className="col-span-2 h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                    >
                      Voir les événements liés
                    </button>
                  </div>
                </div>
              )}

              {/* 2. Stop Inspector */}
              {!selectedVehicle && selectedStop && (
                <div className="space-y-3">
                  <div>
                    <div className="font-semibold text-[13.5px] text-[#142B38] dark:text-slate-100">
                      {selectedStop.name}
                    </div>
                    <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                      ID GTFS : {selectedStop.id} · Code : {selectedStop.code}
                    </div>
                    <div className="font-mono text-[11px] text-[#64748B]">
                      {selectedStop.lat.toFixed(5)}, {selectedStop.lon.toFixed(5)}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B] mb-1">
                      Lignes desservant cet arrêt ({selectedStop.servedLines?.length ?? 0})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(selectedStop.servedLines ?? []).map((lid) => (
                        <button
                          key={lid}
                          type="button"
                          onClick={() => {
                            setSelectedLineId(lid);
                            setSelectedPatternId(null);
                            triggerMapFit();
                          }}
                          className={`px-2 py-0.5 rounded font-mono text-[11px] border ${
                            selectedLineId === lid
                              ? 'bg-[#087F73] text-white border-[#087F73]'
                              : 'border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {lid}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#E2E8F0] dark:border-slate-800 pt-2.5">
                    <div className="text-[11px] font-semibold text-[#64748B] mb-1.5">
                      Passages historiques (échantillon ouvré 07:00–08:00)
                    </div>
                    {stopSchedulePreview.length === 0 ? (
                      <div className="text-[#64748B] text-[11.5px]">
                        Aucun passage détaillé sur l’intervalle 07:00–08:00.
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-56 overflow-y-auto">
                        {stopSchedulePreview.map((row, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between py-1 px-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          >
                            <div className="min-w-0 pr-2">
                              <span className="font-mono font-semibold mr-1.5">{row.lineId}</span>
                              <span className="text-[#64748B] truncate">{row.headsign}</span>
                            </div>
                            <span className="font-mono tabular-nums shrink-0">
                              {formatSecondsSinceMidnight(row.timeS)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStopId(null)}
                    className="w-full h-8 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Fermer la fiche arrêt
                  </button>
                </div>
              )}

              {/* 3. Line Inspector */}
              {!selectedVehicle && !selectedStop && selectedLine && (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono font-bold px-2 py-0.5 rounded text-white"
                        style={{
                          backgroundColor:
                            selectedLine.scope === 'validated_pilot_scenario' ? selectedLine.color : '#087F73',
                        }}
                      >
                        {selectedLine.short_name}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {selectedLine.scope === 'validated_pilot_scenario'
                          ? 'Périmètre pilote validé'
                          : selectedLine.scope === 'previous_simulation_not_revalidated'
                            ? 'Étudiée antérieurement (non revalidée)'
                            : 'GTFS historique uniquement'}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[13px] text-[#142B38] dark:text-slate-100 mt-1.5">
                      {selectedLine.name}
                    </h3>
                  </div>

                  <dl className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[10.5px] text-[#64748B]">Semaine</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {selectedLine.service_trip_counts.SVC_WEEKDAY ?? 0}
                      </dd>
                    </div>
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[10.5px] text-[#64748B]">Samedi</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {selectedLine.service_trip_counts.SVC_SATURDAY ?? 0}
                      </dd>
                    </div>
                    <div className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <dt className="text-[10.5px] text-[#64748B]">Dimanche</dt>
                      <dd className="font-mono font-semibold tabular-nums">
                        {selectedLine.service_trip_counts.SVC_SUNDAY ?? 0}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <div className="text-[11px] font-semibold text-[#64748B] mb-1">
                      Variantes directionnelles ({(network.patternsByLine.get(selectedLine.id) ?? []).length})
                    </div>
                    <div className="space-y-1.5">
                      {(network.patternsByLine.get(selectedLine.id) ?? []).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPatternId(p.id);
                            setSelectedDirection(p.direction);
                          }}
                          className={`w-full text-left p-2 rounded border text-[11.5px] ${
                            selectedPatternId === p.id
                              ? 'border-[#087F73] bg-teal-50/50 dark:bg-teal-950/30'
                              : 'border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="font-semibold">
                              {p.id} (Sens {p.direction})
                            </span>
                            <span>{p.stop_ids.length} arrêts</span>
                          </div>
                          <div className="text-[#64748B] truncate">
                            {p.origin} → {p.destination}
                          </div>
                          <div className="text-[10.5px] text-[#64748B] font-mono mt-0.5">
                            07:00–08:00 : {p.weekday_0700_0800_count} départs
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCenterTab('synoptique')}
                      className="h-8 px-2 rounded bg-[#087F73] hover:bg-[#06695f] text-white font-medium"
                    >
                      Voir synoptique
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePage('lignes')}
                      className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                    >
                      Fiche complète
                    </button>
                  </div>
                </div>
              )}

              {/* 4. Default Operational Summary */}
              {!selectedVehicle && !selectedStop && !selectedLine && (
                <div className="space-y-4">
                  <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/60 space-y-1.5">
                    <div className="font-semibold text-[#142B38] dark:text-slate-100">
                      Scénario pilote mesuré (graine 51002)
                    </div>
                    <p className="text-[11.5px] text-[#64748B] dark:text-slate-300 leading-relaxed">
                      Lignes L033, L082, L139 sur horizon 10 800 s (07:00–10:00). 66/66 courses et 1 359/1 359 arrêts servis sans accident.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActivePage('analyse')}
                      className="text-[11.5px] font-medium text-[#087F73] hover:underline"
                    >
                      Comparer les 4 stratégies →
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-[#142B38] dark:text-slate-100 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                        File d’alertes ({incidents.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setActivePage('incidents')}
                        className="text-[11px] text-[#087F73] hover:underline"
                      >
                        Tout voir
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {incidents.slice(0, 4).map((inc) => (
                        <button
                          key={inc.id}
                          type="button"
                          onClick={() => {
                            setSelectedIncidentId(inc.id);
                            setActivePage('incidents');
                          }}
                          className="w-full text-left p-2 rounded border border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 space-y-0.5"
                        >
                          <div className="flex items-center justify-between text-[10.5px] text-[#64748B]">
                            <span
                              className={`font-semibold uppercase ${
                                inc.priority === 'critique'
                                  ? 'text-[#DC2626]'
                                  : inc.priority === 'majeur'
                                    ? 'text-[#D97706]'
                                    : 'text-[#64748B]'
                              }`}
                            >
                              {inc.priority}
                            </span>
                            <span>{inc.timestampLabel}</span>
                          </div>
                          <div className="font-medium text-[#142B38] dark:text-slate-100 leading-snug">
                            {inc.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-[#142B38] dark:text-slate-100">
                        Historique récent
                      </span>
                      <button
                        type="button"
                        onClick={() => setActivePage('journal')}
                        className="text-[11px] text-[#087F73] hover:underline"
                      >
                        Journal
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {auditLog.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          className="p-2 rounded border border-[#E2E8F0] dark:border-slate-800 text-[11px] space-y-0.5"
                        >
                          <div className="flex justify-between text-[#64748B] font-mono">
                            <span>{a.type}</span>
                            <span>{a.timestamp.slice(11)}</span>
                          </div>
                          <div className="text-[#142B38] dark:text-slate-200">{a.summary}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Collapsible Bottom Playback / Timeline Bar */}
      <div className="shrink-0 bg-white dark:bg-slate-900 border-t border-[#E2E8F0] dark:border-slate-800 px-3 py-1.5">
        {bottomCollapsed ? (
          <div className="flex items-center justify-between text-[11.5px] text-[#64748B]">
            <span>Chronologie pilote (07:00–10:00) · Perturbation 07:30–07:40</span>
            <button
              type="button"
              onClick={() => setBottomCollapsed(false)}
              className="text-[#087F73] font-medium hover:underline"
            >
              Afficher la barre temporelle
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!replayEnabled}
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? 'Mettre en pause' : 'Lire la séquence'}
                className="h-7 w-7 rounded bg-[#087F73] text-white flex items-center justify-center disabled:opacity-40"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                disabled={!replayEnabled}
                onClick={() => {
                  setIsPlaying(false);
                  setSimTimeS(0);
                }}
                aria-label="Redémarrer à 07:00"
                className="h-7 w-7 rounded border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!replayEnabled}
                onClick={() => setSimTimeS(Math.min(10800, simTimeS + 30))}
                aria-label="Avancer de 30 secondes"
                className="h-7 w-7 rounded border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="font-mono text-[12px] font-semibold tabular-nums w-[72px] text-[#142B38] dark:text-slate-100">
              {formatSimTime(simTimeS, true)}
            </div>

            {/* Scrubber with 07:30-07:40 (1800-2400s / 10800s = 16.6%..22.2%) marker */}
            <div className="flex-1 min-w-[200px] relative flex items-center">
              <div
                title="Perturbation programmée tronçon 41830789#0 (07:30–07:40)"
                className="absolute h-2 bg-[#D97706]/35 border border-[#D97706]/70 rounded-sm pointer-events-none"
                style={{ left: `${(1800 / 10800) * 100}%`, width: `${(600 / 10800) * 100}%` }}
              />
              <input
                type="range"
                min={0}
                max={10800}
                step={15}
                disabled={!replayEnabled}
                value={simTimeS}
                onChange={(e) => setSimTimeS(Number(e.target.value))}
                aria-label="Curseur temporel 07:00 à 10:00"
                className="w-full accent-[#087F73] disabled:opacity-40 relative z-10"
              />
            </div>

            {/* Speed selector */}
            <div className="flex items-center gap-0.5 text-[11px] font-mono">
              {([1, 2, 5, 10, 30] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  disabled={!replayEnabled}
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`px-1.5 py-0.5 rounded border disabled:opacity-40 ${
                    playbackSpeed === spd
                      ? 'bg-[#142B38] text-white border-[#142B38]'
                      : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B]'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>

            <div className="text-[11px] text-[#64748B] dark:text-slate-400 flex items-center gap-2">
              {!replayEnabled ? (
                <span>Relecture temporelle inactive (mode agrégé / historique)</span>
              ) : (
                <span>
                  {dataMode === 'demo' ? 'Démo synthétique · Perturbation 07:30–07:40' : 'Trace importée'}
                </span>
              )}
              <button
                type="button"
                onClick={() => setBottomCollapsed(true)}
                className="text-[#64748B] hover:text-[#142B38] dark:hover:text-white underline"
              >
                Masquer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
