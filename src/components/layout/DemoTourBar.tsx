import React from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useTransit } from '../../context/TransitContext';
import { DEMO_TOUR_STEPS } from '../../data/pilotFacts';

export const DemoTourBar: React.FC = () => {
  const { tourStep, setTourStep, applyTourStep } = useTransit();
  if (tourStep === null) return null;

  const current = DEMO_TOUR_STEPS[tourStep] ?? DEMO_TOUR_STEPS[0];

  return (
    <div
      role="region"
      aria-label="Parcours de démonstration"
      className="bg-[#142B38] text-white border-b border-slate-700 px-4 py-2 flex items-center justify-between gap-4 shrink-0"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#087F73] text-white whitespace-nowrap">
          Étape {tourStep + 1} / {DEMO_TOUR_STEPS.length}
        </span>
        <div className="min-w-0">
          <span className="font-semibold text-[12.5px] mr-2">{current.title}</span>
          <span className="text-[12px] text-slate-300">{current.description}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={tourStep === 0}
          onClick={() => applyTourStep(tourStep - 1)}
          className="h-7 px-2.5 rounded border border-slate-600 text-[12px] flex items-center gap-1 hover:bg-white/10 disabled:opacity-40 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Précédent
        </button>
        {tourStep < DEMO_TOUR_STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => applyTourStep(tourStep + 1)}
            className="h-7 px-2.5 rounded bg-[#087F73] hover:bg-[#06695f] text-[12px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            Suivant
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setTourStep(null)}
            className="h-7 px-2.5 rounded bg-[#087F73] hover:bg-[#06695f] text-[12px] font-medium whitespace-nowrap"
          >
            Terminer
          </button>
        )}
        <button
          type="button"
          onClick={() => setTourStep(null)}
          aria-label="Fermer le parcours de démonstration"
          className="h-7 w-7 rounded flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
