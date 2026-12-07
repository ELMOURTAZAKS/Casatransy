import React, { useState } from 'react';
import { TransitProvider, useTransit } from './context/TransitContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DemoTourBar } from './components/layout/DemoTourBar';
import { ImportModal } from './components/layout/ImportModal';
import { AlertDrawer } from './components/layout/AlertDrawer';
import { SupervisionPage } from './pages/SupervisionPage';
import { LignesArretsPage } from './pages/LignesArretsPage';
import { FlottePage } from './pages/FlottePage';
import { PlanificationPage } from './pages/PlanificationPage';
import { RegulationPage } from './pages/RegulationPage';
import { IncidentsPage } from './pages/IncidentsPage';
import { JournalPage } from './pages/JournalPage';
import { SimulationPage } from './pages/SimulationPage';
import { AnalysePage } from './pages/AnalysePage';
import { ModelesPage } from './pages/ModelesPage';
import { ParametresPage } from './pages/ParametresPage';

const AppShell: React.FC = () => {
  const { activePage, loading, loadError } = useTransit();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F5F7F9] dark:bg-slate-950 text-[#142B38] dark:text-slate-100">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((c) => !c)} />

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <TopBar />
        <DemoTourBar />

        {loading ? (
          <div className="flex-1 p-6 space-y-4">
            <div className="h-10 w-72 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-[75vh] bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          </div>
        ) : loadError ? (
          <div className="flex-1 p-8 flex items-center justify-center">
            <div className="max-w-md bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded p-5 space-y-2 text-[13px]">
              <h2 className="font-display font-semibold text-[#DC2626]">
                Erreur de chargement des données GTFS
              </h2>
              <p className="text-[#64748B] dark:text-slate-300">{loadError}</p>
            </div>
          </div>
        ) : (
          <>
            {activePage === 'supervision' && <SupervisionPage />}
            {activePage === 'lignes' && <LignesArretsPage />}
            {activePage === 'flotte' && <FlottePage />}
            {activePage === 'planification' && <PlanificationPage />}
            {activePage === 'regulation' && <RegulationPage />}
            {activePage === 'incidents' && <IncidentsPage />}
            {activePage === 'journal' && <JournalPage />}
            {activePage === 'simulation' && <SimulationPage />}
            {activePage === 'analyse' && <AnalysePage />}
            {activePage === 'modeles' && <ModelesPage />}
            {activePage === 'parametres' && <ParametresPage />}
          </>
        )}
      </div>

      <ImportModal />
      <AlertDrawer />
    </div>
  );
};

export default function App() {
  return (
    <TransitProvider>
      <AppShell />
    </TransitProvider>
  );
}
