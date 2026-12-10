import { getCarById, getCarCatalog } from '../data/carsCatalog';
import { createDefaultCarSetup } from './physics';
import { computePP } from './tuning';
import { BrandInvite, CarSpec, OwnedCar, RaceEvent, UsedListing } from './types';

// Generatore pseudo-casuale deterministico (Mulberry32) legato al periodo settimanale.
function mulberry32(seed: number): () => number {
  let t = seed >>> 0; // Forza il seme a intero senza segno a 32 bit.
  return () => {
    t += 0x6d2b79f5; // Incrementa lo stato con la costante di Weyl.
    let r = Math.imul(t ^ (t >>> 15), 1 | t); // Mescola i bit tramite moltiplicazione a 32 bit.
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); // Secondo passaggio di mescolamento bit.
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296; // Normalizza nell'intervallo [0, 1).
  };
}

// Numero di giorni di carriera tra una rotazione e la successiva del Mercato Usato.
export const USED_ROTATION_DAYS = 7;

/**
 * Genera in modo deterministico lo stock del Mercato Usato ogni 7 giorni di gioco.
 * Usa il PP calcolato dalle statistiche meccaniche e la distinzione stradale/da corsa
 * (senza alcuna categorizzazione fissa tipo kei/super):
 * il periodo 0 (Giorni 1-7) garantisce sempre almeno 2 auto economiche sotto i 10.000 Cr.
 */
export function generateUsedListings(day: number): UsedListing[] {
  // Calcola l'indice della settimana corrente (0 per giorni 1..7, 1 per 8..14, ecc.).
  const period = Math.max(0, Math.floor((day - 1) / USED_ROTATION_DAYS));
  // Inizializza l'RNG con un seme fisso per questo periodo, così lo stock resta stabile nei 7 giorni.
  const rng = mulberry32(period * 7919 + 104729);
  const catalog = getCarCatalog();

  const listings: UsedListing[] = [];
  // Tiene traccia degli ID già inseriti per evitare doppioni nello stesso listino.
  const pickedIds = new Set<string>();

  // Helper interno che costruisce una singola inserzione con chilometraggio, prezzo e stato usura.
  const makeListing = (car: CarSpec, discount: number, isRareGem: boolean): UsedListing => {
    const mileageKm = Math.round((isRareGem ? 12000 : 38000) + rng() * 58000);
    const priceCr = Math.max(3200, Math.round((car.priceCr * discount) / 10) * 10);
    const initialOilHealth = isRareGem ? 75 : Math.round(32 + rng() * 48);
    const initialRigidityHealth = isRareGem ? 85 : Math.round(55 + rng() * 35);
    return {
      listingId: `used_p${period}_${car.id}`,
      carId: car.id,
      priceCr,
      mileageKm,
      isRareGem,
      initialOilHealth,
      initialRigidityHealth,
    };
  };

  // Settimana iniziale: garantisce sempre due stradali economiche sotto i 10.000 Cr.
  if (period === 0) {
    const cappuccino = getCarById('suzuki_cappuccino_91');
    const mx5 = getCarById('mazda_mx5_na_89');
    if (cappuccino) {
      pickedIds.add(cappuccino.id);
      listings.push(makeListing(cappuccino, 0.82, false)); // ~6.720 Cr.
    }
    if (mx5) {
      pickedIds.add(mx5.id);
      listings.push(makeListing(mx5, 0.76, false)); // ~9.420 Cr.
    }
  } else {
    // Nelle settimane successive garantisce comunque almeno una stradale a basso PP (<= 385 PP).
    const lowPpPool = catalog.filter((c) => c.category === 'road' && computePP(c) <= 385);
    const budgetPool = lowPpPool.length > 0 ? lowPpPool : catalog.filter((c) => c.category === 'road');
    if (budgetPool.length > 0) {
      const budgetPick = budgetPool[Math.floor(rng() * budgetPool.length)];
      pickedIds.add(budgetPick.id);
      listings.push(makeListing(budgetPick, 0.68 + rng() * 0.14, false));
    }
  }

  // Mescola le auto rimanenti per riempire i 6 slot totali del mercato.
  const remaining = catalog.filter((c) => !pickedIds.has(c.id));
  const shuffled = [...remaining].sort(() => rng() - 0.5);

  for (const car of shuffled) {
    if (listings.length >= 6) break;
    const stockPp = computePP(car);
    // Nella settimana 0 evita vetture da corsa o prototipi oltre i 600 PP.
    if (period === 0 && (car.category === 'race' || stockPp >= 600)) continue;

    // Contrassegna come "Perla Rara" modelli solo usato ad alto PP, auto da corsa o un 20% casuale.
    const isRare = car.isUsedOnly && (car.category === 'race' || stockPp >= 400 || rng() < 0.2);
    // Le perle rare possono costare attorno al listino, le altre sono scontate.
    const discount = isRare ? 0.92 + rng() * 0.18 : 0.65 + rng() * 0.16;
    pickedIds.add(car.id);
    listings.push(makeListing(car, discount, isRare));
  }

  return listings;
}

/**
 * Crea una nuova istanza di auto posseduta nel Garage con ID univoco e usura iniziale.
 */
export function createOwnedCarInstance(
  carId: string,
  acquiredDay: number,
  isUsedPurchase: boolean,
  initialOil = 100,
  initialRigidity = 100,
): OwnedCar {
  const carSpec = getCarById(carId);
  return {
    // Genera una chiave istanza univoca per distinguere eventuali duplicati dello stesso modello.
    instanceId: `car_${carId}_${acquiredDay}_${Math.random().toString(36).slice(2, 7)}`,
    carId,
    acquiredDay,
    isUsedPurchase,
    installedPartIds: [],
    setup: carSpec ? createDefaultCarSetup(carSpec) : undefined,
    savedSetups: [],
    wear: {
      oilHealth: initialOil,
      tyreHealth: 100,
      rigidityHealth: initialRigidity,
      mileageKm: isUsedPurchase ? 42000 : 0,
    },
  };
}

/**
 * Controlla se il giocatore possiede un invito costruttore ancora valido nel giorno corrente.
 */
export function isInviteActive(invites: BrandInvite[], brand: string, currentDay: number): boolean {
  return invites.some(
    (inv) => inv.brand.toLowerCase() === brand.toLowerCase() && inv.expiresDay >= currentDay,
  );
}

/**
 * Seleziona un'auto premio coerente con il livello PP dei rivali e la categoria (stradale/da corsa) dell'evento completato.
 * Accetta un roll esplicito [0, 1) per mantenere i test deterministici.
 */
export function pickRandomPrizeCar(event: RaceEvent, randomRoll = Math.random()): string {
  const catalog = getCarCatalog();
  const allowedCategories = event.regulations?.allowedCategories;

  // Ricava il riferimento prestazionale direttamente dai PP dei rivali dell'evento.
  const rivalPps = event.rivals.map((r) => r.pp);
  const referencePp =
    rivalPps.length > 0
      ? Math.round(rivalPps.reduce((sum, p) => sum + p, 0) / rivalPps.length)
      : 400;

  // Applica eventuale filtro stradale/corsa previsto dal regolamento dell'evento.
  const categoryScoped =
    allowedCategories && allowedCategories.length > 0
      ? catalog.filter((c) => allowedCategories.includes(c.category))
      : catalog;
  const basePool = categoryScoped.length > 0 ? categoryScoped : catalog;

  // Sceglie una fascia PP di serie coerente con il livello dei rivali dell'evento.
  const ppMatchedPool = basePool.filter((car) => {
    const stockPp = computePP(car);
    if (referencePp >= 650) {
      return stockPp >= 480 || car.category === 'race';
    }
    if (referencePp >= 540) {
      return stockPp >= 415 && stockPp <= 560;
    }
    if (referencePp >= 430) {
      return stockPp >= 365 && stockPp <= 455;
    }
    return stockPp <= 385;
  });

  // Se la fascia esatta fosse vuota (es. CSV personalizzato), ordina per vicinanza al PP dei rivali.
  const pool =
    ppMatchedPool.length > 0
      ? ppMatchedPool
      : [...basePool]
          .sort((a, b) => Math.abs(computePP(a) - referencePp) - Math.abs(computePP(b) - referencePp))
          .slice(0, Math.min(3, basePool.length));

  if (pool.length === 0) return catalog[0].id;

  // Mappa il roll [0, 1) su un indice valido dell'array filtrato.
  const idx = Math.min(pool.length - 1, Math.floor(randomRoll * pool.length));
  return pool[idx].id;
}
