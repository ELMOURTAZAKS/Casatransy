import {
  Line,
  NetworkDataset,
  Pattern,
  PilotDataset,
  ShapeFeature,
  Stop,
  WeekdayTrip,
} from '../types/transit';

export interface BackendAdapter {
  isConnected: boolean;
  statusLabel: string;
  sumoEndpoint: string | null;
  cpsatEndpoint: string | null;
  mqttBroker: string | null;
}

export const DISCONNECTED_BACKEND: BackendAdapter = {
  isConnected: false,
  statusLabel: 'Mode prototype / API non connectée',
  sumoEndpoint: null,
  cpsatEndpoint: null,
  mqttBroker: null,
};

let cachedFullNetwork: NetworkDataset | null = null;
let cachedPilotDataset: PilotDataset | null = null;

interface RawFullNetwork {
  provenance: NetworkDataset['provenance'];
  summary: NetworkDataset['summary'];
  lines: Line[];
  patterns: Pattern[];
  stops: Array<{ id: string; name: string; lat: number; lon: number; code: string }>;
  shapes: { type: 'FeatureCollection'; features: ShapeFeature[] };
  calendar: NetworkDataset['calendar'];
  weekday_0700_0800_trips: WeekdayTrip[];
}

export async function loadFullNetwork(): Promise<NetworkDataset> {
  if (cachedFullNetwork) return cachedFullNetwork;

  const res = await fetch('/assets/aistudio/casablanca_full_network_29105803.json');
  if (!res.ok) {
    throw new Error(`Impossible de charger le réseau complet (${res.status}).`);
  }
  const raw = (await res.json()) as RawFullNetwork;

  const lineById = new Map<string, Line>();
  for (const l of raw.lines) {
    lineById.set(l.id, l);
  }

  const patternById = new Map<string, Pattern>();
  const patternsByLine = new Map<string, Pattern[]>();
  const stopServedLines = new Map<string, Set<string>>();

  for (const p of raw.patterns) {
    patternById.set(p.id, p);
    const list = patternsByLine.get(p.line) ?? [];
    list.push(p);
    patternsByLine.set(p.line, list);
    for (const sid of p.stop_ids) {
      let set = stopServedLines.get(sid);
      if (!set) {
        set = new Set<string>();
        stopServedLines.set(sid, set);
      }
      set.add(p.line);
    }
  }

  const stopById = new Map<string, Stop>();
  const stops: Stop[] = raw.stops.map((s) => {
    const served = Array.from(stopServedLines.get(s.id) ?? []).sort();
    const stop: Stop = {
      id: s.id,
      name: s.name,
      lat: s.lat,
      lon: s.lon,
      code: s.code,
      servedLines: served,
    };
    stopById.set(stop.id, stop);
    return stop;
  });

  const shapeById = new Map<string, ShapeFeature>();
  for (const f of raw.shapes.features) {
    shapeById.set(f.properties.shape_id, f);
  }

  const tripsByLine = new Map<string, WeekdayTrip[]>();
  const tripsByPattern = new Map<string, WeekdayTrip[]>();
  for (const t of raw.weekday_0700_0800_trips) {
    const lineList = tripsByLine.get(t.line) ?? [];
    lineList.push(t);
    tripsByLine.set(t.line, lineList);

    const patList = tripsByPattern.get(t.pattern_id) ?? [];
    patList.push(t);
    tripsByPattern.set(t.pattern_id, patList);
  }

  cachedFullNetwork = {
    provenance: raw.provenance,
    summary: raw.summary,
    lines: raw.lines,
    patterns: raw.patterns,
    stops,
    shapes: raw.shapes.features,
    calendar: raw.calendar,
    weekdayTrips: raw.weekday_0700_0800_trips,
    lineById,
    patternById,
    stopById,
    shapeById,
    tripsByLine,
    tripsByPattern,
    patternsByLine,
  };

  return cachedFullNetwork;
}

export async function loadPilotDataset(): Promise<PilotDataset> {
  if (cachedPilotDataset) return cachedPilotDataset;
  const res = await fetch('/assets/aistudio/casablanca_pilot_maquette_43cfa418.json');
  if (!res.ok) {
    throw new Error(`Impossible de charger le jeu pilote (${res.status}).`);
  }
  const raw = (await res.json()) as Omit<PilotDataset, 'shapes'> & {
    shapes: { type: 'FeatureCollection'; features: ShapeFeature[] };
  };
  cachedPilotDataset = {
    ...raw,
    shapes: raw.shapes.features,
  };
  return cachedPilotDataset;
}
