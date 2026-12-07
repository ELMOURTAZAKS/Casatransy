import { PilotTrip, ShapeFeature, Stop, Vehicle, VehicleStatus } from '../types/transit';

export interface HoldingInput {
  frontGapS: number;       // observed gap ahead (s)
  rearGapS: number;        // predicted gap behind (s)
  targetGapS: number;      // target front gap (s)
  hourlyDemand: number;    // lambda (modeled hourly arrivals at stop)
  onboardLoad: number;     // passengers onboard current bus
  maxHoldS?: number;       // default 90 s
  minRearGapS?: number;    // default 60 s
}

export interface HoldingCandidate {
  holdS: number;
  cost: number;
  feasible: boolean;
  resultingFrontS: number;
  resultingRearS: number;
  infeasibilityReason?: string;
}

export interface HoldingEvaluation {
  recommendedHoldS: number;
  costAtZero: number;
  costAtRecommended: number;
  costSavings: number;
  actionRequired: boolean;
  noActionReason?: string;
  candidates: HoldingCandidate[];
}

/**
 * Evaluates holding candidates in 5-second steps using the specified demonstration formula:
 * C(h) = (lambda / 7200) * ((front + h)^2 + (back - h)^2) + load * h
 * Constraints:
 * - 0 <= h <= maxHoldS (default 90 s)
 * - back - h >= minRearGapS (default 60 s)
 * - No action if front >= targetGapS or rear <= front
 */
export function evaluateHoldingCandidates(input: HoldingInput): HoldingEvaluation {
  const maxHoldS = Math.max(0, input.maxHoldS ?? 90);
  const minRearGapS = Math.max(0, input.minRearGapS ?? 60);
  const { frontGapS, rearGapS, targetGapS, hourlyDemand, onboardLoad } = input;

  const computeCost = (h: number): number => {
    const waitComponent = (hourlyDemand / 7200) * ((frontGapS + h) ** 2 + (rearGapS - h) ** 2);
    const delayComponent = onboardLoad * h;
    return Number((waitComponent + delayComponent).toFixed(2));
  };

  const costAtZero = computeCost(0);
  const candidates: HoldingCandidate[] = [];

  for (let h = 0; h <= maxHoldS; h += 5) {
    const resultingFrontS = frontGapS + h;
    const resultingRearS = rearGapS - h;
    let feasible = true;
    let infeasibilityReason: string | undefined;
    if (h > 0 && resultingRearS < minRearGapS) {
      feasible = false;
      infeasibilityReason = `Intervalle arrière résiduel < ${minRearGapS} s`;
    }
    candidates.push({
      holdS: h,
      cost: computeCost(h),
      feasible,
      resultingFrontS,
      resultingRearS,
      infeasibilityReason,
    });
  }

  if (frontGapS >= targetGapS) {
    return {
      recommendedHoldS: 0,
      costAtZero,
      costAtRecommended: costAtZero,
      costSavings: 0,
      actionRequired: false,
      noActionReason: `Intervalle avant (${frontGapS} s) déjà ≥ cible (${targetGapS} s) : aucun maintien requis.`,
      candidates,
    };
  }

  if (rearGapS <= frontGapS) {
    return {
      recommendedHoldS: 0,
      costAtZero,
      costAtRecommended: costAtZero,
      costSavings: 0,
      actionRequired: false,
      noActionReason: `Intervalle arrière (${rearGapS} s) ≤ intervalle avant (${frontGapS} s) : un maintien aggraverait l'irrégularité.`,
      candidates,
    };
  }

  let best = candidates[0];
  for (const c of candidates) {
    if (c.feasible && c.cost < best.cost) {
      best = c;
    }
  }

  if (best.holdS === 0 || best.cost >= costAtZero) {
    return {
      recommendedHoldS: 0,
      costAtZero,
      costAtRecommended: costAtZero,
      costSavings: 0,
      actionRequired: false,
      noActionReason: 'Le coût de maintien à bord dépasse le gain d’attente estimé : maintien nul justifié.',
      candidates,
    };
  }

  return {
    recommendedHoldS: best.holdS,
    costAtZero,
    costAtRecommended: best.cost,
    costSavings: Number((costAtZero - best.cost).toFixed(2)),
    actionRequired: true,
    candidates,
  };
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const y = Math.sin(((lon2 - lon1) * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180);
  const x =
    Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
    Math.sin((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.cos(((lon2 - lon1) * Math.PI) / 180);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

/**
 * Deterministic synthetic demo interpolator for the 3 pilot lines (L033, L082, L139).
 * Uses actual pilot trip schedules (relative to 07:00) and real GTFS stop coordinates.
 * Clearly tagged as synthetic demonstration — never presented as live telemetry.
 */
export function computeSyntheticDemoVehicles(
  simTimeS: number,
  pilotTrips: PilotTrip[],
  stopMap: Map<string, Stop>,
  patternLineMap: Map<string, { line: string; direction: 0 | 1; shapeId: string }>,
  shapeMap: Map<string, ShapeFeature>,
  disruptionWindow: [number, number] = [1800, 2400],
): Vehicle[] {
  const vehicles: Vehicle[] = [];
  const inDisruption = simTimeS >= disruptionWindow[0] && simTimeS <= disruptionWindow[1];

  // Assign deterministic physical bus IDs across the 66 pilot trips (52 buses, 14 rotations)
  pilotTrips.forEach((trip, idx) => {
    if (!trip.stops || trip.stops.length < 2) return;
    const first = trip.stops[0];
    const last = trip.stops[trip.stops.length - 1];
    const meta = patternLineMap.get(trip.pattern_id);
    if (!meta) return;

    // Deterministic bus index 1..52 (with 14 rotations reusing earlier buses)
    const busNumber = (idx % 52) + 1;
    const busId = `BUS-P${String(busNumber).padStart(2, '0')}`;

    // Deterministic synthetic perturbation (e.g. slight delay during/after disruption)
    const lineHash = meta.line === 'L139' ? 140 : meta.line === 'L082' ? 65 : 40;
    const tripOffset = ((idx * 37) % 90) - 25;
    const disruptionPenalty = inDisruption && idx % 3 === 0 ? 110 : simTimeS > disruptionWindow[1] && idx % 4 === 0 ? 75 : 0;
    const delayS = Math.max(-20, tripOffset + (simTimeS > first.departure_s ? Math.round((lineHash + disruptionPenalty) * 0.65) : 0));

    const effectiveStart = first.departure_s;
    const effectiveEnd = last.arrival_s + Math.max(0, delayS);

    if (simTimeS < effectiveStart || simTimeS > effectiveEnd) {
      return;
    }

    // Find current segment between stops
    let segIdx = 0;
    for (let i = 0; i < trip.stops.length - 1; i++) {
      const tA = trip.stops[i].departure_s + (i === 0 ? 0 : delayS * (i / (trip.stops.length - 1)));
      const tB = trip.stops[i + 1].arrival_s + delayS * ((i + 1) / (trip.stops.length - 1));
      if (simTimeS >= tA && simTimeS <= tB) {
        segIdx = i;
        break;
      }
      if (simTimeS > tB) segIdx = i + 1;
    }
    segIdx = Math.min(segIdx, trip.stops.length - 2);

    const stopA = stopMap.get(trip.stops[segIdx].stop_id);
    const stopB = stopMap.get(trip.stops[segIdx + 1].stop_id);
    if (!stopA || !stopB) return;

    const tA = trip.stops[segIdx].departure_s + (segIdx === 0 ? 0 : delayS * (segIdx / (trip.stops.length - 1)));
    const tB = trip.stops[segIdx + 1].arrival_s + delayS * ((segIdx + 1) / (trip.stops.length - 1));
    const segDur = Math.max(1, tB - tA);
    const segFrac = Math.min(1, Math.max(0, (simTimeS - tA) / segDur));

    const lat = stopA.lat + (stopB.lat - stopA.lat) * segFrac;
    const lon = stopA.lon + (stopB.lon - stopA.lon) * segFrac;
    const bearingDeg = computeBearing(stopA.lat, stopA.lon, stopB.lat, stopB.lon);
    const progress = (segIdx + segFrac) / (trip.stops.length - 1);

    // Estimate remaining distance using remaining stops
    let remainingDistanceKm = haversineKm(lat, lon, stopB.lat, stopB.lon);
    for (let k = segIdx + 1; k < trip.stops.length - 1; k++) {
      const s1 = stopMap.get(trip.stops[k].stop_id);
      const s2 = stopMap.get(trip.stops[k + 1].stop_id);
      if (s1 && s2) remainingDistanceKm += haversineKm(s1.lat, s1.lon, s2.lat, s2.lon);
    }

    // Synthetic occupancy higher on L139_dir1_p7 (matches pilot bottleneck)
    const baseOcc =
      trip.pattern_id === 'L139_dir1_p7'
        ? 88 + (idx % 12)
        : trip.pattern_id === 'L139_dir0_p4'
          ? 72 + (idx % 24)
          : 38 + ((idx * 13) % 48);
    const occupancy = Math.min(100, Math.round(baseOcc));

    const speedKmh = inDisruption && idx % 3 === 0 ? 7.2 : Math.round(18 + ((idx * 7) % 14));
    const status: VehicleStatus =
      progress < 0.03 ? 'au_terminus' : progress > 0.96 ? 'retournement' : 'en_circulation';

    // Ensure shapeMap reference is valid
    void shapeMap.get(meta.shapeId);

    const upcomingStops: NonNullable<Vehicle['upcomingStops']> = [];
    for (let k = segIdx + 1; k < Math.min(trip.stops.length, segIdx + 6); k++) {
      const st = trip.stops[k];
      const stopObj = stopMap.get(st.stop_id);
      if (stopObj) {
        const frac = k / (trip.stops.length - 1);
        upcomingStops.push({
          stopId: stopObj.id,
          stopName: stopObj.name,
          scheduledS: st.arrival_s,
          predictedS: Math.round(st.arrival_s + delayS * frac),
        });
      }
    }

    vehicles.push({
      id: busId,
      lineId: meta.line,
      patternId: trip.pattern_id,
      tripId: trip.gtfs_trip_id,
      direction: meta.direction,
      lat,
      lon,
      bearingDeg,
      progress,
      speedKmh,
      occupancy,
      nextStopId: stopB.id,
      nextStopName: stopB.name,
      scheduledArrivalS: trip.stops[segIdx + 1].arrival_s,
      predictedArrivalS: Math.round(tB),
      delayS,
      remainingDistanceKm: Number(remainingDistanceKm.toFixed(2)),
      terminalEtaS: Math.round(effectiveEnd),
      turnaroundS: 360,
      predictedReadinessS: Math.round(effectiveEnd + 360),
      lastObservationS: simTimeS,
      status,
      source: 'demo_synthetique',
      upcomingStops,
    });
  });

  // Ensure each physical bus appears at most once at simTimeS (keep latest active trip)
  const uniqueByBus = new Map<string, Vehicle>();
  for (const v of vehicles) {
    uniqueByBus.set(v.id, v);
  }
  return Array.from(uniqueByBus.values());
}

export interface ImportValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  rowCount: number;
  previewRows: Array<Record<string, string>>;
}

/**
 * Validates uploaded CSV telemetry/stop-event files.
 * Rejects un-georeferenced raw SUMO x/y coordinates and enforces lat/lon ranges around Casablanca.
 */
export function validateImportedCsv(csvText: string): ImportValidationResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      ok: false,
      errors: ['Le fichier doit contenir une ligne d’en-tête et au moins une ligne de données.'],
      warnings: [],
      rowCount: 0,
      previewRows: [],
    };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const errors: string[] = [];
  const warnings: string[] = [];

  if ((headers.includes('x') || headers.includes('sumo_x')) && (!headers.includes('lat') || !headers.includes('lon'))) {
    errors.push(
      'Coordonnées SUMO brutes (x/y) détectées sans géoréférencement WGS84 (lat, lon). Import refusé pour éviter une projection erronée.',
    );
  }

  const requiredCols = ['timestamp_s', 'vehicle_id', 'trip_id', 'line_id'];
  for (const col of requiredCols) {
    if (!headers.includes(col)) {
      errors.push(`Colonne obligatoire manquante : "${col}".`);
    }
  }

  const hasLat = headers.includes('lat');
  const hasLon = headers.includes('lon') || headers.includes('lng');
  if (hasLat && !hasLon) {
    errors.push('Colonne "lat" présente mais "lon" (ou "lng") manquante.');
  }

  const previewRows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(',').map((v) => v.trim());
    if (vals.length !== headers.length) {
      errors.push(`Ligne ${i + 1} : nombre de colonnes (${vals.length}) différent de l’en-tête (${headers.length}).`);
      break;
    }
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx];
    });

    const ts = Number(row['timestamp_s']);
    if (!Number.isFinite(ts) || ts < 0 || ts > 86400) {
      errors.push(`Ligne ${i + 1} : "timestamp_s" invalide (${row['timestamp_s']}). Valeur attendue en secondes [0, 86400].`);
      break;
    }

    if (hasLat && hasLon) {
      const lat = Number(row['lat']);
      const lon = Number(row['lon'] ?? row['lng']);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 32 || lat > 35 || lon < -9 || lon > -6) {
        errors.push(
          `Ligne ${i + 1} : coordonnées (${row['lat']}, ${row['lon'] ?? row['lng']}) hors emprise géographique de Casablanca (lat ~33.5, lon ~-7.6).`,
        );
        break;
      }
    }

    if (i <= 5) previewRows.push(row);
  }

  if (errors.length === 0 && !hasLat) {
    warnings.push('Aucune colonne lat/lon fournie : import traité comme événements horaires sans position carte.');
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    rowCount: lines.length - 1,
    previewRows,
  };
}
