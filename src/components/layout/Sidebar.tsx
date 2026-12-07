import React from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bus,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  FlaskConical,
  MapPin,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { NavPage } from '../../types/transit';

interface NavGroup {
  label: string;
  items: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Exploitation',
    items: [
      { id: 'supervision', label: 'Supervision', icon: Activity },
      { id: 'lignes', label: 'Lignes et arrêts', icon: MapPin },
      { id: 'flotte', label: 'Flotte', icon: Bus },
      { id: 'planification', label: 'Planification dynamique', icon: CalendarClock },
      { id: 'regulation', label: 'Régulation', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'Événements',
    items: [
      { id: 'incidents', label: 'Incidents et alertes', icon: AlertTriangle },
      { id: 'journal', label: "Journal d'exploitation", icon: FileText },
    ],
  },
  {
    label: 'Analyse',
    items: [
      { id: 'simulation', label: 'Simulation', icon: FlaskConical },
      { id: 'analyse', label: 'Analyse et performances', icon: BarChart3 },
      { id: 'modeles', label: 'Modèles prédictifs', icon: Cpu },
    ],
  },
  {
    label: 'Administration',
    items: [{ id: 'parametres', label: 'Paramètres', icon: Settings }],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { activePage, setActivePage, incidents } = useTransit();
  const openIncidentCount = incidents.filter(
    (i) => i.status !== 'resolu' && i.status !== 'archive',
  ).length;

  return (
    <aside
      aria-label="Navigation principale"
      className={`shrink-0 bg-[#142B38] text-slate-200 flex flex-col border-r border-slate-800/80 transition-[width] duration-150 select-none ${
        collapsed ? 'w-[56px]' : 'w-[216px]'
      }`}
    >
      {/* Brand header */}
      <div className="h-[52px] px-3 flex items-center justify-between border-b border-white/10 shrink-0">
        {!collapsed ? (
          <div className="min-w-0">
            <div className="font-display font-bold text-[13px] tracking-tight text-white truncate">
              CASA / RÉGULATION
            </div>
            <div className="text-[10px] text-slate-400 truncate">SAEIV · Réseau autobus</div>
          </div>
        ) : (
          <div
            className="w-7 h-7 rounded bg-[#087F73] text-white font-display font-bold text-xs flex items-center justify-center mx-auto"
            title="CASA / RÉGULATION"
          >
            CR
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Réduire le menu latéral"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Groups */}
      <nav className="flex-1 overflow-y-auto py-2 px-1.5 space-y-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.label}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActivePage(item.id)}
                      title={collapsed ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[5px] text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#087F73] text-white'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      } ${collapsed ? 'justify-center px-0' : ''}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                      {!collapsed && item.id === 'incidents' && openIncidentCount > 0 && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/15 text-slate-100 tabular-nums">
                          {openIncidentCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Expand toggle when collapsed + provenance footer */}
      <div className="border-t border-white/10 p-2 shrink-0">
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Déployer le menu latéral"
            className="w-full py-1.5 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-white/10"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="px-1.5 py-1 text-[10.5px] leading-tight text-slate-400">
            <div className="text-slate-300 font-medium">GTFS SpaghettDev</div>
            <div>Valide 08/05–29/06/2026</div>
          </div>
        )}
      </div>
    </aside>
  );
};
