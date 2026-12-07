import React, { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { formatDuration, formatSecondsSinceMidnight, formatSimTime, hasNonMonotonicTimes } from '../utils/time';

type DetailTab = 'general' | 'parcours' | 'arrets' | 'horaires' | 'demande' | 'performance';

export const LignesArretsPage: React.FC = () => {
  const {
    network,
    pilot,
    selectedLineId,
    setSelectedLineId,
    selectedPatternId,
    setSelectedPatternId,
    setSelectedStopId,
    setActivePage,
    triggerMapFit,
  } = useTransit();

  const [catalogueMode, setCatalogueMode] = useState<'lignes' | 'arrets'>('lignes');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<DetailTab>('general');
  const [directionFilter, setDirectionFilter] = useState<0 | 1 | 'both'>('both');

  const activeLineId = selectedLineId ?? 'L033';

  const filteredLines = useMemo(() => {
    if (!network) return [];
    const q = query.trim().toLowerCase();
    if (!q) return network.lines;
    return network.lines.filter(
      (l) => l.short_name.toLowerCase().includes(q) || l.name.toLowerCase().includes(q),
    );
  }, [network, query]);

  const filteredStops = useMemo(() => {
    if (!network) return [];
    const q = query.trim().toLowerCase();
    const list = q
      ? network.stops.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            (s.servedLines ?? []).some((lid) => lid.toLowerCase().includes(q)),
        )
      : network.stops;
    return list.slice(0, 120);
  }, [network, query]);

  const activeLine = network?.lineById.get(activeLineId) ?? null;

  const linePatterns = useMemo(() => {
    if (!network || !activeLine) return [];
    const all = network.patternsByLine.get(activeLine.id) ?? [];
    if (directionFilter === 'both') return all;
    return all.filter((p) => p.direction === directionFilter);
  }, [network, activeLine, directionFilter]);

  const activePattern = useMemo(() => {
    if (selectedPatternId) {
      const found = linePatterns.find((p) => p.id === selectedPatternId);
      if (found) return found;
    }
    return linePatterns[0] ?? null;
  }, [linePatterns, selectedPatternId]);

  if (!network || !pilot) {
    return <div className="p-6 text-[13px] text-[#64748B]">Chargement du catalogue GTFS...</div>;
  }

  const isPilotLine = activeLine?.scope === 'validated_pilot_scenario';
  const pilotDemand = pilot.demand_by_pattern.filter((d) => d.pattern_id.startsWith(activeLineId));
  const weekdayTrips = activePattern ? network.tripsByPattern.get(activePattern.id) ?? [] : [];
  const pilotTrips = activePattern
    ? pilot.trips.filter((t) => t.pattern_id === activePattern.id)
    : [];

  return (
    <div className="flex-1 min-h-0 flex bg-[#F5F7F9] dark:bg-slate-950">
      {/* Left Master List (62 lines or 1,855 stops) */}
      <aside className="w-[310px] shrink-0 bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 flex flex-col min-h-0">
        <div className="p-3 border-b border-[#E2E8F0] dark:border-slate-800 space-y-2.5">
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#F5F7F9] dark:bg-slate-800 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px]">
            <button
              type="button"
              onClick={() => setCatalogueMode('lignes')}
              className={`py-1 rounded font-medium ${
                catalogueMode === 'lignes'
                  ? 'bg-white dark:bg-slate-700 text-[#142B38] dark:text-white'
                  : 'text-[#64748B]'
              }`}
            >
              Lignes ({network.lines.length})
            </button>
            <button
              type="button"
              onClick={() => setCatalogueMode('arrets')}
              className={`py-1 rounded font-medium ${
                catalogueMode === 'arrets'
                  ? 'bg-white dark:bg-slate-700 text-[#142B38] dark:text-white'
                  : 'text-[#64748B]'
              }`}
            >
              Arrêts ({network.stops.length.toLocaleString('fr-FR')})
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                catalogueMode === 'lignes'
                  ? 'Rechercher parmi 62 lignes...'
                  : 'Rechercher parmi 1 855 arrêts...'
              }
              aria-label="Rechercher dans le catalogue"
              className="w-full h-8 pl-8 pr-2.5 text-[12px] rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
          {catalogueMode === 'lignes' ? (
            filteredLines.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setSelectedLineId(l.id);
                  setSelectedPatternId(null);
                }}
                className={`w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  activeLineId === l.id ? 'bg-teal-50/70 dark:bg-teal-950/30' : ''
                }`}
              >
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-mono font-semibold text-[#142B38] dark:text-slate-100">
                    {l.short_name}
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    {l.scope === 'validated_pilot_scenario'
                      ? 'Pilote'
                      : l.scope === 'previous_simulation_not_revalidated'
                        ? 'Étudiée'
                        : 'GTFS'}
                  </span>
                </div>
                <div className="text-[11.5px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                  {l.name}
                </div>
              </button>
            ))
          ) : (
            <>
              <div className="px-3 py-1.5 text-[11px] text-[#64748B] bg-[#F5F7F9] dark:bg-slate-800/50">
                Affichage limité à {filteredStops.length} arrêts (affiner la recherche sur 1 855 arrêts)
              </div>
              {filteredStops.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedStopId(s.id);
                    if (s.servedLines?.[0]) setSelectedLineId(s.servedLines[0]);
                    setActivePage('supervision');
                    triggerMapFit();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 space-y-0.5"
                >
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#142B38] dark:text-slate-100 truncate">
                      {s.name}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#64748B] shrink-0 ml-2">
                      {s.id}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64748B] font-mono">
                    Lignes : {(s.servedLines ?? []).join(', ') || '—'}
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      </aside>

      {/* Right Detail Workspace */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
        {activeLine && (
          <>
            <div className="p-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="font-mono font-bold text-[13px] px-2 py-0.5 rounded text-white"
                    style={{
                      backgroundColor: isPilotLine ? activeLine.color : '#087F73',
                    }}
                  >
                    {activeLine.short_name}
                  </span>
                  <h2 className="font-display font-semibold text-[16px] text-[#142B38] dark:text-slate-100">
                    {activeLine.name}
                  </h2>
                </div>
                <div className="text-[12px] text-[#64748B] dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                  <span>
                    Statut :{' '}
                    {activeLine.scope === 'validated_pilot_scenario'
                      ? 'Périmètre pilote validé (graine 51002)'
                      : activeLine.scope === 'previous_simulation_not_revalidated'
                        ? 'Simulation antérieure (non revalidée sur le réseau réparé)'
                        : 'Catalogue GTFS historique uniquement'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {(network.patternsByLine.get(activeLine.id) ?? []).length} variantes
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLineId(activeLine.id);
                    setActivePage('supervision');
                    triggerMapFit();
                  }}
                  className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12px] font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#087F73]" />
                  Localiser sur la carte
                </button>
              </div>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="px-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center gap-4 text-[12.5px] overflow-x-auto shrink-0">
              {(
                [
                  ['general', 'Vue générale'],
                  ['parcours', 'Parcours'],
                  ['arrets', 'Arrêts'],
                  ['horaires', 'Horaires'],
                  ['demande', 'Demande'],
                  ['performance', 'Performance'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`py-2.5 border-b-2 font-medium whitespace-nowrap transition-colors ${
                    tab === id
                      ? 'border-[#087F73] text-[#087F73]'
                      : 'border-transparent text-[#64748B] hover:text-[#142B38] dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Variant & Direction Bar */}
            <div className="px-4 py-2 bg-[#F5F7F9] dark:bg-slate-800/50 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center gap-3 text-[12px]">
              <div className="flex items-center gap-1">
                {(['both', 0, 1] as const).map((d) => (
                  <button
                    key={String(d)}
                    type="button"
                    onClick={() => {
                      setDirectionFilter(d);
                      setSelectedPatternId(null);
                    }}
                    className={`px-2 py-1 rounded border ${
                      directionFilter === d
                        ? 'bg-[#142B38] text-white border-[#142B38]'
                        : 'bg-white dark:bg-slate-800 border-[#E2E8F0] dark:border-slate-700'
                    }`}
                  >
                    {d === 'both' ? 'Les 2 sens' : `Sens ${d}`}
                  </button>
                ))}
              </div>
              <select
                aria-label="Sélectionner une variante"
                value={activePattern?.id ?? ''}
                onChange={(e) => setSelectedPatternId(e.target.value)}
                className="h-7 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11.5px]"
              >
                {linePatterns.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · Sens {p.direction} · {p.origin} → {p.destination} ({p.stop_ids.length} arrêts)
                  </option>
                ))}
              </select>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 text-[13px]">
              {tab === 'general' && (
                <div className="space-y-4 max-w-4xl">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <div className="text-[11.5px] text-[#64748B]">Courses Semaine (GTFS)</div>
                      <div className="font-mono text-[20px] font-semibold tabular-nums mt-0.5">
                        {activeLine.service_trip_counts.SVC_WEEKDAY ?? 0}
                      </div>
                      <div className="text-[11px] text-[#64748B]">Total journalier source, non simultané</div>
                    </div>
                    <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <div className="text-[11.5px] text-[#64748B]">Samedi / Dimanche</div>
                      <div className="font-mono text-[20px] font-semibold tabular-nums mt-0.5">
                        {activeLine.service_trip_counts.SVC_SATURDAY ?? 0} /{' '}
                        {activeLine.service_trip_counts.SVC_SUNDAY ?? 0}
                      </div>
                      <div className="text-[11px] text-[#64748B]">Validité 08/05–29/06/2026</div>
                    </div>
                    <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                      <div className="text-[11.5px] text-[#64748B]">Couverture opérationnelle</div>
                      <div className="font-semibold text-[14px] mt-1">
                        {isPilotLine ? 'Simulée (graine 51002)' : 'GTFS historique seul'}
                      </div>
                      <div className="text-[11px] text-[#64748B]">Télémétrie temps réel : Non disponible</div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-[13.5px] mb-2">
                      Toutes les variantes de la ligne ({linePatterns.length})
                    </h3>
                    <div className="border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                          <tr>
                            <th className="py-2 px-3">Variante</th>
                            <th className="py-2 px-3">Sens</th>
                            <th className="py-2 px-3">Origine → Destination</th>
                            <th className="py-2 px-3 text-right">Arrêts</th>
                            <th className="py-2 px-3 text-right">Départs 07h–08h</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                          {linePatterns.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-2 px-3 font-mono font-medium">{p.id}</td>
                              <td className="py-2 px-3 font-mono">{p.direction}</td>
                              <td className="py-2 px-3">
                                {p.origin} → {p.destination}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">{p.stop_ids.length}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {p.weekday_0700_0800_count}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'parcours' && (
                <div className="space-y-3 max-w-3xl">
                  <p className="text-[12.5px] text-[#64748B]">
                    Forme GTFS associée : <code className="font-mono">{activePattern?.shape_id}</code>. Les tracés GeoJSON source peuvent être partagés entre les deux sens ; l’ordre exact des arrêts ci-dessous fait foi pour la direction.
                  </p>
                  <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/40 text-[12px] space-y-1">
                    <div>
                      <strong>Origine :</strong> {activePattern?.origin}
                    </div>
                    <div>
                      <strong>Destination :</strong> {activePattern?.destination}
                    </div>
                    <div>
                      <strong>Nombre d’arrêts ordonnés :</strong>{' '}
                      <span className="font-mono">{activePattern?.stop_ids.length ?? 0}</span>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'arrets' && activePattern && (
                <div className="border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden max-w-4xl">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                      <tr>
                        <th className="py-2 px-3 w-14">Ordre</th>
                        <th className="py-2 px-3">Nom de l’arrêt</th>
                        <th className="py-2 px-3">ID GTFS</th>
                        <th className="py-2 px-3">Coordonnées</th>
                        <th className="py-2 px-3">Lignes desservies</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {activePattern.stop_ids.map((sid, idx) => {
                        const s = network.stopById.get(sid);
                        return (
                          <tr key={`${sid}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono text-[#64748B]">{idx + 1}</td>
                            <td className="py-2 px-3 font-medium">{s?.name ?? sid}</td>
                            <td className="py-2 px-3 font-mono text-[#64748B]">{sid}</td>
                            <td className="py-2 px-3 font-mono text-[11px] text-[#64748B]">
                              {s ? `${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}` : 'Non disponible'}
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px]">
                              {(s?.servedLines ?? []).join(', ')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'horaires' && (
                <div className="space-y-4 max-w-4xl">
                  <div className="p-2.5 rounded border border-[#E2E8F0] dark:border-slate-800 bg-[#F5F7F9] dark:bg-slate-800/50 text-[12px] text-[#64748B]">
                    Fenêtre horaire fournie : <strong>lundi 11/05/2026, départs ouvrés entre 07:00 et 08:00</strong> (ou courses pilote 07:00–10:00 si disponibles). La grille complète de toute la journée requiert l’import du fichier GTFS ZIP d’origine.
                  </div>

                  {pilotTrips.length > 0 ? (
                    <div className="border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                          <tr>
                            <th className="py-2 px-3">Course pilote</th>
                            <th className="py-2 px-3">Destination</th>
                            <th className="py-2 px-3 text-right">Départ (rel. 07h)</th>
                            <th className="py-2 px-3 text-right">Arrivée terminus</th>
                            <th className="py-2 px-3 text-right">Durée</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                          {pilotTrips.map((t) => {
                            const dep = t.stops[0]?.departure_s ?? 0;
                            const arr = t.stops[t.stops.length - 1]?.arrival_s ?? 0;
                            return (
                              <tr key={t.gtfs_trip_id}>
                                <td className="py-2 px-3 font-mono text-[11px]">{t.gtfs_trip_id}</td>
                                <td className="py-2 px-3">{t.headsign}</td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatSimTime(dep, false)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatSimTime(arr, false)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatDuration(arr - dep)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : weekdayTrips.length > 0 ? (
                    <div className="border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                          <tr>
                            <th className="py-2 px-3">Course GTFS (07:00–08:00)</th>
                            <th className="py-2 px-3">Girouette</th>
                            <th className="py-2 px-3 text-right">Départ</th>
                            <th className="py-2 px-3 text-right">Terminus</th>
                            <th className="py-2 px-3">Remarque source</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                          {weekdayTrips.map((t) => {
                            const anomaly = hasNonMonotonicTimes(t.arrival_s);
                            return (
                              <tr key={t.gtfs_trip_id}>
                                <td className="py-2 px-3 font-mono text-[11px]">{t.gtfs_trip_id}</td>
                                <td className="py-2 px-3">{t.headsign}</td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatSecondsSinceMidnight(t.departure_s[0])}
                                </td>
                                <td className="py-2 px-3 text-right font-mono tabular-nums">
                                  {formatSecondsSinceMidnight(t.arrival_s[t.arrival_s.length - 1])}
                                </td>
                                <td className="py-2 px-3 text-[11px] text-[#64748B]">
                                  {anomaly ? 'Séquence horaire source non monotone' : 'Conforme'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center border border-[#E2E8F0] dark:border-slate-800 rounded text-[#64748B]">
                      Aucun départ ouvré entre 07:00 et 08:00 pour la variante {activePattern?.id}.
                    </div>
                  )}
                </div>
              )}

              {tab === 'demande' && (
                <div className="max-w-3xl">
                  {pilotDemand.length > 0 ? (
                    <div className="border border-[#E2E8F0] dark:border-slate-800 rounded overflow-hidden">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#F5F7F9] dark:bg-slate-800 border-b border-[#E2E8F0] dark:border-slate-700 text-[#64748B]">
                          <tr>
                            <th className="py-2 px-3">Variante pilote</th>
                            <th className="py-2 px-3 text-right">Passagers générés (synthétique)</th>
                            <th className="py-2 px-3 text-right">Attente moyenne</th>
                            <th className="py-2 px-3 text-right">Non servis</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                          {pilotDemand.map((d) => (
                            <tr key={d.pattern_id}>
                              <td className="py-2 px-3 font-mono font-medium">{d.pattern_id}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">{d.generated}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {d.mean_wait_s.toFixed(2)} s
                              </td>
                              <td
                                className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${
                                  d.unserved > 50 ? 'text-[#DC2626]' : ''
                                }`}
                              >
                                {d.unserved}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 border border-[#E2E8F0] dark:border-slate-800 rounded text-center text-[#64748B]">
                      Demande voyageurs « Non disponible » pour {activeLine.short_name}. Données de demande synthétique fournies uniquement pour le périmètre pilote (L033, L082, L139).
                    </div>
                  )}
                </div>
              )}

              {tab === 'performance' && (
                <div className="max-w-3xl">
                  {isPilotLine ? (
                    <div className="space-y-3">
                      <p className="text-[12.5px] text-[#64748B]">
                        Les indicateurs de performance détaillés par stratégie (graine 51002) sont agrégés au niveau des 3 lignes pilote ; l’évaluation prédictive XGBoost V2 par ligne est disponible ci-dessous :
                      </p>
                      <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="font-semibold">Précision XGBoost V2 — {activeLine.short_name}</div>
                          <div className="text-[12px] text-[#64748B]">Évaluation sur simulation pilote réparée (graine 51002)</div>
                        </div>
                        <div className="font-mono text-right">
                          <div>
                            Prochain arrêt :{' '}
                            <strong>
                              {activeLineId === 'L033' ? '11,77 s' : activeLineId === 'L082' ? '10,88 s' : '18,95 s'}
                            </strong>
                          </div>
                          <div>
                            Terminus :{' '}
                            <strong>
                              {activeLineId === 'L033' ? '48,64 s' : activeLineId === 'L082' ? '55,23 s' : '58,34 s'}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 border border-[#E2E8F0] dark:border-slate-800 rounded text-center text-[#64748B]">
                      Performance opérationnelle « Non disponible » pour {activeLine.short_name}. Le comptage GTFS historique ne constitue pas une couverture temps réel.
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
