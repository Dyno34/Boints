import {
  CarPhysicsProfile,
  CarSetup,
  CarSpec,
  EffectiveCarStats,
  LapSpeedProfile,
  LapSpeedSample,
  OwnedCar,
  PaceRisk,
  SetupUnlockFlags,
  SurfaceType,
  TrackDef,
  TrackGeometry,
  TrackPhysicsProfile,
  VehicleDynamicsSnapshot,
} from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deriva il profilo fisico intrinseco di una vettura dall'architettura meccanica
 * (trazione, categoria stradale/corsa, potenza, massa e velocità di punta).
 */
export function deriveCarPhysicsProfile(carSpec: CarSpec): CarPhysicsProfile {
  const weightBiasByDrivetrain: Record<CarSpec['drivetrain'], number> = {
    FF: 0.61,
    FR: 0.52,
    MR: 0.43,
    RR: 0.39,
    '4WD': 0.56,
  };

  let torqueBand: CarPhysicsProfile['torqueBand'] = 'balanced';
  const hpPerTon = carSpec.powerHp / Math.max(0.45, carSpec.weightKg / 1000);
  if (
    carSpec.id.includes('civic') ||
    carSpec.id.includes('elise') ||
    carSpec.id.includes('787b') ||
    carSpec.id.includes('m3')
  ) {
    torqueBand = 'high_rev';
  } else if (
    carSpec.id.includes('corvette') ||
    carSpec.id.includes('viper') ||
    carSpec.id.includes('golf') ||
    carSpec.id.includes('ford_gt') ||
    (hpPerTon >= 260 && carSpec.weightKg >= 1350)
  ) {
    torqueBand = 'low_end';
  }

  const isRace = carSpec.category === 'race';
  const isHyperRoad = !isRace && carSpec.topSpeedKmh >= 290;

  return {
    weightBiasFront: weightBiasByDrivetrain[carSpec.drivetrain],
    torqueBand,
    baseDragCoeff: isRace ? 0.30 : isHyperRoad ? 0.31 : carSpec.weightKg < 950 ? 0.34 : 0.35,
    baseDownforceFront: isRace ? 55 : isHyperRoad ? 20 : 8,
    baseDownforceRear: isRace ? 70 : isHyperRoad ? 28 : 12,
    setupSensitivity: isRace ? 1.25 : carSpec.drivetrain === 'MR' || carSpec.drivetrain === 'RR' ? 1.15 : 1.0,
  };
}

/**
 * Genera la configurazione di Messa a Punto di serie coerente col modello di vettura.
 */
export function createDefaultCarSetup(carSpec: CarSpec): CarSetup {
  const profile = deriveCarPhysicsProfile(carSpec);
  const isHighSpeed = carSpec.topSpeedKmh >= 285 || carSpec.category === 'race';

  return {
    downforceFront: profile.baseDownforceFront,
    downforceRear: profile.baseDownforceRear,
    finalDriveRatio: isHighSpeed ? 3.55 : 3.70,
    gearSpacing: 'balanced',
    brakeBalance: 0,
    rideHeightFront: 50,
    rideHeightRear: 50,
    springRateFront: 50,
    springRateRear: 50,
    camberFront: carSpec.category === 'race' ? 2.0 : 1.2,
    camberRear: carSpec.category === 'race' ? 1.4 : 0.8,
    antiRollFront: 5,
    antiRollRear: 5,
    lsdInitial: 15,
    lsdAccel: carSpec.drivetrain === 'FF' ? 22 : 32,
    lsdDecel: 20,
    tractionControl: carSpec.powerHp >= 350 ? 2 : 1,
    absLevel: 1,
  };
}

/**
 * Restituisce il setup attivo garantendo valori completi anche per salvataggi precedenti.
 */
export function resolveCarSetup(carSpec: CarSpec, ownedCar: OwnedCar): CarSetup {
  const defaults = createDefaultCarSetup(carSpec);
  if (!ownedCar.setup) return defaults;
  return {
    ...defaults,
    ...ownedCar.setup,
  };
}

/**
 * Determina quali aree della Pagina di Messa a Punto sono sbloccate dai componenti montati.
 */
export function resolveSetupUnlockFlags(installedPartIds: string[]): SetupUnlockFlags {
  return {
    aeroFront: installedPartIds.some((id) => id.startsWith('aer_front') || id === 'aer_full_kit'),
    aeroRear: installedPartIds.some((id) => id.startsWith('aer_')),
    transmission: installedPartIds.includes('trn_full_custom'),
    brakeBalance: installedPartIds.some((id) => id.startsWith('brk_')),
    suspension: installedPartIds.includes('sus_racing'),
    lsd: installedPartIds.some((id) => id.startsWith('lsd_')),
  };
}

/**
 * Deriva il profilo fisico di un circuito a partire dai suoi metadati e dalla geometria SVG campionata.
 */
export function deriveTrackPhysicsProfile(
  track: TrackDef,
  geometry: TrackGeometry,
): TrackPhysicsProfile {
  const tightCount = geometry.samples.filter((s) => s.sectorType === 'tight_corner').length;
  const mediumCount = geometry.samples.filter((s) => s.sectorType === 'medium_corner').length;
  const total = Math.max(1, geometry.samples.length);

  const lowSpeedRatio = tightCount / total;
  const highSpeedRatio = mediumCount / total;

  const straightDemand = clamp(
    geometry.straightRatio * 0.65 + (1 - track.corneringDemand) * 0.45,
    0.1,
    0.98,
  );
  const brakingDemand = clamp(
    lowSpeedRatio * 0.85 + Math.min(1, track.turns / Math.max(1.5, track.lengthKm) / 6) * 0.35,
    0.2,
    0.96,
  );
  const highSpeedCornerDemand = clamp(
    highSpeedRatio * 0.75 + (1 - lowSpeedRatio) * track.corneringDemand * 0.35,
    0.15,
    0.95,
  );
  const lowSpeedCornerDemand = clamp(
    lowSpeedRatio * 0.9 + track.corneringDemand * 0.35,
    0.15,
    0.98,
  );

  // Velocità ideale di riferimento sul rettilineo principale per diagnosticare rapporti fuori scala
  const idealTopSpeedKmh = Math.round(
    180 + straightDemand * 115 + (track.lengthKm >= 8 ? 38 : track.lengthKm >= 5 ? 15 : 0),
  );

  return {
    straightDemand,
    brakingDemand,
    highSpeedCornerDemand,
    lowSpeedCornerDemand,
    idealTopSpeedKmh,
  };
}

export interface VehicleDynamicsInput {
  carSpec: CarSpec;
  ownedCar: OwnedCar;
  stats: EffectiveCarStats;
  track?: TrackDef;
  geometry?: TrackGeometry;
  surface?: SurfaceType;
  isWetRace?: boolean;
  paceRisk?: PaceRisk;
  setupOverride?: CarSetup;
}

/**
 * Motore Fisico Unificato (Single Source of Truth):
 * valuta prestazione dinamica, velocità reale con drag/rapporti, stabilità in frenata,
 * bilanciamento nelle 3 fasi della curva e compatibilità coi settori del circuito.
 */
export function evaluateVehicleDynamics(input: VehicleDynamicsInput): VehicleDynamicsSnapshot {
  const {
    carSpec,
    ownedCar,
    stats,
    track,
    geometry,
    surface = track?.surface ?? 'tarmac',
    isWetRace = false,
    paceRisk = 'standard',
    setupOverride,
  } = input;

  const profile = deriveCarPhysicsProfile(carSpec);
  const setup = setupOverride ?? resolveCarSetup(carSpec, ownedCar);
  const partIds = ownedCar.installedPartIds;

  const hasTurboStage1 = partIds.includes('eng_turbo_stage1');
  const hasTurboStage2 = partIds.includes('eng_turbo_stage2');
  const hasSportsSus = partIds.includes('sus_sports');
  const hasRacingSus = partIds.includes('sus_racing');
  const hasBrakes = partIds.some((id) => id.startsWith('brk_'));
  const hasWeightMod = partIds.some((id) => id.startsWith('wgt_'));

  const trackProfile: TrackPhysicsProfile =
    track && geometry
      ? deriveTrackPhysicsProfile(track, geometry)
      : {
          straightDemand: 0.5,
          brakingDemand: 0.5,
          highSpeedCornerDemand: 0.5,
          lowSpeedCornerDemand: 0.5,
          idealTopSpeedKmh: 235,
        };

  // 1. AERODINAMICA & VELOCITÀ REALE CON RAPPORTI DEL CAMBIO
  const dfFront = setup.downforceFront;
  const dfRear = setup.downforceRear;
  const dfDeltaFront = dfFront - profile.baseDownforceFront;
  const dfDeltaRear = dfRear - profile.baseDownforceRear;
  const totalAddedDf = Math.max(-20, dfDeltaFront + dfDeltaRear);

  // Più carico aero riduce leggermente la velocità di punta per resistenza indotta
  const aeroDragSpeedDelta = -totalAddedDf * 0.28;
  const aeroLimitedTopSpeedKmh = Math.max(125, stats.topSpeedKmh + aeroDragSpeedDelta);

  // Il rapporto finale e la spaziatura marce determinano il tetto meccanico al limitatore
  const defaultFinalDrive = carSpec.topSpeedKmh >= 285 || carSpec.category === 'race' ? 3.55 : 3.70;
  const finalDriveDelta = setup.finalDriveRatio - defaultFinalDrive; // positivo = rapporti più corti
  const spacingSpeedFactor =
    setup.gearSpacing === 'short' ? 0.92 : setup.gearSpacing === 'long' ? 1.07 : 1.0;
  const gearedTopSpeedKmh =
    stats.topSpeedKmh * (1 - finalDriveDelta * 0.12) * spacingSpeedFactor + 8;

  const realTopSpeedKmh = Math.round(clamp(Math.min(aeroLimitedTopSpeedKmh, gearedTopSpeedKmh), 120, 410));

  // Valutazione aderenza rapporti al circuito
  let gearingIssue: VehicleDynamicsSnapshot['gearingIssue'] = 'ok';
  let gearingPenalty = 0;

  if (
    trackProfile.straightDemand >= 0.48 &&
    (gearedTopSpeedKmh < aeroLimitedTopSpeedKmh - 14 ||
      (setup.finalDriveRatio >= 4.2 && trackProfile.straightDemand >= 0.52))
  ) {
    gearingIssue = 'too_short';
    gearingPenalty = clamp(
      (aeroLimitedTopSpeedKmh - gearedTopSpeedKmh) * 1.4 + (setup.finalDriveRatio - 3.9) * 28,
      14,
      62,
    );
  } else if (
    trackProfile.lowSpeedCornerDemand >= 0.55 &&
    trackProfile.straightDemand <= 0.45 &&
    (setup.finalDriveRatio <= 3.15 || setup.gearSpacing === 'long') &&
    gearedTopSpeedKmh > trackProfile.idealTopSpeedKmh + 32
  ) {
    gearingIssue = 'too_long';
    gearingPenalty = clamp(
      (3.45 - setup.finalDriveRatio) * 35 + (setup.gearSpacing === 'long' ? 18 : 0),
      14,
      58,
    );
  }
  const gearingMatchScore = Math.round(clamp(100 - gearingPenalty, 25, 100));

  // 2. SPINTA, TURBOLAG & PUNTEGGIO RETTILINEO
  const pwRatio = stats.powerHp / Math.max(0.45, stats.weightKg / 1000);
  const spacingAccelBonus =
    setup.gearSpacing === 'short' ? 6.5 : setup.gearSpacing === 'long' ? -5.0 : 0;
  const finalDriveAccelBonus = finalDriveDelta * 14;
  const shiftAccelBonus = (360 - stats.shiftTimeMs) * 0.055;

  // Turbo ad alta portata crea ritardo ai bassi nei tornanti lenti se non compensato
  let turboLagPenalty = 0;
  if (hasTurboStage2) {
    turboLagPenalty = clamp(
      Math.round((10 + trackProfile.lowSpeedCornerDemand * 10) - (setup.finalDriveRatio - 3.7) * 8),
      2,
      20,
    );
  } else if (hasTurboStage1) {
    turboLagPenalty = Math.round(3 + trackProfile.lowSpeedCornerDemand * 4);
  }

  const straightSpeedScore = Number(
    clamp((realTopSpeedKmh - 130) * 0.45 + Math.sqrt(pwRatio) * 2.4, 20, 130).toFixed(1),
  );
  const accelerationScore = Number(
    clamp(
      Math.sqrt(pwRatio) * 4.4 +
        spacingAccelBonus +
        finalDriveAccelBonus +
        shiftAccelBonus -
        turboLagPenalty * 0.55,
      20,
      130,
    ).toFixed(1),
  );

  // 3. FRENATA & STABILITÀ IN STACCATA
  const brakeHardwareBonus = hasBrakes ? 14 : 0;
  const absSurfacePenalty = setup.absLevel === 0 && (isWetRace || surface !== 'tarmac') ? 14 : 0;
  const rearBiasPenalty = setup.brakeBalance > 0.5 ? (setup.brakeBalance - 0.5) * 9.5 : 0;
  const frontBiasStabilizer = setup.brakeBalance < 0 ? Math.min(8, Math.abs(setup.brakeBalance) * 2.2) : 0;
  const rakePenalty = Math.max(0, setup.rideHeightRear - setup.rideHeightFront) * 0.25;
  const rigidityPenalty =
    ownedCar.wear.rigidityHealth < 50 ? (50 - ownedCar.wear.rigidityHealth) * 0.55 : 0;

  const brakingStability = Math.round(
    clamp(
      64 +
        brakeHardwareBonus +
        frontBiasStabilizer +
        (hasRacingSus ? 6 : hasSportsSus ? 3 : 0) -
        rearBiasPenalty -
        absSurfacePenalty -
        rakePenalty -
        rigidityPenalty -
        (isWetRace ? 8 : 0),
      15,
      99,
    ),
  );

  // 4. BILANCIAMENTO NELLE 3 FASI DELLA CURVA (-100 Sovrasterzo .. +100 Sottosterzo)
  const sens = profile.setupSensitivity;
  const baseWeightUndersteer = (profile.weightBiasFront - 0.5) * 145; // FF +16, FR +3, MR -10, RR -16
  const weightMassPenalty = Math.max(0, (stats.weightKg - 1100) / 38) * (hasWeightMod ? 0.65 : 1.0);

  // Effetti assetto sospensioni e aero
  const aeroBalanceShift = ((dfRear - profile.baseDownforceRear) - (dfFront - profile.baseDownforceFront)) * 0.55;
  const arbBalanceShift = (setup.antiRollFront - setup.antiRollRear) * 3.6 * sens;
  const springBalanceShift = (setup.springRateFront - setup.springRateRear) * 0.28 * sens;
  const camberFrontShift = (1.5 - setup.camberFront) * 4.5; // Poco camber ant aumenta sottosterzo
  const brakeEntryShift = -setup.brakeBalance * 4.2; // Più freno dietro -> meno sottosterzo / più sovrasterzo in ingresso
  const lsdDecelEntryShift = (setup.lsdDecel - 20) * 0.25;

  const surfaceOversteerPush =
    (isWetRace ? -14 : 0) +
    (surface === 'dirt' || surface === 'snow' ? -12 : 0) +
    (paceRisk === 'overtake' ? -11 : paceRisk === 'push' ? -5 : 0);

  const cornerEntryBalance = Math.round(
    clamp(
      baseWeightUndersteer +
        weightMassPenalty +
        arbBalanceShift * 0.7 +
        springBalanceShift * 0.6 +
        camberFrontShift +
        brakeEntryShift +
        lsdDecelEntryShift +
        aeroBalanceShift * 0.45 +
        surfaceOversteerPush * 0.45,
      -95,
      95,
    ),
  );

  const midCornerBalance = Math.round(
    clamp(
      baseWeightUndersteer +
        weightMassPenalty +
        arbBalanceShift +
        springBalanceShift * 0.8 +
        camberFrontShift * 0.85 +
        aeroBalanceShift * 0.85 +
        surfaceOversteerPush * 0.65,
      -95,
      95,
    ),
  );

  // Uscita: FF pattina e allarga (+), RWD/MR/RR scodano (-); TC attenua lo scodamento
  const drivetrainExitBias =
    carSpec.drivetrain === 'FF'
      ? 24 + (stats.powerHp - 150) * 0.04
      : carSpec.drivetrain === '4WD'
      ? 4
      : carSpec.drivetrain === 'FR'
      ? -18 - (stats.powerHp - 180) * 0.035
      : -24 - (stats.powerHp - 180) * 0.04;

  const lsdAccelEffect =
    carSpec.drivetrain === 'FF'
      ? (setup.lsdAccel - 22) * 0.35
      : -(setup.lsdAccel - 30) * 0.45;
  const tcDamping = setup.tractionControl * (drivetrainExitBias < 0 ? 4.2 : -1.8);

  const cornerExitBalance = Math.round(
    clamp(
      drivetrainExitBias +
        lsdAccelEffect +
        tcDamping +
        arbBalanceShift * 0.45 +
        aeroBalanceShift * 0.6 +
        surfaceOversteerPush,
      -95,
      95,
    ),
  );

  // 5. ADERENZA IN PERCORRENZA & TRAZIONE IN USCITA
  const activeSurfaceGrip =
    surface === 'dirt' ? stats.gripDirt : surface === 'snow' ? stats.gripSnow : stats.gripTarmac;

  const camberGripBonus =
    clamp(2.8 - Math.abs(setup.camberFront - 2.1) * 1.4, -2, 3) +
    clamp(2.2 - Math.abs(setup.camberRear - 1.5) * 1.2, -2, 2.5);
  const aeroCornerBonus =
    (dfFront * 0.07 + dfRear * 0.08) * (0.45 + trackProfile.highSpeedCornerDemand * 0.85);
  const imbalancePenalty =
    (Math.max(0, Math.abs(midCornerBalance) - 24) * 0.16) +
    (Math.max(0, Math.abs(cornerEntryBalance) - 28) * 0.10);

  const midCornerGrip = Number(
    clamp(
      activeSurfaceGrip +
        camberGripBonus +
        aeroCornerBonus +
        (hasRacingSus ? 3 : hasSportsSus ? 1.5 : 0) -
        imbalancePenalty,
      30,
      135,
    ).toFixed(1),
  );

  const dtTractionBonus =
    carSpec.drivetrain === '4WD'
      ? surface === 'dirt' || surface === 'snow'
        ? 18
        : isWetRace
        ? 11
        : 6
      : carSpec.drivetrain === 'FF' && (surface === 'dirt' || surface === 'snow')
      ? -8
      : 0;
  const exitImbalancePenalty = Math.max(0, Math.abs(cornerExitBalance) - 26) * 0.18;
  const cornerExitTraction = Number(
    clamp(
      activeSurfaceGrip +
        dtTractionBonus +
        dfRear * 0.06 -
        exitImbalancePenalty -
        turboLagPenalty * 0.35,
      25,
      135,
    ).toFixed(1),
  );

  // 6. STRESS GOMME & EFFICIENZA AERODINAMICA
  const excessCamberStress =
    Math.max(0, setup.camberFront - 2.8) * 0.08 + Math.max(0, setup.camberRear - 2.2) * 0.08;
  const weightStress = (stats.weightKg - 1050) / 1800;
  const powerWheelspinStress = Math.max(0, stats.powerHp - 250) / 1400;
  const tcRelief = setup.tractionControl * 0.03;
  const paceStress = paceRisk === 'overtake' ? 0.18 : paceRisk === 'push' ? 0.09 : paceRisk === 'cautious' ? -0.08 : 0;

  const tyreStressFactor = Number(
    clamp(
      0.92 + weightStress + powerWheelspinStress + excessCamberStress + paceStress - tcRelief,
      0.65,
      1.65,
    ).toFixed(2),
  );

  const aeroEfficiency = Math.round(
    clamp(65 + (dfFront + dfRear) * 0.22 - Math.max(0, totalAddedDf - 45) * 0.45, 30, 99),
  );

  return {
    realTopSpeedKmh,
    straightSpeedScore,
    accelerationScore,
    brakingStability,
    cornerEntryBalance,
    midCornerBalance,
    cornerExitBalance,
    midCornerGrip,
    cornerExitTraction,
    tyreStressFactor,
    gearingMatchScore,
    gearingIssue,
    aeroEfficiency,
    turboLagPenalty,
  };
}

export interface LapSpeedInput {
  track: TrackDef;
  geometry: TrackGeometry;
  topSpeedKmh: number;
  accelScore: number;
  midCornerGrip: number;
  brakingStability: number;
  cornerExitTraction: number;
  turboLagPenalty?: number;
  isWetRace?: boolean;
}

/**
 * Risolutore fisico di curva/rettilineo su geometria reale del tracciato:
 * 1) calcola la velocità limite laterale in ogni stazione in base alla curvatura |k| e al grip;
 * 2) propaga in avanti i limiti di accelerazione in uscita di curva;
 * 3) propaga all'indietro le zone di frenata in ingresso curva (rallentamento prima della corda);
 * 4) integra il tempo cumulativo per mappare fedelmente spazio <-> tempo sul giro.
 */
export function computeLapSpeedProfile(input: LapSpeedInput): LapSpeedProfile {
  const {
    track,
    geometry,
    topSpeedKmh,
    accelScore,
    midCornerGrip,
    brakingStability,
    cornerExitTraction,
    turboLagPenalty = 0,
    isWetRace = false,
  } = input;

  const samples = geometry.samples;
  const n = Math.max(1, samples.length);
  const trackMeters = Math.max(800, track.lengthKm * 1000);
  // Scala fisica calibrata per zone di staccata/accelerazione realistiche su circuiti SVG schematici
  const physicsLapMeters = clamp(trackMeters, 1800, 6500);
  const dsPhysics = physicsLapMeters / n;
  const dsTiming = trackMeters / n;

  const topSpeedMs = clamp(topSpeedKmh, 110, 410) / 3.6;
  const surfaceFactor =
    track.surface === 'snow' ? 0.78 : track.surface === 'dirt' ? 0.84 : isWetRace ? 0.9 : 1.0;
  const gripNorm = clamp((midCornerGrip / 100) * surfaceFactor, 0.42, 1.45);

  const vLimit: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const kappa = samples[i].absCurvature;
    if (kappa <= 0.0045) {
      vLimit[i] = topSpeedMs;
    } else {
      const vCornerMs = Math.sqrt((18.5 * gripNorm) / Math.max(0.0022, kappa - 0.0025));
      vLimit[i] = Math.min(topSpeedMs, Math.max(12.2, vCornerMs));
    }
  }

  // Passaggio in avanti (2 giri completi): vincolo di accelerazione progressiva fuori dalle curve
  const aAccelBase = clamp(
    2.8 + (accelScore - 40) * 0.055 + (cornerExitTraction - 85) * 0.02,
    2.2,
    9.2,
  );
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const vCurr = vLimit[i];
      const lagFactor =
        vCurr < 28 && turboLagPenalty > 0 ? clamp(1 - turboLagPenalty * 0.012, 0.72, 1) : 1;
      const aeroFade = clamp(1 - Math.pow(vCurr / Math.max(30, topSpeedMs), 2) * 0.55, 0.25, 1);
      const vReach = Math.sqrt(vCurr * vCurr + 2 * aAccelBase * lagFactor * aeroFade * dsPhysics);
      if (vReach < vLimit[next]) {
        vLimit[next] = vReach;
      }
    }
  }

  // Passaggio all'indietro (2 giri completi): vincolo di frenata in avvicinamento alla curva
  const aBrake = clamp(
    6.0 +
      (brakingStability - 60) * 0.08 +
      (midCornerGrip - 90) * 0.06 -
      (isWetRace ? 2.0 : 0) -
      (track.surface === 'dirt' || track.surface === 'snow' ? 1.6 : 0),
    4.0,
    14.5,
  );
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      const next = (i + 1) % n;
      const vNext = vLimit[next];
      const vBrakeEntry = Math.sqrt(vNext * vNext + 2 * aBrake * dsPhysics);
      if (vBrakeEntry < vLimit[i]) {
        vLimit[i] = vBrakeEntry;
      }
    }
  }

  // Integra il tempo cumulativo di percorrenza per ottenere il legame esatto tempo <-> distanza
  const cumTime: number[] = new Array(n + 1);
  cumTime[0] = 0;
  let minSpeedKmh = Infinity;
  let maxSpeedKmh = 0;

  for (let i = 0; i < n; i++) {
    const v0 = vLimit[i];
    const v1 = vLimit[(i + 1) % n];
    const vAvg = Math.max(10, (v0 + v1) * 0.5);
    cumTime[i + 1] = cumTime[i] + dsTiming / vAvg;

    const kmh = v0 * 3.6;
    if (kmh < minSpeedKmh) minSpeedKmh = kmh;
    if (kmh > maxSpeedKmh) maxSpeedKmh = kmh;
  }

  const lapTimeSec = Math.max(15, Number(cumTime[n].toFixed(2)));
  const totalCum = Math.max(0.001, cumTime[n]);

  const profileSamples: LapSpeedSample[] = samples.map((sample, i) => {
    const vCurr = vLimit[i];
    const vNext = vLimit[(i + 1) % n];
    const isBraking = vNext - vCurr < -0.55;
    return {
      s: sample.s,
      speedKmh: Number((vCurr * 3.6).toFixed(1)),
      timeFraction: cumTime[i] / totalCum,
      isBraking,
    };
  });

  return {
    lapTimeSec,
    minCornerSpeedKmh: Number(minSpeedKmh.toFixed(1)),
    maxStraightSpeedKmh: Number(maxSpeedKmh.toFixed(1)),
    samples: profileSamples,
  };
}

/**
 * Stima parametri fisici coerenti per un rivale a partire dai suoi PP e da un piccolo offset di stile
 * (alcuni avversari privilegiano l'allungo sul dritto, altri l'ingresso e la percorrenza in curva).
 */
export function deriveRivalPhysicsInputs(
  pp: number,
  isWetRace: boolean,
  surface: SurfaceType,
  styleSeed = 0,
): Omit<LapSpeedInput, 'track' | 'geometry'> {
  const safePp = clamp(pp, 220, 820);
  const norm = (safePp - 260) / 480; // ~0 (kei) .. ~1 (prototipi)
  const styleBias = ((styleSeed % 3) - 1) * 0.05; // -5% / 0 / +5% tra dritto e curva

  const topSpeedKmh = Math.round(clamp(168 + norm * 185 + styleBias * 140, 145, 390));
  const accelScore = Number(clamp(44 + norm * 72 + styleBias * 35, 32, 125).toFixed(1));
  const baseSurfaceGrip =
    surface === 'snow' ? 76 : surface === 'dirt' ? 82 : isWetRace ? 88 : 94;
  const midCornerGrip = Number(
    clamp(baseSurfaceGrip + norm * 28 - styleBias * 45, 58, 130).toFixed(1),
  );
  const brakingStability = Math.round(clamp(62 + norm * 32 - (isWetRace ? 6 : 0), 42, 96));
  const cornerExitTraction = Number(clamp(midCornerGrip + norm * 6, 55, 130).toFixed(1));

  return {
    topSpeedKmh,
    accelScore,
    midCornerGrip,
    brakingStability,
    cornerExitTraction,
    turboLagPenalty: 0,
    isWetRace,
  };
}

/**
 * Campiona posizione sul tracciato (giri in spazio), velocità istantanea (km/h) e stato di frenata
 * a partire dal progresso temporale normalizzato (giri in tempo).
 */
export function sampleLapProfileAtTime(
  profile: LapSpeedProfile,
  timeLaps: number,
): { distanceLaps: number; speedKmh: number; isBraking: boolean } {
  const samples = profile.samples;
  const n = samples.length;
  if (n === 0) {
    return { distanceLaps: timeLaps, speedKmh: 120, isBraking: false };
  }

  const wholeLaps = Math.floor(timeLaps);
  const fracTime = clamp(timeLaps - wholeLaps, 0, 0.9999999);

  // Ricerca binaria dell'intervallo temporale [t0, t1) che contiene fracTime
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].timeFraction <= fracTime) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  const i = lo;
  const next = (i + 1) % n;
  const t0 = samples[i].timeFraction;
  const t1 = i + 1 < n ? samples[i + 1].timeFraction : 1;
  const localRatio = clamp((fracTime - t0) / Math.max(1e-7, t1 - t0), 0, 1);

  const s0 = i / n;
  const s1 = (i + 1) / n;
  const sWrapped = s0 + (s1 - s0) * localRatio;

  const speedKmh =
    samples[i].speedKmh + (samples[next].speedKmh - samples[i].speedKmh) * localRatio;
  const isBraking = samples[i].isBraking;

  return {
    distanceLaps: wholeLaps + sWrapped,
    speedKmh,
    isBraking,
  };
}

