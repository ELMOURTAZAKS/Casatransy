import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Info,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { Line, Stop } from '../../types/transit';

function getDisplayLineColor(
  line: Line,
  isSelected: boolean,
  isHovered: boolean,
  emphasizePilot: boolean,
): {
  stroke: string;
  opacity: number;
  weight: number;
} {
  if (isSelected) {
    return {
      stroke: line.scope === 'validated_pilot_scenario' ? line.color : '#087F73',
      opacity: 1,
      weight: 5,
    };
  }
  if (isHovered) {
    return {
      stroke: line.scope === 'validated_pilot_scenario' ? line.color : '#087F73',
      opacity: 0.95,
      weight: 4,
    };
  }
  if (line.scope === 'validated_pilot_scenario' && emphasizePilot) {
    return { stroke: line.color, opacity: 0.85, weight: 3 };
  }
  if (line.scope === 'previous_simulation_not_revalidated') {
    return { stroke: '#64748B', opacity: 0.55, weight: 2 };
  }
  return { stroke: '#94A3B8', opacity: 0.38, weight: 1.5 };
}

function createBusDivIcon(lineId: string, bearingDeg: number, color: string, isSelected: boolean, delayS: number): L.DivIcon {
  const statusColor = delayS > 180 ? '#DC2626' : delayS > 60 ? '#D97706' : '#16865C';
  const ring = isSelected ? 'box-shadow: 0 0 0 2px #142B38;' : '';
  const html = `
    <div style="display:flex;align-items:center;gap:3px;transform:translate(-50%,-50%);cursor:pointer;">
      <div style="width:22px;height:22px;border-radius:5px;background:#FFFFFF;border:2px solid ${color};${ring}display:flex;align-items:center;justify-content:center;position:relative;">
        <svg width="12" height="12" viewBox="0 0 24 24" style="transform:rotate(${Math.round(bearingDeg)}deg)">
          <path d="M12 2L19 20L12 16L5 20L12 2Z" fill="${color}" />
        </svg>
        <span style="position:absolute;top:-3px;right:-3px;width:7px;height:7px;border-radius:50%;background:${statusColor};border:1px solid #fff;"></span>
      </div>
      <span style="background:#142B38;color:#fff;font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:600;padding:1px 4px;border-radius:3px;white-space:nowrap;">${lineId}</span>
    </div>
  `;
  return L.divIcon({
    html,
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export const NetworkMap: React.FC = () => {
  const {
    network,
    pilot,
    networkScope,
    dataMode,
    setDataMode,
    visibleLineIds,
    selectedLineId,
    setSelectedLineId,
    selectedDirection,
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
    activeVehicles,
    mapFitTrigger,
    settings,
    updateSettings,
  } = useTransit();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routesGroupRef = useRef<L.LayerGroup | null>(null);
  const stopsGroupRef = useRef<L.LayerGroup | null>(null);
  const vehiclesGroupRef = useRef<L.LayerGroup | null>(null);

  const [zoomLevel, setZoomLevel] = useState<number>(12);
  const [tileErrorCount, setTileErrorCount] = useState<number>(0);
  const [layersOpen, setLayersOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [overlapChoices, setOverlapChoices] = useState<Line[] | null>(null);
  const [hoveredLinesOnMap, setHoveredLinesOnMap] = useState<Line[] | null>(null);
  const [hoveredStopObj, setHoveredStopObj] = useState<Stop | null>(null);

  const useOfflineGrid = settings.offlineVectorMap || tileErrorCount >= 6;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [33.5731, -7.5898],
      zoom: 12,
      zoomControl: false,
      preferCanvas: true,
    });

    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    });

    tiles.on('tileerror', () => {
      setTileErrorCount((c) => c + 1);
    });
    tiles.addTo(map);
    tileLayerRef.current = tiles;

    routesGroupRef.current = L.layerGroup().addTo(map);
    stopsGroupRef.current = L.layerGroup().addTo(map);
    vehiclesGroupRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    map.on('click', () => {
      setOverlapChoices(null);
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.stop();
      routesGroupRef.current?.clearLayers();
      stopsGroupRef.current?.clearLayers();
      vehiclesGroupRef.current?.clearLayers();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Toggle tile visibility for offline GeoJSON fallback mode
  useEffect(() => {
    const map = mapRef.current;
    const tiles = tileLayerRef.current;
    if (!map || !tiles) return;
    if (useOfflineGrid) {
      if (map.hasLayer(tiles)) map.removeLayer(tiles);
    } else {
      if (!map.hasLayer(tiles)) tiles.addTo(map);
    }
  }, [useOfflineGrid]);

  // Helper: fit bounds to specific lines or entire visible network
  const fitToLines = useMemo(() => {
    return (targetIds: string[]) => {
      const map = mapRef.current;
      if (!map || !network) return;
      const coords: [number, number][] = [];
      for (const id of targetIds) {
        const patterns = network.patternsByLine.get(id) ?? [];
        for (const p of patterns) {
          const shape = network.shapeById.get(p.shape_id);
          if (shape) {
            for (const [lon, lat] of shape.geometry.coordinates) {
              coords.push([lat, lon]);
            }
          }
        }
      }
      if (coords.length > 0) {
        map.fitBounds(L.latLngBounds(coords), { padding: [28, 28], maxZoom: 14 });
      }
    };
  }, [network]);

  // Fit map when scope or line fit trigger changes
  useEffect(() => {
    if (!network || !mapRef.current) return;
    if (selectedLineId) {
      fitToLines([selectedLineId]);
    } else if (networkScope === 'pilot') {
      fitToLines(['L033', 'L082', 'L139']);
    } else if (networkScope === 'studied') {
      fitToLines(['L007', 'L306', 'L307', 'L308']);
    } else {
      fitToLines(network.lines.map((l) => l.id));
    }
  }, [mapFitTrigger, network, networkScope, selectedLineId, fitToLines]);

  // Render GeoJSON route shapes cleanly with casing and click disambiguation
  useEffect(() => {
    const group = routesGroupRef.current;
    if (!group || !network) return;

    group.clearLayers();
    const visibleSet = new Set(visibleLineIds);

    // Build shape -> visible lines mapping (avoid drawing shared shape 62 times)
    const shapeToLines = new Map<string, Line[]>();
    for (const line of network.lines) {
      if (!visibleSet.has(line.id)) continue;
      const patterns = network.patternsByLine.get(line.id) ?? [];
      const seenShapes = new Set<string>();
      for (const pat of patterns) {
        if (seenShapes.has(pat.shape_id)) continue;
        seenShapes.add(pat.shape_id);
        const arr = shapeToLines.get(pat.shape_id) ?? [];
        arr.push(line);
        shapeToLines.set(pat.shape_id, arr);
      }
    }

    // Order so unselected historical lines draw first, pilot lines middle, hovered/selected line on top
    const entries = Array.from(shapeToLines.entries()).sort((a, b) => {
      const score = (lines: Line[]) => {
        if (lines.some((l) => l.id === selectedLineId)) return 3;
        if (lines.some((l) => l.id === hoveredLineId)) return 2;
        if (lines.some((l) => l.scope === 'validated_pilot_scenario')) return 1;
        return 0;
      };
      return score(a[1]) - score(b[1]);
    });

    for (const [shapeId, linesOnShape] of entries) {
      const feature = network.shapeById.get(shapeId);
      if (!feature) continue;
      const latLngs: [number, number][] = feature.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
      if (latLngs.length < 2) continue;

      const selectedOnShape = linesOnShape.find((l) => l.id === selectedLineId);
      const hoveredOnShape = linesOnShape.find((l) => l.id === hoveredLineId);
      const primaryLine =
        selectedOnShape ??
        hoveredOnShape ??
        linesOnShape.find((l) => l.scope === 'validated_pilot_scenario') ??
        linesOnShape[0];
      const style = getDisplayLineColor(
        primaryLine,
        Boolean(selectedOnShape),
        Boolean(hoveredOnShape),
        settings.emphasizePilot,
      );

      // Polyline casing for prominence
      if (
        selectedOnShape ||
        hoveredOnShape ||
        (primaryLine.scope === 'validated_pilot_scenario' && settings.emphasizePilot)
      ) {
        L.polyline(latLngs, {
          color: '#FFFFFF',
          weight: style.weight + 2.5,
          opacity: 0.92,
          interactive: false,
        }).addTo(group);
      }

      const poly = L.polyline(latLngs, {
        color: style.stroke,
        weight: style.weight,
        opacity: style.opacity,
      });

      poly.on('mouseover', () => {
        setHoveredLinesOnMap(linesOnShape);
        setHoveredLineId(primaryLine.id);
      });
      poly.on('mouseout', () => {
        setHoveredLinesOnMap(null);
        setHoveredLineId(null);
      });

      poly.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        if (linesOnShape.length === 1) {
          setSelectedLineId(linesOnShape[0].id);
          setSelectedPatternId(null);
          setSelectedStopId(null);
          setSelectedVehicleId(null);
          setTrackedVehicleId(null);
          setOverlapChoices(null);
        } else {
          setOverlapChoices(linesOnShape);
        }
      });

      poly.addTo(group);

      // Route label positioned cleanly without overlapping other pilot terminuses
      if (
        settings.showRouteLabels &&
        (selectedOnShape ||
          hoveredOnShape ||
          networkScope === 'pilot' ||
          linesOnShape.some((l) => l.scope === 'validated_pilot_scenario'))
      ) {
        const labelFrac =
          primaryLine.id === 'L033' ? 0.28 : primaryLine.id === 'L082' ? 0.68 : 0.45;
        const mid = latLngs[Math.min(latLngs.length - 1, Math.floor(latLngs.length * labelFrac))];
        const labelText = selectedOnShape
          ? selectedOnShape.short_name
          : hoveredOnShape
            ? hoveredOnShape.short_name
            : primaryLine.short_name;
        const labelIcon = L.divIcon({
          html: `<span style="background:${style.stroke};color:#fff;font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:600;padding:1px 5px;border-radius:3px;border:1px solid #fff;white-space:nowrap;">${labelText}</span>`,
          className: '',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        L.marker(mid, { icon: labelIcon, interactive: false }).addTo(group);
      }
    }
  }, [
    network,
    visibleLineIds,
    selectedLineId,
    hoveredLineId,
    settings.emphasizePilot,
    settings.showRouteLabels,
    networkScope,
    setHoveredLineId,
    setSelectedLineId,
    setSelectedPatternId,
    setSelectedStopId,
    setSelectedVehicleId,
    setTrackedVehicleId,
  ]);

  // Render stops efficiently: for selected line/pattern, hovered line, or zoomed-in viewport (>=14)
  useEffect(() => {
    const group = stopsGroupRef.current;
    const map = mapRef.current;
    if (!group || !network || !map) return;

    group.clearLayers();
    if (!settings.showStopMarkers) return;

    const stopIdsToRender = new Set<string>();
    const focusLineId = selectedLineId ?? hoveredLineId;
    let firstStopId: string | null = null;
    let lastStopId: string | null = null;

    if (focusLineId) {
      const patterns = (network.patternsByLine.get(focusLineId) ?? []).filter((p) => {
        if (selectedLineId && selectedPatternId) return p.id === selectedPatternId;
        if (selectedLineId && selectedDirection !== 'both') return p.direction === selectedDirection;
        return true;
      });
      if (patterns[0]?.stop_ids.length) {
        firstStopId = patterns[0].stop_ids[0];
        lastStopId = patterns[0].stop_ids[patterns[0].stop_ids.length - 1];
      }
      for (const p of patterns) {
        for (const sid of p.stop_ids) stopIdsToRender.add(sid);
      }
    } else if (zoomLevel >= 14) {
      const bounds = map.getBounds();
      for (const s of network.stops) {
        if (bounds.contains([s.lat, s.lon])) {
          stopIdsToRender.add(s.id);
        }
      }
    }

    for (const sid of stopIdsToRender) {
      const stop = network.stopById.get(sid);
      if (!stop) continue;
      const isSelected = stop.id === selectedStopId;
      const isHovered = stop.id === hoveredStopId;
      const isTerminus = stop.id === firstStopId || stop.id === lastStopId;
      const marker = L.circleMarker([stop.lat, stop.lon], {
        radius: isSelected || isHovered ? 7 : isTerminus ? 5.8 : 4.2,
        color: isSelected ? '#142B38' : isTerminus ? '#142B38' : '#087F73',
        weight: isSelected || isHovered || isTerminus ? 2.4 : 1.5,
        fillColor: isSelected || isHovered ? '#087F73' : '#FFFFFF',
        fillOpacity: 1,
      });

      const servedText = (stop.servedLines ?? []).slice(0, 8).join(', ');
      marker.bindTooltip(
        `<div style="font-family:'DM Sans',sans-serif;font-size:11.5px;line-height:1.35;">
          <strong>${stop.name}</strong><br/>
          <span style="color:#64748B;font-family:'IBM Plex Mono',monospace;font-size:10.5px;">ID ${stop.id}${isTerminus ? ' · Terminus' : ''}</span><br/>
          <span style="color:#087F73;font-family:'IBM Plex Mono',monospace;font-size:10.5px;">Lignes : ${servedText || '—'}</span>
        </div>`,
        { direction: 'top', offset: [0, -5] },
      );

      marker.on('mouseover', () => {
        setHoveredStopId(stop.id);
        setHoveredStopObj(stop);
      });
      marker.on('mouseout', () => {
        setHoveredStopId(null);
        setHoveredStopObj(null);
      });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        setSelectedStopId(stop.id);
        setSelectedVehicleId(null);
        setTrackedVehicleId(null);
      });
      marker.addTo(group);
    }
  }, [
    network,
    selectedLineId,
    hoveredLineId,
    selectedPatternId,
    selectedDirection,
    selectedStopId,
    hoveredStopId,
    settings.showStopMarkers,
    zoomLevel,
    setHoveredStopId,
    setSelectedStopId,
    setSelectedVehicleId,
    setTrackedVehicleId,
  ]);

  // Render vehicle markers ONLY in demo or replay modes + follow trackedVehicleId
  useEffect(() => {
    const group = vehiclesGroupRef.current;
    const map = mapRef.current;
    if (!group || !network) return;
    group.clearLayers();
    if (dataMode !== 'demo' && dataMode !== 'replay') return;

    for (const v of activeVehicles) {
      const line = network.lineById.get(v.lineId);
      const color = line?.scope === 'validated_pilot_scenario' ? line.color : '#087F73';
      const isSelected = v.id === selectedVehicleId;
      const isTracked = v.id === trackedVehicleId;

      if (isTracked) {
        L.circleMarker([v.lat, v.lon], {
          radius: 17,
          color: '#087F73',
          weight: 2,
          dashArray: '4 3',
          fillColor: '#087F73',
          fillOpacity: 0.12,
          interactive: false,
        }).addTo(group);
      }

      const icon = createBusDivIcon(v.lineId, v.bearingDeg, color, isSelected || isTracked, v.delayS);
      const marker = L.marker([v.lat, v.lon], {
        icon,
        zIndexOffset: isTracked ? 800 : isSelected ? 500 : 100,
      });

      const delayLabel = v.delayS === 0 ? 'À l’heure' : v.delayS > 0 ? `+${v.delayS} s` : `${v.delayS} s`;
      marker.bindTooltip(
        `<div style="font-family:'DM Sans',sans-serif;font-size:11.5px;line-height:1.35;">
          <strong>${v.id} · ${v.lineId}</strong> (${v.speedKmh} km/h)<br/>
          <span>Prochain : ${v.nextStopName}</span><br/>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:#64748B;">Charge ${v.occupancy}/100 · Écart ${delayLabel}</span>
        </div>`,
        { direction: 'top', offset: [0, -10] },
      );

      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        setSelectedVehicleId(v.id);
        setSelectedLineId(v.lineId);
        setSelectedPatternId(v.patternId);
        setSelectedStopId(null);
      });
      marker.addTo(group);
    }

    if (trackedVehicleId && map) {
      const target = activeVehicles.find((v) => v.id === trackedVehicleId);
      if (target) {
        map.panTo([target.lat, target.lon], { animate: true, duration: 0.45 });
      }
    }
  }, [
    activeVehicles,
    dataMode,
    network,
    selectedVehicleId,
    trackedVehicleId,
    setSelectedLineId,
    setSelectedPatternId,
    setSelectedStopId,
    setSelectedVehicleId,
  ]);

  const toggleFullscreen = () => {
    const el = containerRef.current?.parentElement;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
      setIsMapFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsMapFullscreen(false);
    }
  };

  return (
    <div
      data-testid="network-map-container"
      className="relative w-full h-full flex flex-col overflow-hidden"
    >
      {/* Synthetic Demo / Replay Permanent Banner (never overlaps toolbar) */}
      {(dataMode === 'demo' || dataMode === 'replay') && (
        <div
          role="status"
          className="shrink-0 bg-[#142B38] text-white px-3 py-1 border-b border-slate-700 text-[11.5px] flex items-center justify-between gap-2"
        >
          <span className="font-medium truncate">
            {dataMode === 'demo'
              ? 'Démonstration — positions synthétiques (L033, L082, L139)'
              : 'Relecture enregistrée — trace importée'}
          </span>
          {dataMode === 'demo' && (
            <button
              type="button"
              onClick={() => setDataMode('gtfs')}
              className="text-slate-300 hover:text-white underline text-[11px] whitespace-nowrap shrink-0"
            >
              Revenir au GTFS historique
            </button>
          )}
        </div>
      )}

      <div
        className={`relative flex-1 min-h-0 w-full overflow-hidden ${useOfflineGrid ? '' : 'desaturated-tiles'}`}
        style={
          useOfflineGrid
            ? {
                backgroundImage:
                  'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }
            : undefined
        }
      >
        <div ref={containerRef} className="w-full h-full z-0" />

      {/* Offline Vector Notice */}
      {useOfflineGrid && (
        <div className="absolute bottom-2.5 left-2.5 z-[400] bg-white/95 dark:bg-slate-900/95 border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1 rounded text-[11px] text-[#64748B] dark:text-slate-300">
          Fond vectoriel GTFS hors-ligne (coordonnées WGS84 réelles)
        </div>
      )}

      {/* Top Map Controls Bar (flex-wrap prevents any collision on narrow map widths) */}
      <div className="absolute top-2.5 inset-x-2.5 z-[400] flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5">
          {dataMode !== 'demo' && dataMode !== 'replay' ? (
            <button
              type="button"
              onClick={startDemoTracking}
              className="h-8 px-2.5 rounded bg-white/95 dark:bg-slate-900/95 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#087F73] text-[11.5px] font-medium text-[#142B38] dark:text-slate-100 flex items-center gap-1.5 shadow-xs whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5 text-[#087F73]" />
              Suivre un bus (Démo)
            </button>
          ) : trackedVehicleId ? (
            <div className="h-8 px-2.5 rounded bg-[#142B38] text-white border border-slate-700 text-[11.5px] flex items-center gap-1.5 shadow-xs whitespace-nowrap">
              <LocateFixed className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
              <span className="font-mono font-semibold">
                {trackedVehicleId}
                {activeVehicles.find((v) => v.id === trackedVehicleId)
                  ? ` (${activeVehicles.find((v) => v.id === trackedVehicleId)?.lineId})`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => setTrackedVehicleId(null)}
                className="text-[11px] text-slate-300 hover:text-white underline ml-1"
              >
                Arrêter
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startDemoTracking}
              className="h-8 px-2.5 rounded bg-white/95 dark:bg-slate-900/95 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#087F73] text-[11.5px] font-medium text-[#142B38] dark:text-slate-100 flex items-center gap-1.5 shadow-xs whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#087F73]" />
              Centrer sur un bus
            </button>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-0.5 bg-white/95 dark:bg-slate-900/95 border border-[#E2E8F0] dark:border-slate-700 rounded p-0.5 shadow-xs ml-auto">
          <button
            type="button"
            onClick={() => network && fitToLines(network.lines.map((l) => l.id))}
            title="Tout ajuster (62 lignes)"
            aria-label="Tout ajuster"
            className="h-7 px-2 rounded text-[11.5px] font-medium text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Tout
          </button>
          <button
            type="button"
            disabled={!selectedLineId}
            onClick={() => selectedLineId && fitToLines([selectedLineId])}
            title="Ajuster sur la ligne sélectionnée"
            aria-label="Ajuster sur la ligne"
            className="h-7 px-2 rounded text-[11.5px] font-medium text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1 whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Ligne
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedLineId(null);
              setSelectedPatternId(null);
              setSelectedStopId(null);
              setSelectedVehicleId(null);
              setTrackedVehicleId(null);
              if (network) fitToLines(network.lines.map((l) => l.id));
            }}
            title="Réinitialiser la sélection et la vue"
            aria-label="Réinitialiser la vue carte"
            className="h-7 w-7 rounded flex items-center justify-center text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-[#E2E8F0] dark:bg-slate-700" />
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom avant"
            className="h-7 w-7 rounded flex items-center justify-center text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom arrière"
            className="h-7 w-7 rounded flex items-center justify-center text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-[#E2E8F0] dark:bg-slate-700" />
          <button
            type="button"
            onClick={() => {
              setLayersOpen((o) => !o);
              setLegendOpen(false);
            }}
            aria-label="Couches cartographiques"
            aria-expanded={layersOpen}
            className={`h-7 px-2 rounded text-[11.5px] font-medium flex items-center gap-1 ${
              layersOpen
                ? 'bg-[#087F73] text-white'
                : 'text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Couches
          </button>
          <button
            type="button"
            onClick={() => {
              setLegendOpen((o) => !o);
              setLayersOpen(false);
            }}
            aria-label="Légende cartographique"
            aria-expanded={legendOpen}
            className={`h-7 w-7 rounded flex items-center justify-center ${
              legendOpen
                ? 'bg-[#087F73] text-white'
                : 'text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Plein écran carte"
            className="h-7 w-7 rounded flex items-center justify-center text-[#142B38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isMapFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Bottom-Left Hover Detail Card (Stop or Line) */}
      {(hoveredStopObj ||
        hoveredLinesOnMap ||
        (hoveredLineId && network?.lineById.get(hoveredLineId))) && (() => {
        const hoveredLines =
          hoveredLinesOnMap ??
          (hoveredLineId && network?.lineById.get(hoveredLineId)
            ? [network.lineById.get(hoveredLineId)!]
            : null);

        if (hoveredStopObj) {
          return (
            <div className="absolute bottom-2.5 left-2.5 z-[400] max-w-xs bg-white/95 dark:bg-slate-900/95 border border-[#E2E8F0] dark:border-slate-700 rounded shadow-sm px-3 py-2 text-[11.5px] pointer-events-none">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#142B38] dark:text-slate-100 truncate">
                  {hoveredStopObj.name}
                </span>
                <span className="font-mono text-[10.5px] text-[#64748B] shrink-0">
                  {hoveredStopObj.id}
                </span>
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1">
                <span>Lignes :</span>
                {(hoveredStopObj.servedLines ?? []).slice(0, 6).map((lid) => (
                  <span
                    key={lid}
                    className="font-mono font-semibold text-[10.5px] px-1.5 py-0.5 rounded bg-[#F5F7F9] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#142B38] dark:text-slate-200"
                  >
                    {lid}
                  </span>
                ))}
                {(hoveredStopObj.servedLines?.length ?? 0) > 6 && (
                  <span className="font-mono text-[10.5px]">
                    +{(hoveredStopObj.servedLines?.length ?? 0) - 6}
                  </span>
                )}
              </div>
            </div>
          );
        }

        if (hoveredLines && hoveredLines.length > 0 && network) {
          const primary = hoveredLines[0];
          const patterns = network.patternsByLine.get(primary.id) ?? [];
          const weekday0708 = patterns.reduce((acc, p) => acc + p.weekday_0700_0800_count, 0);
          const color =
            primary.scope === 'validated_pilot_scenario'
              ? primary.color
              : primary.scope === 'previous_simulation_not_revalidated'
                ? '#64748B'
                : '#087F73';
          const scopeText =
            primary.scope === 'validated_pilot_scenario'
              ? 'Pilote validée'
              : primary.scope === 'previous_simulation_not_revalidated'
                ? 'Étudiée'
                : 'GTFS historique';

          return (
            <div className="absolute bottom-2.5 left-2.5 z-[400] max-w-sm bg-white/95 dark:bg-slate-900/95 border border-[#E2E8F0] dark:border-slate-700 rounded shadow-sm px-3 py-2 text-[11.5px] pointer-events-none">
              <div className="flex items-center gap-2">
                <span
                  className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded text-white shrink-0"
                  style={{ backgroundColor: color }}
                >
                  {primary.short_name}
                </span>
                <span className="font-semibold text-[#142B38] dark:text-slate-100 truncate">
                  {primary.name}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#64748B] dark:text-slate-400 font-mono">
                <span className="font-sans">{scopeText}</span>
                <span>{patterns.length} variantes</span>
                <span>{weekday0708} dép. 07h–08h</span>
                {hoveredLines.length > 1 && (
                  <span className="font-sans text-[#087F73]">
                    +{hoveredLines.length - 1} autre(s) sur ce tronçon
                  </span>
                )}
              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* Overlap Disambiguation Popover */}
      {overlapChoices && overlapChoices.length > 1 && (
        <div className="absolute top-12 left-2.5 z-[450] bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded shadow-sm p-2 w-64">
          <div className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mb-1.5">
            Plusieurs lignes sur ce tronçon ({overlapChoices.length})
          </div>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {overlapChoices.map((line) => (
              <button
                key={line.id}
                type="button"
                onClick={() => {
                  setSelectedLineId(line.id);
                  setSelectedPatternId(null);
                  setSelectedStopId(null);
                  setOverlapChoices(null);
                }}
                className="w-full text-left px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-[12px]"
              >
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{
                    backgroundColor:
                      line.scope === 'validated_pilot_scenario' ? line.color : '#64748B',
                  }}
                />
                <span className="font-mono font-semibold text-[#142B38] dark:text-slate-100">
                  {line.short_name}
                </span>
                <span className="truncate text-[#64748B] dark:text-slate-400">{line.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Layers Popover */}
      {layersOpen && (
        <div className="absolute top-12 right-2.5 z-[450] w-64 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded p-3 text-[12px] space-y-2">
          <div className="font-semibold text-[#142B38] dark:text-slate-100">Couches carte</div>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Arrêts (ligne sélectionnée / zoom ≥ 15)</span>
            <input
              type="checkbox"
              checked={settings.showStopMarkers}
              onChange={(e) => updateSettings({ showStopMarkers: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Étiquettes de lignes</span>
            <input
              type="checkbox"
              checked={settings.showRouteLabels}
              onChange={(e) => updateSettings({ showRouteLabels: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Accentuer périmètre pilote</span>
            <input
              type="checkbox"
              checked={settings.emphasizePilot}
              onChange={(e) => updateSettings({ emphasizePilot: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Mode vectoriel hors-ligne</span>
            <input
              type="checkbox"
              checked={settings.offlineVectorMap}
              onChange={(e) => updateSettings({ offlineVectorMap: e.target.checked })}
            />
          </label>
          <div className="pt-1 border-t border-[#E2E8F0] dark:border-slate-800 text-[11px] text-[#64748B] dark:text-slate-400">
            Trafic routier temps réel : Non disponible (aucune API trafic connectée).
          </div>
        </div>
      )}

      {/* Legend Popover */}
      {legendOpen && (
        <div className="absolute top-12 right-2.5 z-[450] w-64 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded p-3 text-[12px] space-y-1.5">
          <div className="font-semibold text-[#142B38] dark:text-slate-100 mb-1">Légende réseau</div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded bg-[#2563EB]" />
            <span>L033 — Pilote validée</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded bg-[#9333A8]" />
            <span>L082 — Pilote validée</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded bg-[#087F73]" />
            <span>L139 — Pilote validée</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded bg-[#64748B]" />
            <span>Autres étudiées (L007, L306–L308)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 rounded bg-[#94A3B8]" />
            <span>GTFS historique seul (55 lignes)</span>
          </div>
          <div className="pt-1 border-t border-[#E2E8F0] dark:border-slate-800 text-[11px] text-[#64748B] dark:text-slate-400">
            Les tracés GeoJSON sont des formes GTFS partagées entre sens ; la direction fiable est portée par la séquence ordonnée des arrêts.
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
