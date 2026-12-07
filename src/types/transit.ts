export type LineScope =
  | 'validated_pilot_scenario'
  | 'previous_simulation_not_revalidated'
  | 'historical_gtfs_only';

export type NetworkScope = 'full' | 'pilot' | 'studied';

export type DataMode = 'gtfs' | 'simulation' | 'replay' | 'demo';

export type NavPage =
  | 'supervision'
  | 'lignes'
  | 'flotte'
  | 'planification'
  | 'regulation'
  | 'incidents'
  | 'journal'
  | 'simulation'
  | 'analyse'
  | 'modeles'
  | 'parametres';

export interface ServiceTripCounts {
  SVC_WEEKDAY?: number;
  SVC_SATURDAY?: number;
  SVC_SUNDAY?: number;
  [key: string]: number | undefined;
}

export interface Line {
  id: string;
  short_name: string;
  name: string;
  color: string;
  source_color: string;
  scope: LineScope;
  pattern_ids: string[];
  service_trip_counts: ServiceTripCounts;
}

export interface Pattern {
  id: string;
  line: string;
  direction: 0 | 1;
  shape_id: string;
  stop_ids: string[];
  origin: string;
  destination: string;
  service_trip_counts: ServiceTripCounts;
  weekday_0700_0800_count: number;
}

export interface Stop {
  id: string;
  name: string;
  lat: number;
  lon: number;
  code: string;
  servedLines?: string[];
}

export interface ShapeFeature {
  type: 'Feature';
  properties: {
    shape_id: string;
    lines: string[];
    geometry_scope?: string;
  };
  geometry: {
    type: 'LineString';
    coordinates: [number, number][]; // [lon, lat]
  };
}

export interface WeekdayTrip {
  gtfs_trip_id: string;
  pattern_id: string;
  line: string;
  direction: 0 | 1;
  headsign: string;
  arrival_s: number[];
  departure_s: number[];
}

export interface PilotTripStop {
  stop_id: string;
  arrival_s: number;
  departure_s: number;
}

export interface PilotTrip {
  gtfs_trip_id: string;
  pattern_id: string;
  headsign: string;
  stops: PilotTripStop[];
}

export interface CalendarService {
  service_id: string;
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
  start_date: string;
  end_date: string;
}

export type VehicleStatus =
  | 'en_circulation'
  | 'au_terminus'
  | 'en_attente'
  | 'retournement'
  | 'disponible'
  | 'immobilise'
  | 'indisponible';

export interface Vehicle {
  id: string; // e.g. BUS-P01 (distinct from route ID)
  lineId: string;
  patternId: string;
  tripId: string;
  direction: 0 | 1;
  lat: number;
  lon: number;
  bearingDeg: number;
  progress: number; // 0..1 along pattern
  speedKmh: number;
  occupancy: number; // 0..100
  nextStopId: string;
  nextStopName: string;
  scheduledArrivalS: number;
  predictedArrivalS: number;
  delayS: number;
  remainingDistanceKm: number;
  terminalEtaS: number;
  turnaroundS: number;
  predictedReadinessS: number;
  lastObservationS: number;
  status: VehicleStatus;
  source: 'demo_synthetique' | 'relecture_importee';
  upcomingStops?: Array<{
    stopId: string;
    stopName: string;
    scheduledS: number;
    predictedS: number;
  }>;
}

export interface Assignment {
  busId: string;
  tripId: string;
  lineId: string;
  patternId: string;
  direction: 0 | 1;
  plannedDepartureS: number;
  plannedArrivalS: number;
  turnaroundDurationS: number;
  nextTripId?: string;
  rotationIndex: number;
}

export interface Telemetry {
  timestampS: number;
  vehicleId: string;
  tripId: string;
  lineId: string;
  lat: number;
  lon: number;
  speedKmh: number;
  occupancy?: number;
  source: string;
}

export interface Prediction {
  tripId: string;
  stopId: string;
  horizonType: 'next_stop' | 'terminal';
  predictedArrivalS: number;
  timetableArrivalS: number;
  uncertaintyS: number;
  modelVersion: 'XGBoost V2';
}

export interface Rotation {
  busId: string;
  trips: Assignment[];
  totalCommercialS: number;
  totalLayoverS: number;
}

export interface DispatchProposal {
  id: string;
  tripId: string;
  busId: string;
  lineId: string;
  patternId: string;
  direction: 0 | 1;
  originalDepartureS: number;
  estimatedReadinessS: number;
  proposedDepartureS: number;
  observedDepartureS?: number;
  deltaS: number;
  justification: string;
  conflictFlag?: string;
  status: 'en_attente' | 'approuve' | 'rejete';
  source: 'demonstration_locale' | 'api_cpsat';
}

export interface HoldingRecommendation {
  id: string;
  vehicleId: string;
  tripId: string;
  lineId: string;
  stopName: string;
  actionType:
    | 'maintien_en_ligne'
    | 'ajustement_depart'
    | 'depart_sans_intervention'
    | 'surveillance'
    | 'alerte_capacite'
    | 'enquete_manuelle';
  frontGapS: number;
  rearGapS: number;
  targetGapS: number;
  occupancy: number;
  hourlyDemand: number;
  recommendedHoldS: number;
  costNoAction: number;
  costRecommended: number;
  justification: string;
  status: 'en_attente' | 'approuve' | 'rejete' | 'aucune_action';
  source: 'calculateur_local' | 'demo_synthetique';
}

export type IncidentCategory =
  | 'travaux'
  | 'congestion'
  | 'accident'
  | 'immobilisation'
  | 'retard_critique'
  | 'saturation'
  | 'intervalle_irregulier'
  | 'telem_indisponible'
  | 'conflit_disponibilite';

export type IncidentPriority = 'information' | 'attention' | 'majeur' | 'critique';

export type IncidentStatus = 'nouveau' | 'en_analyse' | 'pris_en_charge' | 'resolu' | 'archive';

export interface Incident {
  id: string;
  title: string;
  category: IncidentCategory;
  priority: IncidentPriority;
  status: IncidentStatus;
  source: string;
  timestampLabel: string;
  timeRangeS?: [number, number];
  affectedLineId?: string;
  affectedPatternId?: string;
  affectedTripId?: string;
  edgeId?: string;
  coordinatesAvailable: boolean;
  lat?: number;
  lon?: number;
  assignedRole?: string;
  summary: string;
  notes: string[];
  isSyntheticDemo?: boolean;
}

export type StrategyMode = 'fixed' | 'reactive' | 'dispatch' | 'full';

export interface StrategyResult {
  mode: StrategyMode;
  completed_passengers: number;
  unserved: number;
  mean_wait_s: number;
  p90_wait_s: number;
  completed_only_journey_s: number;
  completed_only_in_vehicle_s: number;
  mean_elapsed_journey_s: number;
  arrival_mae_s: number;
  headway_mae_s: number;
  irregular_pair_pct: number;
  order_reversals: number;
  interventions: number;
  hold_s: number;
  completed_trips: number;
  bus_accidents: number;
  passed: boolean;
}

export interface DemandPatternStat {
  pattern_id: string;
  generated: number;
  mean_wait_s: number;
  unserved: number;
}

export interface Scenario {
  id: string;
  name: string;
  type: 'normal' | 'dense_traffic' | 'disruption' | 'high_demand' | 'immobilisation';
  seed: number;
  horizonS: number;
  lineIds: string[];
  demandMultiplier: number;
  trafficIntensity: number;
  strategy: StrategyMode;
  incidentDurationS: number;
  validated: boolean;
  sourceLabel: string;
  createdAt: string;
}

export interface ModelEvaluation {
  model: string;
  seed: number;
  scope: string;
  next_stop: {
    n: number;
    mae_s: number;
    p90_absolute_error_s: number;
    delay_adjusted_mae_s: number;
  };
  terminal: {
    n: number;
    mae_s: number;
    p90_absolute_error_s: number;
    delay_adjusted_mae_s: number;
  };
}

export interface Metric {
  key: string;
  label: string;
  unit: string;
  definition: string;
  betterDirection: 'lower' | 'higher' | 'neutral';
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  source: string;
  type: 'regulation' | 'planification' | 'incident' | 'simulation' | 'import' | 'parametres';
  lineId?: string;
  vehicleId?: string;
  summary: string;
  status: string;
  operatorRole: string;
  beforeValue?: string;
  afterValue?: string;
  rationale?: string;
}

export interface ImportedReplayData {
  fileName: string;
  importedAt: string;
  rowCount: number;
  type: 'telemetry' | 'stop_events' | 'fleet_plan';
  telemetryPoints: Telemetry[];
  rawSummary: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  density: 'compact' | 'standard';
  timeFormat: 'clock' | 'sim_seconds';
  defaultScope: NetworkScope;
  showStopMarkers: boolean;
  showRouteLabels: boolean;
  emphasizePilot: boolean;
  offlineVectorMap: boolean;
  maxExtraDispatchS: number;
  maxHoldS: number;
  minRearGapS: number;
  freshnessThresholdS: number;
  uncertaintyMarginS: number;
  defaultSimDurationS: number;
  defaultSimSeed: number;
  defaultPlaybackSpeed: 1 | 2 | 5 | 10 | 30;
}

export interface NetworkDataset {
  provenance: {
    source: string;
    valid_from: string;
    valid_to: string;
    reference_date: string;
    timezone: string;
    timetable_scope: string;
    geometry_scope: string;
    telemetry: string;
    pilot: string;
  };
  summary: {
    lines: number;
    stops: number;
    patterns: number;
    shapes: number;
    shape_points: number;
    source_trips_all_service_types: number;
    weekday_sample_trips: number;
  };
  lines: Line[];
  patterns: Pattern[];
  stops: Stop[];
  shapes: ShapeFeature[];
  calendar: CalendarService[];
  weekdayTrips: WeekdayTrip[];
  // Indexed lookups
  lineById: Map<string, Line>;
  patternById: Map<string, Pattern>;
  stopById: Map<string, Stop>;
  shapeById: Map<string, ShapeFeature>;
  tripsByLine: Map<string, WeekdayTrip[]>;
  tripsByPattern: Map<string, WeekdayTrip[]>;
  patternsByLine: Map<string, Pattern[]>;
}

export interface PilotDataset {
  provenance: Record<string, string>;
  lines: Array<{ id: string; name: string; color: string; source_shape_id: string }>;
  patterns: Array<{
    id: string;
    line: string;
    direction: 0 | 1;
    shape_id: string;
    stop_ids: string[];
  }>;
  stops: Array<{ id: string; name: string; lat: number; lng: number }>;
  shapes: ShapeFeature[];
  trips: PilotTrip[];
  experiment: {
    seed: number;
    horizon_s: number;
    physical_buses: number;
    scheduled_trips: number;
    stop_services: number;
    background_vehicles: number;
    generated_passengers: number;
    disruption: {
      edge_id: string;
      start_s: number;
      end_s: number;
      speed_m_s: number;
      geometry: null | unknown;
    };
    strategies: Array<Record<string, unknown>>;
    predictive_holding_evaluations: number;
    positive_predictive_holds: number;
    dispatch_decisions_using_predictions: number;
  };
  model_evaluation: ModelEvaluation;
  demand_by_pattern: DemandPatternStat[];
  capacity: {
    max_per_bus: number;
    full_bus_services: number;
    capacity_queues: number;
  };
}
