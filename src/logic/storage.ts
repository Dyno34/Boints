import { getCarById } from '../data/carsCatalog';
import { generateUsedListings } from './market';
import { createDefaultCarSetup } from './physics';
import { CareerState, DebugFlags, Language, MapStyle, MetaProgression, OwnedCar, SaveFilePayload } from './types';

// Chiave di archiviazione in localStorage, versione dello schema salvataggio e crediti iniziali.
export const SAVE_STORAGE_KEY = 'gt4_bspec_career_save_v1';
export const SAVE_SCHEMA_VERSION = 1;
export const STARTING_CREDITS_CR = 10000;

// Flag debug/sandbox disattivati di default per la modalità carriera standard.
export const DEFAULT_DEBUG_FLAGS: DebugFlags = {
  infiniteCredits: false,
  unlockAllEvents: false,
  unlockAllInvites: false,
  noSnodoGameOver: false,
};

// Crea la struttura iniziale della meta-progressione persistente tra una run e l'altra.
export function createInitialMeta(): MetaProgression {
  return {
    totalRuns: 0,
    bestPhaseReached: 1,
    unlockedMilestones: [],
    runHistory: [],
  };
}

// Inizializza una nuova run roguelike dal Giorno 1 con 10.000 Cr., garage vuoto e pilota livello 1.
export function createNewCareer(): CareerState {
  return {
    runId: `run_${Date.now().toString(36)}`,
    day: 1,
    phase: 1,
    credits: STARTING_CREDITS_CR,
    activeCarInstanceId: null,
    garage: [],
    driver: {
      name: 'B-Spec Driver #1',
      level: 1,
      xp: 0,
      xpToNext: 120,
      skill: 18,
      consistency: 22,
      overtake: 18,
      dirtSnowMastery: 15,
      racesEntered: 0,
      racesWon: 0,
    },
    licences: [],
    completedEventIds: [],
    stageBestPositions: {},
    activeChampionship: null,
    invites: [],
    usedMarketSeedDay: 1,
    usedListings: generateUsedListings(1), // Genera lo stock usato garantendo 2 auto sotto 10.000 Cr.
    status: 'active',
  };
}

// Costruisce il payload completo di salvataggio (preferenze UI + carriera + meta-progressione).
export function createDefaultSavePayload(language: Language = 'it'): SaveFilePayload {
  return {
    version: SAVE_SCHEMA_VERSION,
    language,
    theme: 'light',
    mapStyle: 'gt4_classic',
    debug: { ...DEFAULT_DEBUG_FLAGS },
    career: createNewCareer(),
    meta: createInitialMeta(),
  };
}

// Registra una sola volta la chiusura della run (KO Snodo, bancarotta o vittoria) nello storico meta.
export function recordRunEnd(
  meta: MetaProgression,
  career: CareerState,
  reason: 'snodo_ko' | 'bankruptcy' | 'victory',
): MetaProgression {
  // Evita di registrare due volte la stessa run se lo stato viene rivalutato.
  const alreadyRecorded = meta.runHistory.some((r) => r.runId === career.runId);
  if (alreadyRecorded) return meta;

  // Aggiorna i traguardi permanenti raggiunti in carriera.
  const milestones = new Set(meta.unlockedMilestones);
  if (career.phase >= 2) milestones.add('phase_2_clubman');
  if (career.phase >= 3) milestones.add('phase_3_pro');
  if (career.phase >= 4) milestones.add('phase_4_gtworld');
  if (career.driver.racesWon >= 5) milestones.add('five_wins');

  return {
    totalRuns: meta.totalRuns + 1,
    bestPhaseReached: Math.max(meta.bestPhaseReached, career.phase),
    unlockedMilestones: Array.from(milestones),
    runHistory: [
      {
        runId: career.runId,
        endedDay: career.day,
        phaseReached: career.phase,
        reason,
        driverLevel: career.driver.level,
        racesWon: career.driver.racesWon,
        finalCredits: career.credits,
      },
      // Mantiene in cronologia le ultime 15 run per contenere la dimensione del salvataggio.
      ...meta.runHistory.slice(0, 14),
    ],
  };
}

// Carica e valida il salvataggio da localStorage; ricade su una carriera nuova in caso di assenza o errore.
export function loadSaveState(): SaveFilePayload {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultSavePayload('it');
    }
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSavePayload('it');
    return parseSaveJson(raw);
  } catch {
    return createDefaultSavePayload('it');
  }
}

// Persiste il payload serializzato in localStorage ignorando eventuali errori di quota browser.
export function saveState(payload: SaveFilePayload): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignora silenziosamente eventuali blocchi di storage (es. modalita privata restrittiva).
  }
}

// Esporta il salvataggio formattato in JSON leggibile per backup/importazione manuale.
export function exportSaveJson(payload: SaveFilePayload): string {
  return JSON.stringify(payload, null, 2);
}

// Analizza e normalizza un file JSON di salvataggio garantendo compatibilita anche con versioni precedenti.
export function parseSaveJson(rawJson: string): SaveFilePayload {
  const parsed = JSON.parse(rawJson) as Partial<SaveFilePayload>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid save file format.');
  }
  // Verifica la presenza dei campi minimi indispensabili della carriera.
  if (
    !parsed.career ||
    typeof parsed.career.credits !== 'number' ||
    !Array.isArray(parsed.career.garage) ||
    !parsed.career.driver
  ) {
    throw new Error('Save file missing career data.');
  }

  // Normalizza lingua, tema, stile mappa e flag debug contro valori non validi.
  const language: Language = parsed.language === 'en' ? 'en' : 'it';
  const theme = parsed.theme === 'dark' ? 'dark' : 'light';
  const validMapStyles: MapStyle[] = ['gt4_classic', 'gt7_topographic', 'gt2_blueprint', 'txr_highway'];
  const mapStyle: MapStyle =
    parsed.mapStyle && validMapStyles.includes(parsed.mapStyle) ? parsed.mapStyle : 'gt4_classic';
  const debug: DebugFlags = {
    infiniteCredits: Boolean(parsed.debug?.infiniteCredits),
    unlockAllEvents: Boolean(parsed.debug?.unlockAllEvents),
    unlockAllInvites: Boolean(parsed.debug?.unlockAllInvites),
    noSnodoGameOver: Boolean(parsed.debug?.noSnodoGameOver),
  };
  const meta: MetaProgression =
    parsed.meta && Array.isArray(parsed.meta.runHistory)
      ? parsed.meta
      : createInitialMeta();

  const migratedGarage: OwnedCar[] = parsed.career.garage.map((car) => {
    const spec = getCarById(car.carId);
    const defaultSetup = spec ? createDefaultCarSetup(spec) : undefined;
    return {
      ...car,
      installedPartIds: Array.isArray(car.installedPartIds) ? car.installedPartIds : [],
      setup:
        car.setup && defaultSetup
          ? { ...defaultSetup, ...car.setup }
          : (car.setup ?? defaultSetup),
      savedSetups: Array.isArray(car.savedSetups) ? car.savedSetups : [],
    };
  });

  return {
    version: typeof parsed.version === 'number' ? parsed.version : SAVE_SCHEMA_VERSION,
    language,
    theme,
    mapStyle,
    debug,
    career: {
      // Usa createNewCareer() come base per riempire eventuali nuovi campi introdotti successivamente.
      ...createNewCareer(),
      ...parsed.career,
      garage: migratedGarage,
      stageBestPositions:
        parsed.career.stageBestPositions && typeof parsed.career.stageBestPositions === 'object'
          ? parsed.career.stageBestPositions
          : {},
      activeChampionship: parsed.career.activeChampionship ?? null,
      usedListings:
        Array.isArray(parsed.career.usedListings) && parsed.career.usedListings.length > 0
          ? parsed.career.usedListings
          : generateUsedListings(parsed.career.day ?? 1),
    },
    meta,
  };
}
