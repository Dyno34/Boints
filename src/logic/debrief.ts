import { evaluateVehicleDynamics } from './physics';
import {
  CarSpec,
  DepartmentFeeling,
  DepartmentKey,
  DepartmentStatus,
  DriverDebrief,
  DriverPersonality,
  DriverProfile,
  DriverSymptomCode,
  DrivingTendency,
  EffectiveCarStats,
  OwnedCar,
  PaceRisk,
  SurfaceType,
  SymptomAssessment,
  TrackDef,
  TrackGeometry,
  VehicleDynamicsSnapshot,
} from './types';

// Limita un valore numerico nell'intervallo chiuso [min, max]
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// Converte la severità numerica (0-100) di un reparto in uno stato visivo a 3 livelli
function statusFromSeverity(severity: number): DepartmentStatus {
  if (severity >= 62) return 'critical';
  if (severity >= 30) return 'limit';
  return 'solid';
}

// Frasi bilingui associate a ogni sintomo: principale, secondaria da appendere e nota radio live
interface SymptomCopy {
  primaryIt: string;
  primaryEn: string;
  addonIt: string;
  addonEn: string;
  liveIt: string;
  liveEn: string;
}

// Dizionario delle sensazioni in prima persona del pilota B-Spec (senza consigli prescrittivi sui pezzi)
const SYMPTOM_COPY: Record<DriverSymptomCode, SymptomCopy> = {
  front_push: {
    primaryIt:
      "L'anteriore allarga in curva e non tiene la corda: in staccata devo anticipare per non finire largo.",
    primaryEn:
      "The front end pushes wide through the corners and won't hold the apex—I have to brake early to stay on line.",
    addonIt: "l'anteriore tende comunque ad allargare in inserimento",
    addonEn: 'the front still washes wide on turn-in',
    liveIt: 'Anteriore pesante: fatica a chiudere la corda in curva.',
    liveEn: 'Front pushing wide: struggling to hold the inner apex.',
  },
  rear_snap: {
    primaryIt:
      'La macchina sbanda troppo al posteriore in uscita di curva, devo correggere di continuo col controsterzo.',
    primaryEn:
      "The rear steps out too sharply on corner exit—I'm constantly catching slides instead of putting power down.",
    addonIt: 'il retrotreno resta nervoso appena riapro il gas',
    addonEn: 'the rear stays snappy as soon as I get back on throttle',
    liveIt: 'Posteriore nervoso: scodata in uscita di curva.',
    liveEn: 'Loose rear end: fighting wheelspin on corner exit.',
  },
  brake_rear_lock: {
    primaryIt:
      'In staccata il retrotreno tende a bloccare e intraversarsi prima ancora di arrivare alla corda.',
    primaryEn:
      'Under heavy braking the rear axle locks up and steps sideways before I even reach the apex.',
    addonIt: 'in frenata il posteriore perde stabilità e scivola',
    addonEn: 'the rear gets light and unstable under braking',
    liveIt: 'Staccata instabile: bloccaggio posteriore in frenata.',
    liveEn: 'Unstable braking: rear axle locking into heavy zones.',
  },
  gearing_too_short: {
    primaryIt:
      'Sui tratti veloci arriviamo al limitatore troppo presto: i rapporti corti murano e non riesco più ad allungare.',
    primaryEn:
      'We hit the rev limiter way too early on the fast sections—the short gearing tops out and stalls our speed.',
    addonIt: 'il cambio mura al limitatore prima della staccata',
    addonEn: 'gearing runs out of revs before the braking zone',
    liveIt: 'Rapporti troppo corti: motore al limitatore sul dritto.',
    liveEn: 'Short gearing: bouncing off the limiter down the straights.',
  },
  gearing_too_long: {
    primaryIt:
      'I rapporti sono troppo distesi per queste curve: in uscita dai tornanti il motore scende sotto coppia e fatica a riprendere.',
    primaryEn:
      'The gearing is too tall for these tight bends—coming out of hairpins the engine drops out of its powerband.',
    addonIt: 'le marce lunghe tolgono spunto in uscita dai tornanti',
    addonEn: 'tall ratios dull acceleration out of tight corners',
    liveIt: 'Rapporti troppo lunghi: ripresa lenta fuori dalle curve.',
    liveEn: 'Tall gearing: sluggish pull exiting slow hairpins.',
  },
  tyre_overstress: {
    primaryIt:
      'Le gomme vanno sotto stress troppo in fretta: dopo pochi giri scivolano e perdono precisione in appoggio.',
    primaryEn:
      'The tyres overheat and wear down too fast—after a few laps they lose lateral bite through sustained bends.',
    addonIt: 'la mescola soffre il carico termico e cala alla distanza',
    addonEn: 'tyre load builds heat quickly and fades over the stint',
    liveIt: 'Gomme sotto stress: degrado rapido nei settori in appoggio.',
    liveEn: 'Tyre overstress: rapid thermal fade through sweeping bends.',
  },
  turbo_lag: {
    primaryIt:
      'Nei tornanti lenti c’è un vuoto evidente appena premo il gas, poi la spinta arriva tutta insieme in uscita.',
    primaryEn:
      'There is noticeable turbo lag out of slow hairpins before boost surges abruptly mid-exit.',
    addonIt: 'il ritardo di risposta ai bassi rende brusca la riapertura',
    addonEn: 'low-rpm lag makes mid-corner throttle response abrupt',
    liveIt: 'Turbolag: vuoto ai bassi in uscita dalle curve lente.',
    liveEn: 'Turbo lag: delayed boost response exiting slow corners.',
  },
  no_tyre_grip: {
    primaryIt:
      'Le gomme non hanno grip su questo fondo, pattino appena accelero e non riesco a portare velocità in curva.',
    primaryEn:
      "The tyres have no grip on this surface—I spin the wheels on throttle and can't carry speed through the bends.",
    addonIt: 'le gomme scivolano troppo su questo fondo',
    addonEn: 'the tyres lack bite on this surface',
    liveIt: 'Poca aderenza: gomme in crisi di trazione sul fondo.',
    liveEn: 'Low grip: tyres struggling for traction on this surface.',
  },
  engine_flat: {
    primaryIt:
      'Sui rettilinei mi superano tutti: schiaccio tutto ma il motore non allunga e manca spinta.',
    primaryEn:
      "Everyone pulls away from me on the straights—I'm flat to the floor, yet the engine lacks top-end pull.",
    addonIt: 'sui rettilinei manca comunque spinta per difendermi',
    addonEn: 'we still lack straight-line pull to defend positions',
    liveIt: 'Poco allungo: perde terreno sui tratti veloci.',
    liveEn: 'Flat top-end: losing ground along the straights.',
  },
  oil_sluggish: {
    primaryIt:
      'Il motore sembra legato e ha perso brillantezza, fatica a prendere giri in uscita dai tornanti.',
    primaryEn:
      'The engine feels sluggish and rough, struggling to rev cleanly out of tight corners.',
    addonIt: 'il propulsore gira ruvido e legato ai medi regimi',
    addonEn: 'the engine feels choked and rough through the midrange',
    liveIt: 'Motore legato: erogazione poco brillante.',
    liveEn: 'Sluggish engine: response feels dulled under load.',
  },
  slow_shifts: {
    primaryIt:
      'Perdo tempo prezioso a ogni cambiata in uscita dalle curve lente, i rapporti non spingono subito.',
    primaryEn:
      'I lose precious time on every gear shift coming out of slow corners—the gearing feels sluggish.',
    addonIt: 'i cambi marcia rallentano la ripresa fuori dalle curve',
    addonEn: 'slow shifts dull acceleration off the apex',
    liveIt: 'Cambiate lente: perde spunto in uscita di curva.',
    liveEn: 'Slow shifts: losing drive out of slow corners.',
  },
  chassis_fatigue: {
    primaryIt:
      'Il telaio sembra affaticato sui cordoli e nei cambi di direzione l’auto si scompone facilmente.',
    primaryEn:
      'The chassis feels fatigued over the kerbs, making the car unsettled through rapid direction changes.',
    addonIt: 'il telaio flette sulle sconnessioni e toglie fiducia',
    addonEn: 'the chassis feels loose over kerbs and bumps',
    liveIt: 'Telaio affaticato: reazioni imprecise sui cordoli.',
    liveEn: 'Fatigued chassis: unsettled reactions over kerbs.',
  },
  driver_overwhelmed: {
    primaryIt:
      'Il ritmo richiesto era al limite delle mie capacità: ho dovuto parzializzare per non uscire di pista.',
    primaryEn:
      'The pace required was right on the edge of my ability—I had to lift off to avoid going off track.',
    addonIt: 'ho faticato a mantenere un ritmo costante sotto pressione',
    addonEn: 'I struggled to keep a steady rhythm under pressure',
    liveIt: 'Pilota al limite: margine di errore ridotto al minimo.',
    liveEn: 'Driver at the limit: fighting to keep the car clean.',
  },
  balanced: {
    primaryIt:
      'Macchina sincera e ben piantata in ogni settore: inseriva pulita in curva e scaricava bene sui rettilinei.',
    primaryEn:
      'Balanced and predictable through every sector—clean turn-in and strong traction down the straights.',
    addonIt: 'il comportamento generale è rimasto stabile fino alla bandiera',
    addonEn: 'overall balance stayed composed to the flag',
    liveIt: 'Auto bilanciata: passo pulito sulla traiettoria ideale.',
    liveEn: 'Balanced car: running cleanly on the racing line.',
  },
};

export interface DebriefEvaluationInput {
  carSpec: CarSpec;
  ownedCar: OwnedCar;
  stats: EffectiveCarStats;
  track: TrackDef;
  geometry: TrackGeometry;
  surface: SurfaceType;
  isWetRace: boolean;
  rivalPps: number[];
  driver: DriverProfile;
  recommendedDriverLevel: number;
  paceRisk: PaceRisk;
  position: number;
  hadMistakeOrDnf: boolean;
  personality?: DriverPersonality;
  dynamics?: VehicleDynamicsSnapshot;
}

/**
 * Valuta i 5 reparti meccanici/di guida rispetto a geometria pista, fondo, fisica dinamica e PP dei rivali.
 * Produce codici sintomo strutturati, la tendenza fisica e un report del pilota in prima persona.
 */
export function evaluateRaceDebrief(input: DebriefEvaluationInput): DriverDebrief {
  const {
    carSpec,
    ownedCar,
    stats,
    track,
    geometry,
    surface,
    isWetRace,
    rivalPps,
    driver,
    recommendedDriverLevel,
    paceRisk,
    position,
    hadMistakeOrDnf,
    personality = 'methodical',
  } = input;

  const dynamics =
    input.dynamics ??
    evaluateVehicleDynamics({
      carSpec,
      ownedCar,
      stats,
      track,
      geometry,
      surface,
      isWetRace,
      paceRisk,
    });

  // Riferimento prestazionale ricavato dai PP reali dei rivali (media pesata verso i rivali di testa)
  const maxRivalPp = rivalPps.length > 0 ? Math.max(...rivalPps) : stats.pp;
  const avgRivalPp =
    rivalPps.length > 0 ? rivalPps.reduce((sum, p) => sum + p, 0) / rivalPps.length : stats.pp;
  const rivalBenchmarkPp = Math.round(maxRivalPp * 0.65 + avgRivalPp * 0.35);

  // Controlla quali famiglie di componenti di assetto sono già installate sull'auto
  const partIds = ownedCar.installedPartIds;
  const hasSuspension = partIds.some((id) => id.startsWith('sus_'));
  const hasBrakes = partIds.some((id) => id.startsWith('brk_'));
  const hasAero = partIds.some((id) => id.startsWith('aer_'));
  const hasWeightMod = partIds.some((id) => id.startsWith('wgt_'));

  // Deficit rispetto ai rivali di testa e flag di vittoria netta (P1 pulito con margine >= 12 PP sui rivali)
  const ppGap = Math.max(0, rivalBenchmarkPp - stats.pp);
  const dominantWin = position === 1 && !hadMistakeOrDnf && stats.pp >= rivalBenchmarkPp + 12;

  const candidates: SymptomAssessment[] = [];

  // 1. MOTORE & OLIO: verifica degrado olio e deficit di rapporto peso/potenza o velocità di punta
  let engineSeverity = 0;
  if (ownedCar.wear.oilHealth < 40) {
    const oilSev = ownedCar.wear.oilHealth < 22 ? 82 : 56;
    candidates.push({ code: 'oil_sluggish', department: 'engine', severity: oilSev });
    engineSeverity = Math.max(engineSeverity, oilSev);
  }

  // Rapporto cavalli per tonnellata rispetto al passo dei rivali
  const pwRatio = stats.powerHp / Math.max(0.45, stats.weightKg / 1000);
  const expectedPw = 78 + Math.max(0, rivalBenchmarkPp - 280) * 0.78;
  const expectedSpeed = 152 + Math.max(0, rivalBenchmarkPp - 280) * 0.34;
  const pwDeficit = Math.max(0, (expectedPw - pwRatio) / expectedPw);
  const speedDeficit = Math.max(0, expectedSpeed - dynamics.realTopSpeedKmh);
  // Piste con molti rettilinei amplificano la percezione della mancanza di motore
  const straightFactor = 0.75 + geometry.straightRatio * 0.65 + (1 - track.corneringDemand) * 0.4;

  let flatSev = 0;
  if (pwDeficit > 0.06 || speedDeficit > 8 || ppGap > 10) {
    flatSev = clamp(
      Math.round((pwDeficit * 165 + speedDeficit * 1.15 + ppGap * 0.55) * straightFactor),
      0,
      95,
    );
  }
  // In caso di vittoria dominante con olio sano, attenua eventuali allarmi minori
  if (dominantWin && ownedCar.wear.oilHealth >= 40) {
    flatSev = Math.min(flatSev, 20);
  }
  if (flatSev >= 24) {
    candidates.push({ code: 'engine_flat', department: 'engine', severity: flatSev });
    engineSeverity = Math.max(engineSeverity, flatSev);
  }

  if (dynamics.turboLagPenalty >= 13 && !dominantWin) {
    const lagSev = clamp(Math.round(dynamics.turboLagPenalty * 3.1), 24, 78);
    candidates.push({ code: 'turbo_lag', department: 'engine', severity: lagSev });
    engineSeverity = Math.max(engineSeverity, lagSev);
  }

  // 2. TRASMISSIONE: tempo di cambiata + aderenza dei rapporti al circuito (corti vs lunghi)
  const expectedShiftMs = Math.max(150, 390 - Math.max(0, rivalBenchmarkPp - 280) * 0.44);
  const shiftExcess = Math.max(0, stats.shiftTimeMs - expectedShiftMs);
  const shiftCornerFactor = 0.75 + geometry.cornerRatio * 0.45;
  let shiftSev = shiftExcess > 18 ? clamp(Math.round(shiftExcess * 0.78 * shiftCornerFactor), 0, 90) : 0;
  if (dominantWin) {
    shiftSev = Math.min(shiftSev, 22);
  }
  if (shiftSev >= 24) {
    candidates.push({ code: 'slow_shifts', department: 'transmission', severity: shiftSev });
  }

  let transmissionSev = shiftSev;
  if (dynamics.gearingIssue === 'too_short') {
    const shortSev = clamp(Math.round(105 - dynamics.gearingMatchScore), 32, 92);
    candidates.push({ code: 'gearing_too_short', department: 'transmission', severity: shortSev });
    transmissionSev = Math.max(transmissionSev, shortSev);
  } else if (dynamics.gearingIssue === 'too_long') {
    const longSev = clamp(Math.round(102 - dynamics.gearingMatchScore), 30, 88);
    candidates.push({ code: 'gearing_too_long', department: 'transmission', severity: longSev });
    transmissionSev = Math.max(transmissionSev, longSev);
  }

  // 3. GOMME & FONDO: misura grip sul fondo attivo, usura pneumatici ed eventuale mescola errata
  const activeGrip =
    surface === 'dirt' ? stats.gripDirt : surface === 'snow' ? stats.gripSnow : stats.gripTarmac;
  const gripBenchmark =
    surface === 'dirt'
      ? 95 + Math.max(0, rivalBenchmarkPp - 380) * 0.05
      : surface === 'snow'
      ? 86 + Math.max(0, rivalBenchmarkPp - 380) * 0.05
      : 94 + Math.max(0, rivalBenchmarkPp - 280) * 0.045 + (isWetRace ? 5 : 0);
  const gripDeficit = Math.max(0, gripBenchmark - activeGrip);
  const tyreWearStress = ownedCar.wear.tyreHealth < 45 ? (45 - ownedCar.wear.tyreHealth) * 1.65 : 0;
  const wrongCompoundStress =
    (surface === 'dirt' && !stats.hasDirtTyres) || (surface === 'snow' && !stats.hasSnowTyres)
      ? 50
      : 0;
  const wet2wdStress = isWetRace && carSpec.drivetrain !== '4WD' && activeGrip < gripBenchmark ? 12 : 0;

  let tyreSev = clamp(
    Math.round(gripDeficit * 4.6 + tyreWearStress + wrongCompoundStress + wet2wdStress),
    0,
    96,
  );
  if (dominantWin && ownedCar.wear.tyreHealth >= 45 && wrongCompoundStress === 0) {
    tyreSev = Math.min(tyreSev, 22);
  }
  if (tyreSev >= 24) {
    candidates.push({ code: 'no_tyre_grip', department: 'tyres', severity: tyreSev });
  }
  if (dynamics.tyreStressFactor >= 1.24 && !dominantWin) {
    const stressSev = clamp(Math.round((dynamics.tyreStressFactor - 1.1) * 140), 26, 84);
    candidates.push({ code: 'tyre_overstress', department: 'tyres', severity: stressSev });
    tyreSev = Math.max(tyreSev, stressSev);
  }

  // 4. SOSPENSIONI, ASSETTO, RIGIDITÀ & FRENI: legge stabilità in staccata e bilanciamento dalle 3 fasi di curva
  let handlingSeverity = 0;
  if (ownedCar.wear.rigidityHealth < 45) {
    const rigSev = clamp(Math.round((45 - ownedCar.wear.rigidityHealth) * 2.15), 28, 95);
    candidates.push({ code: 'chassis_fatigue', department: 'handling_brakes', severity: rigSev });
    handlingSeverity = Math.max(handlingSeverity, rigSev);
  }

  if (dynamics.brakingStability < 46) {
    const brakeSev = clamp(Math.round((56 - dynamics.brakingStability) * 2.15), 32, 92);
    candidates.push({ code: 'brake_rear_lock', department: 'handling_brakes', severity: brakeSev });
    handlingSeverity = Math.max(handlingSeverity, brakeSev);
  }

  const cornerStress = track.corneringDemand * 0.7 + geometry.cornerRatio * 0.45;
  const missingSetupParts =
    (rivalBenchmarkPp >= 340 && !hasSuspension ? 14 : 0) +
    (rivalBenchmarkPp >= 390 && !hasBrakes ? 12 : 0) +
    (rivalBenchmarkPp >= 470 && !hasAero ? 10 : 0);

  // Combina i bilanciamenti fisici reali (ingresso/centro/uscita) con deficit pneumatici e parti mancanti
  const physicsUndersteer = Math.max(0, dynamics.cornerEntryBalance * 0.55 + dynamics.midCornerBalance * 0.65);
  const physicsOversteer = Math.max(0, -dynamics.cornerExitBalance * 0.7 + -dynamics.midCornerBalance * 0.45);

  let understeerSev = 0;
  if (physicsUndersteer > 10 || carSpec.drivetrain === 'FF' || stats.weightKg >= 1230) {
    const rawUndersteer =
      (physicsUndersteer * 0.95 + missingSetupParts + gripDeficit * 1.8 - (hasWeightMod ? 6 : 0)) *
      (0.55 + cornerStress * 0.55);
    understeerSev = clamp(Math.round(rawUndersteer), 0, 92);
  }

  let oversteerSev = 0;
  const isRearBiased =
    carSpec.drivetrain === 'FR' || carSpec.drivetrain === 'MR' || carSpec.drivetrain === 'RR';
  if (physicsOversteer > 10 || isRearBiased || isWetRace || surface === 'dirt' || surface === 'snow') {
    const conditionStress =
      (isWetRace ? 12 : 0) +
      (surface === 'dirt' || surface === 'snow' ? 12 : 0) +
      (paceRisk === 'overtake' ? 12 : paceRisk === 'push' ? 6 : 0) +
      (ownedCar.wear.rigidityHealth < 55 ? 12 : 0);
    const rawOversteer =
      (physicsOversteer * 0.95 + conditionStress + missingSetupParts * 0.65 + gripDeficit * 1.6 - (hasAero ? 8 : 0)) *
      (0.6 + cornerStress * 0.45);
    oversteerSev = clamp(Math.round(rawOversteer), 0, 94);
  }

  if (dominantWin && ownedCar.wear.rigidityHealth >= 45 && dynamics.brakingStability >= 46) {
    understeerSev = Math.min(understeerSev, 22);
    oversteerSev = Math.min(oversteerSev, 22);
  }

  // Vince il sintomo di guida prevalente tra sottosterzo e sovrasterzo se supera la soglia 26
  if (understeerSev >= 26 && understeerSev >= oversteerSev) {
    candidates.push({ code: 'front_push', department: 'handling_brakes', severity: understeerSev });
    handlingSeverity = Math.max(handlingSeverity, understeerSev);
  } else if (oversteerSev >= 26) {
    candidates.push({ code: 'rear_snap', department: 'handling_brakes', severity: oversteerSev });
    handlingSeverity = Math.max(handlingSeverity, oversteerSev);
  }

  // 5. PILOTA & RITMO: verifica errore/testacoda, gap rispetto al livello consigliato o bassa costanza
  const levelGap = Math.max(0, recommendedDriverLevel - driver.level);
  let driverSev = 0;
  if (hadMistakeOrDnf) {
    driverSev = Math.max(driverSev, 76);
  }
  if (levelGap > 0) {
    driverSev = Math.max(driverSev, clamp(levelGap * 24, 30, 88));
  }
  if ((paceRisk === 'overtake' || paceRisk === 'push') && driver.consistency < 38) {
    driverSev = Math.max(driverSev, paceRisk === 'overtake' ? 56 : 38);
  }
  if ((surface === 'dirt' || surface === 'snow') && driver.dirtSnowMastery < 32) {
    driverSev = Math.max(driverSev, 48);
  }
  if (dominantWin) {
    driverSev = Math.min(driverSev, 20);
  }
  if (driverSev >= 28) {
    candidates.push({ code: 'driver_overwhelmed', department: 'pace_control', severity: driverSev });
  }

  // Ordina tutti i sintomi emersi dal più grave al meno grave
  const sortedSymptoms = [...candidates].sort((a, b) => b.severity - a.severity);

  // Se l'auto ha vinto P1 senza errori e senza criticità forti, restituisce giudizio "bilanciato"
  const topSymptom = sortedSymptoms[0];
  const primarySymptom: DriverSymptomCode =
    !topSymptom || (position === 1 && topSymptom.severity < 42 && !hadMistakeOrDnf)
      ? 'balanced'
      : topSymptom.code;

  // Eventuale sintomo secondario appartenente a un altro reparto con severità significativa (>= 32)
  const secondaryCandidate =
    primarySymptom === 'balanced'
      ? undefined
      : sortedSymptoms.find(
          (s) =>
            s.code !== primarySymptom &&
            s.department !== topSymptom?.department &&
            s.severity >= 32,
        );
  const secondarySymptom = secondaryCandidate?.code;

  // Mappa il sintomo primario nella tendenza fisica usata dall'animazione del tracciato live
  let tendency: DrivingTendency = 'balanced';
  if (primarySymptom === 'front_push') {
    tendency = 'understeer';
  } else if (
    primarySymptom === 'rear_snap' ||
    primarySymptom === 'chassis_fatigue' ||
    primarySymptom === 'brake_rear_lock'
  ) {
    tendency = 'oversteer';
  } else if (
    primarySymptom === 'engine_flat' ||
    primarySymptom === 'oil_sluggish' ||
    primarySymptom === 'slow_shifts' ||
    primarySymptom === 'gearing_too_short' ||
    primarySymptom === 'gearing_too_long' ||
    primarySymptom === 'turbo_lag'
  ) {
    tendency = 'power_deficit';
  } else if (primarySymptom === 'driver_overwhelmed') {
    tendency = 'driver_limit';
  } else if (primarySymptom === 'no_tyre_grip' || primarySymptom === 'tyre_overstress') {
    tendency = carSpec.drivetrain === 'FF' && !isWetRace ? 'understeer' : 'oversteer';
  }

  // Costruisce la scheda compatta dei 5 reparti (Ottimale / Al limite / Critico)
  const deptSeverities: Record<DepartmentKey, number> = {
    engine: engineSeverity,
    transmission: transmissionSev,
    tyres: tyreSev,
    handling_brakes: handlingSeverity,
    pace_control: driverSev,
  };

  const departments: DepartmentFeeling[] = (
    ['engine', 'transmission', 'tyres', 'handling_brakes', 'pace_control'] as DepartmentKey[]
  ).map((key) => ({
    key,
    severity: deptSeverities[key],
    status: statusFromSeverity(deptSeverities[key]),
  }));

  // Compone la frase naturale in prima persona del pilota (unendo eventuale sintomo secondario)
  const primaryCopy = SYMPTOM_COPY[primarySymptom];
  let quoteIt = primaryCopy.primaryIt;
  let quoteEn = primaryCopy.primaryEn;

  if (secondarySymptom) {
    const secCopy = SYMPTOM_COPY[secondarySymptom];
    quoteIt = `${primaryCopy.primaryIt} Inoltre, ${secCopy.addonIt}.`;
    quoteEn = `${primaryCopy.primaryEn} On top of that, ${secCopy.addonEn}.`;
  }

  return {
    tendency,
    personality,
    primarySymptom,
    secondarySymptom,
    symptoms: sortedSymptoms,
    quoteIt,
    quoteEn,
    liveNoteIt: primaryCopy.liveIt,
    liveNoteEn: primaryCopy.liveEn,
    departments,
  };
}

