/**
 * Frecuencia fundamental (F0) de la voz con el algoritmo YIN
 * (de Cheveigné y Kawahara, 2002): diferencia cuadrática, media acumulada normalizada,
 * umbral absoluto e interpolación parabólica. Sin dependencias: corre igual en el
 * navegador (micrófono en directo) y en Node (pruebas con señales sintéticas).
 */

export interface PitchFrame {
  /** Hz, o null si el fragmento no es sonoro (silencio, ruido, consonante sorda). */
  f0: number | null;
  /** 0–1: periodicidad (1 − mínimo de la diferencia normalizada). */
  clarity: number;
  rms: number;
}

export interface PitchOptions {
  minHz?: number;
  maxHz?: number;
  /** Umbral YIN: más bajo = más exigente con la periodicidad. */
  threshold?: number;
  /** Energía mínima (RMS) para considerar que hay voz. */
  minRms?: number;
}

const DEFAULTS: Required<PitchOptions> = { minHz: 70, maxHz: 500, threshold: 0.15, minRms: 0.01 };

/** Reduce la frecuencia de muestreo promediando bloques (filtro paso bajo sencillo). */
export function decimate(x: ArrayLike<number>, factor: number): Float32Array {
  if (factor <= 1) return Float32Array.from(x);
  const out = new Float32Array(Math.floor(x.length / factor));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let k = 0; k < factor; k++) s += x[i * factor + k];
    out[i] = s / factor;
  }
  return out;
}

export function detectPitch(x: ArrayLike<number>, sampleRate: number, options: PitchOptions = {}): PitchFrame {
  const o = { ...DEFAULTS, ...options };
  const n = x.length;
  let energy = 0;
  for (let i = 0; i < n; i++) energy += x[i] * x[i];
  const rms = Math.sqrt(energy / Math.max(1, n));
  if (rms < o.minRms) return { f0: null, clarity: 0, rms };

  const tauMin = Math.max(2, Math.floor(sampleRate / o.maxHz));
  const tauMax = Math.min(Math.floor(sampleRate / o.minHz), Math.floor(n / 2));
  if (tauMax <= tauMin + 2) return { f0: null, clarity: 0, rms };
  const w = n - tauMax;

  // Diferencia cuadrática d(τ) y su media acumulada normalizada d'(τ).
  const cmnd = new Float32Array(tauMax + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let d = 0;
    for (let j = 0; j < w; j++) {
      const diff = x[j] - x[j + tau];
      d += diff * diff;
    }
    running += d;
    cmnd[tau] = running > 0 ? (d * tau) / running : 1;
  }

  // Primer mínimo por debajo del umbral; si no lo hay, el mínimo global (si es razonable).
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < o.threshold) {
      while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) {
    let best = tauMin;
    for (let t = tauMin + 1; t <= tauMax; t++) if (cmnd[t] < cmnd[best]) best = t;
    if (cmnd[best] > 0.35) return { f0: null, clarity: 1 - cmnd[best], rms };
    tau = best;
  }

  // Interpolación parabólica alrededor del mínimo.
  let refined = tau;
  if (tau > 1 && tau < tauMax) {
    const a = cmnd[tau - 1], b = cmnd[tau], c = cmnd[tau + 1];
    const denom = a - 2 * b + c;
    if (denom !== 0) refined = tau + (a - c) / (2 * denom);
  }
  return { f0: sampleRate / refined, clarity: Math.max(0, 1 - cmnd[tau]), rms };
}

/** F0 a lo largo de una señal completa (ventanas de `frameMs` cada `hopMs`). */
export function pitchTrack(
  samples: ArrayLike<number>,
  sampleRate: number,
  { frameMs = 40, hopMs = 10, ...options }: PitchOptions & { frameMs?: number; hopMs?: number } = {},
): PitchFrame[] {
  // ~16 kHz basta para la voz y abarata YIN.
  const factor = Math.max(1, Math.floor(sampleRate / 16000));
  const x = decimate(samples, factor);
  const sr = sampleRate / factor;
  const frame = Math.round((frameMs / 1000) * sr);
  const hop = Math.max(1, Math.round((hopMs / 1000) * sr));
  const out: PitchFrame[] = [];
  for (let start = 0; start + frame <= x.length; start += hop) {
    out.push(detectPitch(x.subarray(start, start + frame), sr, options));
  }
  return out;
}

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Curva de entonación en semitonos respecto a la mediana del hablante:
 * toma el tramo sonoro más largo (tolerando huecos breves), corrige saltos de octava
 * y suaviza con una mediana de 3. Devuelve [] si no hay voz suficiente.
 */
export function contourSemitones(frames: PitchFrame[], { minClarity = 0.6, maxGap = 3, minFrames = 6 } = {}): number[] {
  const voiced = frames.map((f) => (f.f0 !== null && f.clarity >= minClarity ? f.f0 : null));

  // Tramo sonoro más largo.
  let best: [number, number] | null = null;
  let start = -1, last = -1;
  for (let i = 0; i <= voiced.length; i++) {
    const v = i < voiced.length ? voiced[i] : null;
    if (v !== null) {
      if (start < 0) start = i;
      last = i;
    } else if (start >= 0 && i - last > maxGap) {
      if (!best || last - start > best[1] - best[0]) best = [start, last];
      start = -1;
    }
  }
  if (start >= 0 && (!best || last - start > best[1] - best[0])) best = [start, last];
  if (!best || best[1] - best[0] + 1 < minFrames) return [];

  // Huecos: interpolación lineal entre vecinos sonoros.
  const seg = voiced.slice(best[0], best[1] + 1);
  for (let i = 0; i < seg.length; i++) {
    if (seg[i] !== null) continue;
    let j = i;
    while (seg[j] === null) j++;
    const a = seg[i - 1]!, b = seg[j]!;
    for (let k = i; k < j; k++) seg[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
    i = j;
  }

  const ref = median(seg as number[]);
  let st = (seg as number[]).map((f) => 12 * Math.log2(f / ref));
  // Saltos de octava (errores típicos del detector): se devuelven a la octava de la mediana.
  st = st.map((v) => (v > 9 ? v - 12 : v < -9 ? v + 12 : v));
  // Suavizado: mediana de 3.
  return st.map((v, i) => (i === 0 || i === st.length - 1 ? v : median([st[i - 1], v, st[i + 1]])));
}

/** Remuestrea una curva a `n` puntos (interpolación lineal). */
export function resample(v: number[], n: number): number[] {
  if (!v.length) return [];
  if (v.length === 1) return Array(n).fill(v[0]);
  return Array.from({ length: n }, (_, i) => {
    const p = (i * (v.length - 1)) / (n - 1);
    const lo = Math.floor(p), hi = Math.min(v.length - 1, lo + 1);
    return v[lo] + (v[hi] - v[lo]) * (p - lo);
  });
}
