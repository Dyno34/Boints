import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flag,
  Medal,
  Play,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getCarById } from '../data/carsCatalog';
import { EVENT_HALLS, getEventById, getEventsByHall } from '../data/events';
import { getTrackById } from '../data/tracks';
import { Dictionary } from '../i18n/dictionary';
import {
  checkRegulations,
  getChampionshipStandings,
  RaceSimulationOutput,
} from '../logic/simulation';
import { computeEffectiveStats } from '../logic/tuning';
import {
  CareerState,
  EventPatternKind,
  HallId,
  Language,
  PaceRisk,
  RaceEvent,
  SurfaceType,
} from '../logic/types';
import { LiveRaceModal } from './LiveRaceModal';
import { TrackSvg } from './TrackSvg';

/**
 * Sfondo grafico personalizzato per ciascuna card evento:
 * supporta immagine dedicata (se impostata), sfumatura di fallback sul colore caratterizzante
 * e motivo vettoriale tematico (strisce, scacchi, griglia, topografia, rally o ghiaccio).
 */
function EventPatternBackdrop({
  kind = 'stripes',
  accentColor,
  secondaryColor,
  backdropImage,
}: {
  kind?: EventPatternKind;
  accentColor: string;
  secondaryColor: string;
  backdropImage?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Livello sfondo: foto/texture dedicata oppure gradiente bicolore caratterizzante */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: backdropImage
            ? `url(${backdropImage})`
            : `linear-gradient(125deg, ${accentColor}26 0%, ${secondaryColor}18 48%, transparent 100%)`,
          opacity: backdropImage ? 0.24 : 1,
        }}
      />

      {/* Grafica vettoriale decorativa ancorata sul lato destro della card evento */}
      <svg
        viewBox="0 0 600 220"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute right-0 top-0 h-full w-2/3 opacity-[0.13] dark:opacity-[0.18]"
      >
        {kind === 'stripes' && (
          <g fill={accentColor}>
            <polygon points="320,0 385,0 265,220 200,220" />
            <polygon points="415,0 455,0 335,220 295,220" fill={secondaryColor} />
            <polygon points="480,0 595,0 475,220 360,220" />
          </g>
        )}
        {kind === 'checkered' && (
          <g fill={accentColor}>
            {Array.from({ length: 8 }).map((_, col) =>
              Array.from({ length: 4 }).map((__, row) =>
                (col + row) % 2 === 0 ? (
                  <rect
                    key={`${col}-${row}`}
                    x={320 + col * 36}
                    y={row * 55}
                    width="36"
                    height="55"
                    fill={col % 3 === 0 ? secondaryColor : accentColor}
                  />
                ) : null,
              ),
            )}
          </g>
        )}
        {kind === 'grid' && (
          <g stroke={accentColor} strokeWidth="2" fill="none">
            {Array.from({ length: 10 }).map((_, i) => (
              <line key={`v-${i}`} x1={260 + i * 38} y1="0" x2={260 + i * 38} y2="220" />
            ))}
            {Array.from({ length: 6 }).map((_, j) => (
              <line key={`h-${j}`} x1="220" y1={j * 42} x2="600" y2={j * 42} stroke={secondaryColor} />
            ))}
          </g>
        )}
        {kind === 'topographic' && (
          <g stroke={accentColor} strokeWidth="3" fill="none">
            <ellipse cx="470" cy="110" rx="210" ry="95" />
            <ellipse cx="470" cy="110" rx="160" ry="70" stroke={secondaryColor} />
            <ellipse cx="470" cy="110" rx="110" ry="46" />
            <ellipse cx="470" cy="110" rx="60" ry="24" stroke={secondaryColor} />
          </g>
        )}
        {kind === 'rally' && (
          <g stroke={accentColor} strokeWidth="5" fill="none" strokeLinecap="round">
            <path d="M 220 190 Q 320 90, 410 140 T 600 40" />
            <path d="M 250 215 Q 350 115, 440 165 T 615 70" stroke={secondaryColor} />
          </g>
        )}
        {kind === 'ice' && (
          <g stroke={accentColor} strokeWidth="3" fill="none">
            <polygon points="460,25 535,70 535,155 460,200 385,155 385,70" />
            <polygon points="460,55 510,85 510,140 460,170 410,140 410,85" stroke={secondaryColor} />
            <line x1="460" y1="25" x2="460" y2="200" />
            <line x1="385" y1="70" x2="535" y2="155" />
            <line x1="535" y1="70" x2="385" y2="155" />
          </g>
        )}
      </svg>
    </div>
  );
}

interface EventHallModalProps {
  hallId: HallId;
  t: Dictionary;
  language: Language;
  isDark?: boolean;
  unlockAllEvents?: boolean;
  career: CareerState;
  onSelectHall?: (hallId: HallId) => void;
  onRunRace: (event: RaceEvent, stageIndex: number, paceRisk: PaceRisk) => RaceSimulationOutput;
  onCommitRace: (outcome: RaceSimulationOutput) => void;
  onLiveRaceOpenChange?: (open: boolean) => void;
  onAbandonChampionship: () => void;
  onClose: () => void;
}

export function EventHallModal({
  hallId,
  t,
  language,
  isDark = false,
  unlockAllEvents = false,
  career,
  onSelectHall,
  onRunRace,
  onCommitRace,
  onLiveRaceOpenChange,
  onAbandonChampionship,
  onClose,
}: EventHallModalProps) {
  const hallMeta = EVENT_HALLS.find((h) => h.id === hallId) ?? EVENT_HALLS[0];
  const events = getEventsByHall(hallId);

  // Stato ultimo risultato (banner riepilogativo) e gara live attualmente aperta in popup
  const [lastOutcome, setLastOutcome] = useState<RaceSimulationOutput | null>(null);
  const [activeLiveRace, setActiveLiveRace] = useState<{
    event: RaceEvent;
    outcome: RaceSimulationOutput;
  } | null>(null);
  // Ritmo B-Spec scelto dal selettore in alto prima di avviare qualsiasi gara della sala
  const [paceRisk, setPaceRisk] = useState<PaceRisk>('standard');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto attiva e statistiche effettive per controllare l'idoneità ai regolamenti
  const activeCar = career.garage.find((c) => c.instanceId === career.activeCarInstanceId);
  const carSpec = activeCar ? getCarById(activeCar.carId) : undefined;
  const carStats = activeCar && carSpec ? computeEffectiveStats(carSpec, activeCar) : undefined;
  const activeCarLabel = carSpec ? `${carSpec.brand} ${carSpec.model}` : t.noActiveCar;

  // Stato eventuale campionato già iniziato (mostra classifica e impedisce di avviarne un altro in parallelo)
  const activeChamp = career.activeChampionship;
  const activeChampEvent = activeChamp ? getEventById(activeChamp.eventId) : undefined;
  const activeChampStandings = activeChamp
    ? getChampionshipStandings(activeChamp, activeCarLabel)
    : null;

  const surfaceLabel = (surface: SurfaceType) => {
    switch (surface) {
      case 'wet':
        return t.surfaceWet;
      case 'dirt':
        return t.surfaceDirt;
      case 'snow':
        return t.surfaceSnow;
      default:
        return t.surfaceTarmac;
    }
  };

  const paceOptions: { value: PaceRisk; label: string }[] = [
    { value: 'cautious', label: t.paceCautious },
    { value: 'standard', label: t.paceStandard },
    { value: 'push', label: t.pacePush },
    { value: 'overtake', label: t.paceOvertake },
  ];

  // Calcola l'esito della singola gara e apre il popup LiveRaceModal
  const handleStart = (ev: RaceEvent, stageIndex: number, pace: PaceRisk) => {
    const outcome = onRunRace(ev, stageIndex, pace);
    setActiveLiveRace({ event: ev, outcome });
    onLiveRaceOpenChange?.(true);
  };

  // Salva lo stato carriera aggiornato solo quando la gara live finisce o viene saltata
  const handleLiveRaceFinished = (outcome: RaceSimulationOutput) => {
    onCommitRace(outcome);
    setLastOutcome(outcome);
  };

  // Chiude la modale gara al click su "Continua" e riporta in alto lo scorrimento del padiglione
  const handleLiveRaceContinue = () => {
    setActiveLiveRace(null);
    onLiveRaceOpenChange?.(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
      aria-labelledby="hall-page-title"
    >
      {/* Intestazione a tutta larghezza + selettore ritmo + cambio rapido tra i 10 padiglioni */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="w-full px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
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
              <Flag className="w-4.5 h-4.5 text-slate-800 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h1
                  id="hall-page-title"
                  className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate"
                >
                  {language === 'it' ? hallMeta.nameIt : hallMeta.nameEn}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {language === 'it' ? hallMeta.subtitleIt : hallMeta.subtitleEn}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="hall-pace-select"
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              {t.paceLabel}
            </label>
            <select
              id="hall-pace-select"
              value={paceRisk}
              onChange={(e) => setPaceRisk(e.target.value as PaceRisk)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-amber-400"
            >
              {paceOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {onSelectHall && (
          <div className="w-full px-4 sm:px-6 pb-2.5 flex flex-wrap items-center gap-1.5">
            {EVENT_HALLS.map((h) => {
              const active = h.id === hallId;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setLastOutcome(null);
                    onSelectHall(h.id);
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    active
                      ? 'border-slate-900 dark:border-amber-400 bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {language === 'it' ? h.nameIt : h.nameEn}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Corpo principale a piena larghezza */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 py-4 space-y-4">
          {/* Banner campionato attivo con classifica punti parziale e pulsante Abbandona */}
          {activeChamp && activeChampEvent && activeChampStandings && (
            <div
              data-testid="active-championship-banner"
              className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    {t.activeChampBanner} · {t.roundProgressLabel} {activeChamp.currentStageIndex + 1} /{' '}
                    {activeChampEvent.stages.length}
                  </p>
                  <p className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {language === 'it' ? activeChampEvent.titleIt : activeChampEvent.titleEn}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activeChampEvent.hall !== hallId && onSelectHall && (
                    <button
                      type="button"
                      onClick={() => onSelectHall(activeChampEvent.hall)}
                      className="px-2.5 py-1 rounded-md bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400"
                    >
                      {t.goToActiveChampBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onAbandonChampionship}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-300 dark:border-red-700 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.abandonChampBtn}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-xs">
                {activeChampStandings.map((row, idx) => (
                  <div
                    key={`${row.name}-${idx}`}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                      row.isPlayer
                        ? 'border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-amber-300'
                        : 'border-amber-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {row.name} <span className="opacity-70">({row.carLabel})</span>
                    </span>
                    <span className="font-mono-num shrink-0">
                      {row.points} {t.pointsShort}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Riepilogo persistente dell'ultima gara appena conclusa (incluso feedback pilota) */}
          {lastOutcome && (
            <div
              role="status"
              data-testid="race-result-banner"
              className={`rounded-xl border p-3.5 space-y-2 ${
                lastOutcome.result.won || lastOutcome.result.qualifiedTop3
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-950 dark:text-red-100'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Trophy className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
                  <span className="font-display text-sm sm:text-base font-bold truncate">
                    {language === 'it'
                      ? lastOutcome.result.stageTitleIt
                      : lastOutcome.result.stageTitleEn}{' '}
                    · {t.positionLabel}: P{lastOutcome.result.position} / {lastOutcome.result.fieldSize}
                  </span>
                </div>
                <div className="font-mono-num text-xs sm:text-sm font-bold shrink-0">
                  +{lastOutcome.result.creditsEarned.toLocaleString()} {t.creditsLabel} · +
                  {lastOutcome.result.xpEarned} {t.xpLabel}
                </div>
              </div>

              <p className="text-xs font-medium">
                {language === 'it' ? lastOutcome.result.reasonIt : lastOutcome.result.reasonEn}
              </p>

              <p className="text-xs italic opacity-90">
                {t.driverReportTitle}: “
                {language === 'it'
                  ? lastOutcome.result.debrief.quoteIt
                  : lastOutcome.result.debrief.quoteEn}
                ”
              </p>

              {lastOutcome.result.championshipStandings && (
                <div className="pt-1 border-t border-current/15 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                    {t.standingsTitle}
                    {lastOutcome.result.championshipFinalPosition
                      ? ` · Finale: P${lastOutcome.result.championshipFinalPosition}`
                      : ` · ${t.roundProgressLabel} ${lastOutcome.result.stageIndex + 1}/${lastOutcome.result.totalStages}`}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 text-[11px]">
                    {lastOutcome.result.championshipStandings.map((row, idx) => (
                      <div
                        key={`res-${row.name}-${idx}`}
                        className={`flex items-center justify-between gap-2 px-2 py-1 rounded ${
                          row.isPlayer
                            ? 'bg-white/80 dark:bg-slate-900/90 font-bold'
                            : 'bg-black/5 dark:bg-white/5'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {row.name}
                        </span>
                        <span className="font-mono-num shrink-0">
                          {row.points} {t.pointsShort}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {lastOutcome.result.isWetRace && (
                  <span className="font-semibold">{t.wetConditions}</span>
                )}
                {lastOutcome.result.hadMistakeOrDnf && (
                  <span className="font-semibold text-red-800 dark:text-red-300">
                    {t.mistakeOccurred}
                  </span>
                )}
                {lastOutcome.result.antiCheatFactor < 1 && (
                  <span className="text-amber-800 dark:text-amber-300 font-medium">
                    {t.antiCheatNote} ({Math.round(lastOutcome.result.antiCheatFactor * 100)}%)
                  </span>
                )}
                {lastOutcome.result.prizeCarId && (
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">
                    {t.prizeCarWon}: {getCarById(lastOutcome.result.prizeCarId)?.brand}{' '}
                    {getCarById(lastOutcome.result.prizeCarId)?.model}
                  </span>
                )}
                {lastOutcome.result.inviteGranted && (
                  <span className="font-bold text-amber-800 dark:text-amber-300">
                    {t.inviteWon}: {lastOutcome.result.inviteGranted.brand}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Elenco card evento a tutta larghezza, ognuna con colore e sfondo tematico personalizzato */}
          <div className="w-full space-y-4">
            {events.map((ev) => {
              const reg = checkRegulations(carSpec, carStats, ev, career, { unlockAllEvents });
              const completed = career.completedEventIds.includes(ev.id);
              const eventTitle = language === 'it' ? ev.titleIt : ev.titleEn;
              const isChamp = ev.format === 'championship';
              const isThisChampActive = activeChamp?.eventId === ev.id;
              const blockedByOtherChamp = Boolean(activeChamp && activeChamp.eventId !== ev.id);
              const theme = ev.visualTheme;

              // Conta quante gare della serie hanno già ottenuto almeno il podio (Top 3)
              const clearedCount = ev.stages.filter((st) => {
                const best = career.stageBestPositions?.[st.id];
                return typeof best === 'number' && best <= 3;
              }).length;

              return (
                <div
                  key={ev.id}
                  data-testid={`event-card-${ev.id}`}
                  className="relative w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                  style={{
                    borderLeftWidth: '6px',
                    borderLeftColor: theme.accentColor,
                  }}
                >
                  <EventPatternBackdrop
                    kind={theme.patternKind}
                    accentColor={theme.accentColor}
                    secondaryColor={theme.secondaryColor}
                    backdropImage={theme.backdropImage}
                  />

                  <div className="relative z-10 w-full p-4 sm:p-5 space-y-3 bg-white/75 dark:bg-slate-900/80 backdrop-blur-[1px]">
                    {/* Intestazione riepilogativa dell'evento */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded font-bold text-white"
                            style={{ backgroundColor: theme.accentColor }}
                          >
                            {isChamp ? t.championshipBadge : t.seriesTop3Badge}
                          </span>
                          <span>{ev.requiredLicence === 'NONE' ? 'Open' : `${ev.requiredLicence} Lic.`}</span>
                          {ev.regulations?.allowedCategories?.length === 1 && (
                            <>
                              <span>·</span>
                              <span
                                className={`font-bold ${
                                  ev.regulations.allowedCategories[0] === 'race'
                                    ? 'text-red-700 dark:text-red-300'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {ev.regulations.allowedCategories[0] === 'race'
                                  ? t.raceOnlyBadge
                                  : t.roadOnlyBadge}
                              </span>
                            </>
                          )}
                          {!isChamp && (
                            <>
                              <span>·</span>
                              <span className="font-mono-num font-semibold">
                                {t.stagesClearedLabel}: {clearedCount}/{ev.stages.length}
                              </span>
                            </>
                          )}
                          {ev.isSnodo && (
                            <span className="font-bold text-red-700 dark:text-red-400">
                              · {t.snodoBadge}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{eventTitle}</span>
                          {completed && (
                            <CheckCircle2
                              className="w-4.5 h-4.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </h3>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          {language === 'it' ? ev.subtitleIt : ev.subtitleEn}
                        </p>
                      </div>

                      <div className="text-right font-mono-num shrink-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                          {t.raceCreditsLabel}: {ev.prizeCr.toLocaleString()} {t.creditsLabel}
                        </div>
                        <div
                          className="text-xs font-bold"
                          style={{ color: isDark ? '#FBBF24' : theme.accentColor }}
                        >
                          {t.completionBonusLabel}: +{ev.championshipBonusCr.toLocaleString()}{' '}
                          {t.creditsLabel}
                        </div>
                      </div>
                    </div>

                    {ev.isSnodo && (
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-red-700 dark:text-red-400">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.snodoWarning}</span>
                      </div>
                    )}

                    {!reg.eligible && (
                      <div className="text-xs text-red-700 dark:text-red-400 font-medium">
                        {t.notEligible}: {(language === 'it' ? reg.reasonsIt : reg.reasonsEn).join(' · ')}
                      </div>
                    )}

                    {reg.eligible && blockedByOtherChamp && (
                      <div className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                        {t.otherChampActiveMsg}
                      </div>
                    )}

                    {/* Sotto-lista a tutta larghezza delle singole tappe/gare di questo evento */}
                    <div className="w-full rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-950/85 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                    {ev.stages.map((stage, stageIdx) => {
                      const track = getTrackById(stage.trackId);
                      const stageTitle = language === 'it' ? stage.titleIt : stage.titleEn;
                      const bestPos = career.stageBestPositions?.[stage.id];
                      const cleared = typeof bestPos === 'number' && bestPos <= 3;

                      // Nei campionati è avviabile soltanto il round corrente in sequenza
                      const nextChampIdx = isThisChampActive ? activeChamp!.currentStageIndex : 0;
                      const champRoundResult =
                        isThisChampActive && stageIdx < nextChampIdx
                          ? activeChamp!.roundPositions[stageIdx]
                          : undefined;
                      const canRunStage =
                        reg.eligible &&
                        !blockedByOtherChamp &&
                        (!isChamp || stageIdx === nextChampIdx);

                      return (
                        <div
                          key={stage.id}
                          className={`p-2.5 sm:px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                            isChamp && stageIdx === nextChampIdx && reg.eligible && !blockedByOtherChamp
                              ? 'bg-white dark:bg-slate-900'
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TrackSvg
                              track={track}
                              surfaceOverride={stage.surface}
                              isDark={isDark}
                              className="w-16 h-10 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {stageTitle}
                                </span>
                                {!isChamp && cleared && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      bestPos === 1
                                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                                        : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                                    }`}
                                  >
                                    <Medal className="w-3 h-3" aria-hidden="true" />
                                    P{bestPos} {bestPos === 1 ? t.stageGoldLabel : t.stagePodiumLabel}
                                  </span>
                                )}
                                {!isChamp && typeof bestPos === 'number' && bestPos > 3 && (
                                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                    (Best: P{bestPos})
                                  </span>
                                )}
                                {isChamp && typeof champRoundResult === 'number' && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-300">
                                    R{stageIdx + 1}: P{champRoundResult}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                                {stage.laps} {t.lapsLabel} · {track.lengthKm} km · {surfaceLabel(stage.surface)}
                              </p>
                            </div>
                          </div>

                          {/* Bottone unico per avviare la singola gara B-Spec */}
                          {canRunStage ? (
                            <button
                              type="button"
                              onClick={() => handleStart(ev, stageIdx, paceRisk)}
                              aria-label={`${t.startBSpecRace} (${eventTitle} - ${stageTitle})`}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{t.startBSpecRace}</span>
                            </button>
                          ) : (
                            isChamp &&
                            stageIdx > nextChampIdx && (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium shrink-0">
                                {t.waitingPrevRound}
                              </span>
                            )
                          )}
                        </div>
                      );
                    })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Popup di simulazione animata della singola gara e report finale del pilota */}
      {activeLiveRace && (
        <LiveRaceModal
          event={activeLiveRace.event}
          outcome={activeLiveRace.outcome}
          t={t}
          language={language}
          isDark={isDark}
          onRaceFinished={handleLiveRaceFinished}
          onContinue={handleLiveRaceContinue}
        />
      )}
    </section>
  );
}

