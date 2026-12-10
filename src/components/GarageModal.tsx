import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Car,
  ChevronRight,
  History,
  ShoppingBag,
  User,
  Wrench,
} from 'lucide-react';
import { getCarById, loadExtendedCarDescription } from '../data/carsCatalog';
import { getPartById, PART_CATEGORIES } from '../data/parts';
import { Dictionary } from '../i18n/dictionary';
import { calculateCarResaleValue, computeEffectiveStats } from '../logic/tuning';
import { CareerState, Language, MetaProgression, TuningPart } from '../logic/types';

interface GarageModalProps {
  t: Dictionary;
  language: Language;
  career: CareerState;
  meta: MetaProgression;
  onSelectActiveCar: (instanceId: string) => void;
  onSellCar: (instanceId: string) => void;
  onGoToUsedMarket: () => void;
  onGoToTuning?: () => void;
  onClose: () => void;
}

/**
 * Schermata Home / Garage a 2 pagine:
 * 1) Elenco tabellare delle vetture con dati schematici e selezione rapida "Metti in uso"
 * 2) Scheda singola della vettura selezionata con tutti i dati tecnici, usura, pezzi montati e link diretto al Tuning.
 */
export function GarageModal({
  t,
  language,
  career,
  meta,
  onSelectActiveCar,
  onSellCar,
  onGoToUsedMarket,
  onGoToTuning,
  onClose,
}: GarageModalProps) {
  const [descriptions, setDescriptions] = useState<Record<string, string>>({});
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);

  // Carica in modo asincrono le schede storiche estese dal CSV per le sole auto possedute
  useEffect(() => {
    let active = true;
    career.garage.forEach((owned) => {
      loadExtendedCarDescription(owned.carId, language).then((desc) => {
        if (!active) return;
        setDescriptions((prev) => ({ ...prev, [owned.carId]: desc }));
      });
    });
    return () => {
      active = false;
    };
  }, [career.garage, language]);

  const selectedOwned = selectedInstanceId
    ? career.garage.find((c) => c.instanceId === selectedInstanceId) ?? null
    : null;
  const selectedSpec = selectedOwned ? getCarById(selectedOwned.carId) : undefined;
  const selectedStats =
    selectedOwned && selectedSpec ? computeEffectiveStats(selectedSpec, selectedOwned) : null;

  const handleOpenTuningForCar = (instanceId: string) => {
    if (career.activeCarInstanceId !== instanceId) {
      onSelectActiveCar(instanceId);
    }
    onGoToTuning?.();
  };

  const getCategoryLabel = (part: TuningPart) => {
    const cat = PART_CATEGORIES.find((c) => c.id === part.category);
    if (!cat) return part.category;
    return language === 'it' ? cat.labelIt : cat.labelEn;
  };

  const renderWearBar = (value: number, warnThreshold: number) => {
    const isWarn = value < warnThreshold;
    return (
      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${
            isWarn ? 'bg-red-600 dark:bg-red-500' : 'bg-emerald-600 dark:bg-emerald-500'
          }`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    );
  };

  return (
    <section
      className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
      aria-labelledby="garage-page-title"
    >
      {/* Intestazione adattiva: Pagina 1 (Elenco) vs Pagina 2 (Scheda singola) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (selectedOwned) {
                  setSelectedInstanceId(null);
                } else {
                  onClose();
                }
              }}
              data-testid={selectedOwned ? 'garage-back-to-list' : 'garage-back-to-map'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{selectedOwned ? t.backToGarageList : t.backToMap}</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <Car className="w-4.5 h-4.5 text-slate-800 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <h1
                id="garage-page-title"
                className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                {selectedOwned && selectedSpec
                  ? `${selectedSpec.brand} ${selectedSpec.model}`
                  : t.homeGarage}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToUsedMarket}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.usedMarket}</span>
            </button>
            {onGoToTuning && (selectedOwned || career.activeCarInstanceId) && (
              <button
                type="button"
                onClick={() => {
                  if (selectedOwned) {
                    handleOpenTuningForCar(selectedOwned.instanceId);
                  } else {
                    onGoToTuning();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{selectedOwned ? t.tuneThisCarBtn : t.gtAutoWorkshop}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Corpo principale scorrevole */}
      <div className="flex-1 overflow-y-auto">
        {selectedOwned && selectedSpec && selectedStats ? (
          /* PAGINA 2: Scheda Singola Dettagliata della Vettura */
          <div
            data-testid="garage-car-detail"
            className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-5 space-y-5"
          >
            {(() => {
              const isActive = career.activeCarInstanceId === selectedOwned.instanceId;
              const resale = calculateCarResaleValue(selectedSpec, selectedOwned);
              const installedParts = selectedOwned.installedPartIds
                .map((id) => getPartById(id))
                .filter((p): p is TuningPart => Boolean(p));

              return (
                <>
                  {/* Intestazione Scheda Singola & Azioni */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{selectedSpec.year}</span>
                          <span aria-hidden="true">·</span>
                          <span>{selectedSpec.country}</span>
                          <span aria-hidden="true">·</span>
                          <span>{selectedSpec.drivetrain}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {selectedSpec.category === 'race' ? t.carCategoryRace : t.carCategoryRoad}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {selectedOwned.isUsedPurchase
                              ? t.purchaseOriginUsed
                              : t.purchaseOriginNew}{' '}
                            ({t.acquiredDayLabel} {selectedOwned.acquiredDay})
                          </span>
                        </div>

                        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                          {selectedSpec.brand} {selectedSpec.model}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num">
                          <span className="font-bold text-slate-900 dark:text-amber-400">
                            {selectedStats.pp} PP
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {t.resaleValue}:{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {resale.toLocaleString()} {t.creditsLabel}
                            </strong>
                          </span>
                          {isActive && (
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              · {t.activeLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {onGoToTuning && (
                          <button
                            type="button"
                            onClick={() => handleOpenTuningForCar(selectedOwned.instanceId)}
                            data-testid="detail-go-to-tuning-btn"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
                          >
                            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.tuneThisCarBtn}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isActive}
                          onClick={() => onSelectActiveCar(selectedOwned.instanceId)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-emerald-700 text-white cursor-default'
                              : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {isActive ? t.activeLabel : t.selectCar}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSellCar(selectedOwned.instanceId);
                            setSelectedInstanceId(null);
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-700 dark:hover:text-red-300 hover:border-red-200 dark:hover:border-red-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
                        >
                          {t.sellCar}
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                      {descriptions[selectedOwned.carId] ??
                        (language === 'it' ? selectedSpec.descIt : selectedSpec.descEn)}
                    </p>
                  </div>

                  {/* Griglia 2 Colonne: Dati Tecnici Effettivi & Stato Usura */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    {/* Dati Tecnici Effettivi */}
                    <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.carSpecsTitle}
                      </h3>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statPp}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-amber-400">
                            {selectedStats.pp} PP
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statPower}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.powerHp} CV
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statWeight}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.weightKg} kg
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statTopSpeed}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.topSpeedKmh} km/h
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statShiftTime}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.shiftTimeMs} ms
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statGripTarmac}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.gripTarmac}
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statGripDirt}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.gripDirt}
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statGripSnow}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {selectedStats.gripSnow}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span>
                          {t.dirtTyresLabel}:{' '}
                          <strong
                            className={
                              selectedStats.hasDirtTyres
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {selectedStats.hasDirtTyres ? t.fittedLabel : t.notFittedLabel}
                          </strong>
                        </span>
                        <span>
                          {t.snowTyresLabel}:{' '}
                          <strong
                            className={
                              selectedStats.hasSnowTyres
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {selectedStats.hasSnowTyres ? t.fittedLabel : t.notFittedLabel}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* Stato Meccanico & Usura */}
                    <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.carConditionTitle}
                      </h3>

                      <div className="space-y-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {t.oilHealth}
                            </span>
                            <span
                              className={`font-mono-num font-bold ${
                                selectedOwned.wear.oilHealth < 40
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {selectedOwned.wear.oilHealth}%
                            </span>
                          </div>
                          {renderWearBar(selectedOwned.wear.oilHealth, 40)}
                          {selectedOwned.wear.oilHealth < 40 && (
                            <p className="text-[11px] text-red-700 dark:text-red-400">
                              {t.oilDirtyWarning}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {t.tyreHealth}
                            </span>
                            <span
                              className={`font-mono-num font-bold ${
                                selectedOwned.wear.tyreHealth < 45
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {selectedOwned.wear.tyreHealth}%
                            </span>
                          </div>
                          {renderWearBar(selectedOwned.wear.tyreHealth, 45)}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {t.rigidityHealth}
                            </span>
                            <span
                              className={`font-mono-num font-bold ${
                                selectedOwned.wear.rigidityHealth < 45
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {selectedOwned.wear.rigidityHealth}%
                            </span>
                          </div>
                          {renderWearBar(selectedOwned.wear.rigidityHealth, 45)}
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400">{t.mileageLabel}</span>
                          <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                            {selectedOwned.wear.mileageKm.toLocaleString()} km
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Elenco Componenti Installati */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.installedPartsTitle} ({installedParts.length})
                      </h3>
                      {onGoToTuning && (
                        <button
                          type="button"
                          onClick={() => handleOpenTuningForCar(selectedOwned.instanceId)}
                          className="text-xs font-semibold text-slate-800 dark:text-amber-400 hover:underline"
                        >
                          {t.tuneThisCarBtn} →
                        </button>
                      )}
                    </div>

                    {installedParts.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t.stockSetupLabel}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {installedParts.map((part) => (
                          <div
                            key={part.id}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 space-y-0.5"
                          >
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {getCategoryLabel(part)}
                            </div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {language === 'it' ? part.nameIt : part.nameEn}
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                              {language === 'it' ? part.descIt : part.descEn}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          /* PAGINA 1: Panoramica Pilota + Elenco Tabellare Vetture + Storico Run */
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-4 space-y-5">
            {/* Scheda riassuntiva pilota B-Spec: livello, barra XP, patenti e statistiche */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-700 dark:text-amber-400" aria-hidden="true" />
                  <span className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {career.driver.name}
                  </span>
                  <span className="text-xs font-mono-num font-bold text-slate-700 dark:text-amber-400">
                    · {t.pilotLevel} {career.driver.level}
                  </span>
                </div>
                <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                  {t.xpLabel}: {career.driver.xp} / {career.driver.xpToNext} · {t.licencesHeld}:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {career.licences.length > 0 ? career.licences.join(' · ') : t.noneLabel}
                  </strong>
                </span>
              </div>

              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-slate-900 dark:bg-amber-400 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((career.driver.xp / career.driver.xpToNext) * 100))}%`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num text-slate-600 dark:text-slate-300">
                <span>
                  {t.skillStat}: <strong className="text-slate-900 dark:text-white">{career.driver.skill}</strong>
                </span>
                <span>
                  {t.consistencyStat}: <strong className="text-slate-900 dark:text-white">{career.driver.consistency}</strong>
                </span>
                <span>
                  {t.overtakeStat}: <strong className="text-slate-900 dark:text-white">{career.driver.overtake}</strong>
                </span>
                <span>
                  {t.dirtSnowStat}: <strong className="text-slate-900 dark:text-white">{career.driver.dirtSnowMastery}</strong>
                </span>
                <span>
                  {t.racesWonStat}:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {career.driver.racesWon}/{career.driver.racesEntered}
                  </strong>
                </span>
              </div>
            </div>

            {/* Elenco Tabellare delle Vetture */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.garageTab} ({career.garage.length})
                </h2>
                {career.garage.length > 0 && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.garageRowHint}
                  </span>
                )}
              </div>

              {career.garage.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-8 px-4 text-center space-y-3">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {t.emptyGarageTitle}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                    {t.emptyGarageDesc}
                  </p>
                  <button
                    type="button"
                    onClick={onGoToUsedMarket}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors"
                  >
                    {t.goToUsedMarket}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table
                      data-testid="garage-cars-table"
                      className="w-full text-left border-collapse"
                    >
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <th className="py-2.5 px-4">{t.garageCarCol}</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap">PP</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.statPower}</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap hidden sm:table-cell">
                            {t.statWeight}
                          </th>
                          <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">
                            {t.garageWearCol}
                          </th>
                          <th className="py-2.5 px-4 text-right whitespace-nowrap">
                            {t.garageActionsCol}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                        {career.garage.map((owned) => {
                          const spec = getCarById(owned.carId);
                          if (!spec) return null;
                          const stats = computeEffectiveStats(spec, owned);
                          const isActive = career.activeCarInstanceId === owned.instanceId;
                          const oilLow = owned.wear.oilHealth < 40;
                          const tyreLow = owned.wear.tyreHealth < 45;

                          return (
                            <tr
                              key={owned.instanceId}
                              data-testid={`garage-row-${owned.instanceId}`}
                              onClick={() => setSelectedInstanceId(owned.instanceId)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedInstanceId(owned.instanceId);
                                }
                              }}
                              tabIndex={0}
                              role="button"
                              aria-label={`${spec.brand} ${spec.model}`}
                              className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 dark:focus-visible:ring-amber-400 ${
                                isActive
                                  ? 'bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-50/80 dark:hover:bg-amber-950/35'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <td className="py-3 px-4 min-w-[180px]">
                                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                                  {spec.brand} {spec.model}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {spec.year} · {spec.country} · {spec.drivetrain} ·{' '}
                                  <span
                                    className={
                                      spec.category === 'race'
                                        ? 'font-semibold text-red-700 dark:text-red-400'
                                        : ''
                                    }
                                  >
                                    {spec.category === 'race' ? t.carCategoryRace : t.carCategoryRoad}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 dark:text-amber-400 whitespace-nowrap">
                                {stats.pp} PP
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {stats.powerHp} CV
                              </td>
                              <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300 whitespace-nowrap hidden sm:table-cell">
                                {stats.weightKg} kg
                              </td>
                              <td className="py-3 px-3 font-mono-num whitespace-nowrap hidden md:table-cell">
                                <span
                                  className={
                                    oilLow
                                      ? 'text-red-700 dark:text-red-400 font-semibold'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }
                                >
                                  {language === 'it' ? 'Olio' : 'Oil'} {owned.wear.oilHealth}%
                                </span>
                                <span className="mx-1.5 text-slate-400" aria-hidden="true">
                                  ·
                                </span>
                                <span
                                  className={
                                    tyreLow
                                      ? 'text-red-700 dark:text-red-400 font-semibold'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }
                                >
                                  {language === 'it' ? 'Gomme' : 'Tyres'} {owned.wear.tyreHealth}%
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={isActive}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectActiveCar(owned.instanceId);
                                    }}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                      isActive
                                        ? 'bg-emerald-700 text-white cursor-default'
                                        : 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                                    }`}
                                  >
                                    {isActive ? t.activeLabel : t.selectCar}
                                  </button>
                                  <ChevronRight
                                    className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                                    aria-hidden="true"
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Sezione meta-progressione: storico delle run precedenti */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.metaTab}</span>
                </h2>
                <span className="text-xs font-mono-num text-slate-600 dark:text-slate-400">
                  {t.totalRuns}: <strong>{meta.totalRuns}</strong> · {t.bestPhase}:{' '}
                  <strong>
                    {t.phaseLabel} {meta.bestPhaseReached}
                  </strong>{' '}
                  · Milestones: <strong>{meta.unlockedMilestones.length}</strong>
                </span>
              </div>

              {meta.runHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 px-1 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.noRunsYet}</span>
                </p>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                  {meta.runHistory.map((run) => (
                    <div
                      key={run.runId}
                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {run.reason.toUpperCase()} · {t.dayLabel} {run.endedDay}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {t.phaseLabel} {run.phaseReached} · Lv.{run.driverLevel} · {run.racesWon}W ·{' '}
                        {run.finalCredits.toLocaleString()} {t.creditsLabel}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
