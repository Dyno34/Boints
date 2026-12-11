import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  FastForward,
  Flag,
  Gauge,
  MessageSquareQuote,
  Sun,
  Trophy,
  Wrench,
} from 'lucide-react';
import { getCarById } from '../data/carsCatalog';
import { getTrackById } from '../data/tracks';
import { Dictionary } from '../i18n/dictionary';
import {
  computeLapSpeedProfile,
  deriveRivalPhysicsInputs,
  sampleLapProfileAtTime,
} from '../logic/physics';
import { RaceSimulationOutput } from '../logic/simulation';
import { buildTrackGeometry, sampleTrackAt } from '../logic/trackGeometry';
import {
  DepartmentKey,
  DepartmentStatus,
  DrivingTendency,
  Language,
  PaceRisk,
  RaceEvent,
  SurfaceType,
  TrackSectorType,
} from '../logic/types';

// Props della modale live: riceve l'evento, il risultato pre-calcolato della gara e le callback di commit/chiusura
interface LiveRaceModalProps {
  event: RaceEvent;
  outcome: RaceSimulationOutput;
  t: Dictionary;
  language: Language;
  isDark?: boolean;
  onRaceFinished: (outcome: RaceSimulationOutput) => void;
  onContinue: () => void;
}

// Moltiplicatori di velocità selezionabili dall'utente durante l'animazione
type SimSpeed = 1 | 2 | 3;

// Durata base dell'animazione a velocità 1x in millisecondi (~11.5s per leggere bene traiettorie, sorpassi e comportamento dell'auto)
const BASE_DURATION_MS = 11500;

// Colori distintivi per i 5 avversari IA disegnati sul tracciato SVG
const RIVAL_COLORS = ['#64748B', '#0EA5E9', '#10B981', '#8B5CF6', '#F43F5E'];

// Blocca un valore numerico nell'intervallo [min, max]
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// Curva di easing quadratica usata per assorbire dolcemente lo stacco iniziale in griglia
function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Popup modale della gara B-Spec live:
 * anima tutte e 6 le vetture sul circuito SVG applicando sottosterzo, sovrasterzo,
 * deficit motore o testacoda coerenti con la telemetria del debrief, poi rivela il Driver Report.
 */
export function LiveRaceModal({
  event,
  outcome,
  t,
  language,
  isDark = false,
  onRaceFinished,
  onContinue,
}: LiveRaceModalProps) {
  const { result } = outcome;
  // Memorizza il tracciato e la sua geometria campionata in 120 punti per evitare ricalcoli a ogni frame
  const track = useMemo(() => getTrackById(result.trackId), [result.trackId]);
  const geometry = useMemo(() => buildTrackGeometry(track), [track]);

  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [progress, setProgress] = useState(0); // Avanzamento normalizzato 0 -> 1 lungo tutta la gara
  const [finished, setFinished] = useState(false);

  // Ref mutabili sincronizzati con lo stato per leggere velocità/progresso dentro requestAnimationFrame senza riavviare l'effetto
  const speedRef = useRef<SimSpeed>(1);
  const progressRef = useRef(0);
  const committedRef = useRef(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Rispetta l'eventuale preferenza di accessibilità "riduci movimento" riducendo oscillazioni e rotazioni
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Finalizza la gara (a fine corsa o su click "Salta"), sblocca il riepilogo e notifica una sola volta il parent
  const commitFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    progressRef.current = 1;
    setProgress(1);
    setFinished(true);
    if (!committedRef.current) {
      committedRef.current = true;
      onRaceFinished(outcome);
    }
  };

  // Loop di animazione a 60fps tramite requestAnimationFrame reattivo ai cambi di velocità 1x/2x/3x
  useEffect(() => {
    let rafId = 0;
    let lastTs: number | null = null;

    const tick = (ts: number) => {
      if (finishedRef.current) return;
      if (lastTs === null) {
        lastTs = ts;
      }
      // Limita dtMs a 80ms così eventuali tab sospesi non creano salti bruschi
      const dtMs = Math.min(80, ts - lastTs);
      lastTs = ts;

      const deltaProgress = (dtMs * speedRef.current) / BASE_DURATION_MS;
      const next = Math.min(1, progressRef.current + deltaProgress);
      progressRef.current = next;
      setProgress(next);

      if (next >= 1) {
        commitFinish();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome]);

  // Il tasto Esc esegue "Salta" mentre la gara è in corso e "Continua" una volta terminata
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!finishedRef.current) {
          commitFinish();
        } else {
          onContinue();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onContinue]);

  // Se l'evento è risultato bagnato dal meteo, sovrascrive l'aspetto grafico dell'asfalto con il tema "wet"
  const effectiveSurface: SurfaceType = result.isWetRace ? 'wet' : track.surface;

  // Tavolozza colori del tracciato SVG adattata a fondo (asfalto, bagnato, terra, neve) e tema chiaro/scuro
  const surfaceStyles: Record<
    SurfaceType,
    { bg: string; road: string; line: string; kerb: string }
  > = isDark
    ? {
        tarmac: { bg: '#0B1220', road: '#334155', line: '#94A3B8', kerb: '#1E293B' },
        wet: { bg: '#091526', road: '#1E3A8A', line: '#93C5FD', kerb: '#172554' },
        dirt: { bg: '#1B1309', road: '#78350F', line: '#FBBF24', kerb: '#451A03' },
        snow: { bg: '#091928', road: '#0369A1', line: '#E0F2FE', kerb: '#0C4A6E' },
      }
    : {
        tarmac: { bg: '#F8FAFC', road: '#334155', line: '#CBD5E1', kerb: '#E2E8F0' },
        wet: { bg: '#EFF6FF', road: '#1E40AF', line: '#BFDBFE', kerb: '#DBEAFE' },
        dirt: { bg: '#FFFBEB', road: '#92400E', line: '#FDE68A', kerb: '#FEF3C7' },
        snow: { bg: '#F0F9FF', road: '#0284C7', line: '#E0F2FE', kerb: '#E0F2FE' },
      };

  const trackTheme = surfaceStyles[effectiveSurface];

  // Funzioni di mappatura delle etichette localizzate per ritmo, tendenza, settore e reparti
  const paceLabel = (p: PaceRisk) => {
    switch (p) {
      case 'cautious':
        return t.paceCautious;
      case 'push':
        return t.pacePush;
      case 'overtake':
        return t.paceOvertake;
      default:
        return t.paceStandard;
    }
  };

  const tendencyLabel = (tendency: DrivingTendency) => {
    switch (tendency) {
      case 'understeer':
        return t.tendencyUndersteer;
      case 'oversteer':
        return t.tendencyOversteer;
      case 'power_deficit':
        return t.tendencyPowerDeficit;
      case 'driver_limit':
        return t.tendencyDriverLimit;
      default:
        return t.tendencyBalanced;
    }
  };

  const sectorLabel = (sector: TrackSectorType) => {
    switch (sector) {
      case 'straight':
        return t.sectorStraight;
      case 'tight_corner':
        return t.sectorTightCorner;
      default:
        return t.sectorMediumCorner;
    }
  };

  const departmentLabel = (key: DepartmentKey) => {
    switch (key) {
      case 'engine':
        return t.deptEngine;
      case 'transmission':
        return t.deptTransmission;
      case 'tyres':
        return t.deptTyres;
      case 'handling_brakes':
        return t.deptHandlingBrakes;
      case 'pace_control':
        return t.deptPaceControl;
    }
  };

  const statusLabel = (status: DepartmentStatus) => {
    switch (status) {
      case 'solid':
        return t.deptStatusSolid;
      case 'limit':
        return t.deptStatusLimit;
      case 'critical':
        return t.deptStatusCritical;
    }
  };

  // Mostra almeno 2-3 giri animati sul circuito per rendere leggibile il comportamento in curva e sul dritto
  const visualLaps = Math.max(2, Math.min(3, result.laps));
  const tendency = result.debrief.tendency;

  // Profili fisici velocità-tempo lungo il giro reale per il giocatore e per ciascuno dei 5 rivali
  const carLapProfiles = useMemo(() => {
    const fallbackPlayer = deriveRivalPhysicsInputs(400, result.isWetRace, effectiveSurface, 1);
    const snap = result.dynamicsSnapshot;
    const playerProfile = computeLapSpeedProfile({
      track,
      geometry,
      topSpeedKmh: snap?.realTopSpeedKmh ?? fallbackPlayer.topSpeedKmh,
      accelScore: snap?.accelerationScore ?? fallbackPlayer.accelScore,
      midCornerGrip: snap?.midCornerGrip ?? fallbackPlayer.midCornerGrip,
      brakingStability: snap?.brakingStability ?? fallbackPlayer.brakingStability,
      cornerExitTraction: snap?.cornerExitTraction ?? fallbackPlayer.cornerExitTraction,
      turboLagPenalty: snap?.turboLagPenalty ?? 0,
      isWetRace: result.isWetRace,
    });

    const byId: Record<string, ReturnType<typeof computeLapSpeedProfile>> = {
      player: playerProfile,
    };

    result.competitors.forEach((comp, idx) => {
      if (comp.isPlayer) return;
      const matchedRival = event.rivals.find((r) => r.name === comp.name);
      const rivalPp = comp.rivalPp ?? matchedRival?.pp ?? 350;
      byId[comp.id] = computeLapSpeedProfile({
        track,
        geometry,
        ...deriveRivalPhysicsInputs(rivalPp, result.isWetRace, effectiveSurface, idx),
      });
    });

    return { playerProfile, byId };
  }, [
    effectiveSurface,
    event.rivals,
    geometry,
    result.competitors,
    result.dynamicsSnapshot,
    result.isWetRace,
    track,
  ]);

  const effectiveSecPerLap = carLapProfiles.playerProfile.lapTimeSec;

  // Calcola a ogni frame posizione (x, y), velocità istantanea, angolo di imbardata, distacchi e classifica live
  const frameState = useMemo(() => {
    const startSample = sampleTrackAt(geometry, 0);
    const tNorm = clamp(progress, 0, 1);

    const cars = result.competitors.map((comp, idx) => {
      const profile = carLapProfiles.byId[comp.id] ?? carLapProfiles.playerProfile;
      // Progresso in "giri temporali": in griglia sfalsato (t=0) e convergente al distacco cronometrico esatto al traguardo (t=1)
      const gridTimeOffset = -0.018 * idx;
      const finishTimeOffset = -(comp.gapSeconds / effectiveSecPerLap);
      const baseTimeProgress =
        gridTimeOffset * (1 - easeInOut(tNorm)) +
        tNorm * visualLaps +
        finishTimeOffset * Math.pow(tNorm, 1.15);

      const preSample = sampleLapProfileAtTime(profile, baseTimeProgress);
      const sampleAtBase = sampleTrackAt(geometry, preSample.distanceLaps);

      // Inviluppo a campana (0 all'inizio e alla bandiera a scacchi) per animare sorpassi e perdite di settore senza alterare il risultato finale
      const battleEnvelope = Math.sin(Math.PI * tNorm);
      const lapPhase = preSample.distanceLaps * Math.PI * 2;
      let sectorTimeWave = 0;

      // Modulazione fisica laterale e di imbardata per la vettura del giocatore
      let lateralOffset = 0;
      let yawExtraDeg = 0;
      let isSpinningNow = false;

      if (comp.isPlayer) {
        // Intensità della curva corrente (0 sui rettilinei, 1 nei tornanti più stretti)
        const cornerIntensity = clamp((sampleAtBase.absCurvature - 0.007) / 0.032, 0, 1);
        const turnSign = Math.sign(sampleAtBase.signedCurvature) || 1;
        // Direzione verso l'esterno della curva rispetto al vettore normale della pista
        const outwardDir = -turnSign;

        if (tendency === 'understeer') {
          // Sottosterzo: spinge il muso verso l'esterno in percorrenza curva e perde scorrevolezza
          lateralOffset = outwardDir * cornerIntensity * 6.4;
          sectorTimeWave -= cornerIntensity * 0.011 * battleEnvelope;
        } else if (tendency === 'oversteer') {
          // Sovrasterzo: rileva l'uscita di curva (dove la curvatura cala) e applica scodata + angolo di controsterzo
          const ahead = sampleTrackAt(geometry, preSample.distanceLaps + 0.025);
          const exitSignal = clamp((sampleAtBase.absCurvature - ahead.absCurvature) * 90, 0, 1);
          const snapIntensity = Math.max(cornerIntensity * 0.65, exitSignal);
          const wobble = prefersReducedMotion ? 0.4 : Math.sin(tNorm * 64) * 0.5 + 0.5;
          lateralOffset = outwardDir * snapIntensity * (3.2 + wobble * 2.8);
          yawExtraDeg = prefersReducedMotion ? 0 : turnSign * snapIntensity * (18 + wobble * 14);
          sectorTimeWave -= exitSignal * 0.013 * battleEnvelope;
        } else if (tendency === 'power_deficit') {
          // Deficit motore: tiene bene la corda in curva ma perde metri progressivamente sui rettilinei
          lateralOffset = -outwardDir * cornerIntensity * 1.2;
          if (sampleAtBase.sectorType === 'straight') {
            sectorTimeWave -= 0.016 * battleEnvelope;
          } else {
            sectorTimeWave += 0.006 * battleEnvelope;
          }
        } else if (tendency === 'driver_limit') {
          // Pilota al limite: sbavature e leggere correzioni di traiettoria in ingresso curva
          const jitter = prefersReducedMotion ? 0 : Math.sin(tNorm * 48) * cornerIntensity * 3.4;
          lateralOffset = outwardDir * cornerIntensity * 3.2 + jitter;
          yawExtraDeg = prefersReducedMotion ? 0 : Math.cos(tNorm * 48) * cornerIntensity * 11;
        } else {
          // Assetto bilanciato: chiude pulito alla corda mantenendo il passo ideale
          lateralOffset = -outwardDir * cornerIntensity * 1.5;
          sectorTimeWave += 0.004 * battleEnvelope;
        }

        // Evento visibile di testacoda a metà gara se la simulazione ha registrato un errore
        if (result.hadMistakeOrDnf && tNorm > 0.48 && tNorm < 0.64) {
          const spinProg = (tNorm - 0.48) / 0.16;
          const spinBell = Math.sin(Math.PI * spinProg);
          isSpinningNow = true;
          sectorTimeWave -= 0.042 * spinBell;
          lateralOffset += outwardDir * 7.5 * spinBell;
          if (!prefersReducedMotion) {
            yawExtraDeg += spinProg * 360;
          }
        }
      } else {
        // I 5 rivali corrono su corsie leggermente sfalsate così i pallini restano sempre distinguibili
        const laneOffset = ((idx % 3) - 1) * 1.8;
        lateralOffset = laneOffset;
        sectorTimeWave = Math.sin(lapPhase + idx * 1.4) * 0.008 * battleEnvelope;
      }

      // Converte il progresso temporale nel vero avanzamento spaziale non lineare (rallentando prima e dentro le curve)
      const timeProgress = baseTimeProgress + sectorTimeWave;
      const sampled = sampleLapProfileAtTime(profile, timeProgress);
      const finalS = sampled.distanceLaps;
      const sWrapped = ((finalS % 1) + 1) % 1;
      const sample = sampleTrackAt(geometry, sWrapped);
      const px = sample.x + sample.nx * lateralOffset;
      const py = sample.y + sample.ny * lateralOffset;
      const headingDeg = (Math.atan2(sample.ty, sample.tx) * 180) / Math.PI + yawExtraDeg;

      return {
        competitor: comp,
        timeProgress,
        raceProgress: finalS,
        speedKmh: sampled.speedKmh,
        isBrakingNow: sampled.isBraking,
        sample,
        x: px,
        y: py,
        headingDeg,
        isSpinningNow,
      };
    });

    // Ordina la classifica live istantanea sui distacchi temporali (o aggancia quella finale esatta al 99.5%+)
    const liveStandings = [...cars].sort((a, b) => {
      if (tNorm >= 0.995) {
        return a.competitor.finalPosition - b.competitor.finalPosition;
      }
      return b.timeProgress - a.timeProgress;
    });

    const leaderTimeProgress = liveStandings[0]?.timeProgress ?? 0;
    const playerEntry = cars.find((c) => c.competitor.isPlayer) ?? cars[0];
    const playerLiveRank =
      tNorm >= 0.995
        ? result.position
        : liveStandings.findIndex((c) => c.competitor.isPlayer) + 1;

    const playerLiveGapSec =
      tNorm >= 0.995
        ? playerEntry.competitor.gapSeconds
        : Math.max(
            0,
            Number(((leaderTimeProgress - playerEntry.timeProgress) * effectiveSecPerLap).toFixed(2)),
          );

    const currentLap =
      tNorm >= 0.995 ? result.laps : Math.min(result.laps, Math.floor(tNorm * result.laps) + 1);

    return {
      startSample,
      cars,
      liveStandings,
      playerEntry,
      playerLiveRank,
      playerLiveGapSec,
      playerSpeedKmh: playerEntry.speedKmh,
      playerIsBraking: playerEntry.isBrakingNow,
      currentLap,
    };
  }, [
    carLapProfiles,
    effectiveSecPerLap,
    geometry,
    prefersReducedMotion,
    progress,
    result,
    tendency,
    visualLaps,
  ]);

  const playerSector = frameState.playerEntry.sample.sectorType;

  // Nota radio ai box sincronizzata in tempo reale col settore (curva vs rettilineo) o con l'eventuale testacoda
  const liveRadioNote = useMemo(() => {
    if (frameState.playerEntry.isSpinningNow) {
      return language === 'it'
        ? 'Errore! Vettura in testacoda, perde secondi preziosi.'
        : 'Spin! Car loses momentum and drops valuable seconds.';
    }
    if (tendency === 'understeer' && playerSector !== 'straight') {
      return language === 'it'
        ? 'In curva: anteriore largo, fatica a stringere la corda.'
        : 'In corner: front pushes wide, struggling to hold the apex.';
    }
    if (tendency === 'oversteer' && playerSector !== 'straight') {
      return language === 'it'
        ? 'Uscita curva: posteriore leggero, richiede controsterzo.'
        : 'Corner exit: rear steps out, forcing steering corrections.';
    }
    if (tendency === 'power_deficit' && playerSector === 'straight') {
      return language === 'it'
        ? 'Sul dritto: i rivali guadagnano metri in allungo.'
        : 'On the straight: rivals pull away on top-end speed.';
    }
    return language === 'it' ? result.debrief.liveNoteIt : result.debrief.liveNoteEn;
  }, [frameState.playerEntry.isSpinningNow, language, playerSector, result.debrief, tendency]);

  const prizeCar = result.prizeCarId ? getCarById(result.prizeCarId) : undefined;
  const eventTitle = language === 'it' ? event.titleIt : event.titleEn;
  const stageTitle = language === 'it' ? result.stageTitleIt : result.stageTitleEn;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-race-title"
      data-testid="live-race-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
      onClick={(e) => {
        // Blocca la chiusura accidentale cliccando sullo sfondo sia in gara che a fine corsa
        e.stopPropagation();
      }}
    >
      <div
        className="w-full max-w-4xl max-h-[94vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Intestazione evento, circuito, meteo e controlli velocità 1x/2x/3x + Salta */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                {eventTitle}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{track.name}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                {result.isWetRace ? (
                  <>
                    <CloudRain className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span>{t.weatherWet}</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span>{t.weatherDry}</span>
                  </>
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{paceLabel(result.paceRisk)}</span>
            </div>
            <h2
              id="live-race-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate"
            >
              {stageTitle}
            </h2>
          </div>

          {/* Selettore velocità e pulsante Salta (sostituito da bandiera a scacchi al termine) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {!finished && (
              <>
                <div
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700"
                  role="group"
                  aria-label={t.simSpeedLabel}
                >
                  {([1, 2, 3] as SimSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSpeed(spd)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-bold transition-colors whitespace-nowrap ${
                        speed === spd
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-amber-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={commitFinish}
                  data-testid="live-race-skip-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.skipRaceBtn}</span>
                </button>
              </>
            )}
            {finished && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.checkeredFlagLabel}</span>
              </span>
            )}
          </div>
        </header>

        {/* Corpo scorrevole con telemetria live e riepilogo finale */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 gt-scroll">
          {/* Griglia a 2 colonne: mappa tracciato animata (sinistra) + telemetria e classifica live (destra) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Colonna sinistra: Mappa SVG animata con 5 rivali + freccia direzionale del giocatore */}
            <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2 mb-2 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {track.name}
                </span>
                <span className="font-mono-num tabular-nums whitespace-nowrap">
                  {track.lengthKm} km · {track.turns} {t.turnsShortLabel} · {sectorLabel(playerSector)} ·{' '}
                  {Math.round(frameState.playerSpeedKmh)} km/h
                  {frameState.playerIsBraking && !finished && (
                    <span className="text-red-600 dark:text-red-400 font-semibold">
                      {' '}
                      · {t.brakingPhaseLabel}
                    </span>
                  )}
                </span>
              </div>

              <div className="relative flex-1 flex items-center justify-center min-h-[210px] sm:min-h-[245px]">
                <svg
                  viewBox={track.viewBox}
                  className="w-full h-full max-h-[265px] rounded-lg border border-slate-200 dark:border-slate-800"
                  style={{ backgroundColor: trackTheme.bg }}
                  role="img"
                  aria-label={track.name}
                >
                  {/* Strato esterno cordoli / margine pista */}
                  <path
                    d={track.svgPath}
                    fill="none"
                    stroke={trackTheme.kerb}
                    strokeWidth="15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Sede stradale */}
                  <path
                    d={track.svgPath}
                    fill="none"
                    stroke={trackTheme.road}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Traiettoria ideale tratteggiata di riferimento */}
                  <path
                    d={track.svgPath}
                    fill="none"
                    stroke={trackTheme.line}
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.75"
                  />

                  {/* Linea di partenza/arrivo orientata lungo la normale nel punto s=0 */}
                  <line
                    x1={frameState.startSample.x - frameState.startSample.nx * 7}
                    y1={frameState.startSample.y - frameState.startSample.ny * 7}
                    x2={frameState.startSample.x + frameState.startSample.nx * 7}
                    y2={frameState.startSample.y + frameState.startSample.ny * 7}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    strokeDasharray="2 2"
                  />

                  {/* Marcatori circolari dei 5 avversari */}
                  {frameState.cars
                    .filter((c) => !c.competitor.isPlayer)
                    .map((c, idx) => {
                      const color = RIVAL_COLORS[idx % RIVAL_COLORS.length];
                      return (
                        <g
                          key={c.competitor.id}
                          transform={`translate(${c.x.toFixed(2)}, ${c.y.toFixed(2)})`}
                        >
                          <circle
                            r="3.8"
                            fill={color}
                            stroke="#FFFFFF"
                            strokeWidth="1.1"
                          />
                        </g>
                      );
                    })}

                  {/* Marcatore vettura giocatore: freccia orientata secondo direzione + spia staccata / testacoda */}
                  <g
                    transform={`translate(${frameState.playerEntry.x.toFixed(2)}, ${frameState.playerEntry.y.toFixed(2)}) rotate(${frameState.playerEntry.headingDeg.toFixed(1)})`}
                  >
                    <circle
                      r="7.2"
                      fill="none"
                      stroke={
                        frameState.playerEntry.isSpinningNow || frameState.playerEntry.isBrakingNow
                          ? '#EF4444'
                          : '#F59E0B'
                      }
                      strokeWidth="1.5"
                      opacity="0.85"
                    />
                    <polygon
                      points="6,0 -4.2,-3.6 -2.4,0 -4.2,3.6"
                      fill={frameState.playerEntry.isSpinningNow ? '#EF4444' : '#F59E0B'}
                      stroke="#0F172A"
                      strokeWidth="0.9"
                      strokeLinejoin="round"
                    />
                  </g>
                </svg>
              </div>

              {/* Legenda pista e avanzamento percentuale */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 border border-slate-900" />
                    {t.playerMarkerLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-slate-500" />
                    {t.rivalsMarkerLabel}
                  </span>
                </div>
                <span className="font-mono-num">{Math.round(progress * 100)}%</span>
              </div>
            </div>

            {/* Colonna destra: 3 riquadri telemetria, radio di gara e classifica live a 6 vetture */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              {/* Giro attuale, Posizione e Distacco dal leader */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.lapCounterLabel}
                  </div>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {frameState.currentLap} / {result.laps}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.positionLabel}
                  </div>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-slate-900 dark:text-amber-400">
                    P{frameState.playerLiveRank} / {result.fieldSize}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.gapLabel}
                  </div>
                  <div className="font-mono-num text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                    {frameState.playerLiveRank === 1
                      ? 'LEADER'
                      : `+${frameState.playerLiveGapSec.toFixed(2)}s`}
                  </div>
                </div>
              </div>

              {/* Comportamento dinamico rilevato e nota radio sincronizzata col settore */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                    <Gauge className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span>{t.handlingTendencyLabel}</span>
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {tendencyLabel(tendency)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  {liveRadioNote}
                </p>
              </div>

              {/* Tabella classifica live delle 6 vetture */}
              <div className="flex-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden">
                <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{t.liveStandingsLabel}</span>
                  <span>{t.gapLabel}</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {frameState.liveStandings.map((entry, idx) => {
                    const pos = finished ? entry.competitor.finalPosition : idx + 1;
                    const gapFromLeader = finished
                      ? entry.competitor.gapSeconds
                      : Math.max(
                          0,
                          Number(
                            (
                              (frameState.liveStandings[0].timeProgress - entry.timeProgress) *
                              effectiveSecPerLap
                            ).toFixed(2),
                          ),
                        );

                    return (
                      <div
                        key={entry.competitor.id}
                        className={`px-3 py-1.5 flex items-center justify-between gap-2 text-xs ${
                          entry.competitor.isPlayer
                            ? 'bg-amber-50/90 dark:bg-amber-950/35 font-bold text-slate-900 dark:text-amber-200'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-num w-5 shrink-0">P{pos}</span>
                          <span className="truncate">
                            {entry.competitor.name}{' '}
                            <span className="font-normal opacity-75">
                              ({entry.competitor.carLabel})
                            </span>
                          </span>
                        </div>
                        <span className="font-mono-num shrink-0 text-[11px]">
                          {pos === 1 ? 'LEADER' : `+${gapFromLeader.toFixed(2)}s`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Riepilogo finale e Report del Pilota in prima persona (visibile al traguardo o dopo Salta) */}
          {finished && (
            <div data-testid="race-summary-panel" className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              {/* Banner risultato economico e piazzamento */}
              <div
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  result.isSnodoKo
                    ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-100'
                    : result.won || result.qualifiedTop3
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {result.isSnodoKo ? (
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <Trophy className="w-5 h-5 shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold">
                      {t.positionLabel}: P{result.position} / {result.fieldSize}
                    </div>
                    <p className="text-xs opacity-90">
                      {language === 'it' ? result.reasonIt : result.reasonEn}
                    </p>
                  </div>
                </div>

                <div className="text-right font-mono-num shrink-0">
                  <div className="text-sm font-bold">
                    +{result.creditsEarned.toLocaleString()} {t.creditsLabel} · +{result.xpEarned}{' '}
                    {t.xpLabel}
                  </div>
                  {outcome.leveledUp && (
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {t.driverLevelUpLabel}
                    </div>
                  )}
                </div>
              </div>

              {/* Premi extra: auto premio, invito VIP e eventuale avviso anti-cheat */}
              {(prizeCar || result.inviteGranted || result.antiCheatFactor < 1) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {prizeCar && (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {t.prizeCarWon}: {prizeCar.brand} {prizeCar.model}
                    </span>
                  )}
                  {result.inviteGranted && (
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {t.inviteWon}: {result.inviteGranted.brand}
                    </span>
                  )}
                  {result.antiCheatFactor < 1 && (
                    <span className="text-amber-700 dark:text-amber-400">
                      {t.antiCheatNote} ({Math.round(result.antiCheatFactor * 100)}%)
                    </span>
                  )}
                </div>
              )}

              {/* Report del Pilota: citazione soggettiva + stato sintetico dei 5 reparti */}
              <section
                aria-labelledby="driver-report-heading"
                data-testid="driver-report-box"
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id="driver-report-heading"
                    className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2"
                  >
                    <MessageSquareQuote
                      className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.driverReportTitle}</span>
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {tendencyLabel(tendency)}
                  </span>
                </div>

                {/* Frase diretta del pilota su come ha sentito l'auto in pista */}
                <blockquote className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  “{language === 'it' ? result.debrief.quoteIt : result.debrief.quoteEn}”
                </blockquote>

                {/* 5 indicatori compatti di reparto (Ottimale / Al limite / Critico) */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t.departmentFeelingsTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {result.debrief.departments.map((dept) => {
                      const statusStyle =
                        dept.status === 'critical'
                          ? 'border-red-300 dark:border-red-800 bg-red-50/80 dark:bg-red-950/35 text-red-900 dark:text-red-200'
                          : dept.status === 'limit'
                          ? 'border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
                          : 'border-emerald-300/80 dark:border-emerald-800/80 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200';

                      return (
                        <div
                          key={dept.key}
                          className={`rounded-lg border px-2.5 py-2 space-y-1 ${statusStyle}`}
                        >
                          <div className="text-[11px] font-semibold truncate opacity-85">
                            {departmentLabel(dept.key)}
                          </div>
                          <div className="flex items-center gap-1 text-xs font-bold">
                            {dept.status === 'solid' && (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            {dept.status === 'limit' && (
                              <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            {dept.status === 'critical' && (
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span className="truncate">{statusLabel(dept.status)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Classifica generale del campionato se l'evento usa il formato punti */}
              {result.championshipStandings && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t.standingsTitle}
                    {result.championshipFinalPosition
                      ? ` · P${result.championshipFinalPosition}`
                      : ` · ${t.roundProgressLabel} ${result.stageIndex + 1}/${result.totalStages}`}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-xs">
                    {result.championshipStandings.map((row, idx) => (
                      <div
                        key={`sum-${row.name}-${idx}`}
                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                          row.isPlayer
                            ? 'border-slate-900 dark:border-amber-400 bg-white dark:bg-slate-900 font-bold'
                            : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50'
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
            </div>
          )}
        </div>

        {/* Barra di conferma finale visibile solo a gara conclusa */}
        {finished && (
          <footer className="px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onContinue}
              data-testid="live-race-continue-btn"
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-sm font-bold transition-colors whitespace-nowrap"
            >
              {t.continueBtn}
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}

