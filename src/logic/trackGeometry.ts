import { TrackDef, TrackGeometry, TrackSample, TrackSectorType } from './types';

// Punto bidimensionale nello spazio del viewBox SVG del tracciato
interface Point2D {
  x: number;
  y: number;
}

// Numero fisso di stazioni campionate lungo ogni giro completo del circuito
const SAMPLE_COUNT = 120;
// Cache in memoria indicizzata per track.id per evitare di ricalcolare la geometria a ogni frame
const geometryCache = new Map<string, TrackGeometry>();

// Distanza euclidea tra due punti 2D
function dist(a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.hypot(dx, dy);
}

// Valuta una curva di Bézier cubica al parametro t compreso tra 0 e 1
function evalCubic(p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D, t: number): Point2D {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

// Valuta una curva di Bézier quadratica al parametro t compreso tra 0 e 1
function evalQuadratic(p0: Point2D, p1: Point2D, p2: Point2D, t: number): Point2D {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

// Estrae in sequenza lettere di comando SVG e numeri (inclusa notazione scientifica)
function tokenizeSvgPath(d: string): string[] {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  return tokens ?? [];
}

/**
 * Converte una stringa SVG path (comandi M, L, H, V, C, Q, Z) in una polilinea densa.
 * Implementazione pura TypeScript così da girare identica sia nei test Node sia a 60fps nel browser.
 */
function flattenSvgPath(d: string): Point2D[] {
  const tokens = tokenizeSvgPath(d);
  const pts: Point2D[] = [];
  let idx = 0; // Indice del token corrente
  let cmd = ''; // Ultimo comando SVG attivo (utile per coordinate implicite consecutive)
  let curr: Point2D = { x: 0, y: 0 }; // Cursore corrente sul tracciato
  let start: Point2D = { x: 0, y: 0 }; // Punto iniziale dell'anello per gestire la chiusura 'Z'

  // Verifica se un token è una lettera di comando e legge il prossimo valore numerico
  const isCmd = (tok: string) => /^[a-zA-Z]$/.test(tok);
  const nextNum = () => parseFloat(tokens[idx++]);

  // Aggiunge il punto solo se distante almeno 0.001 dal precedente, evitando duplicati a lunghezza zero
  const pushUnique = (p: Point2D) => {
    const last = pts[pts.length - 1];
    if (!last || dist(last, p) > 0.001) {
      pts.push(p);
    }
  };

  while (idx < tokens.length) {
    // Se il token corrente è un comando, lo aggiorna e gestisce subito la chiusura Z/z
    if (isCmd(tokens[idx])) {
      cmd = tokens[idx++];
      if (cmd === 'Z' || cmd === 'z') {
        // Suddivide il segmento di chiusura verso lo start in 12 micro-passi
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          pushUnique({
            x: curr.x + (start.x - curr.x) * t,
            y: curr.y + (start.y - curr.y) * t,
          });
        }
        curr = { ...start };
        continue;
      }
    }

    // Determina se le coordinate sono relative (comando minuscolo) o assolute (maiuscolo)
    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'M') {
      // Spostamento iniziale (MoveTo): aggiorna cursore e punto di start, poi eventuali coppie successive diventano LineTo
      const x = nextNum() + (rel ? curr.x : 0);
      const y = nextNum() + (rel ? curr.y : 0);
      curr = { x, y };
      start = { x, y };
      pushUnique(curr);
      cmd = rel ? 'l' : 'L';
    } else if (upper === 'L') {
      // Segmento rettilineo verso (x, y) suddiviso in 14 passi per garantire uniformità prima del ricampionamento
      const x = nextNum() + (rel ? curr.x : 0);
      const y = nextNum() + (rel ? curr.y : 0);
      const target = { x, y };
      const steps = 14;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        pushUnique({
          x: curr.x + (target.x - curr.x) * t,
          y: curr.y + (target.y - curr.y) * t,
        });
      }
      curr = target;
    } else if (upper === 'H') {
      // Segmento orizzontale verso la nuova coordinata X mantenendo Y invariata
      const x = nextNum() + (rel ? curr.x : 0);
      const target = { x, y: curr.y };
      const steps = 12;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        pushUnique({ x: curr.x + (target.x - curr.x) * t, y: curr.y });
      }
      curr = target;
    } else if (upper === 'V') {
      // Segmento verticale verso la nuova coordinata Y mantenendo X invariata
      const y = nextNum() + (rel ? curr.y : 0);
      const target = { x: curr.x, y };
      const steps = 12;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        pushUnique({ x: curr.x, y: curr.y + (target.y - curr.y) * t });
      }
      curr = target;
    } else if (upper === 'C') {
      // Curva di Bézier cubica (due punti di controllo p1, p2 + punto finale p3) campionata in 28 passi
      const p1 = { x: nextNum() + (rel ? curr.x : 0), y: nextNum() + (rel ? curr.y : 0) };
      const p2 = { x: nextNum() + (rel ? curr.x : 0), y: nextNum() + (rel ? curr.y : 0) };
      const p3 = { x: nextNum() + (rel ? curr.x : 0), y: nextNum() + (rel ? curr.y : 0) };
      const steps = 28;
      for (let s = 1; s <= steps; s++) {
        pushUnique(evalCubic(curr, p1, p2, p3, s / steps));
      }
      curr = p3;
    } else if (upper === 'Q') {
      // Curva di Bézier quadratica (un punto di controllo p1 + punto finale p2) campionata in 20 passi
      const p1 = { x: nextNum() + (rel ? curr.x : 0), y: nextNum() + (rel ? curr.y : 0) };
      const p2 = { x: nextNum() + (rel ? curr.x : 0), y: nextNum() + (rel ? curr.y : 0) };
      const steps = 20;
      for (let s = 1; s <= steps; s++) {
        pushUnique(evalQuadratic(curr, p1, p2, s / steps));
      }
      curr = p2;
    } else {
      // Salta in sicurezza eventuali token non riconosciuti per non bloccare il parser
      idx++;
    }
  }

  // Rimuove l'ultimo vertice se coincide con il primo così il ciclo chiuso non duplica la linea di partenza
  if (pts.length > 2 && dist(pts[0], pts[pts.length - 1]) < 0.05) {
    pts.pop();
  }
  return pts;
}

// Classifica ogni stazione del circuito in rettilineo, curva media o tornante stretto in base alla curvatura |k|
function classifyCurvature(absKappa: number): TrackSectorType {
  if (absKappa < 0.0075) return 'straight';
  if (absKappa < 0.021) return 'medium_corner';
  return 'tight_corner';
}

/**
 * Costruisce (o recupera dalla cache) la geometria analitica di un circuito:
 * lunghezza totale, 120 campioni equidistanti con tangente, normale e curvatura,
 * più il rapporto complessivo tra rettilinei e curve usato sia in fisica che in grafica.
 */
export function buildTrackGeometry(track: TrackDef): TrackGeometry {
  const cached = geometryCache.get(track.id);
  if (cached) return cached;

  const rawPts = flattenSvgPath(track.svgPath);
  // Fallback di emergenza su un ovale sintetico se il path SVG fosse vuoto o troppo corto
  if (rawPts.length < 4) {
    const fallback: TrackSample[] = Array.from({ length: SAMPLE_COUNT }, (_, i) => ({
      s: i / SAMPLE_COUNT,
      x: 120 + Math.cos((i / SAMPLE_COUNT) * Math.PI * 2) * 60,
      y: 70 + Math.sin((i / SAMPLE_COUNT) * Math.PI * 2) * 35,
      tx: 1,
      ty: 0,
      nx: 0,
      ny: 1,
      signedCurvature: 0.015,
      absCurvature: 0.015,
      sectorType: 'medium_corner',
    }));
    const geo: TrackGeometry = {
      trackId: track.id,
      totalLength: 300,
      samples: fallback,
      straightRatio: 0,
      cornerRatio: 1,
    };
    geometryCache.set(track.id, geo);
    return geo;
  }

  // 1) Calcola le lunghezze cumulative lungo l'anello chiuso per mappare lo spazio in metri/unità SVG
  const cumLen: number[] = [0];
  let totalLength = 0;
  for (let i = 0; i < rawPts.length; i++) {
    const next = rawPts[(i + 1) % rawPts.length];
    totalLength += dist(rawPts[i], next);
    cumLen.push(totalLength);
  }

  // 2) Ricampiona in esattamente SAMPLE_COUNT (120) punti equidistanti lungo l'arco del circuito
  const resampled: Point2D[] = [];
  let segIdx = 0;
  for (let k = 0; k < SAMPLE_COUNT; k++) {
    const targetLen = (k / SAMPLE_COUNT) * totalLength;
    while (segIdx < rawPts.length - 1 && cumLen[segIdx + 1] < targetLen) {
      segIdx++;
    }
    const segStart = cumLen[segIdx];
    const segEnd = cumLen[segIdx + 1];
    const span = Math.max(0.0001, segEnd - segStart);
    const ratio = (targetLen - segStart) / span;
    const a = rawPts[segIdx];
    const b = rawPts[(segIdx + 1) % rawPts.length];
    resampled.push({
      x: a.x + (b.x - a.x) * ratio,
      y: a.y + (b.y - a.y) * ratio,
    });
  }

  // 3) Calcola il vettore tangente unitario in ogni stazione usando una finestra smussata (i-2 -> i+2)
  const stepLen = totalLength / SAMPLE_COUNT;
  const tangents: Point2D[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const prev = resampled[(i - 2 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const next = resampled[(i + 2) % SAMPLE_COUNT];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.max(0.0001, Math.hypot(dx, dy));
    tangents.push({ x: dx / len, y: dy / len });
  }

  // 4) Ricava la curvatura con segno (dx/dy tra tangenti adiacenti) e la normale ortogonale per l'offset laterale
  let straightCount = 0;
  const samples: TrackSample[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const tPrev = tangents[(i - 2 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const tNext = tangents[(i + 2) % SAMPLE_COUNT];
    // Prodotto vettoriale e scalare per ottenere l'angolo orientato della svolta
    const cross = tPrev.x * tNext.y - tPrev.y * tNext.x;
    const dot = Math.max(-1, Math.min(1, tPrev.x * tNext.x + tPrev.y * tNext.y));
    const dAngle = Math.atan2(cross, dot);
    // Curvatura = variazione angolare divisa per la lunghezza d'arco della finestra (4 passi)
    const signedCurvature = dAngle / Math.max(0.001, 4 * stepLen);
    const absCurvature = Math.abs(signedCurvature);
    const sectorType = classifyCurvature(absCurvature);
    if (sectorType === 'straight') straightCount++;

    const tx = tangents[i].x;
    const ty = tangents[i].y;
    samples.push({
      s: i / SAMPLE_COUNT,
      x: resampled[i].x,
      y: resampled[i].y,
      tx,
      ty,
      // Vettore normale ruotato di +90° rispetto alla tangente: serve a spostare l'auto verso interno/esterno pista
      nx: -ty,
      ny: tx,
      signedCurvature,
      absCurvature,
      sectorType,
    });
  }

  const straightRatio = Number((straightCount / SAMPLE_COUNT).toFixed(3));
  const geo: TrackGeometry = {
    trackId: track.id,
    totalLength,
    samples,
    straightRatio,
    cornerRatio: Number((1 - straightRatio).toFixed(3)),
  };
  geometryCache.set(track.id, geo);
  return geo;
}

/**
 * Interpola fluidamente posizione, tangente, normale e curvatura lungo una TrackGeometry
 * per qualsiasi avanzamento normalizzato (avvolto automaticamente modulo 1 tra un giro e l'altro).
 */
export function sampleTrackAt(geometry: TrackGeometry, progress01: number): TrackSample {
  const n = geometry.samples.length;
  // Gestisce anche valori negativi (griglia di partenza) o > 1 (giri multipli) riportandoli in [0, 1)
  const wrapped = ((progress01 % 1) + 1) % 1;
  const exactIdx = wrapped * n;
  const i0 = Math.floor(exactIdx) % n;
  const i1 = (i0 + 1) % n;
  const frac = exactIdx - Math.floor(exactIdx);

  const a = geometry.samples[i0];
  const b = geometry.samples[i1];

  // Interpola linearmente la tangente e la rinormalizza a lunghezza unitaria
  const tx = a.tx + (b.tx - a.tx) * frac;
  const ty = a.ty + (b.ty - a.ty) * frac;
  const tLen = Math.max(0.0001, Math.hypot(tx, ty));
  const utx = tx / tLen;
  const uty = ty / tLen;
  const signedCurvature = a.signedCurvature + (b.signedCurvature - a.signedCurvature) * frac;
  const absCurvature = Math.abs(signedCurvature);

  return {
    s: wrapped,
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    tx: utx,
    ty: uty,
    nx: -uty,
    ny: utx,
    signedCurvature,
    absCurvature,
    sectorType: frac < 0.5 ? a.sectorType : b.sectorType,
  };
}

