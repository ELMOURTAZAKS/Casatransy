import React from 'react';
import {
  Bell,
  Compass,
  Maximize2,
  Minimize2,
  Settings,
  Upload,
} from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { DataMode, NavPage, NetworkScope } from '../../types/transit';
import { formatSimTime } from '../../utils/time';

const PAGE_TITLES: Record<NavPage, { section: string; title: string }> = {
  supervision: { section: 'Exploitation', title: 'Supervision réseau' },
  lignes: { section: 'Exploitation', title: 'Lignes et arrêts' },
  flotte: { section: 'Exploitation', title: 'Flotte et rotations' },
  planification: { section: 'Exploitation', title: 'Planification dynamique' },
  regulation: { section: 'Exploitation', title: 'Régulation en ligne' },
  incidents: { section: 'Événements', title: 'Incidents et alertes' },
  journal: { section: 'Événements', title: "Journal d'exploitation" },
  simulation: { section: 'Analyse', title: 'Gestionnaire de simulation' },
  analyse: { section: 'Analyse', title: 'Analyse et performances' },
  modeles: { section: 'Analyse', title: 'Modèles prédictifs' },
  parametres: { section: 'Administration', title: 'Paramètres' },
};

export const TopBar: React.FC = () => {
  const {
    activePage,
    setActivePage,
    networkScope,
    setNetworkScope,
    dataMode,
    setDataMode,
    simTimeS,
    incidents,
    importedReplay,
    setImportModalOpen,
    setAlertDrawerOpen,
    tourStep,
    applyTourStep,
    setTourStep,
  } = useTransit();

  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const openAlerts = incidents.filter(
    (i) => i.status !== 'resolu' && i.status !== 'archive',
  ).length;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const pageMeta = PAGE_TITLES[activePage];

  return (
    <header className="h-[52px] shrink-0 bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 px-3 flex items-center justify-between gap-3">
      {/* Left: Breadcrumb & Workspace Title */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span className="text-[11.5px] text-[#64748B] dark:text-slate-400 whitespace-nowrap hidden 2xl:inline">
          {pageMeta.section}
        </span>
        <span className="text-slate-300 dark:text-slate-700 hidden 2xl:inline" aria-hidden="true">
          /
        </span>
        <h1 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100 whitespace-nowrap">
          {pageMeta.title}
        </h1>
        <span className="hidden xl:inline text-[11px] text-[#64748B] dark:text-slate-400 border-l border-[#E2E8F0] dark:border-slate-700 pl-2.5 whitespace-nowrap">
          Mode prototype / API non connectée
        </span>
      </div>

      {/* Right: Operational Selectors & Utility Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Network Scope Selector */}
        <label className="sr-only" htmlFor="scope-select">
          Périmètre réseau
        </label>
        <select
          id="scope-select"
          value={networkScope}
          onChange={(e) => setNetworkScope(e.target.value as NetworkScope)}
          className="h-8 px-2 text-[12px] font-medium rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800 text-[#142B38] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#087F73]"
        >
          <option value="full">Réseau complet (62)</option>
          <option value="pilot">Pilote (L033, L082, L139)</option>
          <option value="studied">Étudiées (4)</option>
        </select>

        {/* Data Mode Selector */}
        <label className="sr-only" htmlFor="datamode-select">
          Mode de données
        </label>
        <select
          id="datamode-select"
          value={dataMode}
          onChange={(e) => setDataMode(e.target.value as DataMode)}
          className="h-8 px-2 text-[12px] font-medium rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800 text-[#142B38] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#087F73]"
        >
          <option value="gtfs">GTFS historique</option>
          <option value="simulation">Simulation (graine 51002)</option>
          <option value="demo">Démo interactive (synthétique)</option>
          <option value="replay" disabled={!importedReplay}>
            {importedReplay
              ? `Relecture (${importedReplay.fileName})`
              : 'Relecture (import requis)'}
          </option>
        </select>

        {/* Simulation Clock when in demo or replay */}
        {(dataMode === 'demo' || dataMode === 'replay') && (
          <div
            className="h-8 px-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center gap-1.5 text-[12px] font-mono tabular-nums text-[#142B38] dark:text-slate-100 whitespace-nowrap"
            title="Horloge de démonstration/relecture (base 07:00 Africa/Casablanca)"
          >
            <span>{formatSimTime(simTimeS, true)}</span>
          </div>
        )}

        {/* Guided Tour Toggle */}
        <button
          type="button"
          onClick={() => (tourStep === null ? applyTourStep(0) : setTourStep(null))}
          className={`h-8 px-2.5 rounded border text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            tourStep !== null
              ? 'bg-[#087F73] text-white border-[#087F73]'
              : 'bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Parcours démo</span>
        </button>

        {/* Data Import */}
        <button
          type="button"
          onClick={() => setImportModalOpen(true)}
          title="Importer des données CSV/JSON (télémétrie, arrêts, flotte)"
          aria-label="Importer des données"
          className="h-8 px-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Importer</span>
        </button>

        {/* Notifications Drawer */}
        <button
          type="button"
          onClick={() => setAlertDrawerOpen(true)}
          aria-label={`Ouvrir les alertes (${openAlerts} actives)`}
          className="relative h-8 w-8 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center shrink-0"
        >
          <Bell className="w-4 h-4" />
          {openAlerts > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D97706] text-white text-[10px] font-mono flex items-center justify-center tabular-nums">
              {openAlerts}
            </span>
          )}
        </button>

        {/* Fullscreen */}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
          className="h-8 w-8 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center shrink-0"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Settings Shortcut */}
        <button
          type="button"
          onClick={() => setActivePage('parametres')}
          aria-label="Ouvrir les paramètres"
          className="h-8 w-8 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
