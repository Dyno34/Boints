import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Wrench } from 'lucide-react';
import { getCarById } from '../data/carsCatalog';
import {
  OIL_CHANGE_CR,
  PART_CATEGORIES,
  RIGIDITY_REFRESH_CR,
  TUNING_PARTS,
  TYRE_SERVICE_CR,
} from '../data/parts';
import { Dictionary } from '../i18n/dictionary';
import { computeEffectiveStats, computeStatDeltas } from '../logic/tuning';
import { CareerState, Language, PartCategory, TuningPart } from '../logic/types';

interface TuningModalProps {
  t: Dictionary;
  language: Language;
  career: CareerState;
  onInstallPart: (part: TuningPart) => void;
  onPerformMaintenance: (kind: 'oil' | 'tyres' | 'rigidity') => void;
  onClose: () => void;
}

/**
 * Officina GT Auto & Tuning:
 * mostra telemetria e usura dell'auto attiva, manutenzione rapida a 1 click
 * e anteprima live dei delta (CV, kg, PP, grip) quando si passa sopra un componente.
 */
export function TuningModal({
  t,
  language,
  career,
  onInstallPart,
  onPerformMaintenance,
  onClose,
}: TuningModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | PartCategory>('all');
  // ID del pezzo attualmente evidenziato (hover/focus) per mostrare i delta in anteprima
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);

  const activeCar = career.garage.find((c) => c.instanceId === career.activeCarInstanceId);
  const carSpec = activeCar ? getCarById(activeCar.carId) : undefined;

  // Statistiche effettive correnti dell'auto attiva
  const currentStats = useMemo(() => {
    if (!activeCar || !carSpec) return null;
    return computeEffectiveStats(carSpec, activeCar);
  }, [activeCar, carSpec]);

  // Pezzo selezionato per l'anteprima e calcolo delle statistiche risultanti
  const previewPart = useMemo(
    () => (hoveredPartId ? TUNING_PARTS.find((p) => p.id === hoveredPartId) : undefined),
    [hoveredPartId],
  );

  const previewStats = useMemo(() => {
    if (!activeCar || !carSpec || !previewPart) return null;
    return computeEffectiveStats(carSpec, activeCar, previewPart);
  }, [activeCar, carSpec, previewPart]);

  // Differenze numeriche rispetto allo stato attuale (positive o negative)
  const deltas = useMemo(() => {
    if (!currentStats || !previewStats) return null;
    return computeStatDeltas(currentStats, previewStats);
  }, [currentStats, previewStats]);

  // Filtra il catalogo componenti per la categoria scelta
  const visibleParts = useMemo(
    () =>
      selectedCategory === 'all'
        ? TUNING_PARTS
        : TUNING_PARTS.filter((p) => p.category === selectedCategory),
    [selectedCategory],
  );

  // Renderizza la freccetta delta colorata; per peso e tempo cambiata, un calo è positivo (invertGood = true)
  const renderDelta = (val: number, invertGood = false, suffix = '') => {
    if (!val) return null;
    const isGood = invertGood ? val < 0 : val > 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 ml-1 text-xs font-mono-num font-bold ${
          isGood ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
        }`}
      >
        {val > 0 ? <ArrowUp className="w-3 h-3" aria-hidden="true" /> : <ArrowDown className="w-3 h-3" aria-hidden="true" />}
        {val > 0 ? `+${val}${suffix}` : `${val}${suffix}`}
      </span>
    );
  };

  return (
    <section
      className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
      aria-labelledby="tuning-page-title"
    >
      {/* Intestazione a tutta schermata */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.backToMap}</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <Wrench className="w-4.5 h-4.5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <h1 id="tuning-page-title" className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {t.gtAutoWorkshop}
              </h1>
            </div>
          </div>
        </div>
      </div>

      {!activeCar || !carSpec || !currentStats ? (
        <div className="flex-1 flex items-center justify-center p-8 text-center text-sm text-slate-600 dark:text-slate-300">
          {t.selectCarFirst}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-4 space-y-4">
            {/* Telemetria compatta del veicolo attivo e pulsanti di manutenzione rapida */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {carSpec.brand} {carSpec.model}
                </h2>
                <div className="font-mono-num text-sm font-bold text-slate-900 dark:text-amber-400">
                  {t.statPp}: {currentStats.pp}
                  {deltas && renderDelta(deltas.pp)}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-xs font-mono-num bg-slate-50 dark:bg-slate-950/60 rounded-lg p-2.5 border border-slate-200/70 dark:border-slate-800">
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.statPower}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{currentStats.powerHp} CV</span>
                  {deltas && renderDelta(deltas.powerHp)}
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.statWeight}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{currentStats.weightKg} kg</span>
                  {deltas && renderDelta(deltas.weightKg, true)}
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.statTopSpeed}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{currentStats.topSpeedKmh} km/h</span>
                  {deltas && renderDelta(deltas.topSpeedKmh)}
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.statShiftTime}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{currentStats.shiftTimeMs} ms</span>
                  {deltas && renderDelta(deltas.shiftTimeMs, true)}
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.statGripTarmac}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{currentStats.gripTarmac}</span>
                  {deltas && renderDelta(deltas.gripTarmac)}
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">{t.statGripDirt}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{currentStats.gripDirt}</span>
                  {deltas && renderDelta(deltas.gripDirt)}
                </div>
              </div>

              {activeCar.wear.oilHealth < 40 && (
                <p className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
                  {t.oilDirtyWarning}
                </p>
              )}

              {/* Pulsanti diretti per cambio olio, gomme e ripristino telaio */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
                  {t.maintenanceTab}:
                </span>
                <button
                  type="button"
                  disabled={activeCar.wear.oilHealth >= 100 || career.credits < OIL_CHANGE_CR}
                  onClick={() => onPerformMaintenance('oil')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-500 border border-transparent disabled:border-slate-200 dark:disabled:border-slate-700 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {t.oilChange} ({activeCar.wear.oilHealth}%) · {OIL_CHANGE_CR} {t.creditsLabel}
                </button>
                <button
                  type="button"
                  disabled={activeCar.wear.tyreHealth >= 100 || career.credits < TYRE_SERVICE_CR}
                  onClick={() => onPerformMaintenance('tyres')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-500 border border-transparent disabled:border-slate-200 dark:disabled:border-slate-700 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {t.tyreService} ({activeCar.wear.tyreHealth}%) · {TYRE_SERVICE_CR} {t.creditsLabel}
                </button>
                <button
                  type="button"
                  disabled={activeCar.wear.rigidityHealth >= 100 || career.credits < RIGIDITY_REFRESH_CR}
                  onClick={() => onPerformMaintenance('rigidity')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-500 border border-transparent disabled:border-slate-200 dark:disabled:border-slate-700 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {t.rigidityRefresh} ({activeCar.wear.rigidityHealth}%) · {RIGIDITY_REFRESH_CR.toLocaleString()} {t.creditsLabel}
                </button>
              </div>
            </div>

            {/* Barra filtri per categoria di ricambio */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setHoveredPartId(null);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'border-slate-900 dark:border-amber-400 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {t.allCategories}
              </button>
              {PART_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setHoveredPartId(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? 'border-slate-900 dark:border-amber-400 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {language === 'it' ? cat.labelIt : cat.labelEn}
                </button>
              ))}
            </div>

            {/* Elenco verticale dei componenti acquistabili con stato già installato / disponibile */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
              {visibleParts.map((part) => {
                const isInstalled = activeCar.installedPartIds.includes(part.id);
                const canAfford = career.credits >= part.priceCr;
                const catMeta = PART_CATEGORIES.find((c) => c.id === part.category);

                return (
                  <div
                    key={part.id}
                    onMouseEnter={() => setHoveredPartId(part.id)}
                    onMouseLeave={() => setHoveredPartId(null)}
                    onFocus={() => setHoveredPartId(part.id)}
                    className={`px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
                      isInstalled
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/25'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                          {language === 'it' ? part.nameIt : part.nameEn}
                        </h3>
                        {catMeta && (
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            · {language === 'it' ? catMeta.labelIt : catMeta.labelEn}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {language === 'it' ? part.descIt : part.descEn}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-mono-num text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-400 whitespace-nowrap">
                        {part.priceCr.toLocaleString()} {t.creditsLabel}
                      </span>
                      <button
                        type="button"
                        disabled={isInstalled || !canAfford}
                        onClick={() => onInstallPart(part)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          isInstalled
                            ? 'bg-emerald-700 text-white cursor-default'
                            : canAfford
                            ? 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isInstalled
                          ? t.installedLabel
                          : canAfford
                          ? t.installPart
                          : t.insufficientCredits}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

