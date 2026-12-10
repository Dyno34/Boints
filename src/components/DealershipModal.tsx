import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, KeyRound, ShoppingBag, Sparkles } from 'lucide-react';
import { getCarById, getCarCatalog, loadExtendedCarDescription } from '../data/carsCatalog';
import { getCountryName, getDealershipCountries } from '../data/countries';
import { Dictionary } from '../i18n/dictionary';
import { isInviteActive } from '../logic/market';
import { computePP } from '../logic/tuning';
import { CareerState, CarSpec, CountryCode, Language, UsedListing } from '../logic/types';
import { CountryFlagBadge } from './MapIcons';

interface DealershipModalProps {
  mode: 'used' | 'country';
  country?: CountryCode;
  t: Dictionary;
  language: Language;
  career: CareerState;
  unlockAllInvites?: boolean;
  onSelectDestination?: (next: { kind: 'used' } | { kind: 'country'; country: CountryCode }) => void;
  onBuyUsedCar: (listing: UsedListing) => void;
  onBuyNewCar: (carId: string) => void;
  onClose: () => void;
}

type SelectedDetail =
  | { kind: 'used'; listingId: string }
  | { kind: 'country'; carId: string }
  | null;

/**
 * Vista condivisa tra Mercato Usato (annunci a rotazione) e Concessionari Nazionali
 * a 2 pagine come il Garage:
 * 1) Elenco tabellare schematico con acquisto rapido
 * 2) Scheda singola della vettura con descrizione completa, specifiche tecniche e condizioni.
 */
export function DealershipModal({
  mode,
  country = 'JP',
  t,
  language,
  career,
  unlockAllInvites = false,
  onSelectDestination,
  onBuyUsedCar,
  onBuyNewCar,
  onClose,
}: DealershipModalProps) {
  const [selectedDetail, setSelectedDetail] = useState<SelectedDetail>(null);
  const [extendedDesc, setExtendedDesc] = useState<Record<string, string>>({});

  const catalog = getCarCatalog();
  const countries = getDealershipCountries(catalog);
  const countryCars = catalog.filter(
    (c) => c.country.toUpperCase() === country.toUpperCase(),
  );

  // Chiude l'eventuale scheda singola quando si cambia scheda o Paese
  useEffect(() => {
    setSelectedDetail(null);
  }, [mode, country]);

  const activeListing =
    selectedDetail?.kind === 'used'
      ? career.usedListings.find((l) => l.listingId === selectedDetail.listingId) ?? null
      : null;

  const activeCountryCar =
    selectedDetail?.kind === 'country'
      ? countryCars.find((c) => c.id === selectedDetail.carId) ?? null
      : null;

  const detailCar: CarSpec | undefined = activeListing
    ? getCarById(activeListing.carId)
    : activeCountryCar ?? undefined;

  const isDetailOpen = Boolean(detailCar && (activeListing || activeCountryCar));

  // Carica la descrizione storica estesa dal CSV solo quando viene aperta la scheda singola
  useEffect(() => {
    if (!detailCar) return;
    let active = true;
    const cacheKey = `${detailCar.id}:${language}`;
    if (extendedDesc[cacheKey]) return;
    loadExtendedCarDescription(detailCar.id, language).then((desc) => {
      if (!active) return;
      setExtendedDesc((prev) => ({ ...prev, [cacheKey]: desc }));
    });
    return () => {
      active = false;
    };
  }, [detailCar, extendedDesc, language]);

  const renderConditionBar = (value: number, warnThreshold: number) => {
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
      aria-labelledby="dealership-page-title"
    >
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (isDetailOpen) {
                  setSelectedDetail(null);
                } else {
                  onClose();
                }
              }}
              data-testid={isDetailOpen ? 'dealership-back-to-list' : 'dealership-back-to-map'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isDetailOpen ? t.backToListLabel : t.backToMap}</span>
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              {mode === 'country' ? (
                <CountryFlagBadge country={country} className="w-7 h-4.5 shrink-0" />
              ) : (
                <ShoppingBag className="w-4.5 h-4.5 text-slate-800 dark:text-amber-400 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <h1
                  id="dealership-page-title"
                  className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate"
                >
                  {isDetailOpen && detailCar
                    ? `${detailCar.brand} ${detailCar.model}`
                    : mode === 'used'
                    ? t.usedMarket
                    : `${t.countryDealershipsTitle} · ${getCountryName(country, language)}`}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {mode === 'used' ? t.usedRotationNotice : t.inviteRequired}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Selettore rapido a 1 click tra Mercato Usato e i Concessionari per nazione */}
        {onSelectDestination && (
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedDetail(null);
                onSelectDestination({ kind: 'used' });
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                mode === 'used'
                  ? 'border-slate-900 dark:border-amber-400 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {t.usedMarket}
            </button>
            {countries.map((c) => {
              const active = mode === 'country' && country.toUpperCase() === c.code.toUpperCase();
              const hasCountryInvite =
                unlockAllInvites ||
                career.invites.some(
                  (inv) =>
                    inv.country.toUpperCase() === c.code.toUpperCase() &&
                    inv.expiresDay >= career.day,
                );
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setSelectedDetail(null);
                    onSelectDestination({ kind: 'country', country: c.code });
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    active
                      ? 'border-slate-900 dark:border-amber-400 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{language === 'it' ? c.nameIt : c.nameEn}</span>
                  {hasCountryInvite && (
                    <KeyRound className="w-3 h-3 text-amber-500 dark:text-amber-300" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {isDetailOpen && detailCar ? (
          /* PAGINA 2: Scheda Singola della Vettura (con descrizione completa e dati tecnici) */
          <div
            data-testid="dealership-car-detail"
            className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-5 space-y-5"
          >
            {(() => {
              const stockPp = computePP(detailCar);
              const snowBase = Math.max(30, detailCar.gripDirt - 12);
              const descText =
                extendedDesc[`${detailCar.id}:${language}`] ??
                (language === 'it' ? detailCar.descIt : detailCar.descEn);

              const inviteMatch =
                mode === 'country'
                  ? career.invites.find(
                      (inv) =>
                        inv.brand.toLowerCase() === detailCar.brand.toLowerCase() &&
                        inv.expiresDay >= career.day,
                    )
                  : undefined;
              const hasInvite =
                mode === 'country' &&
                (unlockAllInvites || isInviteActive(career.invites, detailCar.brand, career.day));

              const priceCr = activeListing ? activeListing.priceCr : detailCar.priceCr;
              const canAfford = career.credits >= priceCr;
              const canBuyNew = !detailCar.isUsedOnly && hasInvite && canAfford;

              return (
                <>
                  {/* Intestazione Scheda Singola + Descrizione */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{detailCar.year}</span>
                          <span aria-hidden="true">·</span>
                          <span>{detailCar.country}</span>
                          <span aria-hidden="true">·</span>
                          <span>{detailCar.drivetrain}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {detailCar.category === 'race' ? t.carCategoryRace : t.carCategoryRoad}
                          </span>
                          {activeListing?.isRareGem && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                                <Sparkles className="w-3 h-3" aria-hidden="true" />
                                {t.rareGemLabel}
                              </span>
                            </>
                          )}
                          {inviteMatch && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 dark:text-amber-400 font-semibold inline-flex items-center gap-1">
                                <KeyRound className="w-3 h-3" aria-hidden="true" />
                                {t.inviteActiveUntil} {inviteMatch.expiresDay}
                              </span>
                            </>
                          )}
                        </div>

                        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                          {detailCar.brand} {detailCar.model}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-num">
                          <span className="font-bold text-slate-900 dark:text-amber-400">
                            {stockPp} PP
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {priceCr.toLocaleString()} {t.creditsLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {activeListing ? (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              onBuyUsedCar(activeListing);
                              setSelectedDetail(null);
                            }}
                            data-testid="detail-buy-used-btn"
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? t.buyCar : t.insufficientCredits}
                          </button>
                        ) : detailCar.isUsedOnly ? (
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {t.usedOnlyLabel}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuyNew}
                            onClick={() => onBuyNewCar(detailCar.id)}
                            data-testid="detail-buy-new-btn"
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                              canBuyNew
                                ? 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {!hasInvite
                              ? t.inviteRequired
                              : !canAfford
                              ? t.insufficientCredits
                              : t.buyNewWithInvite}
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                      {descText}
                    </p>
                  </div>

                  {/* Specifiche Tecniche + Eventuale Condizione Esemplare Usato */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <div
                      className={`${
                        activeListing ? 'lg:col-span-7' : 'lg:col-span-12'
                      } rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3`}
                    >
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.carSpecsTitle}
                      </h3>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statPp}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-amber-400">
                            {stockPp} PP
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statPower}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {detailCar.powerHp} CV
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statWeight}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {detailCar.weightKg} kg
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statTopSpeed}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {detailCar.topSpeedKmh} km/h
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statShiftTime}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {detailCar.shiftTimeMs} ms
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statGripTarmac}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {detailCar.gripTarmac}
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statGripDirt}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {detailCar.gripDirt}
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.statGripSnow}</div>
                          <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                            {snowBase}
                          </div>
                        </div>
                      </div>
                    </div>

                    {activeListing && (
                      <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {t.initialConditionTitle}
                        </h3>

                        <div className="space-y-3 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {t.oilHealth}
                              </span>
                              <span
                                className={`font-mono-num font-bold ${
                                  activeListing.initialOilHealth < 40
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                {activeListing.initialOilHealth}%
                              </span>
                            </div>
                            {renderConditionBar(activeListing.initialOilHealth, 40)}
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {t.rigidityHealth}
                              </span>
                              <span
                                className={`font-mono-num font-bold ${
                                  activeListing.initialRigidityHealth < 45
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                {activeListing.initialRigidityHealth}%
                              </span>
                            </div>
                            {renderConditionBar(activeListing.initialRigidityHealth, 45)}
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <span className="text-slate-500 dark:text-slate-400">
                              {t.mileageLabel}
                            </span>
                            <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                              {activeListing.mileageKm.toLocaleString()} km
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          /* PAGINA 1: Elenco Tabellare delle Vetture (senza descrizioni, come il Garage) */
          <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-4 space-y-2.5">
            {((mode === 'used' && career.usedListings.length > 0) ||
              (mode === 'country' && countryCars.length > 0)) && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1">
                {t.dealershipRowHint}
              </p>
            )}

            {mode === 'used' ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table
                    data-testid="dealership-cars-table"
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
                        <th className="py-2.5 px-3 text-right whitespace-nowrap hidden md:table-cell">
                          {t.mileageLabel}
                        </th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.priceCol}</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">
                          {t.garageActionsCol}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {career.usedListings.map((listing) => {
                        const car = getCarById(listing.carId);
                        if (!car) return null;
                        const stockPp = computePP(car);
                        const canAfford = career.credits >= listing.priceCr;

                        return (
                          <tr
                            key={listing.listingId}
                            data-testid={`used-row-${listing.listingId}`}
                            onClick={() =>
                              setSelectedDetail({ kind: 'used', listingId: listing.listingId })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedDetail({ kind: 'used', listingId: listing.listingId });
                              }
                            }}
                            tabIndex={0}
                            role="button"
                            aria-label={`${car.brand} ${car.model}`}
                            className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 dark:focus-visible:ring-amber-400 ${
                              listing.isRareGem
                                ? 'bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50/75 dark:hover:bg-amber-950/35'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <td className="py-3 px-4 min-w-[180px]">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                                  {car.brand} {car.model}
                                </span>
                                {listing.isRareGem && (
                                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 inline-flex items-center gap-0.5">
                                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                                    {t.rareGemLabel}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {car.year} · {car.country} · {car.drivetrain} ·{' '}
                                <span
                                  className={
                                    car.category === 'race'
                                      ? 'font-semibold text-red-700 dark:text-red-400'
                                      : ''
                                  }
                                >
                                  {car.category === 'race' ? t.carCategoryRace : t.carCategoryRoad}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 dark:text-amber-400 whitespace-nowrap">
                              {stockPp} PP
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {car.powerHp} CV
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300 whitespace-nowrap hidden sm:table-cell">
                              {car.weightKg} kg
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300 whitespace-nowrap hidden md:table-cell">
                              {listing.mileageKm.toLocaleString()} km
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              {listing.priceCr.toLocaleString()} {t.creditsLabel}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={!canAfford}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onBuyUsedCar(listing);
                                  }}
                                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                    canAfford
                                      ? 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500 cursor-not-allowed'
                                  }`}
                                >
                                  {canAfford ? t.buyCar : t.insufficientCredits}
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
            ) : countryCars.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-slate-400 py-8 text-center">
                {t.noNewCarsCountry}
              </p>
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table
                    data-testid="dealership-cars-table"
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
                        <th className="py-2.5 px-3 text-right whitespace-nowrap hidden md:table-cell">
                          {t.statTopSpeed}
                        </th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">{t.priceCol}</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">
                          {t.garageActionsCol}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {countryCars.map((car) => {
                        const stockPp = computePP(car);
                        const inviteMatch = career.invites.find(
                          (inv) =>
                            inv.brand.toLowerCase() === car.brand.toLowerCase() &&
                            inv.expiresDay >= career.day,
                        );
                        const hasInvite =
                          unlockAllInvites ||
                          isInviteActive(career.invites, car.brand, career.day);
                        const canBuyNew =
                          !car.isUsedOnly && hasInvite && career.credits >= car.priceCr;

                        return (
                          <tr
                            key={car.id}
                            data-testid={`country-row-${car.id}`}
                            onClick={() =>
                              setSelectedDetail({ kind: 'country', carId: car.id })
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedDetail({ kind: 'country', carId: car.id });
                              }
                            }}
                            tabIndex={0}
                            role="button"
                            aria-label={`${car.brand} ${car.model}`}
                            className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 dark:focus-visible:ring-amber-400"
                          >
                            <td className="py-3 px-4 min-w-[180px]">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                                  {car.brand} {car.model}
                                </span>
                                {inviteMatch && (
                                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium inline-flex items-center gap-1">
                                    <KeyRound className="w-3 h-3" aria-hidden="true" />
                                    {t.inviteActiveUntil} {inviteMatch.expiresDay}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {car.year} · {car.drivetrain} ·{' '}
                                <span
                                  className={
                                    car.category === 'race'
                                      ? 'font-semibold text-red-700 dark:text-red-400'
                                      : ''
                                  }
                                >
                                  {car.category === 'race' ? t.carCategoryRace : t.carCategoryRoad}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 dark:text-amber-400 whitespace-nowrap">
                              {stockPp} PP
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {car.powerHp} CV
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300 whitespace-nowrap hidden sm:table-cell">
                              {car.weightKg} kg
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num text-slate-600 dark:text-slate-300 whitespace-nowrap hidden md:table-cell">
                              {car.topSpeedKmh} km/h
                            </td>
                            <td className="py-3 px-3 text-right font-mono-num font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              {car.priceCr.toLocaleString()} {t.creditsLabel}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                {car.isUsedOnly ? (
                                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                    {t.usedOnlyLabel}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!canBuyNew}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onBuyNewCar(car.id);
                                    }}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                      canBuyNew
                                        ? 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                                    }`}
                                  >
                                    {!hasInvite
                                      ? t.inviteRequired
                                      : career.credits < car.priceCr
                                      ? t.insufficientCredits
                                      : t.buyNewWithInvite}
                                  </button>
                                )}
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
        )}
      </div>
    </section>
  );
}
