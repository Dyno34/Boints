import { getPartById } from '../data/parts';
import { CarSpec, EffectiveCarStats, OwnedCar, StatDeltas, TuningPart } from './types';

// Limita un valore numerico all'interno dell'intervallo [min, max].
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Calcola i Punti Prestazione (PP) in stile GT4 a partire dalle statistiche meccaniche reali.
 * Calibrato in modo continuo su prestazioni pure (~280-360 PP per entry-level, ~430-560 PP per stradali veloci,
 * ~570-640 PP per gran turismo ad alta potenza e oltre 700 PP per prototipi da corsa).
 */
export function computePP(stats: {
  powerHp: number;
  weightKg: number;
  topSpeedKmh: number;
  shiftTimeMs: number;
  gripTarmac: number;
}): number {
  // Rapporto peso/potenza in CV per tonnellata (evitando divisioni sotto 0.4t).
  const powerToWeight = stats.powerHp / Math.max(0.4, stats.weightKg / 1000);
  // Contributo principale dato dalla radice del rapporto peso/potenza.
  const pwScore = Math.sqrt(powerToWeight) * 17.5;
  // Bonus legato all'allungo oltre i 140 km/h.
  const speedScore = Math.max(0, stats.topSpeedKmh - 140) * 0.25;
  // Bonus/malus dovuto al livello di aderenza su asfalto rispetto al riferimento 90.
  const gripScore = (stats.gripTarmac - 90) * 2.4;
  // Premia i cambi marcia piu rapidi di 420 ms.
  const shiftScore = Math.max(0, 420 - stats.shiftTimeMs) * 0.08;
  // Somma base 105 + tutti i contributi arrotondata all'intero.
  return Math.round(105 + pwScore + speedScore + gripScore + shiftScore);
}

/**
 * Risolve la lista dei pezzi installati includendo l'eventuale pezzo in anteprima:
 * - Un pezzo della stessa categoria sostituisce il precedente,
 *   ECCETTO gomme da Ghiaia e Neve che coesistono come set speciali oltre alle gomme da asfalto.
 */
export function resolveInstalledPartsWithPreview(
  installedPartIds: string[],
  previewPart?: TuningPart,
): string[] {
  // Se non c'e anteprima, restituisce invariati i pezzi gia montati.
  if (!previewPart) return installedPartIds;
  // Se il pezzo in anteprima e gia installato, non duplica l'ID.
  if (installedPartIds.includes(previewPart.id)) return installedPartIds;

  // Verifica se il nuovo pezzo sblocca una superficie speciale (dirt o snow).
  const isPreviewSpecialTyre = Boolean(previewPart.unlocksSurface);

  // Filtra gli upgrade esistenti mantenendo quelli compatibili con l'aggiunta del pezzo.
  const filtered = installedPartIds.filter((id) => {
    const existing = getPartById(id);
    if (!existing) return false;
    // Categorie diverse non entrano in conflitto e restano montate.
    if (existing.category !== previewPart.category) return true;

    // Regola dedicata agli pneumatici: separa gomme speciali (sterrato/neve) da mescole stradali/pista.
    if (previewPart.category === 'tyres') {
      const isExistingSpecial = Boolean(existing.unlocksSurface);
      if (isPreviewSpecialTyre && isExistingSpecial) {
        // Mantiene l'altro set speciale (es. conserva neve se stai montando ghiaia).
        return existing.unlocksSurface !== previewPart.unlocksSurface;
      }
      if (!isPreviewSpecialTyre && !isExistingSpecial) {
        // Sostituisce la vecchia mescola da asfalto con la nuova scelta.
        return false;
      }
      return true;
    }

    // Per tutte le altre categorie rimane un solo livello attivo per categoria.
    return false;
  });

  // Restituisce l'elenco aggiornato con il pezzo in anteprima/acquisto in coda.
  return [...filtered, previewPart.id];
}

/**
 * Calcola le statistiche meccaniche effettive combinando auto di serie, elaborazioni e penalita di usura.
 */
export function computeEffectiveStats(
  carSpec: CarSpec,
  ownedCar: OwnedCar,
  previewPart?: TuningPart,
): EffectiveCarStats {
  // Ottiene gli ID attivi (con eventuale anteprima hover inclusa).
  const activeIds = resolveInstalledPartsWithPreview(ownedCar.installedPartIds, previewPart);

  // Accumulatori moltiplicativi e additivi per ogni parametro meccanico.
  let hpMult = 1.0;
  let hpFlat = 0;
  let weightMult = 1.0;
  let weightFlat = 0;
  let shiftDelta = 0;
  let speedDelta = 0;
  let gripTarmacBonus = 0;
  let gripDirtBonus = 0;
  let gripSnowBonus = 0;
  let hasDirtTyres = false;
  let hasSnowTyres = false;

  // Somma gli effetti di ogni singolo componente installato.
  for (const partId of activeIds) {
    const part = getPartById(partId);
    if (!part) continue;
    if (part.hpMultiplier) hpMult *= part.hpMultiplier;
    if (part.hpBonus) hpFlat += part.hpBonus;
    if (part.weightMultiplier) weightMult *= part.weightMultiplier;
    if (part.weightDeltaKg) weightFlat += part.weightDeltaKg;
    if (part.shiftTimeDeltaMs) shiftDelta += part.shiftTimeDeltaMs;
    if (part.topSpeedDeltaKmh) speedDelta += part.topSpeedDeltaKmh;
    if (part.gripTarmacBonus) gripTarmacBonus += part.gripTarmacBonus;
    if (part.gripDirtBonus) gripDirtBonus += part.gripDirtBonus;
    if (part.gripSnowBonus) gripSnowBonus += part.gripSnowBonus;
    if (part.unlocksSurface === 'dirt') hasDirtTyres = true;
    if (part.unlocksSurface === 'snow') hasSnowTyres = true;
  }

  // Potenza lorda post-elaborazione.
  let powerHp = Math.round(carSpec.powerHp * hpMult + hpFlat);
  // Olio sporco (< 40%) penalizza del 5% l'erogazione del motore.
  if (ownedCar.wear.oilHealth < 40) {
    powerHp = Math.round(powerHp * 0.95);
  }

  // Massa minima di sicurezza 550 kg; tempo di cambiata e velocita massima nei rispettivi limiti.
  const weightKg = Math.max(550, Math.round(carSpec.weightKg * weightMult + weightFlat));
  const shiftTimeMs = clamp(carSpec.shiftTimeMs + shiftDelta, 110, 600);
  const topSpeedKmh = Math.max(120, Math.round(carSpec.topSpeedKmh + speedDelta));

  // Gomme consumate (< 45%) o telaio snervato (< 45%) riducono il grip sfruttabile.
  const tyrePenalty =
    ownedCar.wear.tyreHealth < 45 ? Math.round((45 - ownedCar.wear.tyreHealth) * 0.16) : 0;
  const rigidityPenalty =
    ownedCar.wear.rigidityHealth < 45 ? Math.round((45 - ownedCar.wear.rigidityHealth) * 0.08) : 0;

  // Calcola l'aderenza finale su asfalto, sterrato e neve (la neve parte 12 punti sotto lo sterrato).
  const gripTarmac = clamp(carSpec.gripTarmac + gripTarmacBonus - tyrePenalty - rigidityPenalty, 50, 130);
  const gripDirt = clamp(carSpec.gripDirt + gripDirtBonus - Math.round(tyrePenalty * 0.7), 35, 125);
  const baseSnow = Math.max(30, carSpec.gripDirt - 12);
  const gripSnow = clamp(baseSnow + gripSnowBonus - Math.round(tyrePenalty * 0.7), 25, 120);

  // Calcola infine l'indice PP risultante dalle statistiche effettive.
  const pp = computePP({
    powerHp,
    weightKg,
    topSpeedKmh,
    shiftTimeMs,
    gripTarmac,
  });

  return {
    powerHp,
    weightKg,
    topSpeedKmh,
    shiftTimeMs,
    gripTarmac,
    gripDirt,
    gripSnow,
    pp,
    hasDirtTyres,
    hasSnowTyres,
  };
}

/**
 * Calcola le differenze (delta) tra assetto attuale e anteprima per mostrare frecce verdi/rosse in officina.
 */
export function computeStatDeltas(
  current: EffectiveCarStats,
  preview: EffectiveCarStats,
): StatDeltas {
  return {
    powerHp: preview.powerHp - current.powerHp,
    weightKg: preview.weightKg - current.weightKg,
    topSpeedKmh: preview.topSpeedKmh - current.topSpeedKmh,
    shiftTimeMs: preview.shiftTimeMs - current.shiftTimeMs,
    gripTarmac: preview.gripTarmac - current.gripTarmac,
    gripDirt: preview.gripDirt - current.gripDirt,
    pp: preview.pp - current.pp,
  };
}

/**
 * Stima il valore di rivendita dell'auto (~48% se usata, 55% se nuova) piu il 40% dei pezzi montati.
 */
export function calculateCarResaleValue(carSpec: CarSpec, ownedCar: OwnedCar): number {
  let partsValue = 0;
  // Somma il prezzo di listino di ciascun componente installato.
  for (const partId of ownedCar.installedPartIds) {
    const part = getPartById(partId);
    if (part) partsValue += part.priceCr;
  }
  const baseFactor = ownedCar.isUsedPurchase ? 0.48 : 0.55;
  // Garantisce un valore minimo di 500 Cr.
  return Math.max(500, Math.round(carSpec.priceCr * baseFactor + partsValue * 0.4));
}
