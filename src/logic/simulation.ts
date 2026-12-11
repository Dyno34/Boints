import { getCarById, getCarCatalog } from '../data/carsCatalog';
import { getCountryRegion } from '../data/countries';
import { LICENCE_ORDER } from '../data/licences';
import { getTrackById } from '../data/tracks';
import { evaluateRaceDebrief } from './debrief';
import { createOwnedCarInstance, generateUsedListings, pickRandomPrizeCar, USED_ROTATION_DAYS } from './market';
import {
  computeLapSpeedProfile,
  deriveRivalPhysicsInputs,
  deriveTrackPhysicsProfile,
  evaluateVehicleDynamics,
} from './physics';
import { buildTrackGeometry } from './trackGeometry';
import { computeEffectiveStats } from './tuning';
import {
  ActiveChampionshipState,
  BrandInvite,
  CareerState,
  CarSpec,
  ChampionshipRival,
  ChampionshipStandingRow,
  DriverProfile,
  EffectiveCarStats,
  EventStage,
  LicenceCode,
  LicenceExam,
  OwnedCar,
  PaceRisk,
  RaceCompetitorResult,
  RaceEvent,
  RaceResult,
  RaceTimeline,
} from './types';

// Tabella punteggi GT4 assegnati dal 1° al 6° posto nei campionati a tappe
export const CHAMPIONSHIP_POINTS_TABLE = [10, 6, 4, 3, 2, 1] as const;

// Funzione di utilità per bloccare un numero nell'intervallo [min, max]
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Applica gli XP guadagnati al pilota B-Spec gestendo eventuali passaggi di livello multipli (fino a Lv. 50)
 * e incrementando automaticamente abilità, costanza, sorpasso e padronanza su sterrato/neve.
 */
export function applyDriverXp(
  driver: DriverProfile,
  xpGained: number,
): { nextDriver: DriverProfile; leveledUp: boolean } {
  let xp = driver.xp + Math.max(0, Math.round(xpGained));
  let level = driver.level;
  let xpToNext = driver.xpToNext;
  let skill = driver.skill;
  let consistency = driver.consistency;
  let overtake = driver.overtake;
  let dirtSnowMastery = driver.dirtSnowMastery;
  let leveledUp = false;

  // Scala di livello finché gli XP accumulati superano la soglia xpToNext
  while (xp >= xpToNext && level < 50) {
    xp -= xpToNext;
    level += 1;
    leveledUp = true;
    xpToNext = Math.round(120 + level * 48);
    skill = clamp(skill + 4, 1, 100);
    consistency = clamp(consistency + 3, 1, 100);
    overtake = clamp(overtake + 3, 1, 100);
    dirtSnowMastery = clamp(dirtSnowMastery + 3, 1, 100);
  }

  return {
    nextDriver: {
      ...driver,
      level,
      xp,
      xpToNext,
      skill,
      consistency,
      overtake,
      dirtSnowMastery,
    },
    leveledUp,
  };
}

/**
 * Controlla se il pilota possiede già livello e skill minimi per affrontare un esame patente.
 */
export function canAttemptLicence(
  driver: DriverProfile,
  exam: LicenceExam,
): { ready: boolean; levelMet: boolean; skillMet: boolean } {
  const levelMet = driver.level >= exam.minPilotLevel;
  const skillMet = driver.skill >= exam.minSkill;
  return {
    ready: levelMet && skillMet,
    levelMet,
    skillMet,
  };
}

export interface LicenceAttemptOutcome {
  passed: boolean;
  alreadyOwned: boolean;
  insufficientFunds: boolean;
  nextCareer: CareerState;
  xpEarned: number;
  leveledUp: boolean;
}

/**
 * Esame patente B-Spec basato su rischio economico:
 * - Richiede una tassa d'iscrizione anticipata (entryFeeCr).
 * - Se il pilota è sotto il livello o la skill minimi, l'esame fallisce: tassa PERSA e 0 XP.
 * - Se i requisiti sono soddisfatti, l'esame è superato: tassa rimborsata, XP e patente assegnati.
 */
export function simulateLicenceExam(career: CareerState, exam: LicenceExam): LicenceAttemptOutcome {
  // Evita di ri-eseguire l'esame se la patente è già in possesso
  if (career.licences.includes(exam.code)) {
    return {
      passed: true,
      alreadyOwned: true,
      insufficientFunds: false,
      nextCareer: career,
      xpEarned: 0,
      leveledUp: false,
    };
  }

  // Blocca il tentativo se i crediti non coprono la tassa d'iscrizione
  if (career.credits < exam.entryFeeCr) {
    return {
      passed: false,
      alreadyOwned: false,
      insufficientFunds: true,
      nextCareer: career,
      xpEarned: 0,
      leveledUp: false,
    };
  }

  const readiness = canAttemptLicence(career.driver, exam);
  // Ogni tentativo d'esame avanza la carriera di 1 giorno ed eventualmente aggiorna il mercato usato
  const nextDay = career.day + 1;
  const shouldRefreshMarket =
    Math.floor((nextDay - 1) / USED_ROTATION_DAYS) !==
    Math.floor((career.day - 1) / USED_ROTATION_DAYS);
  const usedListings = shouldRefreshMarket ? generateUsedListings(nextDay) : career.usedListings;

  if (!readiness.ready) {
    // Fallimento automatico: scala la tassa dai crediti, 0 XP, e verifica eventuale bancarotta
    const creditsAfter = career.credits - exam.entryFeeCr;
    const nextCareerBase: CareerState = {
      ...career,
      day: nextDay,
      credits: creditsAfter,
      usedMarketSeedDay: shouldRefreshMarket ? nextDay : career.usedMarketSeedDay,
      usedListings,
    };
    const bankrupt = isCareerBankrupt(nextCareerBase);
    return {
      passed: false,
      alreadyOwned: false,
      insufficientFunds: false,
      nextCareer: {
        ...nextCareerBase,
        status: bankrupt ? 'gameover_bankrupt' : nextCareerBase.status,
        lastEndReason: bankrupt ? 'bankruptcy' : nextCareerBase.lastEndReason,
      },
      xpEarned: 0,
      leveledUp: false,
    };
  }

  // Superamento: crediti invariati (tassa rimborsata), XP applicati e patente aggiunta
  const { nextDriver, leveledUp } = applyDriverXp(career.driver, exam.rewardXp);
  const nextCareer: CareerState = {
    ...career,
    day: nextDay,
    credits: career.credits, // Tassa pagata e immediatamente rimborsata al superamento
    driver: nextDriver,
    licences: [...career.licences, exam.code],
    usedMarketSeedDay: shouldRefreshMarket ? nextDay : career.usedMarketSeedDay,
    usedListings,
  };

  return {
    passed: true,
    alreadyOwned: false,
    insufficientFunds: false,
    nextCareer,
    xpEarned: exam.rewardXp,
    leveledUp,
  };
}

export interface RegulationCheckResult {
  eligible: boolean;
  reasonsIt: string[];
  reasonsEn: string[];
}

// Verifica se il giocatore possiede almeno una patente di grado uguale o superiore a quello richiesto
export function hasLicence(
  ownedLicences: Exclude<LicenceCode, 'NONE'>[],
  required: LicenceCode,
): boolean {
  if (required === 'NONE') return true;
  const reqOrder = LICENCE_ORDER[required];
  return ownedLicences.some((lic) => LICENCE_ORDER[lic] >= reqOrder);
}

/**
 * Controlla fase carriera, patente, auto attiva e tutti i vincoli tecnici di un evento
 * (CV massimi, peso minimo, PP max, trazione, nazione costruttore e gomme speciali).
 */
export function checkRegulations(
  carSpec: CarSpec | undefined,
  stats: EffectiveCarStats | undefined,
  event: RaceEvent,
  career: CareerState,
  options?: { unlockAllEvents?: boolean },
): RegulationCheckResult {
  const reasonsIt: string[] = [];
  const reasonsEn: string[] = [];
  const unlockAll = Boolean(options?.unlockAllEvents);

  if (!unlockAll && career.phase < event.phaseRequired) {
    reasonsIt.push(`Richiede Fase Carriera ${event.phaseRequired}`);
    reasonsEn.push(`Requires Career Phase ${event.phaseRequired}`);
  }

  if (!unlockAll && !hasLicence(career.licences, event.requiredLicence)) {
    reasonsIt.push(`Richiede Patente ${event.requiredLicence}`);
    reasonsEn.push(`Requires Licence ${event.requiredLicence}`);
  }

  if (!carSpec || !stats) {
    reasonsIt.push('Nessuna auto selezionata nel Garage');
    reasonsEn.push('No active car selected in Garage');
    return { eligible: false, reasonsIt, reasonsEn };
  }

  if (!unlockAll) {
    const reg = event.regulations;
    if (reg?.allowedCategories && !reg.allowedCategories.includes(carSpec.category)) {
      const allowedIt = reg.allowedCategories
        .map((c) => (c === 'race' ? 'Auto da Corsa' : 'Auto Stradali'))
        .join(' / ');
      const allowedEn = reg.allowedCategories
        .map((c) => (c === 'race' ? 'Race Cars' : 'Road Cars'))
        .join(' / ');
      const currentIt = carSpec.category === 'race' ? 'Auto da Corsa' : 'Auto Stradale';
      const currentEn = carSpec.category === 'race' ? 'Race Car' : 'Road Car';
      reasonsIt.push(`Ammesse solo ${allowedIt} (auto attuale: ${currentIt})`);
      reasonsEn.push(`Restricted to ${allowedEn} (current car: ${currentEn})`);
    }
    if (reg?.maxHp !== undefined && stats.powerHp > reg.maxHp) {
      reasonsIt.push(`Potenza massima consentita: ${reg.maxHp} CV (hai ${stats.powerHp} CV)`);
      reasonsEn.push(`Max allowed power: ${reg.maxHp} HP (car has ${stats.powerHp} HP)`);
    }
    if (reg?.minWeightKg !== undefined && stats.weightKg < reg.minWeightKg) {
      reasonsIt.push(`Peso minimo consentito: ${reg.minWeightKg} kg`);
      reasonsEn.push(`Minimum weight required: ${reg.minWeightKg} kg`);
    }
    if (reg?.maxPp !== undefined && stats.pp > reg.maxPp) {
      reasonsIt.push(`Limite massimo ${reg.maxPp} PP (auto a ${stats.pp} PP)`);
      reasonsEn.push(`Max limit ${reg.maxPp} PP (car is ${stats.pp} PP)`);
    }
    if (reg?.allowedDrivetrains && !reg.allowedDrivetrains.includes(carSpec.drivetrain)) {
      reasonsIt.push(`Solo trazione ${reg.allowedDrivetrains.join('/')}`);
      reasonsEn.push(`Drivetrain restricted to ${reg.allowedDrivetrains.join('/')}`);
    }
    if (reg?.allowedCountries && !reg.allowedCountries.includes(carSpec.country)) {
      reasonsIt.push(`Costruttore non ammesso (${carSpec.country})`);
      reasonsEn.push(`Manufacturer country not eligible (${carSpec.country})`);
    }
    if (reg?.allowedRegions && !reg.allowedRegions.includes(getCountryRegion(carSpec.country))) {
      reasonsIt.push(`Area geografica non ammessa (${carSpec.country})`);
      reasonsEn.push(`Manufacturer region not eligible (${carSpec.country})`);
    }
    if (reg?.requiredSurfaceTyre === 'dirt' && !stats.hasDirtTyres) {
      reasonsIt.push('Richiede Gomme da Ghiaia / Rally (GT Auto)');
      reasonsEn.push('Requires Dirt / Gravel tyres (GT Auto)');
    }
    if (reg?.requiredSurfaceTyre === 'snow' && !stats.hasSnowTyres) {
      reasonsIt.push('Richiede Gomme da Neve Chiodate (GT Auto)');
      reasonsEn.push('Requires Studded Snow tyres (GT Auto)');
    }
  }

  return {
    eligible: reasonsIt.length === 0,
    reasonsIt,
    reasonsEn,
  };
}

/**
 * Scala XP anti-cheat: confronta i PP dell'auto del giocatore con il rivale più veloce in griglia
 * (+25 PP di tolleranza) riducendo progressivamente gli XP pilota fino a un minimo del 20%.
 */
export function computeAntiCheatXpFactor(carPp: number, rivalPps: number[]): number {
  const referenceRivalPp = rivalPps.length > 0 ? Math.max(...rivalPps) : carPp;
  const excessPp = carPp - referenceRivalPp;
  if (excessPp <= 25) return 1.0;
  const penalty = (excessPp - 25) / 175;
  return Number(clamp(1.0 - penalty, 0.2, 1.0).toFixed(2));
}

// Determina se il giocatore è in bancarotta (crediti negativi o nessuna auto né soldi per la più economica)
export function isCareerBankrupt(career: CareerState): boolean {
  if (career.credits < 0) return true;
  if (career.garage.length === 0) {
    const cheapestUsed = career.usedListings.reduce(
      (min, item) => Math.min(min, item.priceCr),
      Infinity,
    );
    return career.credits < cheapestUsed;
  }
  return false;
}

export interface RaceSimulationOutput {
  nextCareer: CareerState;
  result: RaceResult;
  leveledUp: boolean;
}

// Un evento `series_top3` risulta completato solo quando tutte le sue gare hanno almeno un podio (<= 3°)
export function isSeriesCompleted(
  event: RaceEvent,
  stageBestPositions: Record<string, number>,
): boolean {
  if (event.stages.length === 0) return false;
  return event.stages.every((st) => {
    const best = stageBestPositions[st.id];
    return typeof best === 'number' && best <= 3;
  });
}

// Costruisce i 5 avversari IA dell'evento preservando il loro PP interno (nascosto al giocatore)
function createChampionshipRivals(event: RaceEvent): ChampionshipRival[] {
  return event.rivals.map((rival, idx) => ({
    id: `${event.id}_rival_${idx + 1}`,
    name: rival.name,
    carLabel: rival.carLabel,
    pp: rival.pp,
    points: 0,
  }));
}

/**
 * Costruisce la classifica ordinata del campionato combinando il giocatore e i 5 rivali
 * (a parità di punti favorisce il giocatore o l'ultimo piazzamento migliore).
 */
export function getChampionshipStandings(
  champ: ActiveChampionshipState,
  playerCarLabel: string,
  playerLastPos?: number,
  rivalLastPositions?: Record<string, number>,
): ChampionshipStandingRow[] {
  const rows: ChampionshipStandingRow[] = [
    {
      isPlayer: true,
      name: 'B-Spec Driver',
      carLabel: playerCarLabel,
      points: champ.playerPoints,
      lastRoundPos: playerLastPos,
    },
    ...champ.rivals.map((r) => ({
      isPlayer: false,
      name: r.name,
      carLabel: r.carLabel,
      points: r.points,
      lastRoundPos: rivalLastPositions?.[r.id],
    })),
  ];

  return rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
    return (a.lastRoundPos ?? 9) - (b.lastRoundPos ?? 9);
  });
}

/**
 * Annulla il campionato attivo: se si tratta di uno Snodo obbligatorio e non è attivo il debug,
 * fa scattare immediatamente il Game Over KO.
 */
export function abandonChampionship(
  career: CareerState,
  event: RaceEvent | undefined,
  options?: { noSnodoGameOver?: boolean },
): CareerState {
  if (!career.activeChampionship) return career;
  const isSnodoKo = Boolean(event?.isSnodo) && !options?.noSnodoGameOver;
  return {
    ...career,
    activeChampionship: null,
    status: isSnodoKo ? 'gameover_ko' : career.status,
    lastEndReason: isSnodoKo && event ? `snodo_ko:${event.id}` : career.lastEndReason,
  };
}

/**
 * Esegue la simulazione completa B-Spec per una singola gara/tappa di un evento:
 * - `series_top3`: ogni tappa è giocabile liberamente; finire nei primi 3 la sblocca.
 *   Completarle tutte assegna bonus completamento, eventuale invito e auto premio.
 * - `championship`: round sequenziali con punteggi GT4 (10-6-4-3-2-1); il 1° posto finale
 *   assegna il titolo e fa avanzare gli Snodi di carriera.
 */
export function simulateEventStage(
  career: CareerState,
  event: RaceEvent,
  stageIndex: number,
  paceRisk: PaceRisk,
  rolls?: { weather?: number; mistake?: number; variance?: number; prizeCar?: number },
  options?: { noSnodoGameOver?: boolean },
): RaceSimulationOutput {
  // Recupera auto attiva, specifiche catalogo e statistiche effettive (tuning + usura)
  const activeOwned: OwnedCar | undefined = career.garage.find(
    (c) => c.instanceId === career.activeCarInstanceId,
  );
  const carSpec = activeOwned ? getCarById(activeOwned.carId) : undefined;
  const stats = activeOwned && carSpec ? computeEffectiveStats(carSpec, activeOwned) : undefined;

  if (!activeOwned || !carSpec || !stats) {
    throw new Error('Cannot start race without an active car.');
  }

  // Nei campionati forza l'indice del round corrente salvato in activeChampionship
  const safeStageIdx =
    event.format === 'championship' &&
    career.activeChampionship &&
    career.activeChampionship.eventId === event.id
      ? clamp(career.activeChampionship.currentStageIndex, 0, Math.max(0, event.stages.length - 1))
      : clamp(stageIndex, 0, Math.max(0, event.stages.length - 1));

  const stage: EventStage = event.stages[safeStageIdx];
  const track = getTrackById(stage.trackId);
  const trackGeometry = buildTrackGeometry(track);

  // Estrazioni casuali (o iniettate dai test unitari per verifica deterministica)
  const weatherRoll = rolls?.weather ?? Math.random();
  const mistakeRoll = rolls?.mistake ?? Math.random();
  const varianceRoll = rolls?.variance ?? Math.random();
  const prizeRoll = rolls?.prizeCar ?? Math.random();

  // Prepara la griglia dei 5 rivali dell'evento (riutilizzando quelli del campionato attivo se in corso)
  const defaultRivals = createChampionshipRivals(event);
  const baseChamp: ActiveChampionshipState | null =
    event.format === 'championship'
      ? career.activeChampionship && career.activeChampionship.eventId === event.id
        ? {
            ...career.activeChampionship,
            rivals: career.activeChampionship.rivals.map((r, idx) => ({
              ...r,
              pp: typeof r.pp === 'number' ? r.pp : (event.rivals[idx]?.pp ?? 400),
            })),
          }
        : {
            eventId: event.id,
            currentStageIndex: 0,
            playerPoints: 0,
            roundPositions: [],
            rivals: defaultRivals,
          }
      : null;

  const activeRivals = baseChamp ? baseChamp.rivals : defaultRivals;
  const rivalPps = activeRivals.map((r) => r.pp);

  // Condizione pista bagnata (esplicita o per probabilità pioggia sull'asfalto)
  const isWetRace =
    stage.surface === 'wet' || (stage.surface === 'tarmac' && weatherRoll < stage.rainChance);

  // Bonus ritmo e probabilità base di errore in base all'ordine di passo B-Spec
  const paceBonusMap: Record<PaceRisk, number> = {
    cautious: -8,
    standard: 0,
    push: 11,
    overtake: 20,
  };
  const baseMistakeChanceMap: Record<PaceRisk, number> = {
    cautious: 0.01,
    standard: 0.04,
    push: 0.14,
    overtake: 0.28,
  };

  // Valutazione unificata della fisica dinamica del veicolo rispetto a pista, setup e condizioni
  const dynamics = evaluateVehicleDynamics({
    carSpec,
    ownedCar: activeOwned,
    stats,
    track,
    geometry: trackGeometry,
    surface: stage.surface,
    isWetRace,
    paceRisk,
  });
  const trackProfile = deriveTrackPhysicsProfile(track, trackGeometry);

  // Punteggio superficie/tracciato in base a fondo (dirt/snow/wet/tarmac), geometria e dinamica veicolo
  let surfaceScore = 0;
  if (stage.surface === 'dirt') {
    const dtBonus = carSpec.drivetrain === '4WD' ? 24 : -10;
    surfaceScore =
      (dynamics.midCornerGrip - 75) * 0.78 +
      dtBonus +
      (career.driver.dirtSnowMastery - 25) * 0.4;
  } else if (stage.surface === 'snow') {
    const dtBonus = carSpec.drivetrain === '4WD' ? 28 : -14;
    surfaceScore =
      (dynamics.midCornerGrip - 65) * 0.82 +
      dtBonus +
      (career.driver.dirtSnowMastery - 25) * 0.45;
  } else if (isWetRace) {
    const dtBonus = carSpec.drivetrain === '4WD' ? 14 : 0;
    surfaceScore =
      (dynamics.midCornerGrip - 95) * 0.72 +
      dtBonus +
      (career.driver.consistency - 20) * 0.35;
  } else {
    const cornerWeight = Math.max(track.corneringDemand, trackGeometry.cornerRatio * 0.9);
    const handlingDelta = (dynamics.midCornerGrip - 96) * 1.05 * cornerWeight;
    const shiftBonus = (360 - stats.shiftTimeMs) * 0.04;
    surfaceScore = handlingDelta + shiftBonus;
  }

  // Modulazione fisica unificata: profilo di velocità in curva/staccata su geometria reale + rapporti + turbo
  const playerLapProfile = computeLapSpeedProfile({
    track,
    geometry: trackGeometry,
    topSpeedKmh: dynamics.realTopSpeedKmh,
    accelScore: dynamics.accelerationScore,
    midCornerGrip: dynamics.midCornerGrip,
    brakingStability: dynamics.brakingStability,
    cornerExitTraction: dynamics.cornerExitTraction,
    turboLagPenalty: dynamics.turboLagPenalty,
    isWetRace,
  });
  const baselineLapProfile = computeLapSpeedProfile({
    track,
    geometry: trackGeometry,
    ...deriveRivalPhysicsInputs(stats.pp, isWetRace, stage.surface, 1),
  });
  const corneringLapDelta = clamp(
    ((baselineLapProfile.lapTimeSec - playerLapProfile.lapTimeSec) /
      Math.max(15, baselineLapProfile.lapTimeSec)) *
      220,
    -28,
    28,
  );

  const gearingDelta = (dynamics.gearingMatchScore - 88) * 0.24;
  const brakingDelta = (dynamics.brakingStability - 65) * 0.14 * trackProfile.brakingDemand;
  const straightDelta = (dynamics.realTopSpeedKmh - stats.topSpeedKmh) * 0.22 * trackProfile.straightDemand;
  const lagPenaltyScore = dynamics.turboLagPenalty * 0.35 * trackProfile.lowSpeedCornerDemand;
  const physicsNetDelta =
    corneringLapDelta + gearingDelta + brakingDelta + straightDelta - lagPenaltyScore;

  // Contributo del pilota (abilità, sorpasso e divario rispetto al livello consigliato)
  const driverScore =
    (career.driver.skill - 20) * 0.45 +
    (career.driver.overtake - 20) * 0.25 +
    (career.driver.level - event.recommendedDriverLevel) * 4.5;

  // Probabilità finale di testacoda/errore aggravata da pioggia, frenata instabile e telaio stanco
  let mistakeProb = baseMistakeChanceMap[paceRisk];
  if (isWetRace) mistakeProb += 0.07;
  if (activeOwned.wear.rigidityHealth < 40) mistakeProb += 0.09;
  if (dynamics.brakingStability < 45) mistakeProb += 0.06;
  mistakeProb -= (career.driver.consistency - 20) * 0.0022;
  mistakeProb = clamp(mistakeProb, 0.005, 0.55);

  const hadMistakeOrDnf = mistakeRoll < mistakeProb;
  const mistakePenalty = hadMistakeOrDnf ? 48 : 0;

  // Confronta direttamente il punteggio prestazionale del giocatore contro i PP reali dei 5 rivali
  const deterministicSeed = typeof rolls?.variance === 'number';
  const variance = (varianceRoll - 0.5) * 14;
  const playerScore =
    stats.pp +
    surfaceScore +
    physicsNetDelta +
    driverScore +
    paceBonusMap[paceRisk] +
    variance -
    mistakePenalty;

  const raceEntries = [
    { id: 'player', isPlayer: true, score: playerScore },
    ...activeRivals.map((r) => ({
      id: r.id,
      isPlayer: false,
      score: r.pp + (deterministicSeed ? 0 : (Math.random() - 0.5) * 14),
    })),
  ].sort((a, b) => b.score - a.score);

  const fieldSize = raceEntries.length;
  const positionById: Record<string, number> = {};
  raceEntries.forEach((entry, idx) => {
    positionById[entry.id] = idx + 1;
  });
  const position = positionById['player'] ?? 6;

  // Genera il report diagnostico del pilota e le tendenze fisiche passando lo snapshot dinamico reale
  const debrief = evaluateRaceDebrief({
    carSpec,
    ownedCar: activeOwned,
    stats,
    track,
    geometry: trackGeometry,
    surface: stage.surface,
    isWetRace,
    rivalPps,
    driver: career.driver,
    recommendedDriverLevel: event.recommendedDriverLevel,
    paceRisk,
    position,
    hadMistakeOrDnf,
    dynamics,
  });

  // Calcola premi in crediti e XP scalati dall'anti-cheat basato sui PP dei rivali
  const won = position === 1;
  const qualifiedTop3 = position <= 3;
  const payoutRatio = won ? 1.0 : position === 2 ? 0.45 : position === 3 ? 0.25 : 0.08;
  const raceCredits = Math.round(event.prizeCr * payoutRatio);

  const antiCheatFactor = computeAntiCheatXpFactor(stats.pp, rivalPps);
  const finishXpMult = won ? 1.0 : qualifiedTop3 ? 0.6 : 0.3;
  const xpEarned = Math.max(8, Math.round(event.baseXp * finishXpMult * antiCheatFactor));

  // Degrada olio, gomme (modulato da tyreStressFactor) e rigidità telaio proporzionalmente ai km corsi
  const distanceKm = Math.round(stage.laps * track.lengthKm * 10) / 10;
  const paceWearMult = paceRisk === 'overtake' ? 1.35 : paceRisk === 'push' ? 1.15 : 0.9;
  const oilLoss = Math.max(3, Math.round(distanceKm * 0.45 * paceWearMult));
  const tyreLoss = Math.max(4, Math.round(distanceKm * 0.65 * paceWearMult * dynamics.tyreStressFactor));
  const rigidityLoss = Math.max(1, Math.round(distanceKm * 0.25 * (hadMistakeOrDnf ? 2.2 : 1)));

  const updatedCar: OwnedCar = {
    ...activeOwned,
    lastDebrief: debrief,
    wear: {
      oilHealth: clamp(activeOwned.wear.oilHealth - oilLoss, 0, 100),
      tyreHealth: clamp(activeOwned.wear.tyreHealth - tyreLoss, 0, 100),
      rigidityHealth: clamp(activeOwned.wear.rigidityHealth - rigidityLoss, 0, 100),
      mileageKm: Math.round((activeOwned.wear.mileageKm + distanceKm) * 10) / 10,
    },
  };

  let nextGarage = career.garage.map((c) => (c.instanceId === updatedCar.instanceId ? updatedCar : c));

  // Aggiorna il miglior piazzamento storico della singola tappa
  const prevBest = career.stageBestPositions?.[stage.id];
  const nextStageBestPositions: Record<string, number> = {
    ...(career.stageBestPositions ?? {}),
    [stage.id]: typeof prevBest === 'number' ? Math.min(prevBest, position) : position,
  };

  // Gestisce completamento evento e classifica dei 5 rivali in base al formato (Serie vs Campionato)
  let eventCompletedNow = false;
  let championshipBonusAwarded = 0;
  let nextActiveChampionship: ActiveChampionshipState | null = career.activeChampionship;
  let championshipStandings: ChampionshipStandingRow[] | undefined;
  let championshipFinalPosition: number | undefined;
  let isSnodoKo = false;

  const fieldRivals: { id: string; name: string; carLabel: string; pp: number; finalPos: number }[] =
    activeRivals.map((r) => ({
      id: r.id,
      name: r.name,
      carLabel: r.carLabel,
      pp: r.pp,
      finalPos: positionById[r.id],
    }));

  if (event.format === 'series_top3') {
    const wasCompletedBefore = career.completedEventIds.includes(event.id);
    const allClearedNow = isSeriesCompleted(event, nextStageBestPositions);
    if (allClearedNow && !wasCompletedBefore) {
      eventCompletedNow = true;
      championshipBonusAwarded = event.championshipBonusCr;
    }
  } else if (baseChamp) {
    // Formato Campionato: accumula punti gara per gara fino al round conclusivo usando i piazzamenti reali
    const rivalLastPositions: Record<string, number> = {};
    const updatedRivals = baseChamp.rivals.map((r) => {
      const assignedPos = positionById[r.id];
      rivalLastPositions[r.id] = assignedPos;
      return {
        ...r,
        points: r.points + CHAMPIONSHIP_POINTS_TABLE[assignedPos - 1],
      };
    });

    const nextPlayerPoints = baseChamp.playerPoints + CHAMPIONSHIP_POINTS_TABLE[position - 1];
    const nextChampState: ActiveChampionshipState = {
      eventId: event.id,
      currentStageIndex: safeStageIdx + 1,
      playerPoints: nextPlayerPoints,
      roundPositions: [...baseChamp.roundPositions, position],
      rivals: updatedRivals,
    };

    championshipStandings = getChampionshipStandings(
      nextChampState,
      `${carSpec.brand} ${carSpec.model}`,
      position,
      rivalLastPositions,
    );

    const isFinalRound = safeStageIdx >= event.stages.length - 1;
    if (!isFinalRound) {
      nextActiveChampionship = nextChampState;
    } else {
      // Ultimo round: chiude il campionato e verifica vittoria o Snodo KO
      nextActiveChampionship = null;
      const playerStandingIdx = championshipStandings.findIndex((row) => row.isPlayer);
      championshipFinalPosition = playerStandingIdx >= 0 ? playerStandingIdx + 1 : 6;
      const wonChampionship = championshipFinalPosition === 1;
      if (wonChampionship) {
        eventCompletedNow = true;
        championshipBonusAwarded = event.championshipBonusCr;
      } else if (event.isSnodo && !options?.noSnodoGameOver) {
        isSnodoKo = true;
      }
    }
  }

  // Calcola i distacchi cronometrici finali proporzionali al reale divario prestazionale e alla distanza di gara
  const rawDistanceKm = Math.max(2, stage.laps * track.lengthKm);
  const distanceFactor = clamp(Math.pow(rawDistanceKm / 10, 0.72), 0.6, 2.8);
  const leaderScore = raceEntries[0]?.score ?? 0;
  const avgScore = raceEntries.reduce((sum, entry) => sum + entry.score, 0) / Math.max(1, raceEntries.length);

  const scoreById: Record<string, number> = {};
  const gapSecondsById: Record<string, number> = {};
  let prevGap = 0;
  raceEntries.forEach((entry, idx) => {
    scoreById[entry.id] = entry.score;
    if (idx === 0) {
      gapSecondsById[entry.id] = 0;
      prevGap = 0;
      return;
    }
    const scoreDiff = Math.max(0, leaderScore - entry.score);
    const rawGap = scoreDiff * 0.16 * distanceFactor;
    const monotonicGap = Math.max(prevGap + 0.18, rawGap);
    const rounded = Number(monotonicGap.toFixed(2));
    gapSecondsById[entry.id] = rounded;
    prevGap = rounded;
  });

  const buildLapStrengths = (score: number, seedOffset: number, isPlayerEntry: boolean): number[] => {
    const rel = clamp(1 + (score - avgScore) / 450, 0.82, 1.28);
    const w0 = isPlayerEntry ? -0.015 : ((seedOffset % 3) - 1) * 0.02;
    const w1 = isPlayerEntry ? 0 : (((seedOffset + 1) % 3) - 1) * 0.02;
    const w2 = isPlayerEntry ? 0.015 : (((seedOffset + 2) % 3) - 1) * 0.015;
    return [
      Number((rel + w0).toFixed(3)),
      Number((rel + w1).toFixed(3)),
      Number((rel + w2).toFixed(3)),
    ];
  };

  // Assembla la griglia completa dei 6 concorrenti ordinata dal 1° al 6° posto
  const competitors: RaceCompetitorResult[] = [
    {
      id: 'player',
      name: career.driver.name,
      carLabel: `${carSpec.brand} ${carSpec.model}`,
      isPlayer: true,
      finalPosition: position,
      gapSeconds: gapSecondsById['player'] ?? 0,
      lapStrengths: buildLapStrengths(scoreById['player'] ?? playerScore, 0, true),
    },
    ...fieldRivals.map((r, idx) => ({
      id: r.id,
      name: r.name,
      carLabel: r.carLabel,
      isPlayer: false,
      finalPosition: r.finalPos,
      gapSeconds: gapSecondsById[r.id] ?? 0,
      lapStrengths: buildLapStrengths(scoreById[r.id] ?? avgScore, idx, false),
      rivalPp: r.pp,
    })),
  ].sort((a, b) => a.finalPosition - b.finalPosition);

  const totalCreditsEarned = raceCredits + championshipBonusAwarded;

  // Assegna auto premio al completamento evento (o al 25% di probabilità ripetendo una vittoria P1)
  let prizeCarId: string | undefined;
  const alreadyCompleted = career.completedEventIds.includes(event.id);
  if (eventCompletedNow || (alreadyCompleted && won && prizeRoll < 0.25)) {
    prizeCarId = pickRandomPrizeCar(event, prizeRoll);
    nextGarage = [...nextGarage, createOwnedCarInstance(prizeCarId, career.day, false, 100, 100)];
  }

  // Rinnova inviti validi e rilascia eventuale invito VIP costruttore della durata di 10 giorni
  let inviteGranted: BrandInvite | undefined;
  let nextInvites = career.invites.filter((inv) => inv.expiresDay >= career.day);
  if (eventCompletedNow && event.inviteRewardBrand) {
    const matchedBrandCar = getCarCatalog().find(
      (c) => c.brand.toLowerCase() === event.inviteRewardBrand!.toLowerCase(),
    );
    const brandName = event.inviteRewardBrand;
    const countryGuess =
      matchedBrandCar?.country ??
      (brandName === 'BMW' || brandName === 'Volkswagen'
        ? 'DE'
        : brandName === 'Alfa Romeo'
        ? 'IT'
        : brandName === 'Lotus'
        ? 'UK'
        : brandName === 'Ford' || brandName === 'Chevrolet' || brandName === 'Dodge'
        ? 'US'
        : 'JP');
    inviteGranted = {
      brand: event.inviteRewardBrand,
      country: countryGuess,
      expiresDay: career.day + 10,
      sourceEventTitle: event.titleEn,
    };
    nextInvites = [
      ...nextInvites.filter((i) => i.brand.toLowerCase() !== inviteGranted!.brand.toLowerCase()),
      inviteGranted,
    ];
  }

  // Applica XP e incrementa i contatori gare del pilota
  const { nextDriver: leveledDriver, leveledUp } = applyDriverXp(career.driver, xpEarned);
  const nextDriver: DriverProfile = {
    ...leveledDriver,
    racesEntered: leveledDriver.racesEntered + 1,
    racesWon: leveledDriver.racesWon + (won ? 1 : 0),
  };

  // Avanza di 1 giorno il calendario di gioco e verifica rotazione del mercato usato
  const nextDay = career.day + 1;
  const shouldRefreshMarket =
    Math.floor((nextDay - 1) / USED_ROTATION_DAYS) !==
    Math.floor((career.day - 1) / USED_ROTATION_DAYS);

  // Sblocca eventuale fase carriera successiva se l'evento completato ne apre una superiore
  const nextPhase =
    eventCompletedNow && event.unlocksPhase && event.unlocksPhase > career.phase
      ? event.unlocksPhase
      : career.phase;

  const nextCompleted =
    eventCompletedNow && !career.completedEventIds.includes(event.id)
      ? [...career.completedEventIds, event.id]
      : career.completedEventIds;

  // Costruisce il nuovo stato carriera risultante (committato al termine della gara live)
  const nextCareer: CareerState = {
    ...career,
    day: nextDay,
    phase: nextPhase,
    credits: career.credits + totalCreditsEarned,
    garage: nextGarage,
    driver: nextDriver,
    completedEventIds: nextCompleted,
    stageBestPositions: nextStageBestPositions,
    activeChampionship: nextActiveChampionship,
    invites: nextInvites,
    usedMarketSeedDay: shouldRefreshMarket ? nextDay : career.usedMarketSeedDay,
    usedListings: shouldRefreshMarket ? generateUsedListings(nextDay) : career.usedListings,
    status: isSnodoKo ? 'gameover_ko' : 'active',
    lastEndReason: isSnodoKo ? `snodo_ko:${event.id}` : career.lastEndReason,
  };

  // Prepara il riepilogo sintetico bilingue dell'esito della singola gara
  let reasonIt = won
    ? 'Vittoria di gara! Passo perfetto e ottimo setup su questa pista.'
    : qualifiedTop3
    ? `Podio conquistato (P${position})! Tappa valida per la serie.`
    : 'Fuori dal podio: migliora il PP, la manutenzione o il livello pilota.';
  let reasonEn = won
    ? 'Race victory! Clean pace and well-matched setup for this circuit.'
    : qualifiedTop3
    ? `Podium finish (P${position})! Stage cleared.`
    : 'Finished outside Top 3: upgrade PP, service car, or level up driver.';

  if (eventCompletedNow) {
    reasonIt =
      event.format === 'championship'
        ? `Campionato vinto al 1° posto! Bonus completamento +${championshipBonusAwarded.toLocaleString()} Cr.`
        : `Tutte le ${event.stages.length} gare completate sul podio! Bonus evento +${championshipBonusAwarded.toLocaleString()} Cr.`;
    reasonEn =
      event.format === 'championship'
        ? `Championship won (1st overall)! Bonus +${championshipBonusAwarded.toLocaleString()} Cr.`
        : `All ${event.stages.length} races cleared on the podium! Bonus +${championshipBonusAwarded.toLocaleString()} Cr.`;
  } else if (isSnodoKo) {
    reasonIt = `Campionato Snodo chiuso al ${championshipFinalPosition}° posto: mancato il 1° posto finale -> Game Over KO.`;
    reasonEn = `Snodo Championship finished P${championshipFinalPosition}: missed 1st overall -> Game Over KO.`;
  } else if (hadMistakeOrDnf) {
    reasonIt = won
      ? 'Vittoria conquistata nonostante un errore in pista!'
      : 'Errore in gara dovuto al rischio elevato o telaio affaticato.';
    reasonEn = won
      ? 'Race victory secured despite an on-track mistake!'
      : 'Race mistake caused by excess push or fatigued chassis.';
  }

  // Scheletro timeline di gara (verrà popolato dal simulatore multi-agente a micro-settori nella Fase 4)
  const timeline: RaceTimeline = {
    totalLaps: stage.laps,
    events: [],
    keyframes: [],
  };

  return {
    nextCareer,
    leveledUp,
    result: {
      eventId: event.id,
      stageId: stage.id,
      stageTitleIt: stage.titleIt,
      stageTitleEn: stage.titleEn,
      stageIndex: safeStageIdx,
      totalStages: event.stages.length,
      trackId: stage.trackId,
      laps: stage.laps,
      paceRisk,
      format: event.format,
      won,
      qualifiedTop3,
      position,
      fieldSize,
      isWetRace,
      creditsEarned: totalCreditsEarned,
      championshipBonusCr: championshipBonusAwarded,
      xpEarned,
      antiCheatFactor,
      isSnodoKo,
      hadMistakeOrDnf,
      eventCompletedNow,
      championshipFinalPosition,
      championshipStandings,
      reasonIt,
      reasonEn,
      prizeCarId,
      inviteGranted,
      newDay: nextDay,
      debrief,
      competitors,
      dynamicsSnapshot: dynamics,
      timeline,
    },
  };
}

/**
 * Wrapper di comodo che avvia il round successivo di un campionato o la tappa 0 di una serie.
 */
export function simulateRace(
  career: CareerState,
  event: RaceEvent,
  paceRisk: PaceRisk,
  rolls?: { weather?: number; mistake?: number; variance?: number; prizeCar?: number },
  options?: { noSnodoGameOver?: boolean },
): RaceSimulationOutput {
  const idx =
    event.format === 'championship' &&
    career.activeChampionship &&
    career.activeChampionship.eventId === event.id
      ? career.activeChampionship.currentStageIndex
      : 0;
  return simulateEventStage(career, event, idx, paceRisk, rolls, options);
}

