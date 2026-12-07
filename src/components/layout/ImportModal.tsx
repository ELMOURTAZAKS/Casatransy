import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, X } from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { validateImportedCsv } from '../../utils/regulationMath';
import { Telemetry } from '../../types/transit';

export const ImportModal: React.FC = () => {
  const {
    importModalOpen,
    setImportModalOpen,
    setImportedReplay,
    setDataMode,
    appendAudit,
  } = useTransit();

  const [fileName, setFileName] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [validation, setValidation] = useState<ReturnType<typeof validateImportedCsv> | null>(null);

  if (!importModalOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setRawText(text);
    setValidation(validateImportedCsv(text));
  };

  const handleConfirmImport = () => {
    if (!validation || !validation.ok) return;
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());

    const telemetryPoints: Telemetry[] = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',').map((v) => v.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = vals[idx];
      });
      if (row['lat'] && (row['lon'] || row['lng'])) {
        telemetryPoints.push({
          timestampS: Number(row['timestamp_s']),
          vehicleId: row['vehicle_id'],
          tripId: row['trip_id'],
          lineId: row['line_id'],
          lat: Number(row['lat']),
          lon: Number(row['lon'] ?? row['lng']),
          speedKmh: Number(row['speed_kmh'] ?? 18),
          occupancy: row['occupancy'] ? Number(row['occupancy']) : undefined,
          source: fileName,
        });
      }
    }

    setImportedReplay({
      fileName,
      importedAt: new Date().toLocaleTimeString('fr-FR'),
      rowCount: validation.rowCount,
      type: 'telemetry',
      telemetryPoints,
      rawSummary: `${validation.rowCount} enregistrements validés (${telemetryPoints.length} géoréférencés)`,
    });
    setDataMode('replay');
    appendAudit({
      source: 'Import local CSV',
      type: 'import',
      summary: `Import trace enregistrée : ${fileName} (${validation.rowCount} lignes)`,
      status: 'Importé',
      operatorRole: 'Analyste transport',
    });
    setImportModalOpen(false);
  };

  const sampleCsv =
    'timestamp_s,vehicle_id,trip_id,line_id,lat,lon,speed_kmh,occupancy\n1800,BUS-P01,L033_0_REC,L033,33.5912,-7.5521,21,42\n1830,BUS-P01,L033_0_REC,L033,33.5894,-7.5610,19,45';

  const downloadSample = () => {
    const blob = new Blob([sampleCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exemple_telemetrie_casablanca.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-md w-full max-w-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
          <h2 id="import-modal-title" className="font-display font-semibold text-[15px] text-[#142B38] dark:text-slate-100">
            Importer des données enregistrées (CSV)
          </h2>
          <button
            type="button"
            onClick={() => setImportModalOpen(false)}
            aria-label="Fermer la fenêtre d'import"
            className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-[13px]">
          <div className="p-3 rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7F9] dark:bg-slate-800/60 space-y-1.5">
            <div className="font-semibold text-[#142B38] dark:text-slate-100">
              Contrat de schéma et unités requises
            </div>
            <p className="text-[12px] text-[#64748B] dark:text-slate-300 leading-relaxed">
              Colonnes obligatoires : <code className="font-mono">timestamp_s</code> (secondes depuis 07:00),{' '}
              <code className="font-mono">vehicle_id</code>, <code className="font-mono">trip_id</code>,{' '}
              <code className="font-mono">line_id</code>. Pour la carte : <code className="font-mono">lat</code>,{' '}
              <code className="font-mono">lon</code> en WGS84 (emprise Casablanca). Les coordonnées SUMO brutes{' '}
              <code className="font-mono">x/y</code> sans géoréférencement sont refusées.
            </p>
            <button
              type="button"
              onClick={downloadSample}
              className="text-[12px] font-medium text-[#087F73] hover:underline"
            >
              Télécharger un modèle CSV valide
            </button>
          </div>

          <label className="block border border-dashed border-slate-300 dark:border-slate-700 rounded p-5 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
            <FileUp className="w-5 h-5 mx-auto mb-1.5 text-[#087F73]" />
            <span className="font-medium text-[#142B38] dark:text-slate-100 block">
              {fileName || 'Sélectionner un fichier CSV de télémétrie ou d’événements'}
            </span>
            <span className="text-[11.5px] text-[#64748B] dark:text-slate-400">
              Traitement local uniquement — aucun envoi vers un serveur externe
            </span>
            <input type="file" accept=".csv,text/csv" onChange={handleFile} className="sr-only" />
          </label>

          {validation && (
            <div
              className={`p-3 rounded border text-[12px] space-y-1.5 ${
                validation.ok
                  ? 'border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
                  : 'border-red-200 bg-red-50/70 dark:bg-red-950/30 dark:border-red-900 text-red-900 dark:text-red-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold">
                {validation.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16865C]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#DC2626]" />
                )}
                <span>
                  {validation.ok
                    ? `Validation réussie : ${validation.rowCount} lignes conformes`
                    : 'Erreurs de validation détectées'}
                </span>
              </div>
              {validation.errors.map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
              {validation.warnings.map((w, idx) => (
                <div key={idx} className="text-[#D97706]">
                  {w}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(false)}
            className="h-8 px-3 rounded border border-[#E2E8F0] dark:border-slate-700 text-[12.5px] font-medium text-[#142B38] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!validation?.ok}
            onClick={handleConfirmImport}
            className="h-8 px-3.5 rounded bg-[#087F73] hover:bg-[#06695f] text-white text-[12.5px] font-medium disabled:opacity-40"
          >
            Activer la relecture enregistrée
          </button>
        </div>
      </div>
    </div>
  );
};
