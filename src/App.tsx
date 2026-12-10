import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DealershipModal } from './components/DealershipModal';
import { EventHallModal } from './components/EventHallModal';
import { GameOverModal } from './components/GameOverModal';
import { GarageModal } from './components/GarageModal';
import { LicenceModal } from './components/LicenceModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TopHudBar } from './components/TopHudBar';
import { TuningModal } from './components/TuningModal';
import { WorldMap } from './components/WorldMap';
import { getCarById, getCarCatalog } from './data/carsCatalog';
import { getEventById } from './data/events';
import { OIL_CHANGE_CR, RIGIDITY_REFRESH_CR, TYRE_SERVICE_CR } from './data/parts';
import { getDictionary } from './i18n/dictionary';
import { createOwnedCarInstance, generateUsedListings } from './logic/market';
import {
  abandonChampionship,
  isCareerBankrupt,
  RaceSimulationOutput,
  simulateEventStage,
  simulateLicenceExam,
} from './logic/simulation';
import {
  createNewCareer,
  DEFAULT_DEBUG_FLAGS,
  exportSaveJson,
  loadSaveState,
  parseSaveJson,
  recordRunEnd,
  SAVE_SCHEMA_VERSION,
  saveState,
} from './logic/storage';
import {
  calculateCarResaleValue,
  computeEffectiveStats,
  resolveInstalledPartsWithPreview,
} from './logic/tuning';
import {
  CareerState,
  CountryCode,
  DebugFlags,
  HallId,
  Language,
  LicenceExam,
  MapStyle,
  PaceRisk,
  RaceEvent,
  SaveFilePayload,
  ThemeMode,
  TuningPart,
  UsedListing,
} from './logic/types';

// Valore fittizio di crediti applicato quando è attiva la modalità debug "Crediti Infiniti"
const INFINITE_CREDITS_CR = 99_999_999;

// Schermata/hub attualmente aperto sopra o al posto della Mappa Mondo
type ActiveView =
  | { kind: 'none' }
  | { kind: 'garage' }
  | { kind: 'used' }
  | { kind: 'country'; country: CountryCode }
  | { kind: 'tuning' }
  | { kind: 'licences' }
  | { kind: 'hall'; hallId: HallId }
  | { kind: 'settings' };

export default function App() {
  // Carica il salvataggio completo da localStorage (o crea una nuova carriera al primo avvio)
  const [savePayload, setSavePayload] = useState<SaveFilePayload>(() => loadSaveState());
  // Schermata iniziale ('title' di default, saltabile via query param ?autostart=1 per test rapidi)
  const [screen, setScreen] = useState<'title' | 'playing'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });
  const [view, setView] = useState<ActiveView>({ kind: 'none' });
  // Flag che impedisce al Game Over o al tasto Esc di chiudere il popup gara mentre l'animazione è aperta
  const [isLiveRaceOpen, setIsLiveRaceOpen] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Estrae preferenze e stato carriera dal payload persistito
  const { career, meta, language } = savePayload;
  const theme: ThemeMode = savePayload.theme === 'dark' ? 'dark' : 'light';
  const isDark = theme === 'dark';
  const mapStyle: MapStyle = savePayload.mapStyle ?? 'gt4_classic';
  const debug: DebugFlags = savePayload.debug ?? DEFAULT_DEBUG_FLAGS;
  const t = useMemo(() => getDictionary(language), [language]);

  const hasExistingProgress =
    career.day > 1 || career.garage.length > 0 || career.licences.length > 0;

  // Sincronizza la classe Tailwind .dark sull'elemento radice <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Salva automaticamente ogni modifica di stato su localStorage
  useEffect(() => {
    saveState(savePayload);
  }, [savePayload]);

  // Espone lo stato corrente sul tag <body> per test automatizzati e accessibilità
  useEffect(() => {
    if (career.status !== 'active') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = screen;
    }
  }, [screen, career.status]);

  // Registra nelle statistiche storiche (meta) la fine della run in caso di KO o bancarotta
  useEffect(() => {
    if (career.status === 'gameover_ko' || career.status === 'gameover_bankrupt') {
      const reason = career.status === 'gameover_ko' ? 'snodo_ko' : 'bankruptcy';
      setSavePayload((prev) => ({
        ...prev,
        meta: recordRunEnd(prev.meta, prev.career, reason),
      }));
    }
  }, [career.status]);

  // Scorciatoia tastiera: Invio o Spazio avvia la carriera dalla schermata titolo
  useEffect(() => {
    if (screen !== 'title') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT') return;
        e.preventDefault();
        setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  // Scorciatoia tastiera: Esc chiude la vista corrente tornando alla Mappa Mondo (solo fuori dalla gara live)
  useEffect(() => {
    if (screen !== 'playing' || career.status !== 'active' || view.kind === 'none' || isLiveRaceOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setView({ kind: 'none' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, career.status, view.kind, isLiveRaceOpen]);

  // Mostra una notifica temporanea in basso per 3.2 secondi
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Deriva auto attiva, scheda catalogo e statistiche effettive (tuning + usura)
  const activeCar = career.garage.find((c) => c.instanceId === career.activeCarInstanceId);
  const activeCarSpec = activeCar ? getCarById(activeCar.carId) : undefined;
  const activeCarStats =
    activeCar && activeCarSpec ? computeEffectiveStats(activeCarSpec, activeCar) : null;

  const activeCarLabel = activeCarSpec
    ? `${activeCarSpec.brand} ${activeCarSpec.model}`
    : t.noActiveCar;

  const handleChangeLanguage = (lang: Language) => {
    setSavePayload((prev) => ({ ...prev, language: lang }));
  };

  const handleChangeTheme = (nextTheme: ThemeMode) => {
    setSavePayload((prev) => ({ ...prev, theme: nextTheme }));
  };

  const handleToggleTheme = () => {
    handleChangeTheme(isDark ? 'light' : 'dark');
  };

  const handleChangeMapStyle = (nextStyle: MapStyle) => {
    setSavePayload((prev) => ({ ...prev, mapStyle: nextStyle }));
  };

  // Mantiene il saldo almeno al tetto infinito quando il relativo flag debug è attivo
  const applyInfiniteCreditsIfNeeded = useCallback(
    (nextCareer: CareerState, inf: boolean): CareerState =>
      inf ? { ...nextCareer, credits: Math.max(nextCareer.credits, INFINITE_CREDITS_CR) } : nextCareer,
    [],
  );

  // Azioni del pannello Debug/Impostazioni
  const handleToggleDebugFlag = (key: keyof DebugFlags) => {
    setSavePayload((prev) => {
      const currDebug = prev.debug ?? DEFAULT_DEBUG_FLAGS;
      const nextVal = !currDebug[key];
      const nextDebug: DebugFlags = { ...currDebug, [key]: nextVal };
      return {
        ...prev,
        debug: nextDebug,
        career:
          key === 'infiniteCredits' && nextVal
            ? { ...prev.career, credits: Math.max(prev.career.credits, INFINITE_CREDITS_CR) }
            : prev.career,
      };
    });
  };

  const handleAddDebugCredits = () => {
    setSavePayload((prev) => ({
      ...prev,
      career: { ...prev.career, credits: prev.career.credits + 100_000 },
    }));
  };

  const handleUnlockAllLicences = () => {
    setSavePayload((prev) => ({
      ...prev,
      career: {
        ...prev.career,
        phase: Math.max(prev.career.phase, 4),
        licences: ['B', 'A', 'IB', 'IA', 'S'],
      },
    }));
  };

  const handleBoostDriver = () => {
    setSavePayload((prev) => ({
      ...prev,
      career: {
        ...prev.career,
        driver: {
          ...prev.career.driver,
          level: Math.max(prev.career.driver.level, 25),
          skill: Math.max(prev.career.driver.skill, 88),
          consistency: Math.max(prev.career.driver.consistency, 86),
          overtake: Math.max(prev.career.driver.overtake, 86),
          dirtSnowMastery: Math.max(prev.career.driver.dirtSnowMastery, 84),
        },
      },
    }));
  };

  const handleFillGarageAllCars = () => {
    setSavePayload((prev) => {
      const ownedIds = new Set(prev.career.garage.map((c) => c.carId));
      const added = getCarCatalog()
        .filter((spec) => !ownedIds.has(spec.id))
        .map((spec) => createOwnedCarInstance(spec.id, prev.career.day, false, 100, 100));
      const nextGarage = [...prev.career.garage, ...added];
      return {
        ...prev,
        career: {
          ...prev.career,
          garage: nextGarage,
          activeCarInstanceId: prev.career.activeCarInstanceId ?? nextGarage[0]?.instanceId ?? null,
        },
      };
    });
  };

  const handleAdvanceDays = () => {
    setSavePayload((prev) => {
      const nextDay = prev.career.day + 7;
      return {
        ...prev,
        career: {
          ...prev.career,
          day: nextDay,
          usedMarketSeedDay: nextDay,
          usedListings: generateUsedListings(nextDay),
        },
      };
    });
  };

  const handleRepairActiveCar = () => {
    if (!activeCar) return;
    setSavePayload((prev) => ({
      ...prev,
      career: {
        ...prev.career,
        garage: prev.career.garage.map((c) =>
          c.instanceId === activeCar.instanceId
            ? { ...c, wear: { ...c.wear, oilHealth: 100, tyreHealth: 100, rigidityHealth: 100 } }
            : c,
        ),
      },
    }));
  };

  // Avvia una nuova carriera azzerando i progressi della run ma conservando lingua, tema e meta-statistiche
  const handleStartNewCareer = () => {
    setSavePayload((prev) => {
      const inf = Boolean(prev.debug?.infiniteCredits);
      const fresh = createNewCareer();
      return {
        ...prev,
        career: inf ? { ...fresh, credits: INFINITE_CREDITS_CR } : fresh,
      };
    });
    setView({ kind: 'none' });
    setScreen('playing');
  };

  // Esporta il salvataggio corrente come file JSON scaricabile
  const handleExportSave = () => {
    const json = exportSaveJson(savePayload);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gt4-bspec-save-day${career.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Importa e valida un file JSON di salvataggio sostituendo il payload in memoria
  const handleImportSaveFile = async (file: File) => {
    try {
      const text = await file.text();
      const restored = parseSaveJson(text);
      setSavePayload({
        ...restored,
        version: SAVE_SCHEMA_VERSION,
      });
      setImportFeedback({ type: 'ok', text: t.saveImported });
    } catch {
      setImportFeedback({ type: 'err', text: t.saveImportError });
    }
  };

  // Acquisto dal mercato dell'usato (conserva usura iniziale e rimuove l'annuncio comprato)
  const handleBuyUsedCar = (listing: UsedListing) => {
    if (!debug.infiniteCredits && career.credits < listing.priceCr) return;
    const newCar = createOwnedCarInstance(
      listing.carId,
      career.day,
      true,
      listing.initialOilHealth,
      listing.initialRigidityHealth,
    );
    newCar.wear.mileageKm = listing.mileageKm;

    setSavePayload((prev) => ({
      ...prev,
      career: applyInfiniteCreditsIfNeeded(
        {
          ...prev.career,
          credits: debug.infiniteCredits ? prev.career.credits : prev.career.credits - listing.priceCr,
          garage: [...prev.career.garage, newCar],
          activeCarInstanceId: newCar.instanceId,
          usedListings: prev.career.usedListings.filter((l) => l.listingId !== listing.listingId),
        },
        debug.infiniteCredits,
      ),
    }));
    showToast(t.carPurchased);
  };

  // Acquisto auto nuova dal concessionario ufficiale (olio e telaio al 100%)
  const handleBuyNewCar = (carId: string) => {
    const spec = getCarById(carId);
    if (!spec || (!debug.infiniteCredits && career.credits < spec.priceCr)) return;
    const newCar = createOwnedCarInstance(carId, career.day, false, 100, 100);

    setSavePayload((prev) => ({
      ...prev,
      career: applyInfiniteCreditsIfNeeded(
        {
          ...prev.career,
          credits: debug.infiniteCredits ? prev.career.credits : prev.career.credits - spec.priceCr,
          garage: [...prev.career.garage, newCar],
          activeCarInstanceId: newCar.instanceId,
        },
        debug.infiniteCredits,
      ),
    }));
    showToast(t.carPurchased);
  };

  // Imposta quale vettura del garage scende in pista
  const handleSelectActiveCar = (instanceId: string) => {
    setSavePayload((prev) => ({
      ...prev,
      career: {
        ...prev.career,
        activeCarInstanceId: instanceId,
      },
    }));
  };

  // Vendita auto dal garage con verifica di eventuale bancarotta residua
  const handleSellCar = (instanceId: string) => {
    const target = career.garage.find((c) => c.instanceId === instanceId);
    const spec = target ? getCarById(target.carId) : undefined;
    if (!target || !spec) return;

    const resale = calculateCarResaleValue(spec, target);
    const remainingGarage = career.garage.filter((c) => c.instanceId !== instanceId);
    const nextActiveId =
      career.activeCarInstanceId === instanceId
        ? remainingGarage[0]?.instanceId ?? null
        : career.activeCarInstanceId;

    const nextCareerBase = applyInfiniteCreditsIfNeeded(
      {
        ...career,
        credits: career.credits + resale,
        garage: remainingGarage,
        activeCarInstanceId: nextActiveId,
      },
      debug.infiniteCredits,
    );
    const bankrupt = !debug.noSnodoGameOver && isCareerBankrupt(nextCareerBase);

    setSavePayload((prev) => ({
      ...prev,
      career: {
        ...nextCareerBase,
        status: bankrupt ? 'gameover_bankrupt' : 'active',
        lastEndReason: bankrupt ? 'bankruptcy' : nextCareerBase.lastEndReason,
      },
    }));
  };

  // Installazione pezzo in officina sostituendo eventuali stadi inferiori dello stesso gruppo esclusivo
  const handleInstallPart = (part: TuningPart) => {
    if (!activeCar || (!debug.infiniteCredits && career.credits < part.priceCr)) return;
    const updatedPartIds = resolveInstalledPartsWithPreview(activeCar.installedPartIds, part);

    setSavePayload((prev) => ({
      ...prev,
      career: applyInfiniteCreditsIfNeeded(
        {
          ...prev.career,
          credits: debug.infiniteCredits ? prev.career.credits : prev.career.credits - part.priceCr,
          garage: prev.career.garage.map((c) =>
            c.instanceId === activeCar.instanceId ? { ...c, installedPartIds: updatedPartIds } : c,
          ),
        },
        debug.infiniteCredits,
      ),
    }));
  };

  // Esegue cambio olio, rigenerazione gomme o ripristino telaio a 100%
  const handlePerformMaintenance = (kind: 'oil' | 'tyres' | 'rigidity') => {
    if (!activeCar) return;
    const cost =
      kind === 'oil'
        ? OIL_CHANGE_CR
        : kind === 'tyres'
        ? TYRE_SERVICE_CR
        : RIGIDITY_REFRESH_CR;
    if (!debug.infiniteCredits && career.credits < cost) return;

    setSavePayload((prev) => ({
      ...prev,
      career: applyInfiniteCreditsIfNeeded(
        {
          ...prev.career,
          credits: debug.infiniteCredits ? prev.career.credits : prev.career.credits - cost,
          garage: prev.career.garage.map((c) => {
            if (c.instanceId !== activeCar.instanceId) return c;
            return {
              ...c,
              wear: {
                ...c.wear,
                oilHealth: kind === 'oil' ? 100 : c.wear.oilHealth,
                tyreHealth: kind === 'tyres' ? 100 : c.wear.tyreHealth,
                rigidityHealth: kind === 'rigidity' ? 100 : c.wear.rigidityHealth,
              },
            };
          }),
        },
        debug.infiniteCredits,
      ),
    }));
    showToast(t.maintenanceDone);
  };

  // Tentativo d'esame patente e salvataggio immediato del nuovo stato (compresa eventuale bancarotta)
  const handleAttemptExam = (exam: LicenceExam) => {
    const outcome = simulateLicenceExam(career, exam);
    setSavePayload((prev) => ({
      ...prev,
      career: applyInfiniteCreditsIfNeeded(
        debug.noSnodoGameOver && outcome.nextCareer.status === 'gameover_bankrupt'
          ? { ...outcome.nextCareer, status: 'active' }
          : outcome.nextCareer,
        debug.infiniteCredits,
      ),
    }));
    return outcome;
  };

  // Passo 1 della gara: calcola il risultato fisico/strategico da mostrare nel popup LiveRaceModal senza ancora salvarlo
  const handleRunRace = (event: RaceEvent, stageIndex: number, paceRisk: PaceRisk) => {
    return simulateEventStage(career, event, stageIndex, paceRisk, undefined, {
      noSnodoGameOver: debug.noSnodoGameOver,
    });
  };

  // Passo 2 della gara: applica definitivamente crediti, XP, usura e progressi allo stato solo quando la corsa termina o viene saltata
  const handleCommitRaceOutcome = (outcome: RaceSimulationOutput) => {
    setSavePayload((prev) => ({
      ...prev,
      career: applyInfiniteCreditsIfNeeded(outcome.nextCareer, debug.infiniteCredits),
    }));
  };

  // Abbandona il campionato in corso (con possibile Game Over KO se è uno Snodo)
  const handleAbandonChampionship = () => {
    if (!career.activeChampionship) return;
    const activeEvent = getEventById(career.activeChampionship.eventId);
    setSavePayload((prev) => ({
      ...prev,
      career: abandonChampionship(prev.career, activeEvent, {
        noSnodoGameOver: debug.noSnodoGameOver,
      }),
    }));
  };

  if (screen === 'title') {
    return (
      <TitleScreen
        t={t}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        career={career}
        meta={meta}
        hasExistingProgress={hasExistingProgress && career.status === 'active'}
        onStartOrContinue={() => {
          if (career.status !== 'active') {
            handleStartNewCareer();
          } else {
            setScreen('playing');
          }
        }}
        onStartNewCareer={handleStartNewCareer}
        onExportSave={handleExportSave}
        onImportSaveFile={handleImportSaveFile}
        importFeedback={importFeedback}
      />
    );
  }

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#D9DDE4] dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Barra superiore fissa con crediti, giorno, auto attiva e accessi rapidi */}
      <TopHudBar
        t={t}
        language={language}
        onToggleLanguage={() => handleChangeLanguage(language === 'it' ? 'en' : 'it')}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeCarLabel={activeCarLabel}
        activeCarPp={activeCarStats ? activeCarStats.pp : null}
        credits={career.credits}
        infiniteCredits={debug.infiniteCredits}
        day={career.day}
        onOpenGarage={() => {
          if (career.status !== 'active') return;
          setView((v) => (v.kind === 'garage' ? { kind: 'none' } : { kind: 'garage' }));
        }}
        onOpenSettings={() => {
          if (career.status !== 'active') return;
          setView((v) => (v.kind === 'settings' ? { kind: 'none' } : { kind: 'settings' }));
        }}
      />

      {/* Mantiene WorldMap sempre montata (nascosta via CSS) per preservare posizione pan e zoom tra un menu e l'altro */}
      <div
        className={
          career.status === 'active' && view.kind === 'none'
            ? 'flex-1 flex flex-col overflow-hidden'
            : 'hidden'
        }
      >
        <WorldMap
          t={t}
          language={language}
          isDark={isDark}
          mapStyle={mapStyle}
          unlockAllInvites={debug.unlockAllInvites}
          day={career.day}
          phase={career.phase}
          garageCount={career.garage.length}
          invites={career.invites}
          completedCount={career.completedEventIds.length}
          onOpenGarage={() => setView({ kind: 'garage' })}
          onOpenUsedMarket={() => setView({ kind: 'used' })}
          onOpenDealership={(country) => setView({ kind: 'country', country })}
          onOpenTuning={() => setView({ kind: 'tuning' })}
          onOpenLicences={() => setView({ kind: 'licences' })}
          onOpenEventHall={(hallId) => setView({ kind: 'hall', hallId })}
        />
      </div>

      {/* Banner di notifica non invasivo */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Viste a schermo intero dei vari hub di carriera */}
      {career.status === 'active' && view.kind === 'garage' && (
        <GarageModal
          t={t}
          language={language}
          career={career}
          meta={meta}
          onSelectActiveCar={handleSelectActiveCar}
          onSellCar={handleSellCar}
          onGoToUsedMarket={() => setView({ kind: 'used' })}
          onGoToTuning={() => setView({ kind: 'tuning' })}
          onClose={() => setView({ kind: 'none' })}
        />
      )}

      {career.status === 'active' && view.kind === 'used' && (
        <DealershipModal
          mode="used"
          t={t}
          language={language}
          career={career}
          unlockAllInvites={debug.unlockAllInvites}
          onSelectDestination={setView}
          onBuyUsedCar={handleBuyUsedCar}
          onBuyNewCar={handleBuyNewCar}
          onClose={() => setView({ kind: 'none' })}
        />
      )}

      {career.status === 'active' && view.kind === 'country' && (
        <DealershipModal
          mode="country"
          country={view.country}
          t={t}
          language={language}
          career={career}
          unlockAllInvites={debug.unlockAllInvites}
          onSelectDestination={setView}
          onBuyUsedCar={handleBuyUsedCar}
          onBuyNewCar={handleBuyNewCar}
          onClose={() => setView({ kind: 'none' })}
        />
      )}

      {career.status === 'active' && view.kind === 'tuning' && (
        <TuningModal
          t={t}
          language={language}
          career={career}
          onInstallPart={handleInstallPart}
          onPerformMaintenance={handlePerformMaintenance}
          onClose={() => setView({ kind: 'none' })}
        />
      )}

      {career.status === 'active' && view.kind === 'licences' && (
        <LicenceModal
          t={t}
          language={language}
          career={career}
          onAttemptExam={handleAttemptExam}
          onClose={() => setView({ kind: 'none' })}
        />
      )}

      {/* Resta montata anche mentre LiveRaceModal è aperta su uno Snodo KO così il giocatore legge prima il report */}
      {(career.status === 'active' || isLiveRaceOpen) && view.kind === 'hall' && (
        <EventHallModal
          hallId={view.hallId}
          t={t}
          language={language}
          isDark={isDark}
          unlockAllEvents={debug.unlockAllEvents}
          career={career}
          onSelectHall={(hallId) => setView({ kind: 'hall', hallId })}
          onRunRace={handleRunRace}
          onCommitRace={handleCommitRaceOutcome}
          onLiveRaceOpenChange={setIsLiveRaceOpen}
          onAbandonChampionship={handleAbandonChampionship}
          onClose={() => setView({ kind: 'none' })}
        />
      )}

      {career.status === 'active' && view.kind === 'settings' && (
        <SettingsModal
          t={t}
          language={language}
          onChangeLanguage={handleChangeLanguage}
          theme={theme}
          onChangeTheme={handleChangeTheme}
          mapStyle={mapStyle}
          onChangeMapStyle={handleChangeMapStyle}
          debug={debug}
          onToggleDebugFlag={handleToggleDebugFlag}
          onAddDebugCredits={handleAddDebugCredits}
          onUnlockAllLicences={handleUnlockAllLicences}
          onBoostDriver={handleBoostDriver}
          onFillGarageAllCars={handleFillGarageAllCars}
          onAdvanceDays={handleAdvanceDays}
          onRepairActiveCar={handleRepairActiveCar}
          hasActiveCar={Boolean(activeCar)}
          onExportSave={handleExportSave}
          onImportSaveFile={handleImportSaveFile}
          onReturnToTitle={() => setScreen('title')}
          onResetCareer={handleStartNewCareer}
          onClose={() => setView({ kind: 'none' })}
          importFeedback={importFeedback}
        />
      )}

      {/* Modale Game Over mostrata solo dopo che il giocatore chiude l'eventuale popup gara */}
      {career.status !== 'active' && !isLiveRaceOpen && (
        <GameOverModal
          t={t}
          career={career}
          meta={meta}
          onStartNewRun={handleStartNewCareer}
        />
      )}
    </div>
  );
}

