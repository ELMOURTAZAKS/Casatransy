# CASA / RÉGULATION — Complete Google AI Studio build prompt

Act as a senior product designer, GIS engineer, public transport operations specialist and frontend architect. Build a complete interactive French-language desktop web application prototype for the intelligent supervision and regulation of Casablanca buses. It will be reviewed by a demanding technical manager. The design must look like mature, specialized enterprise operations software, not an AI-generated dashboard template. Deliver working navigation, synchronized map views, meaningful controls, realistic data states and a convincing operator workflow, not merely a static landing page.

## 1. Product and project scope

Working name: **CASA / RÉGULATION**. Subtitle: **Plateforme intelligente de supervision et de régulation du réseau autobus**. Users: régulateur, responsable d'exploitation, analyste transport. Product concept: an SAEIV/control-room decision-support system that connects monitoring, arrival prediction, departure planning, en-route regulation, incident management and operational analysis. Its purpose is to answer: Où sont les véhicules ? Que risque-t-il de se passer ? Quelle intervention est justifiée ? Quel résultat a été observé ?

Engineering context: historical GTFS, OpenStreetMap roads, SUMO microscopic traffic simulation, TraCI vehicle monitoring/control, XGBoost next-stop and terminal ETA, OR-Tools CP-SAT departure optimization with fixed fleet assignments, passenger-aware holding, modeled passenger demand and capacity, vehicle rotations, traffic disruptions and comparative evaluation. Target architecture: Angular, Spring Boot, Python/FastAPI, PostgreSQL, MQTT/Mosquitto, SUMO/TraCI. React + TypeScript is acceptable for this prototype if the build environment requires it. Keep the data layer separate from UI and business rules so the prototype can later be migrated or integrated. Do not implement fake authentication, fake API connections or fake real-world control.

## 2. Data contract: entire historical network, not only the pilot

Read both supplied JSON files before building components. Do not hardcode a three-line network or invent geographic coordinates.

**`casablanca_full_network.json`** is the historical network catalogue and map source:
- `summary`: 62 lines, 1,855 stops, 232 distinct stop-sequence/shape/direction patterns across service types, 62 GTFS shapes, 45,276 source geometry points, 36,766 source trips across all service types, 1,060 detailed weekday departures between 07:00 inclusive and 08:00 exclusive.
- `lines[]`: `id`, `short_name`, `name`, `color`, `source_color`, `scope`, `pattern_ids`, `service_trip_counts`.
- `patterns[]`: `id`, `line`, `direction` (0 or 1), `shape_id`, `stop_ids` (ordered), `origin`, `destination`, `service_trip_counts`, `weekday_0700_0800_count`.
- `stops[]`: `id`, `name`, `lat`, `lon`, `code`.
- `shapes`: GeoJSON FeatureCollection. Each feature contains `properties.shape_id`, `properties.lines` and a LineString with [longitude, latitude] coordinates. GTFS shapes can be shared across directions/variants; do not reverse or invent geometry as a substitute for exact direction-specific mapping.
- `calendar[]`: historical service dates and day types.
- `weekday_0700_0800_trips[]`: `gtfs_trip_id`, `pattern_id`, `line`, `direction`, `headsign`, `arrival_s[]`, `departure_s[]`. Time arrays align by index with the ordered `stop_ids` in the pattern; these times are seconds since midnight, not simulation-relative time. Handle GTFS times beyond 24:00 if any. This is an hourly timetable sample, not a full day timetable. Source counts across service types are not simultaneous vehicles.

**`casablanca_pilot_maquette.json`** is the measured pilot scenario dataset:
- `lines`, `patterns`, `stops`, `shapes`, `trips`, `experiment`, `model_evaluation`, `demand_by_pattern`, `capacity`, `provenance`.
- 3 lines: L033 (Anassi – Place La Concorde), L082 (Sakani – Place La Concorde), L139 (Aïn Sebaâ – Hôpital Sofi). 8 pilot patterns, 96 unique GTFS stops, 66 scheduled trips, 52 physical buses and 14 rotations/reuses. Both directions are represented. Pilot patterns: L033_dir0_p0, L033_dir1_p1; L082_dir0_p2, L082_dir1_p3; L139_dir0_p4, L139_dir0_p5, L139_dir1_p6, L139_dir1_p7. Pilot times are relative to 07:00. Join exact identifiers, not guessed names. Inspect JSON keys; do not assume they match the full network schema.
- Recorded aggregate simulation results for repaired SUMO network, seed 51002, 10,800 seconds (07:00–10:00 display time), synthetic demand, 883 background vehicles, 9,594 generated passengers. Detailed operational telemetry and physical fleet assignment files are NOT included in these two JSON files.

Full route catalogue: L001, L005, L006, L007, L09E, L011, L013, L019, L020, L022, L023, L031, L32D, L033, L038, L039, L040, L043, L050, L051, L055, L056, L060, L062, L063, L064, L065, L067, L068, L072, L079, L082, L084, L090, L097, L97B, L107, L109, L120, L139, L143, L300, L301, L302, L306, L307, L308, L309, L310, L312, L600, L604, L606, L608, L800, L900, L902, L903, L904, L905, L906, L907. Preserve leading zeroes and letter suffixes.

Both datasets are based on a community historical GTFS published by SpaghettDev, valid 08/05/2026–29/06/2026, reference date Monday 11/05/2026. It is not an official current operator feed. Show provenance and validity. Do not claim all current Casablanca routes are represented. All 62 available historical lines must be visible and selectable. Do not imply that all 62 were simulated, trained or operationally validated.

Implement three clearly differentiated scopes:
1. **Réseau complet (GTFS historique)** — default overview, 62 lines, both directions, map, stops, patterns, historical schedules and network search. No real operational statuses for non-monitored routes.
2. **Périmètre pilote — simulation validée** — L033, L082, L139, both directions, measured scenario and model results. Full network remains visible as optional muted context.
3. **Autres lignes étudiées** — L306/L307 (previous training/validation simulations), L007/L308 (previous unseen-line tests); not revalidated on repaired pilot network. Other 55 lines historical only.

Also implement explicit data modes: `GTFS historique`, `Résultats de simulation`, `Relecture enregistrée` (only if raw files imported), `Démonstration interactive — positions et états synthétiques`. Default to actual historical geometry and measured aggregates; provide an obvious action to enter a guided synthetic demo. Never blend synthetic positions with measured KPI claims. Missing data is represented by “Non disponible”, not fabricated zeroes. Do not show 52 simultaneous active vehicles, 66 active trips, or 9,594 current riders. These are scenario totals.

## 3. Design direction — no AI slop

Use functional inspiration from Swiftly Live Operations and route ladder, Pysae SAEIV, FlowOS Live, professional GIS/dispatch interfaces and Linear's precision. Do not copy branding, exact layouts or logos. Aim for modern transit-control software, an editorially clean and compact working environment with an operational map at its core.

Theme: light industrial, white and cool off-white surfaces, deep slate-teal navigation, restrained colors, thin borders, compact controls, excellent contrast. Optional fully designed dark theme. Palette: navigation #142B38, canvas #F5F7F9, panels #FFFFFF, text #142B38, secondary #64748B, border #E2E8F0, primary action #087F73, prediction #2563EB, success #16865C, warning #D97706, critical #DC2626, unavailable #94A3B8. Pilot line identity L033 #2563EB, L082 #9333A8, L139 #087F73. For other lines use supplied route colors, adjust contrast/casing as needed, and always show route identifiers rather than rely solely on colors. Maintain a separate delay/status icon and color system. Inter typography, IBM Plex Mono or tabular numerals for time, vehicle ID and ETA. Lucide icons. 4/8 px spacing grid, 4–8 px radii, thin separators, almost no shadows, clear selected/focus/hover states.

Avoid: purple gradients, glow, glassmorphism, generic SaaS cards everywhere, oversized hero headings, excessive empty space, rounded bubbles, AI sparkles, decorative graphics, fake chatbot, stock photos, random charts, random map markers, emoji icons, repetitive layouts, marketing copy, fake numbers. Use purposeful animations only for state transitions and replay. All controls must have a function or a labeled disabled state. Responsive desktop at 1440×900 and 1920×1080, adaptable to laptop via collapsible/resizable panels. Keyboard navigation and accessible tooltips. French UI, short professional labels (not long paragraphs in panels).

## 4. Navigation and shared shell

Persistent collapsible left rail, grouped navigation:
- EXPLOITATION: Supervision, Lignes et arrêts, Flotte, Planification dynamique, Régulation.
- ÉVÉNEMENTS: Incidents et alertes, Journal d'exploitation.
- ANALYSE: Simulation, Analyse et performances, Modèles prédictifs.
- ADMINISTRATION: Paramètres.

Compact header: breadcrumb, workspace title, network scope selector, data mode, scenario selector, simulation clock when applicable, data freshness, notification drawer, fullscreen, settings. Show current data source and connectivity accurately; use “Mode prototype / API non connectée” until actual connection. Shared state persists across pages: line, direction, pattern, stop, vehicle, scenario, mode, time, map viewport, filters, playback. A clicked line/vehicle/stop/incident stays selected across map/list/synoptic/inspection panels. Deep links or routes for each page.

## 5. Supervision — main control room

Open on a polished map-first network overview. Layout: compact sidebar 56–200 px; top header about 48–56 px; KPI strip 56–76 px; left searchable network panel 260–300 px; central map flexes to remaining space; right contextual inspector 300–360 px; collapsible bottom timeline/table. Provide resize/collapse controls. The map occupies most of the screen. Do not cover it with floating cards.

Global network strip: 62 historical lines, 1,855 stops, 232 historical patterns; pilot selector shows 3 simulated lines, 52 physical vehicles, 66 planned journeys, scenario validation and measured totals only as scenario summaries. Live counts, active alerts, occupancy, delays appear only when replay/demo supports them. Make KPI filters contextual. No misleading global pilot results.

Left network tree: search route code, terminus, stop name; multi-select; “Tout afficher”, “Isoler”, “Pilote”, “Autres lignes étudiées”; collapsible groups and both directions with actual ordered variants. Show line swatches, terminus names, scope chip (Pilote / Étudiée / GTFS), number of patterns/stops where appropriate. Select line -> fit map, show direction controls, stop list and schedule. Search must work for every 62 lines. Virtualize long lists. Use muted historical lines and emphasize selections, not 62 neon colors at once.

Center tabs: Carte | Synoptique | Liste. Map toolbar: fit all, fit line, reset, zoom, fullscreen, layers, stop markers, route labels, pilot emphasis, traffic (only when available), map legend. On map click select relevant route or stop; if overlap show small list. Hover highlight and tooltip. Clicking a vehicle focuses its trip and inspector. Add right-hand incident queue when nothing selected; data-grounded scenario alerts and clearly marked synthetic demo events.

Map implementation: Google Maps JS API if configured, otherwise MapLibre or Leaflet with suitable map tiles and attribution; no mandatory paid API key for core prototype. Provide offline/failure fallback using real GeoJSON vector route geometry and stop coordinates in a simple pannable/zoomable coordinate canvas, not fake streets. Initial bounds fit entire supplied historical network; “Pilote” fits the three pilot lines. Basemap desaturated, roads, neighborhoods and labels legible, avoid POI clutter. Polyline casing, selected routes prominent, others dim. Use canvas/WebGL or efficient layers; load geometry once, render only relevant stops when zoomed/selected, avoid 1,855 DOM markers at zoomed-out view. Use [lon,lat] for GeoJSON; Leaflet conversion when needed. Shape lines are shared GTFS references, not exact SUMO trajectories. Do not generate separate direction-specific route geometry. Ordered stops and direction labels are the reliable direction representation.

Vehicle marker: compact oriented bus glyph, line code, status indicator separate from line color. Route ID and physical bus ID must not be confused. Positions only from imported georeferenced telemetry or explicitly synthetic demo. Do not treat SUMO x/y as latitude/longitude. Synthetic markers move along supplied routes in a deterministic and consistent demo state; add permanent “Démonstration — positions synthétiques” banner. Non-pilot lines have no vehicle positions unless explicitly labeled demo. No fake global live network.

Right inspector, default: scenario summary, alert queue, recommended investigation, event history. On line selection show origins, destinations, direction, variants, scheduled counts and relevant data availability. On stop selection show actual GTFS name/id, served lines, ordered arrivals, schedule. On vehicle selection show physical vehicle, trip, line, direction, speed, occupancy/100, next stop, scheduled and predicted arrival, delay, remaining distance, ETA terminus, turnaround, predicted readiness, last observation, current condition, source. If unavailable say so. Actions “Suivre”, “Voir la course”, “Examiner la régulation”, “Voir les événements” navigate or update state. Do not pretend to contact real drivers.

Bottom playback: Play/Pause, restart, step, scrubber, speeds 1×/2×/5×/10×/30×, clock 07:00–10:00, event interval marker 07:30–07:40, scenario and mode. Replays only from imported data; otherwise deterministic synthetic demonstration with synchronized UI. In aggregate-only mode disable time-dependent measured controls and explain import requirement.

## 6. Synoptique and vehicle list

Create a professional route ladder for selected line + direction + variant: ordered actual stop names, terminus, vehicle markers positioned between stops if supported, scheduled vs observed/predicted headway, occupancy and queues if supplied. Direction/variant toggles. Clicking a stop or vehicle updates the same inspector as map. A map route shared by two variants must not imply identical ordered stops. Indicate bunching, large gaps, delayed service and approved holding points when supported. Do not fabricate live headways. Include time-distance diagram with stop index/distance vs time: historical scheduled trajectories dashed, recorded events solid, forecasts dotted, clear legend and filtering. Missing data handled explicitly. Vehicle list: compact sortable/filterable table with current line, physical vehicle, journey, stop, next ETA, occupancy, status and freshness when available.

## 7. Lignes et arrêts

Master-detail catalogue across all 62 lines. Show actual route names, both directions, variant selector, stop count and schedules. Tabs: Vue générale, Parcours, Arrêts, Horaires, Demande, Performance. Route map and ordered stop sequence with sequence number, name, GTFS ID and served lines. Search all 1,855 stops, map focus on selection. Timetable from `weekday_0700_0800_trips` for entire network and from pilot trips for pilot simulation; label date/time window and convert time units correctly. Do not show all-day detail that was not supplied. Optional import of original full GTFS ZIP for all-day schedules. Demand/performance tabs show measured pilot data where available, otherwise clear empty state. Historical line counts do not constitute real-time coverage.

## 8. Flotte

Show distinction between 52 physical buses, 66 scheduled pilot journeys, 14 rotations/reuses, maximum modeled capacity 100 passengers per bus. Compact sortable fleet table: ID véhicule, ligne, course actuelle, direction, position, occupation, retard, ETA terminus, disponibilité estimée, prochaine course, état. States: en circulation, au terminus, en attente, retournement, disponible, immobilisé, indisponible. Vehicle detail drawer and rotation Gantt (service commercial, battement, retournement, attente, prochaine course). Imported fleet plan controls actual assignments; absent plan use only an explicitly labeled illustrative fleet subset in demo, not invented real assignments. Predicted terminal arrival is not guaranteed readiness; include required service/turnaround. Do not assign extra reserve vehicles that do not exist.

## 9. Planification dynamique

Timeline/Gantt planning workspace. Filter by line/direction/pattern, time, horizon, strategy. Distinguish original departure, estimated vehicle readiness, proposed departure, observed departure. Use gray, blue, teal and separate measured/estimated legend. Show fixed physical assignment, readiness and turnaround constraints, unavailable bus conflicts, same-bus overlap, schedule delay. Table: course, véhicule, départ initial, disponibilité estimée, départ proposé, écart, justification. Provide a local illustrative planning scenario with input controls and a no-action comparison, clearly labeled. If no CP-SAT API is connected, do not pretend to run the trained system; call local examples “démonstration” and show backend integration state. Operator can examine, compare, approve/reject proposal locally and export plan. CP-SAT currently adjusts departures under fixed fleet assignments; global timetable redesign and dynamic fleet reallocation are future capabilities. Explain that prediction feeds decision-making, not proof of optimal real-world operation.

## 10. Régulation — decision-support workbench

Three coordinated panes: situation opérationnelle (headway irregularity, delay, capacity, predicted readiness, traffic); recommendations queue (departure adjustment, holding, departure without extra intervention, monitor, capacity alert, manual investigation); decision analysis with selected vehicle/trip/line, observed front gap, predicted rear gap, target, occupancy, demand, proposed extra time, estimated passenger trade-off, uncertainty, constraints, no-action option. Zero holding is a valid decision. Do not force action. Capacity shortage should trigger investigation, not automatic holding.

Build a three-bus diagram (preceding, current, following), editable front gap, rear predicted gap, hourly demand, onboard load and holding cap. Demonstration calculator uses candidate holds in 5-second steps, compare cost C(h)=lambda/7200*((front+h)^2+(back-h)^2)+load*h, where lambda is modeled hourly arrivals. Require feasible bounds and label simplifying assumptions (constant demand, fixed following arrival, no capacity feedback). Use max hold 90 s and provisional min remaining rear gap 60 s, target front gap from input; no action if front >= target or rear <= front. Compare C(0) and C(h), show recommended hold only when justified, explicitly not actual CP-SAT output. Do not claim this local calculator is the full trained controller.

Operator workflow: recommendation -> review -> approve/reject -> pending execution -> local demonstration outcome / imported observed result. Confirmation with reason and expected effect, local audit entry, undo/reject where appropriate. Never claim action reached real buses. Future capabilities visibly separate: reserve vehicle, reassignment, short turning, rerouting, driver communication and automated breakdown recovery.

## 11. Incidents et alertes

Incident table and map inspector. Categories: travaux, congestion, accident, immobilisation, retard critique, saturation, intervalle irrégulier, télémétrie indisponible, conflit de disponibilité. Priority: information, attention, majeur, critique. Status: nouveau, en analyse, pris en charge, résolu, archivé. Search/filter, acknowledge, assign local operator role, notes, resolution history, links to affected line/trip if known. Show source and timestamp. Recorded planned road disruption edge `41830789#0`, 1800–2400 s (07:30–07:40), restricted speed 2 m/s = 7.2 km/h. Coordinates not provided: timeline and list only; do not invent location or affected line. L139 P7 capacity/demand alert: 248 unserved of total 297 fixed baseline, 2406.38 s mean observed wait, about 40.1 min, 83.5% of unserved. Label scenario-level diagnostic, investigate service supply, pattern assignments and demand/capacity. No claim real accident happened. Breakdowns and reserve fleet are prospective features unless actual backend data supports them.

## 12. Simulation

Scenario manager: normal, dense traffic, programmed road disruption, higher demand, immobilisation (future/unvalidated where appropriate). Configure duration, seed, selected lines, demand multiplier, traffic intensity, strategy, incident type/duration. Strategies: FIXED — horaire fixe; REACTIVE — régulation conventionnelle; DISPATCH — optimisation prédictive des départs; FULL — départs + maintien prédictif. Show run history, seed, full duration, completion, trips, stop services, conservation, accidents, teleports, readiness. Validated seed 51002: 10800 s, 66/66 trips, 1359/1359 stop services, 52 buses, 883 background cars, 9594 passengers, zero accidents, zero teleports, zero early departures and zero readiness violations in all four strategies. This is pilot evidence, not proof of citywide safety. “Lancer” saves scenario or calls genuine backend if connected; otherwise label preview and do not create a fake successful run. “Rejouer” requires imported raw data or explicitly synthetic playback.

## 13. Analyse et performances

Professional analysis with scenario/strategy/line/direction filters, metric definitions, export, chart/table toggle. Use grouped bars, measured timelines only if actual time series imported, line/pattern comparisons, capacity breakdown and sortable tables. No manufactured distributions. Measured seed 51002 aggregate comparison (all four completed 66 trips and 1359 services, no bus collisions):

| Metric | Fixed | Reactive | Dispatch | Full |
|---|---:|---:|---:|---:|
| Completed passengers | 9297 | 9297 | 9296 | 9296 |
| Unserved | 297 | 297 | 298 | 298 |
| Mean observed waiting s (censored at horizon) | 1135.27 | 1162.09 | 1144.07 | 1144.07 |
| P90 observed wait s | 2618.5 | 2657.7 | 2639.2 | 2639.2 |
| Completed-only mean journey s | 1705.76 | 1762.16 | 1720.91 | 1720.91 |
| Completed-only in-vehicle s | 788.69 | 817.41 | 795.45 | 795.45 |
| Mean elapsed journey at horizon s | 1899.54 | 1954.19 | 1914.81 | 1914.81 |
| Arrival MAE s | 574.64 | 544.60 | 561.72 | 561.72 |
| Headway MAE s | 507.71 | 492.66 | 512.46 | 512.46 |
| Irregular scheduled-service pairs % | 10.43 | 8.53 | 10.84 | 10.84 |
| Order reversals | 57 | 63 | 71 | 71 |
| Positive interventions | 0 | 100 | 24 | 24 |
| Total extra holding s | 0 | 5350 | 1198 | 1198 |

Display favorable and unfavorable changes, correct direction of metrics; fixed best on waiting in this scenario, reactive improves regularity at cost of passenger waiting, dispatch slightly improves punctuality but worsens waiting/headway error, Full identical to Dispatch; no positive predictive en-route holds out of 49 evaluations, four dispatch decision groups using predicted candidates. 265 full-bus services, 262 leaving queues at full capacity; L139 P7 most unserved. Use `demand_by_pattern` for actual ranked waiting/served data. Do not invent per-line strategy KPI data when missing. Show “Optimisation en cours d'amélioration”, not fabricated AI success. Include definitions for censored waits, completed-only journeys and scheduled-service pairing. Scenario is one seed, not a statistical conclusion. Never confuse aggregate and live values.

## 14. Modèles prédictifs

Registry of XGBoost V1 and V2, tasks, evaluation scope, model status, comparison with timetable and delay-adjusted baselines. Current repaired pilot evaluation: next stop samples 22954, terminal samples 23201. MAE seconds:

| Method | Next stop | Terminal |
|---|---:|---:|
| Timetable | 318.47 | 642.98 |
| Delay adjusted | 112.65 | 412.62 |
| XGBoost V1 | 16.74 | 54.35 |
| XGBoost V2 | 13.82 | 54.09 |

V2 next stop RMSE 22.97, median absolute error 7.20, P90 absolute error 34.08, bias +1.27 s. Terminal RMSE 70.48, median absolute error 42.92, P90 absolute error 119.20, bias +5.95 s. V2 by line: L033 11.77/48.64 s, L082 10.88/55.23 s, L139 18.95/58.34 s (next/terminal). Display pipeline: télémétrie -> caractéristiques -> XGBoost -> ETA -> disponibilité estimée -> décision. Tooltips MAE, RMSE, P90, bias. Use known feature config if imported; otherwise do not claim exact feature lists. Label known-line synthetic-simulation evaluation. No claim real-time retraining, universal accuracy or guaranteed 120 s readiness. Separate model accuracy from actual operational benefit.

## 15. Journal d'exploitation and paramètres

Audit log: timestamp, source, type, line, vehicle, event/decision, status, operator role. Filter, search, sort, export CSV; details show before/after, rationale, source, approval/rejection. Persist local demo actions using localStorage, with clear reset. Do not invent a real operator identity. Settings groups: réseau (scope, map layers, colors, default viewport), régulation (max extra dispatch, max hold, min gap, target source, freshness, uncertainty margin), alertes (thresholds and notifications), simulation (duration/seed/speed), interface (theme/density/time), intégrations (API, MQTT, imports). Clearly label local settings; don't imply they changed SUMO unless backend actually connected. Show disconnected states.

## 16. Data import and engineering quality

Implement typed data repositories, map adapter, shared state, domain models (Line, Pattern, Stop, Trip, Vehicle, Assignment, Telemetry, Prediction, Rotation, DispatchProposal, HoldingRecommendation, Incident, Scenario, Result, Metric, AuditEntry). Import supplied JSON as local app assets, no external upload needed for normal rendering. If file access cannot be used by generator, implement file picker with validation and clear import instructions; never silently invent routes. Optional CSV/JSON imports for recorded telemetry, stop events, trip metadata, fleet plan, controller actions, validation and model metrics. Validate column/time/coordinate units, IDs, source, ranges; permit clear error messages and sample schema. For raw SUMO coordinates require georeferencing or provided lat/lon. Cache static assets, use efficient map layers, lazy load heavy views, handle loading/empty/error states, support local export. Use React/TypeScript if required, reliable chart library, map library, proper package imports and no unexplained external API credentials. Do not expose secrets. No unnecessary external Gemini calls for UI interactions. No fabricated endpoints: define adapter interfaces and mark actual API not connected. Implement route navigation, shared state, filters, direction toggles, map focus, stop details, replay/demo controls, incident lifecycle, local decisions and audit journal. Include realistic skeleton, error, empty and disconnected states.

## 17. Presentation flow and acceptance criteria

Provide an unobtrusive “Parcours de démonstration” mode for the manager, with six steps: whole historical network -> select L033 or L082 and see both directions -> switch pilot scope and inspect fleet/route ladder -> open a labeled predictive dispatch/holding scenario and compare no action -> inspect L139 capacity diagnostic -> compare measured strategies and model accuracy. Do not force a modal on startup. The default screen must look polished immediately with actual network geometry and useful overview. The demo should be possible without API credentials; offline fallback renders supplied network geometry even if tiles fail.

Before finishing, verify:
- All 62 lines appear and are searchable; all 62 have both directions; 232 historical patterns and 1,855 stops are accounted for; route shapes and stop coordinates are genuine supplied GTFS data.
- Entire map and pilot filter both work; selecting L139 exposes four actual pilot patterns; no fabricated coordinates or direction geometry. Clear historical provenance, pilot scope and data mode.
- Every navigation page works, all main actions update state or explain unavailability, map/list/route ladder/inspection stay synchronized, and time modes stay honest.
- Actual measured values match the provided files and tables, negative optimization outcomes remain visible, no unsupported citywide validation or live connection is implied.
- UI is compact and consistent, high contrast, responsive, no AI-style gradients or decorative noise; map remains central.
- Local decisions are logged, never sent to real buses. Simulation launch is not a fake completed experiment. Real replay needs imported data.

Build the application now. Prioritize a complete functional shell and the map/network browsing workflow first, then implement all other pages within the same design system. Do not stop after a landing page or one dashboard. Ensure the generated app builds without errors, test interactions, remove dead controls and use the supplied data as the source of truth.
