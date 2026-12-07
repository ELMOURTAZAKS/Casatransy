import React from 'react';
import { Info, RotateCcw, Upload } from 'lucide-react';
import { useTransit } from '../context/TransitContext';
import { DISCONNECTED_BACKEND } from '../data/repository';

export const ParametresPage: React.FC = () => {
  const { settings, updateSettings, resetLocalData, setImportModalOpen, importedReplay } = useTransit();

  return (
    <div className="flex-1 min-h-0 bg-[#F5F7F9] dark:bg-slate-950 overflow-y-auto p-4 space-y-4">
      <div className="max-w-5xl space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-3 flex items-start gap-2 text-[12px] text-[#64748B] dark:text-slate-300">
          <Info className="w-4 h-4 text-[#087F73] shrink-0 mt-0.5" />
          <span>
            Ces paramètres sont persistés localement dans votre navigateur (<code className="font-mono">localStorage</code>). Ils n’affectent pas SUMO, TraCI ou un serveur Spring Boot tant que les intégrations backend sont déconnectées.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px]">
          {/* Interface & Réseau */}
          <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
            <h2 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100">
              Interface et carte réseau
            </h2>
            <label className="flex items-center justify-between">
              <span>Thème visuel</span>
              <select
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as 'light' | 'dark' })}
                className="h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="light">Clair industriel (défaut)</option>
                <option value="dark">Sombre exploitation</option>
              </select>
            </label>
            <label className="flex items-center justify-between">
              <span>Afficher marqueurs d’arrêts (ligne / zoom ≥ 15)</span>
              <input
                type="checkbox"
                checked={settings.showStopMarkers}
                onChange={(e) => updateSettings({ showStopMarkers: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Accentuer les 3 lignes pilote (L033, L082, L139)</span>
              <input
                type="checkbox"
                checked={settings.emphasizePilot}
                onChange={(e) => updateSettings({ emphasizePilot: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Forcer le fond vectoriel GeoJSON hors-ligne</span>
              <input
                type="checkbox"
                checked={settings.offlineVectorMap}
                onChange={(e) => updateSettings({ offlineVectorMap: e.target.checked })}
              />
            </label>
          </section>

          {/* Régulation locale */}
          <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
            <h2 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100">
              Paramètres du calculateur de régulation
            </h2>
            <label className="flex items-center justify-between gap-3">
              <span>Maintien maximal en ligne (s)</span>
              <input
                type="number"
                min={30}
                max={180}
                step={5}
                value={settings.maxHoldS}
                onChange={(e) => updateSettings({ maxHoldS: Number(e.target.value) })}
                className="w-24 h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono text-right bg-white dark:bg-slate-800"
              />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>Intervalle arrière minimum conservé (s)</span>
              <input
                type="number"
                min={30}
                max={180}
                step={5}
                value={settings.minRearGapS}
                onChange={(e) => updateSettings({ minRearGapS: Number(e.target.value) })}
                className="w-24 h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono text-right bg-white dark:bg-slate-800"
              />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>Marge d’incertitude ETA (P90 arrêt s)</span>
              <input
                type="number"
                min={0}
                max={120}
                value={settings.uncertaintyMarginS}
                onChange={(e) => updateSettings({ uncertaintyMarginS: Number(e.target.value) })}
                className="w-24 h-8 px-2 rounded border border-[#E2E8F0] dark:border-slate-700 font-mono text-right bg-white dark:bg-slate-800"
              />
            </label>
          </section>

          {/* Intégrations & Imports */}
          <section className="md:col-span-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-[14px] text-[#142B38] dark:text-slate-100">
                Intégrations et état des adaptateurs
              </h2>
              <button
                type="button"
                onClick={resetLocalData}
                className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[#DC2626] text-[12px] font-medium flex items-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Réinitialiser préférences et journal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
              <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                <div className="font-semibold">API Spring Boot / FastAPI</div>
                <div className="text-[#64748B] mt-0.5">{DISCONNECTED_BACKEND.statusLabel}</div>
              </div>
              <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800">
                <div className="font-semibold">Broker MQTT / Mosquitto</div>
                <div className="text-[#64748B] mt-0.5">Non connecté (aucun flux télémétrie)</div>
              </div>
              <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">Import CSV local</div>
                  <div className="text-[#64748B] mt-0.5">
                    {importedReplay ? importedReplay.fileName : 'Aucun fichier importé'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="h-8 px-2.5 rounded border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importer
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
