import { PartCategory, TuningPart } from '../logic/types';

export const OIL_CHANGE_CR = 50;
export const TYRE_SERVICE_CR = 450;
export const RIGIDITY_REFRESH_CR = 5000;

export const PART_CATEGORIES: { id: PartCategory; labelIt: string; labelEn: string }[] = [
  { id: 'engine', labelIt: 'Motore / Turbo', labelEn: 'Engine / Turbo' },
  { id: 'exhaust', labelIt: 'Scarico', labelEn: 'Exhaust' },
  { id: 'weight', labelIt: 'Alleggerimento', labelEn: 'Weight Reduction' },
  { id: 'transmission', labelIt: 'Trasmissione', labelEn: 'Transmission' },
  { id: 'tyres', labelIt: 'Pneumatici', labelEn: 'Tyres' },
  { id: 'suspension', labelIt: 'Sospensioni', labelEn: 'Suspension' },
  { id: 'brakes', labelIt: 'Freni', labelEn: 'Brakes' },
  { id: 'aero', labelIt: 'Aerodinamica', labelEn: 'Aerodynamics' },
];

export const TUNING_PARTS: TuningPart[] = [
  // Engine / Turbo
  {
    id: 'eng_ecu_sport',
    category: 'engine',
    nameIt: 'Rimappatura Centralina Sport',
    nameEn: 'Sports ECU Tune',
    descIt: 'Ottimizza anticipo e iniezione per aumentare potenza e reattivita.',
    descEn: 'Optimizes ignition timing and fueling for crisp power gains.',
    priceCr: 1500,
    hpMultiplier: 1.07,
    topSpeedDeltaKmh: 5,
  },
  {
    id: 'eng_turbo_stage1',
    category: 'engine',
    nameIt: 'Kit Turbo Stage 1',
    nameEn: 'Turbo Kit Stage 1',
    descIt: 'Sovralimentazione leggera ideale per medie e compatte.',
    descEn: 'Low-boost turbocharging ideal for kei and compact builds.',
    priceCr: 4500,
    hpMultiplier: 1.18,
    topSpeedDeltaKmh: 14,
  },
  {
    id: 'eng_turbo_stage2',
    category: 'engine',
    nameIt: 'Kit Turbo Stage 2',
    nameEn: 'Turbo Kit Stage 2',
    descIt: 'Turbina ad alta portata e intercooler maggiorato per spinta brutale.',
    descEn: 'High-flow turbocharger and upgraded intercooler for serious pull.',
    priceCr: 12500,
    hpMultiplier: 1.32,
    topSpeedDeltaKmh: 24,
  },

  // Exhaust
  {
    id: 'exh_sports',
    category: 'exhaust',
    nameIt: 'Scarico Sportivo',
    nameEn: 'Sports Exhaust',
    descIt: 'Riduce la contropressione liberando cavalli agli alti regimi.',
    descEn: 'Reduces backpressure to free top-end horsepower.',
    priceCr: 1600,
    hpMultiplier: 1.05,
    weightDeltaKg: -5,
    topSpeedDeltaKmh: 4,
  },
  {
    id: 'exh_racing_titanium',
    category: 'exhaust',
    nameIt: 'Scarico Racing Titanio',
    nameEn: 'Titanium Racing Exhaust',
    descIt: 'Linea completa ultrasottile da competizione con risparmio di peso.',
    descEn: 'Full-length competition titanium system with real weight savings.',
    priceCr: 4800,
    hpMultiplier: 1.10,
    weightDeltaKg: -14,
    topSpeedDeltaKmh: 8,
  },

  // Weight Reduction
  {
    id: 'wgt_stage1',
    category: 'weight',
    nameIt: 'Alleggerimento Stage 1',
    nameEn: 'Weight Reduction Stage 1',
    descIt: 'Rimozione sedili posteriori e fonoassorbenti per agilità immediata.',
    descEn: 'Removes rear seats and sound deadening for sharper agility.',
    priceCr: 1200,
    weightMultiplier: 0.93,
    gripTarmacBonus: 1,
    gripDirtBonus: 1,
  },
  {
    id: 'wgt_stage2',
    category: 'weight',
    nameIt: 'Alleggerimento Stage 2',
    nameEn: 'Weight Reduction Stage 2',
    descIt: 'Vetri in policarbonato e componenti in fibra leggera.',
    descEn: 'Polycarbonate glazing and lightweight composite panels.',
    priceCr: 5500,
    weightMultiplier: 0.87,
    gripTarmacBonus: 2,
    gripDirtBonus: 2,
    topSpeedDeltaKmh: 4,
  },

  // Transmission
  {
    id: 'trn_close_ratio',
    category: 'transmission',
    nameIt: 'Cambio Ravvicinato Sport',
    nameEn: 'Close-Ratio Transmission',
    descIt: 'Accorcia le marce per uscire piu rapido dalle curve lente.',
    descEn: 'Tighter gear spacing for punchier exits out of slow corners.',
    priceCr: 3200,
    shiftTimeDeltaMs: -55,
    topSpeedDeltaKmh: -4,
  },
  {
    id: 'trn_full_custom',
    category: 'transmission',
    nameIt: 'Cambio Racing Sequenziale',
    nameEn: 'Full-Custom Racing Gearbox',
    descIt: 'Innesti fulminei da pista e rapportatura lunga regolabile.',
    descEn: 'Rapid racing gear shifts paired with tall top-end gearing.',
    priceCr: 10000,
    shiftTimeDeltaMs: -115,
    topSpeedDeltaKmh: 12,
  },

  // Tyres
  {
    id: 'tyr_sports_soft',
    category: 'tyres',
    nameIt: 'Gomme Sportive Morbide',
    nameEn: 'Sports Soft Tyres',
    descIt: 'Mescola stradale ad alta aderenza su asfalto asciutto e umido.',
    descEn: 'High-grip street compound suited for dry and damp tarmac.',
    priceCr: 2200,
    gripTarmacBonus: 5,
  },
  {
    id: 'tyr_racing_medium',
    category: 'tyres',
    nameIt: 'Gomme Racing Medie',
    nameEn: 'Racing Medium Tyres',
    descIt: 'Slick intagliate da competizione per eventi Professional ed Extreme.',
    descEn: 'Competition slicks built for Professional and Extreme tarmac halls.',
    priceCr: 7500,
    gripTarmacBonus: 11,
  },
  {
    id: 'tyr_dirt',
    category: 'tyres',
    nameIt: 'Gomme da Ghiaia / Rally',
    nameEn: 'Dirt / Gravel Tyres',
    descIt: 'Tassellatura rinforzata obbligatoria per gli eventi su sterrato.',
    descEn: 'Reinforced rally tread required to enter Gravel & Dirt events.',
    priceCr: 3800,
    gripDirtBonus: 18,
    unlocksSurface: 'dirt',
  },
  {
    id: 'tyr_snow',
    category: 'tyres',
    nameIt: 'Gomme da Neve Chiodate',
    nameEn: 'Studded Snow Tyres',
    descIt: 'Pneumatici chiodati obbligatori per i circuiti su neve e ghiaccio.',
    descEn: 'Studded winter compound required for Ice & Snow events.',
    priceCr: 4200,
    gripDirtBonus: 12,
    gripSnowBonus: 22,
    unlocksSurface: 'snow',
  },

  // Suspension
  {
    id: 'sus_sports',
    category: 'suspension',
    nameIt: 'Assetto Sportivo',
    nameEn: 'Sports Suspension',
    descIt: 'Molle ribassate e ammortizzatori tarati per ridurre il rollio.',
    descEn: 'Lowered springs and tuned dampers to cut body roll.',
    priceCr: 2600,
    gripTarmacBonus: 3,
    gripDirtBonus: 2,
  },
  {
    id: 'sus_racing',
    category: 'suspension',
    nameIt: 'Assetto Racing Regolabile',
    nameEn: 'Full-Custom Racing Suspension',
    descIt: 'Ammortizzatori a ghiera per massima precisione nei cambi di direzione.',
    descEn: 'Coilover racing dampers for razor-sharp transitions.',
    priceCr: 8800,
    gripTarmacBonus: 6,
    gripDirtBonus: 4,
  },

  // Brakes
  {
    id: 'brk_racing',
    category: 'brakes',
    nameIt: 'Impianto Frenante Racing',
    nameEn: 'Racing Brake Kit',
    descIt: 'Dischi baffati e pinze maggiorate per staccate profonde e costanti.',
    descEn: 'Slotted rotors and multi-piston calipers for late, fade-free braking.',
    priceCr: 3600,
    gripTarmacBonus: 3,
    gripDirtBonus: 2,
  },

  // Aero
  {
    id: 'aer_rear_wing',
    category: 'aero',
    nameIt: 'Alettone Posteriore GT',
    nameEn: 'GT Rear Wing',
    descIt: 'Aumenta il carico aerodinamico ad alta velocita a costo di poca punta.',
    descEn: 'Boosts high-speed downforce stability with minor drag trade-off.',
    priceCr: 3000,
    gripTarmacBonus: 5,
    topSpeedDeltaKmh: -3,
  },
];

export function getPartById(partId: string): TuningPart | undefined {
  return TUNING_PARTS.find((p) => p.id === partId);
}
