import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  AuditEntry,
  DataMode,
  DispatchProposal,
  HoldingRecommendation,
  ImportedReplayData,
  Incident,
  NavPage,
  NetworkDataset,
  NetworkScope,
  PilotDataset,
  Scenario,
  Vehicle,
} from '../types/transit';
import { loadFullNetwork, loadPilotDataset } from '../data/repository';
import {
  INITIAL_AUDIT_ENTRIES,
  INITIAL_DEMO_INCIDENT,
  INITIAL_DISPATCH_PROPOSALS,
  INITIAL_HOLDING_RECOMMENDATIONS,
  INITIAL_INCIDENTS,
  INITIAL_SCENARIOS,
} from '../data/pilotFacts';
import { computeSyntheticDemoVehicles } from '../utils/regulationMath';

const STORAGE_AUDIT_KEY = 'casa_reg_audit_v1';
const STORAGE_SETTINGS_KEY = 'casa_reg_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  density: 'compact',
  timeFormat: 'clock',
  defaultScope: 'full',
  showStopMarkers: true,
  showRouteLabels: true,
  emphasizePilot: true,
  offlineVectorMap: false,
  maxExtraDispatchS: 180,
  maxHoldS: 90,
  minRearGapS: 60,
  freshnessThresholdS: 45,
  uncertaintyMarginS: 34,
  defaultSimDurationS: 10800,
  defaultSimSeed: 51002,
  defaultPlaybackSpeed: 5,
};

const VALID_PAGES: NavPage[] = [
  'supervision',
  'lignes',
  'flotte',
  'planification',
  'regulation',
  'incidents',
  'journal',
  'simulation',
  'analyse',
  'modeles',
  'parametres',
];

function parsePageFromHash(): NavPage {
  if (typeof window === 'undefined') return 'supervision';
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0] as NavPage;
  return VALID_PAGES.includes(hash) ? hash : 'supervision';
}

interface TransitContextValue {
  loading: boolean;
  loadError: string | null;
  network: NetworkDataset | null;
  pilot: PilotDataset | null;

  activePage: NavPage;
  setActivePage: (page: NavPage) => void;

  networkScope: NetworkScope;
  setNetworkScope: (scope: NetworkScope) => void;

  dataMode: DataMode;
  setDataMode: (mode: DataMode) => void;

  selectedLineId: string | null;
  setSelectedLineId: (lineId: string | null) => void;
  selectedDirection: 0 | 1 | 'both';
  setSelectedDirection: (dir: 0 | 1 | 'both') => void;
  selectedPatternId: string | null;
  setSelectedPatternId: (patternId: string | null) => void;
  selectedStopId: string | null;
  setSelectedStopId: (stopId: string | null) => void;
  selectedVehicleId: string | null;
  setSelectedVehicleId: (vehicleId: string | null) => void;
  trackedVehicleId: string | null;
  setTrackedVehicleId: (vehicleId: string | null) => void;
  hoveredLineId: string | null;
  setHoveredLineId: (lineId: string | null) => void;
  hoveredStopId: string | null;
  setHoveredStopId: (stopId: string | null) => void;
  startDemoTracking: () => void;
  selectedIncidentId: string | null;
  setSelectedIncidentId: (incidentId: string | null) => void;

  visibleLineIds: string[];
  setVisibleLineIds: (ids: string[]) => void;
  toggleLineVisibility: (lineId: string) => void;
  isolateLine: (lineId: string) => void;
  showAllLines: () => void;

  mapFitTrigger: number;
  triggerMapFit: () => void;

  simTimeS: number;
  setSimTimeS: (t: number) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  playbackSpeed: 1 | 2 | 5 | 10 | 30;
  setPlaybackSpeed: (speed: 1 | 2 | 5 | 10 | 30) => void;

  activeVehicles: Vehicle[];

  incidents: Incident[];
  updateIncident: (id: string, patch: Partial<Incident>, auditNote?: string) => void;

  dispatchProposals: DispatchProposal[];
  decideDispatchProposal: (id: string, status: 'approuve' | 'rejete', rationale: string) => void;

  holdingRecommendations: HoldingRecommendation[];
  decideHoldingRecommendation: (id: string, status: 'approuve' | 'rejete' | 'aucune_action', rationale: string) => void;

  scenarios: Scenario[];
  addScenario: (scenario: Scenario) => void;

  auditLog: AuditEntry[];
  appendAudit: (entry: Omit<AuditEntry, 'id' | 'timestamp'>) => void;
  resetLocalData: () => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;

  importedReplay: ImportedReplayData | null;
  setImportedReplay: (data: ImportedReplayData | null) => void;
  importModalOpen: boolean;
  setImportModalOpen: (open: boolean) => void;
  alertDrawerOpen: boolean;
  setAlertDrawerOpen: (open: boolean) => void;

  tourStep: number | null;
  setTourStep: (step: number | null) => void;
  applyTourStep: (step: number) => void;
}

const TransitContext = createContext<TransitContextValue | null>(null);

export const TransitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [network, setNetwork] = useState<NetworkDataset | null>(null);
  const [pilot, setPilot] = useState<PilotDataset | null>(null);

  const [activePage, setActivePageState] = useState<NavPage>(() => parsePageFromHash());
  const [networkScope, setNetworkScopeState] = useState<NetworkScope>('full');
  const [dataMode, setDataModeState] = useState<DataMode>('gtfs');

  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [selectedDirection, setSelectedDirection] = useState<0 | 1 | 'both'>('both');
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [trackedVehicleId, setTrackedVehicleId] = useState<string | null>(null);
  const [hoveredLineId, setHoveredLineId] = useState<string | null>(null);
  const [hoveredStopId, setHoveredStopId] = useState<string | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  const [visibleLineIds, setVisibleLineIds] = useState<string[]>([]);
  const [mapFitTrigger, setMapFitTrigger] = useState(0);

  const [simTimeS, setSimTimeS] = useState<number>(1860); // 07:31:00 inside disruption window
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 5 | 10 | 30>(5);

  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [dispatchProposals, setDispatchProposals] = useState<DispatchProposal[]>(INITIAL_DISPATCH_PROPOSALS);
  const [holdingRecommendations, setHoldingRecommendations] = useState<HoldingRecommendation[]>(
    INITIAL_HOLDING_RECOMMENDATIONS,
  );
  const [scenarios, setScenarios] = useState<Scenario[]>(INITIAL_SCENARIOS);
  const [importedReplay, setImportedReplay] = useState<ImportedReplayData | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [alertDrawerOpen, setAlertDrawerOpen] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_AUDIT_ENTRIES;
  });

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Persist audit log
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AUDIT_KEY, JSON.stringify(auditLog));
    } catch {
      // ignore
    }
  }, [auditLog]);

  // Load both datasets once
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [net, pil] = await Promise.all([loadFullNetwork(), loadPilotDataset()]);
        if (!mounted) return;
        setNetwork(net);
        setPilot(pil);
        setVisibleLineIds(net.lines.map((l) => l.id));
        setLoading(false);
      } catch (err) {
        if (!mounted) return;
        setLoadError(err instanceof Error ? err.message : 'Erreur de chargement des données.');
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Sync URL hash
  useEffect(() => {
    const onHashChange = () => setActivePageState(parsePageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActivePage = useCallback((page: NavPage) => {
    setActivePageState(page);
    if (typeof window !== 'undefined' && window.location.hash !== `#/${page}`) {
      window.location.hash = `#/${page}`;
    }
  }, []);

  const triggerMapFit = useCallback(() => setMapFitTrigger((n) => n + 1), []);

  const setNetworkScope = useCallback(
    (scope: NetworkScope) => {
      setNetworkScopeState(scope);
      if (!network) return;
      if (scope === 'full') {
        setVisibleLineIds(network.lines.map((l) => l.id));
      } else if (scope === 'pilot') {
        setVisibleLineIds(
          network.lines.filter((l) => l.scope === 'validated_pilot_scenario').map((l) => l.id),
        );
        if (selectedLineId && !['L033', 'L082', 'L139'].includes(selectedLineId)) {
          setSelectedLineId('L033');
          setSelectedPatternId(null);
        }
      } else {
        setVisibleLineIds(
          network.lines
            .filter((l) => l.scope === 'previous_simulation_not_revalidated')
            .map((l) => l.id),
        );
      }
      setMapFitTrigger((n) => n + 1);
    },
    [network, selectedLineId],
  );

  const setDataMode = useCallback(
    (mode: DataMode) => {
      setDataModeState(mode);
      if (mode !== 'demo' && mode !== 'replay') {
        setIsPlaying(false);
      }
      setIncidents((prev) => {
        const hasDemo = prev.some((i) => i.id === INITIAL_DEMO_INCIDENT.id);
        if (mode === 'demo' && !hasDemo) {
          return [INITIAL_DEMO_INCIDENT, ...prev];
        }
        if (mode !== 'demo' && hasDemo) {
          return prev.filter((i) => i.id !== INITIAL_DEMO_INCIDENT.id);
        }
        return prev;
      });
    },
    [],
  );

  // Playback timer loop
  useEffect(() => {
    if (!isPlaying || (dataMode !== 'demo' && dataMode !== 'replay')) return;
    const interval = window.setInterval(() => {
      setSimTimeS((prev) => {
        const next = prev + playbackSpeed;
        if (next >= 10800) {
          setIsPlaying(false);
          return 10800;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying, playbackSpeed, dataMode]);

  // Compute active vehicles ONLY in demo mode or imported replay mode
  const activeVehicles = useMemo<Vehicle[]>(() => {
    if (!network || !pilot) return [];
    if (dataMode === 'demo') {
      const patMeta = new Map<string, { line: string; direction: 0 | 1; shapeId: string }>();
      for (const p of pilot.patterns) {
        patMeta.set(p.id, { line: p.line, direction: p.direction, shapeId: p.shape_id });
      }
      return computeSyntheticDemoVehicles(
        simTimeS,
        pilot.trips,
        network.stopById,
        patMeta,
        network.shapeById,
        [pilot.experiment.disruption.start_s, pilot.experiment.disruption.end_s],
      );
    }
    if (dataMode === 'replay' && importedReplay) {
      // Nearest telemetry per vehicle within +/- 30s
      const windowPts = importedReplay.telemetryPoints.filter(
        (t) => Math.abs(t.timestampS - simTimeS) <= 30,
      );
      const byVeh = new Map<string, Vehicle>();
      for (const pt of windowPts) {
        byVeh.set(pt.vehicleId, {
          id: pt.vehicleId,
          lineId: pt.lineId,
          patternId: `${pt.lineId}_import`,
          tripId: pt.tripId,
          direction: 0,
          lat: pt.lat,
          lon: pt.lon,
          bearingDeg: 0,
          progress: 0.5,
          speedKmh: pt.speedKmh,
          occupancy: pt.occupancy ?? 0,
          nextStopId: '',
          nextStopName: 'Selon trace importée',
          scheduledArrivalS: pt.timestampS,
          predictedArrivalS: pt.timestampS,
          delayS: 0,
          remainingDistanceKm: 0,
          terminalEtaS: pt.timestampS,
          turnaroundS: 360,
          predictedReadinessS: pt.timestampS + 360,
          lastObservationS: pt.timestampS,
          status: 'en_circulation',
          source: 'relecture_importee',
        });
      }
      return Array.from(byVeh.values());
    }
    return [];
  }, [dataMode, importedReplay, network, pilot, simTimeS]);

  const appendAudit = useCallback((entry: Omit<AuditEntry, 'id' | 'timestamp'>) => {
    const now = new Date();
    const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 8)}`;
    const id = `AUD-${String(Date.now()).slice(-6)}`;
    setAuditLog((prev) => [{ ...entry, id, timestamp: ts }, ...prev]);
  }, []);

  const toggleLineVisibility = useCallback((lineId: string) => {
    setVisibleLineIds((prev) =>
      prev.includes(lineId) ? prev.filter((id) => id !== lineId) : [...prev, lineId],
    );
  }, []);

  const isolateLine = useCallback((lineId: string) => {
    setVisibleLineIds([lineId]);
    setSelectedLineId(lineId);
    setSelectedStopId(null);
    setSelectedVehicleId(null);
    setMapFitTrigger((n) => n + 1);
  }, []);

  const showAllLines = useCallback(() => {
    if (!network) return;
    setNetworkScopeState('full');
    setVisibleLineIds(network.lines.map((l) => l.id));
    setMapFitTrigger((n) => n + 1);
  }, [network]);

  const updateIncident = useCallback(
    (id: string, patch: Partial<Incident>, auditNote?: string) => {
      setIncidents((prev) => prev.map((inc) => (inc.id === id ? { ...inc, ...patch } : inc)));
      if (auditNote) {
        appendAudit({
          source: 'Console Incidents',
          type: 'incident',
          summary: auditNote,
          status: patch.status ?? 'Mis à jour',
          operatorRole: patch.assignedRole ?? 'Régulateur',
        });
      }
    },
    [appendAudit],
  );

  const decideDispatchProposal = useCallback(
    (id: string, status: 'approuve' | 'rejete', rationale: string) => {
      setDispatchProposals((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          appendAudit({
            source: 'Planification dynamique (local)',
            type: 'planification',
            lineId: p.lineId,
            vehicleId: p.busId,
            summary: `${status === 'approuve' ? 'Approbation locale' : 'Rejet'} départ ${p.tripId}`,
            status: status === 'approuve' ? 'Approuvé localement' : 'Rejeté',
            operatorRole: 'Régulateur',
            beforeValue: `${p.originalDepartureS} s`,
            afterValue: `${status === 'approuve' ? p.proposedDepartureS : p.originalDepartureS} s`,
            rationale,
          });
          return { ...p, status };
        }),
      );
    },
    [appendAudit],
  );

  const decideHoldingRecommendation = useCallback(
    (id: string, status: 'approuve' | 'rejete' | 'aucune_action', rationale: string) => {
      setHoldingRecommendations((prev) =>
        prev.map((h) => {
          if (h.id !== id) return h;
          appendAudit({
            source: 'Régulation (démonstration locale)',
            type: 'regulation',
            lineId: h.lineId,
            vehicleId: h.vehicleId,
            summary: `${
              status === 'approuve'
                ? `Maintien local ${h.recommendedHoldS} s validé`
                : status === 'aucune_action'
                  ? 'Maintien nul confirmé'
                  : 'Recommandation rejetée'
            } — ${h.stopName}`,
            status:
              status === 'approuve'
                ? 'Approuvé (local)'
                : status === 'aucune_action'
                  ? 'Aucune action'
                  : 'Rejeté',
            operatorRole: 'Régulateur',
            beforeValue: `Écart avant ${h.frontGapS} s`,
            afterValue: status === 'approuve' ? `Maintien +${h.recommendedHoldS} s` : '0 s',
            rationale,
          });
          return { ...h, status };
        }),
      );
    },
    [appendAudit],
  );

  const addScenario = useCallback(
    (scenario: Scenario) => {
      setScenarios((prev) => [scenario, ...prev]);
      appendAudit({
        source: 'Gestionnaire Simulation (local)',
        type: 'simulation',
        lineId: scenario.lineIds.join(', '),
        summary: `Prévisualisation scénario enregistrée : ${scenario.name} (graine ${scenario.seed})`,
        status: 'Enregistré (non exécuté)',
        operatorRole: 'Analyste transport',
        rationale: 'Backend SUMO/TraCI non connecté — configuration sauvegardée localement.',
      });
    },
    [appendAudit],
  );

  const resetLocalData = useCallback(() => {
    setAuditLog(INITIAL_AUDIT_ENTRIES);
    setDispatchProposals(INITIAL_DISPATCH_PROPOSALS);
    setHoldingRecommendations(INITIAL_HOLDING_RECOMMENDATIONS);
    setIncidents(INITIAL_INCIDENTS);
    setScenarios(INITIAL_SCENARIOS);
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.removeItem(STORAGE_AUDIT_KEY);
      localStorage.removeItem(STORAGE_SETTINGS_KEY);
    } catch {
      // ignore
    }
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyTourStep = useCallback(
    (step: number) => {
      setTourStep(step);
      if (step === 0) {
        setActivePage('supervision');
        setNetworkScope('full');
        setDataMode('gtfs');
        setSelectedLineId(null);
        setSelectedStopId(null);
        setSelectedVehicleId(null);
      } else if (step === 1) {
        setActivePage('supervision');
        setNetworkScope('full');
        setSelectedLineId('L033');
        setSelectedDirection('both');
        setSelectedPatternId(null);
        triggerMapFit();
      } else if (step === 2) {
        setActivePage('supervision');
        setNetworkScope('pilot');
        setDataMode('demo');
        setSelectedLineId('L082');
        setSelectedDirection(0);
        setSimTimeS(1860);
      } else if (step === 3) {
        setActivePage('regulation');
        setDataMode('demo');
      } else if (step === 4) {
        setActivePage('incidents');
        setSelectedIncidentId('INC-L139-P7-SAT');
      } else if (step === 5) {
        setActivePage('analyse');
      }
    },
    [setActivePage, setDataMode, setNetworkScope, triggerMapFit],
  );

  const startDemoTracking = useCallback(() => {
    setNetworkScope('pilot');
    setDataMode('demo');
    setSimTimeS(1860);
    setIsPlaying(true);
    setSelectedLineId('L033');
    setSelectedStopId(null);
    // Compute first active vehicle deterministically at 1860s so tracking locks immediately
    if (network && pilot) {
      const patMeta = new Map<string, { line: string; direction: 0 | 1; shapeId: string }>();
      for (const p of pilot.patterns) {
        patMeta.set(p.id, { line: p.line, direction: p.direction, shapeId: p.shape_id });
      }
      const vehs = computeSyntheticDemoVehicles(
        1860,
        pilot.trips,
        network.stopById,
        patMeta,
        network.shapeById,
        [pilot.experiment.disruption.start_s, pilot.experiment.disruption.end_s],
      );
      const preferred = vehs.find((v) => v.lineId === 'L033') ?? vehs[0];
      if (preferred) {
        setSelectedVehicleId(preferred.id);
        setTrackedVehicleId(preferred.id);
        setSelectedLineId(preferred.lineId);
        setSelectedPatternId(preferred.patternId);
      }
    }
  }, [network, pilot, setDataMode, setNetworkScope]);

  // Clear tracking if data mode leaves demo/replay
  useEffect(() => {
    if (dataMode !== 'demo' && dataMode !== 'replay') {
      setTrackedVehicleId(null);
    }
  }, [dataMode]);

  const value: TransitContextValue = {
    loading,
    loadError,
    network,
    pilot,
    activePage,
    setActivePage,
    networkScope,
    setNetworkScope,
    dataMode,
    setDataMode,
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
    trackedVehicleId,
    setTrackedVehicleId,
    hoveredLineId,
    setHoveredLineId,
    hoveredStopId,
    setHoveredStopId,
    startDemoTracking,
    selectedIncidentId,
    setSelectedIncidentId,
    visibleLineIds,
    setVisibleLineIds,
    toggleLineVisibility,
    isolateLine,
    showAllLines,
    mapFitTrigger,
    triggerMapFit,
    simTimeS,
    setSimTimeS,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    activeVehicles,
    incidents,
    updateIncident,
    dispatchProposals,
    decideDispatchProposal,
    holdingRecommendations,
    decideHoldingRecommendation,
    scenarios,
    addScenario,
    auditLog,
    appendAudit,
    resetLocalData,
    settings,
    updateSettings,
    importedReplay,
    setImportedReplay,
    importModalOpen,
    setImportModalOpen,
    alertDrawerOpen,
    setAlertDrawerOpen,
    tourStep,
    setTourStep,
    applyTourStep,
  };

  return <TransitContext.Provider value={value}>{children}</TransitContext.Provider>;
};

export function useTransit(): TransitContextValue {
  const ctx = useContext(TransitContext);
  if (!ctx) throw new Error('useTransit must be used within TransitProvider');
  return ctx;
}
