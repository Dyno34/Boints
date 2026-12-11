export type Language = 'it' | 'en';
export type ThemeMode = 'light' | 'dark';
export type MapStyle = 'gt4_classic' | 'gt7_topographic' | 'gt2_blueprint' | 'txr_highway';

export interface DebugFlags {
  infiniteCredits: boolean;
  unlockAllEvents: boolean;
  unlockAllInvites: boolean;
  noSnodoGameOver: boolean;
}

export type Drivetrain = 'FF' | 'FR' | 'MR' | 'RR' | '4WD';

// Macro-regioni geografiche usate per classificare automaticamente anche paesi aggiunti in futuro al DB
export type CountryRegion = 'europe' | 'americas' | 'asia_pacific' | 'other';

// Codici nazione noti (ISO/GT4) per suggerimenti e bandiere predefinite; CountryCode resta aperto a qualsiasi codice futuro
export type KnownCountryCode =
  | 'JP'
  | 'DE'
  | 'IT'
  | 'US'
  | 'UK'
  | 'FR'
  | 'KR'
  | 'AU'
  | 'SE'
  | 'ES'
  | 'NL'
  | 'BE'
  | 'CH'
  | 'AT'
  | 'FI'
  | 'DK'
  | 'NO'
  | 'PL'
  | 'CZ'
  | 'PT'
  | 'BR'
  | 'CA'
  | 'CN'
  | 'IN';

export type CountryCode = KnownCountryCode | (string & {});

// Divisione netta tra vetture stradali omologate e vetture/prototipi da corsa
export type CarCategory = 'road' | 'race';

export type SurfaceType = 'tarmac' | 'wet' | 'dirt' | 'snow';

export type LicenceCode = 'NONE' | 'B' | 'A' | 'IB' | 'IA' | 'S';

export type PaceRisk = 'cautious' | 'standard' | 'push' | 'overtake';

export type PartCategory =
  | 'engine'
  | 'exhaust'
  | 'weight'
  | 'transmission'
  | 'tyres'
  | 'suspension'
  | 'brakes'
  | 'aero';

export interface CarSpec {
  id: string;
  brand: string;
  model: string;
  year: number;
  country: CountryCode;
  drivetrain: Drivetrain;
  powerHp: number;
  weightKg: number;
  topSpeedKmh: number;
  shiftTimeMs: number;
  gripTarmac: number; // 70 - 115 scale inspired by GT4 SpecDB
  gripDirt: number;   // 40 - 110 scale
  priceCr: number;
  isUsedOnly: boolean;
  category: CarCategory;
  descIt: string;
  descEn: string;
}

export interface CarWear {
  oilHealth: number;      // 0 - 100 (dirty below 40 -> -5% HP)
  tyreHealth: number;     // 0 - 100 (low -> grip penalty)
  rigidityHealth: number; // 0 - 100 (low -> handling/spin risk)
  mileageKm: number;
}

export type TorqueBand = 'low_end' | 'balanced' | 'high_rev';

export type GearSpacingPreset = 'short' | 'balanced' | 'long';

// Profilo fisico intrinseco della vettura derivato dall'architettura meccanica
export interface CarPhysicsProfile {
  weightBiasFront: number; // 0.35 (RR/MR) .. 0.65 (FF pesante)
  torqueBand: TorqueBand;
  baseDragCoeff: number; // ~0.27 .. 0.44
  baseDownforceFront: number; // 0 .. 100
  baseDownforceRear: number; // 0 .. 100
  setupSensitivity: number; // 0.7 .. 1.4
}

// Configurazione completa di Messa a Punto salvata per singola auto (Fasi 1-3)
export interface CarSetup {
  downforceFront: number; // 0 .. 100
  downforceRear: number;  // 0 .. 100
  finalDriveRatio: number; // 2.50 .. 5.00
  gearSpacing: GearSpacingPreset;
  brakeBalance: number; // -5 (più anteriore) .. +5 (più posteriore)
  rideHeightFront: number; // 0 .. 100 (50 neutro)
  rideHeightRear: number;  // 0 .. 100 (50 neutro)
  springRateFront: number; // 0 .. 100 (50 neutro)
  springRateRear: number;  // 0 .. 100 (50 neutro)
  camberFront: number; // 0.0 .. 4.5 gradi
  camberRear: number;  // 0.0 .. 4.5 gradi
  antiRollFront: number; // 1 .. 10
  antiRollRear: number;  // 1 .. 10
  lsdInitial: number; // 5 .. 60
  lsdAccel: number;   // 5 .. 60
  lsdDecel: number;   // 5 .. 60
  tractionControl: number; // 0 .. 5
  absLevel: number; // 0 .. 3
}

// Slot di configurazione salvato sulla singola auto (usato nella pagina dedicata Messa a Punto)
export interface SetupPresetSlot {
  id: string;
  name: string;
  setup: CarSetup;
  updatedDay: number;
}

// Flag che indicano quali parametri di Messa a Punto sono sbloccati dai pezzi montati
export interface SetupUnlockFlags {
  aeroFront: boolean;
  aeroRear: boolean;
  transmission: boolean;
  brakeBalance: boolean;
  suspension: boolean;
  lsd: boolean;
}

export interface OwnedCar {
  instanceId: string;
  carId: string;
  acquiredDay: number;
  isUsedPurchase: boolean;
  installedPartIds: string[];
  wear: CarWear;
  setup?: CarSetup;
  savedSetups?: SetupPresetSlot[];
  lastDebrief?: DriverDebrief;
}

export interface TuningPart {
  id: string;
  category: PartCategory;
  nameIt: string;
  nameEn: string;
  descIt: string;
  descEn: string;
  priceCr: number;
  // Stat modifiers (additive or multiplicative)
  hpMultiplier?: number;      // e.g. 1.08 for +8% HP
  hpBonus?: number;           // flat HP bonus
  weightDeltaKg?: number;     // negative reduces weight
  weightMultiplier?: number;  // e.g. 0.90 for -10% weight
  shiftTimeDeltaMs?: number;  // negative = faster shifts
  topSpeedDeltaKmh?: number;
  gripTarmacBonus?: number;
  gripDirtBonus?: number;
  gripSnowBonus?: number;
  unlocksSurface?: 'dirt' | 'snow';
}

export interface EffectiveCarStats {
  powerHp: number;
  weightKg: number;
  topSpeedKmh: number;
  shiftTimeMs: number;
  gripTarmac: number;
  gripDirt: number;
  gripSnow: number;
  pp: number; // Performance Points index
  hasDirtTyres: boolean;
  hasSnowTyres: boolean;
}

export interface StatDeltas {
  powerHp: number;
  weightKg: number;
  topSpeedKmh: number;
  shiftTimeMs: number;
  gripTarmac: number;
  gripDirt: number;
  pp: number;
}

export interface DriverProfile {
  name: string;
  level: number;
  xp: number;
  xpToNext: number;
  skill: number;       // 1 - 100 (cornering & precision)
  consistency: number; // 1 - 100 (mistake avoidance)
  overtake: number;    // 1 - 100 (racecraft & passing)
  dirtSnowMastery: number; // 1 - 100
  racesEntered: number;
  racesWon: number;
}

export interface BrandInvite {
  brand: string;
  country: CountryCode;
  expiresDay: number;
  sourceEventTitle: string;
}

export interface UsedListing {
  listingId: string;
  carId: string;
  priceCr: number;
  mileageKm: number;
  isRareGem: boolean;
  initialOilHealth: number;
  initialRigidityHealth: number;
}

export interface TrackPhysicsProfile {
  straightDemand: number; // 0 .. 1
  brakingDemand: number; // 0 .. 1
  highSpeedCornerDemand: number; // 0 .. 1
  lowSpeedCornerDemand: number; // 0 .. 1
  idealTopSpeedKmh: number; // Velocità obiettivo di riferimento sul dritto principale
}

export interface TrackDef {
  id: string;
  name: string;
  surface: SurfaceType;
  lengthKm: number;
  turns: number;
  corneringDemand: number; // 0 - 1 (high = technical, low = power track)
  svgPath: string;
  viewBox: string;
  descIt: string;
  descEn: string;
}

export type HallId =
  | 'beginner'
  | 'professional'
  | 'extreme'
  | 'endurance'
  | 'european'
  | 'american'
  | 'japanese'
  | 'special'
  | 'dirt_snow'
  | 'missions';

export interface RaceRegulations {
  maxHp?: number;
  minWeightKg?: number;
  maxPp?: number;
  allowedCategories?: CarCategory[];
  allowedDrivetrains?: Drivetrain[];
  allowedCountries?: CountryCode[];
  allowedRegions?: CountryRegion[];
  requiredSurfaceTyre?: 'dirt' | 'snow';
}

export type EventFormat = 'series_top3' | 'championship';

export type EventPatternKind = 'stripes' | 'checkered' | 'grid' | 'topographic' | 'rally' | 'ice';

export interface EventVisualTheme {
  accentColor: string;
  secondaryColor: string;
  backdropImage?: string; // Prepared path/URL for a dedicated event background image
  patternKind?: EventPatternKind;
}

export interface EventStage {
  id: string;
  titleIt: string;
  titleEn: string;
  trackId: string;
  laps: number;
  surface: SurfaceType;
  rainChance: number; // 0 - 1
}

export interface EventRivalSpec {
  name: string;
  carLabel: string;
  pp: number; // PP reale del rivale, usato nei calcoli ma nascosto al giocatore
}

export interface RaceEvent {
  id: string;
  hall: HallId;
  format: EventFormat;
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  visualTheme: EventVisualTheme;
  stages: EventStage[];
  rivals: EventRivalSpec[];
  requiredLicence: LicenceCode;
  recommendedDriverLevel: number;
  prizeCr: number; // Base 1st-place payout per single race
  championshipBonusCr: number; // Completion bonus on Series clear or Championship P1
  baseXp: number;
  isSnodo: boolean;
  phaseRequired: number;
  unlocksPhase?: number;
  inviteRewardBrand?: string;
  regulations?: RaceRegulations;
  isPlaceholder?: boolean;
}

export interface LicenceExam {
  code: Exclude<LicenceCode, 'NONE'>;
  nameIt: string;
  nameEn: string;
  descIt: string;
  descEn: string;
  entryFeeCr: number;
  minPilotLevel: number;
  minSkill: number;
  rewardXp: number;
  unlocksIt: string;
  unlocksEn: string;
}

export interface ChampionshipRival {
  id: string;
  name: string;
  carLabel: string;
  pp: number; // PP interno del rivale (nascosto al giocatore)
  points: number;
  basePaceScore?: number; // Compatibilità con salvataggi precedenti
}

export interface ChampionshipStandingRow {
  isPlayer: boolean;
  name: string;
  carLabel: string;
  points: number;
  lastRoundPos?: number;
}

export interface ActiveChampionshipState {
  eventId: string;
  currentStageIndex: number; // 0-based index of the next round to run
  playerPoints: number;
  roundPositions: number[];
  rivals: ChampionshipRival[];
}

export type TrackSectorType = 'straight' | 'medium_corner' | 'tight_corner';

export interface TrackSample {
  s: number; // normalized [0, 1)
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  signedCurvature: number;
  absCurvature: number;
  sectorType: TrackSectorType;
}

export interface TrackGeometry {
  trackId: string;
  totalLength: number;
  samples: TrackSample[];
  straightRatio: number;
  cornerRatio: number;
}

export type DriverSymptomCode =
  | 'front_push'
  | 'rear_snap'
  | 'brake_rear_lock'
  | 'gearing_too_short'
  | 'gearing_too_long'
  | 'tyre_overstress'
  | 'turbo_lag'
  | 'no_tyre_grip'
  | 'engine_flat'
  | 'oil_sluggish'
  | 'slow_shifts'
  | 'chassis_fatigue'
  | 'driver_overwhelmed'
  | 'balanced';

export type DrivingTendency =
  | 'understeer'
  | 'oversteer'
  | 'power_deficit'
  | 'driver_limit'
  | 'balanced';

export type DepartmentKey =
  | 'engine'
  | 'transmission'
  | 'tyres'
  | 'handling_brakes'
  | 'pace_control';

export type DepartmentStatus = 'solid' | 'limit' | 'critical';

export type DriverPersonality = 'methodical' | 'aggressive' | 'cautious';

export interface DepartmentFeeling {
  key: DepartmentKey;
  status: DepartmentStatus;
  severity: number; // 0..100
}

export interface SymptomAssessment {
  code: DriverSymptomCode;
  department: DepartmentKey;
  severity: number; // 0..100
}

export interface DriverDebrief {
  tendency: DrivingTendency;
  personality: DriverPersonality;
  primarySymptom: DriverSymptomCode;
  secondarySymptom?: DriverSymptomCode;
  symptoms: SymptomAssessment[];
  quoteIt: string;
  quoteEn: string;
  liveNoteIt: string;
  liveNoteEn: string;
  departments: DepartmentFeeling[];
}

// Snapshot dinamico prodotto dal Motore Fisico Unificato (Single Source of Truth)
export interface VehicleDynamicsSnapshot {
  realTopSpeedKmh: number;
  straightSpeedScore: number; // 0 .. 130
  accelerationScore: number; // 0 .. 130
  brakingStability: number; // 0 .. 100 (<46 indica bloccaggio posteriore in staccata)
  cornerEntryBalance: number; // -100 (sovrasterzo) .. +100 (sottosterzo)
  midCornerBalance: number; // -100 .. +100
  cornerExitBalance: number; // -100 .. +100
  midCornerGrip: number; // 0 .. 130
  cornerExitTraction: number; // 0 .. 130
  tyreStressFactor: number; // 0.65 .. 1.65
  gearingMatchScore: number; // 0 .. 100
  gearingIssue: 'ok' | 'too_short' | 'too_long';
  aeroEfficiency: number; // 0 .. 100
  turboLagPenalty: number; // 0 .. 25
}

export interface LapSpeedSample {
  s: number; // [0, 1)
  speedKmh: number;
  timeFraction: number; // [0, 1) frazione cumulativa del tempo sul giro
  isBraking: boolean;
}

export interface LapSpeedProfile {
  lapTimeSec: number;
  minCornerSpeedKmh: number;
  maxStraightSpeedKmh: number;
  samples: LapSpeedSample[];
}

// Scheletro stile di guida AI (Fase 4 simulatore multi-agente)
export type AiDrivingStyle =
  | 'late_braker'
  | 'apex_specialist'
  | 'straight_charger'
  | 'consistent_veteran'
  | 'opportunist';

export interface AiDriverProfile {
  id: string;
  name: string;
  style: AiDrivingStyle;
  skill: number;
  consistency: number;
  overtake: number;
  defensiveSkill: number;
  tyreManagement: number;
}

export type RaceSectorEventType =
  | 'overtake'
  | 'defended'
  | 'draft_pass'
  | 'brake_lock'
  | 'wide_corner'
  | 'wheelspin_exit'
  | 'mistake';

export interface RaceSectorEvent {
  lap: number;
  sectorIndex: number;
  progress01: number;
  type: RaceSectorEventType;
  actorId: string;
  targetId?: string;
  sectorType: TrackSectorType;
  noteIt: string;
  noteEn: string;
}

export interface RaceTimelineKeyframe {
  tNorm: number;
  positions: Record<string, { raceProgress: number; lateralOffset: number; yawDeg: number }>;
}

export interface RaceTimeline {
  totalLaps: number;
  events: RaceSectorEvent[];
  keyframes: RaceTimelineKeyframe[];
}

export interface RaceCompetitorResult {
  id: string;
  name: string;
  carLabel: string;
  isPlayer: boolean;
  finalPosition: number;
  gapSeconds: number;
  lapStrengths: number[];
  carId?: string;
  aiStyle?: AiDrivingStyle;
  rivalPp?: number;
}

export interface RaceResult {
  eventId: string;
  stageId: string;
  stageTitleIt: string;
  stageTitleEn: string;
  stageIndex: number;
  totalStages: number;
  trackId: string;
  laps: number;
  paceRisk: PaceRisk;
  format: EventFormat;
  won: boolean; // Race P1
  qualifiedTop3: boolean; // Race P1-P3
  position: number;
  fieldSize: number;
  isWetRace: boolean;
  creditsEarned: number;
  championshipBonusCr: number;
  xpEarned: number;
  antiCheatFactor: number; // 1.0 = fair match, <1.0 = overpowered car penalty
  isSnodoKo: boolean;
  hadMistakeOrDnf: boolean;
  eventCompletedNow: boolean;
  championshipFinalPosition?: number;
  championshipStandings?: ChampionshipStandingRow[];
  reasonIt: string;
  reasonEn: string;
  prizeCarId?: string;
  inviteGranted?: BrandInvite;
  newDay: number;
  debrief: DriverDebrief;
  competitors: RaceCompetitorResult[];
  dynamicsSnapshot?: VehicleDynamicsSnapshot;
  timeline?: RaceTimeline;
}

export interface RunHistoryEntry {
  runId: string;
  endedDay: number;
  phaseReached: number;
  reason: 'snodo_ko' | 'bankruptcy' | 'victory';
  driverLevel: number;
  racesWon: number;
  finalCredits: number;
}

export interface MetaProgression {
  totalRuns: number;
  bestPhaseReached: number;
  unlockedMilestones: string[];
  runHistory: RunHistoryEntry[];
}

export interface CareerState {
  runId: string;
  day: number;
  phase: number;
  credits: number;
  activeCarInstanceId: string | null;
  garage: OwnedCar[];
  driver: DriverProfile;
  licences: Exclude<LicenceCode, 'NONE'>[];
  completedEventIds: string[];
  stageBestPositions: Record<string, number>;
  activeChampionship: ActiveChampionshipState | null;
  invites: BrandInvite[];
  usedMarketSeedDay: number;
  usedListings: UsedListing[];
  status: 'active' | 'gameover_ko' | 'gameover_bankrupt';
  lastEndReason?: string;
}

export interface SaveFilePayload {
  version: number;
  language: Language;
  theme?: ThemeMode;
  mapStyle?: MapStyle;
  debug?: DebugFlags;
  career: CareerState;
  meta: MetaProgression;
}
