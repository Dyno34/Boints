import { getCountryMeta, normalizeCountryCode } from '../data/countries';
import { CarCategory, CarSpec, Drivetrain } from './types';

// Insieme di validazione per normalizzare le trazioni ammesse dal foglio CSV.
const VALID_DRIVETRAINS = new Set<Drivetrain>(['FF', 'FR', 'MR', 'RR', '4WD']);

// Normalizza la categoria vettura tra auto stradali ('road') e auto da corsa ('race').
function parseCarCategory(raw: string): CarCategory {
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'race' ||
    normalized === 'racing' ||
    normalized === 'competition' ||
    normalized === 'corsa' ||
    normalized === 'track_only' ||
    normalized === 'prototype'
  ) {
    return 'race';
  }
  return 'road';
}

/**
 * Splitter leggero conforme a RFC-4180 che gestisce campi racchiusi tra virgolette e virgole interne.
 * Progettato per scalare senza librerie esterne dal campione iniziale fino a migliaia di vetture.
 */
function splitCsvLine(line: string, delimiter = ','): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false; // Indica se il cursore si trova dentro una stringa tra doppi apici.

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      // Se ci sono due virgolette consecutive dentro una citazione, rappresenta un singolo carattere '"'.
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        // Altrimenti apre o chiude il blocco quotato.
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      // Il delimitatore fuori dalle virgolette chiude la cella corrente.
      result.push(current.trim());
      current = '';
    } else {
      // Accumula qualsiasi altro carattere nella cella attiva.
      current += ch;
    }
  }
  // Aggiunge l'ultima cella rimasta a fine riga.
  result.push(current.trim());
  return result;
}

/**
 * Converte un testo CSV (o separato da '|') in un array tipizzato di specifiche CarSpec.
 * Accetta qualsiasi codice nazione (2-3 lettere) e divide le vetture in 'road' (stradali) o 'race' (da corsa),
 * lasciando il calcolo prestazionale ai valori meccanici e al PP dinamico.
 */
export function parseCarsSpreadsheet(rawText: string): CarSpec[] {
  // Suddivide in righe pulite, ignorando righe vuote o commenti iniziati con '#'.
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  // Servono almeno intestazione + 1 riga dati per ottenere vetture valide.
  if (lines.length < 2) {
    return [];
  }

  // Rileva automaticamente il separatore ('|' o ',') dalla riga di intestazione.
  const headerLine = lines[0];
  const delimiter = headerLine.includes('|') ? '|' : ',';
  const headers = splitCsvLine(headerLine, delimiter).map((h) => h.toLowerCase());

  // Restituisce l'indice di colonna per nome, indipendentemente dall'ordine nel file.
  const idx = (col: string) => headers.indexOf(col);

  // Elenco delle colonne minime indispensabili (senza alcuna fascia arbitraria a monte).
  const requiredCols = [
    'id', 'brand', 'model', 'year', 'country', 'drivetrain',
    'power_hp', 'weight_kg', 'top_speed_kmh', 'shift_time_ms',
    'grip_tarmac', 'grip_dirt', 'price_cr', 'is_used_only', 'category',
  ];

  // Se manca una colonna essenziale interrompe subito con errore esplicito.
  for (const col of requiredCols) {
    if (idx(col) === -1) {
      throw new Error(`Missing required spreadsheet column: ${col}`);
    }
  }

  const cars: CarSpec[] = [];

  // Scansiona ogni riga dati saltando l'intestazione (r = 0).
  for (let r = 1; r < lines.length; r++) {
    const cells = splitCsvLine(lines[r], delimiter);
    // Salta righe incomplete o malformate.
    if (cells.length < requiredCols.length) continue;

    // Legge il valore testuale associato al nome colonna.
    const get = (col: string) => {
      const i = idx(col);
      return i >= 0 && i < cells.length ? cells[i] : '';
    };

    // Normalizza trazione, paese (aperto a qualsiasi codice futuro) e categoria stradale/da corsa.
    const rawDt = get('drivetrain').toUpperCase() as Drivetrain;
    const drivetrain: Drivetrain = VALID_DRIVETRAINS.has(rawDt) ? rawDt : 'FF';
    const country = getCountryMeta(normalizeCountryCode(get('country'))).code;
    const category = parseCarCategory(get('category'));

    // Converte in numero finito applicando un valore di fallback se mancante o NaN.
    const num = (col: string, fallback: number) => {
      const parsed = Number(get(col));
      return Number.isFinite(parsed) ? parsed : fallback;
    };

    // Interpreta i flag booleani testuali ('true', '1', 'yes').
    const isUsedRaw = get('is_used_only').toLowerCase();
    const isUsedOnly = isUsedRaw === 'true' || isUsedRaw === '1' || isUsedRaw === 'yes';

    cars.push({
      id: get('id'),
      brand: get('brand'),
      model: get('model'),
      year: num('year', 2000),
      country,
      drivetrain,
      powerHp: num('power_hp', 100),
      weightKg: num('weight_kg', 1000),
      topSpeedKmh: num('top_speed_kmh', 180),
      shiftTimeMs: num('shift_time_ms', 350),
      gripTarmac: num('grip_tarmac', 95),
      gripDirt: num('grip_dirt', 65),
      priceCr: num('price_cr', 10000),
      isUsedOnly,
      category,
      descIt: get('desc_it') || '',
      descEn: get('desc_en') || '',
    });
  }

  return cars;
}
