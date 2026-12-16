const MAX_SERIES = 180;
const MIN_CANDLES = 12;
const MIN_REGIME_CANDLES = 24;
const MIN_BANK_CANDLES = 40;
const BANK_WINDOW = 90;
const MIN_BANK_SAMPLES = 6;
const PAYOUT = 0.87;
const MIN_PROBABILITY = 62;
const MIN_CONFLUENCE_SCORE = 58;
const VALIDATED_CONFLUENCE_MIN = 54;
const STRONG_CONFLUENCE_SCORE = 86;
const MIN_AGREEMENT = 0.58;
const IDLE_MIN_AGREEMENT = 0.63;
const IDLE_STRICT_MS = 15 * 60 * 1000;
const PILLAR_BLOCK_WEIGHT = 0.5;
const MONTE_CARLO_RUNS = 500;
const MAE_LIMIT_ATR = 2.0;

const PAIRS = [
  { value: 'EUR/USD', label: 'EUR/USD', base: 1.0842, pip: 0.0001, vol: 0.00055 },
  { value: 'GBP/USD', label: 'GBP/USD', base: 1.2685, pip: 0.0001, vol: 0.00065 },
  { value: 'USD/JPY', label: 'USD/JPY', base: 154.32, pip: 0.01, vol: 0.085 },
  { value: 'AUD/USD', label: 'AUD/USD', base: 0.6548, pip: 0.0001, vol: 0.00048 },
  { value: 'USD/CAD', label: 'USD/CAD', base: 1.3890, pip: 0.0001, vol: 0.00050 },
  { value: 'EUR/JPY', label: 'EUR/JPY', base: 167.25, pip: 0.01, vol: 0.095 },
  { value: 'EUR/USD OTC', label: 'EUR/USD OTC', base: 1.0850, pip: 0.0001, vol: 0.00060 },
  { value: 'OTC GBP/USD', label: 'OTC GBP/USD', base: 1.2690, pip: 0.0001, vol: 0.00070 },
  { value: 'OTC USD/JPY', label: 'OTC USD/JPY', base: 154.45, pip: 0.01, vol: 0.090 },
  { value: 'XAU/USD', label: 'XAU/USD', base: 2650.0, pip: 0.1, vol: 1.45 },
  { value: 'BTC/USD', label: 'BTC/USD', base: 94250, pip: 12, vol: 140 },
  { value: 'ETH/USD', label: 'ETH/USD', base: 3420.0, pip: 0.5, vol: 8.5 },
];

const TIMEFRAMES = [
  { id: '1s', label: '1s', sec: 1, volScale: 0.55 },
  { id: '5s', label: '5s', sec: 5, volScale: 0.72 },
  { id: '10s', label: '10s', sec: 10, volScale: 0.85 },
  { id: '15s', label: '15s', sec: 15, volScale: 1.0 },
  { id: '30s', label: '30s', sec: 30, volScale: 1.18 },
  { id: '1m', label: 'M1', sec: 60, volScale: 1.4 },
  { id: '5m', label: 'M5', sec: 300, volScale: 1.85 },
];

const SPEEDS = [
  { id: '1x', label: '1x', mult: 1 },
  { id: '2x', label: '2x', mult: 2 },
  { id: '4x', label: '4x', mult: 4 },
];

const STRATEGY_ORDER = [
  'pullback',
  'emaPullback',
  'reversal',
  'rsiExtreme',
  'bollinger',
  'flow',
  'microBreak',
  'institutional',
  'structural',
  'pinbar',
  'engulf',
  'impulseEngulf',
];

const STRATEGY_META = {
  pullback: {
    name: 'Pullback e Continuidade',
    family: 'pullback',
    regimes: ['trend', 'expansion'],
    expirations: [1, 2, 3],
    behavior: 'continuation',
    thesis: 'pullback',
    entryMode: 'zone',
    action: 'correção/pullback em tendência',
    minCandles: 12,
  },
  emaPullback: {
    name: 'Pullback com EMA Dupla 9/21',
    family: 'pullback',
    regimes: ['trend', 'range'],
    expirations: [1, 2, 3],
    behavior: 'continuation',
    thesis: 'pullback',
    entryMode: 'zone',
    action: 'toque na EMA 9 dentro da tendência',
    minCandles: 32,
  },
  reversal: {
    name: 'Reversão em Zona',
    family: 'reversal',
    regimes: ['trend', 'range', 'expansion'],
    expirations: [1, 2, 3],
    behavior: 'reaction',
    thesis: 'reversal',
    entryMode: 'zone',
    action: 'rejeição em topo/fundo com retorno à média',
    minCandles: 14,
  },
  rsiExtreme: {
    name: 'RSI(14) Extremo com Contexto',
    family: 'reversal',
    regimes: ['range', 'trend'],
    expirations: [1, 2, 3],
    behavior: 'reaction',
    thesis: 'reversal',
    entryMode: 'market',
    action: 'retorno à média após RSI(14) extremo',
    minCandles: 30,
  },
  bollinger: {
    name: 'Bandas de Bollinger (20, 2.0) + RSI',
    family: 'reversal',
    regimes: ['range', 'trend'],
    expirations: [1, 2],
    behavior: 'reaction',
    thesis: 'reversal',
    entryMode: 'market',
    action: 'rejeição na banda (retorno à média)',
    minCandles: 34,
  },
  flow: {
    name: 'Fluxo e Pressão de Velas',
    family: 'flow',
    regimes: ['trend', 'expansion'],
    expirations: [1, 2],
    behavior: 'continuation',
    thesis: 'continuation',
    entryMode: 'market',
    action: 'continuação do fluxo de velas',
    minCandles: 12,
  },
  microBreak: {
    name: 'Rompimento de Micro-Estrutura',
    family: 'flow',
    regimes: ['trend', 'expansion'],
    expirations: [1, 2, 3],
    behavior: 'continuation',
    thesis: 'breakout',
    entryMode: 'market',
    action: 'rompimento de micro-estrutura',
    minCandles: 20,
  },
  institutional: {
    name: 'Zona Institucional e Cerco Curto',
    family: 'institutional',
    regimes: ['trend', 'range', 'expansion'],
    expirations: [1, 2],
    behavior: 'reaction',
    thesis: 'zone',
    entryMode: 'zone',
    action: 'rejeição na zona institucional',
    minCandles: 18,
  },
  structural: {
    name: 'Exaustão Estrutural',
    family: 'structural',
    regimes: ['trend', 'range', 'expansion'],
    expirations: [1, 2],
    behavior: 'reaction',
    thesis: 'exhaustion',
    entryMode: 'market',
    action: 'rejeição rápida de exaustão',
    minCandles: 16,
  },
  pinbar: {
    name: 'Pin Bar em Exaustão',
    family: 'structural',
    regimes: ['trend', 'range', 'expansion'],
    expirations: [1, 2],
    behavior: 'reaction',
    thesis: 'exhaustion',
    entryMode: 'market',
    action: 'pavio de exaustão (rejeição imediata)',
    minCandles: 20,
  },
  engulf: {
    name: 'Engolfo com Contexto',
    family: 'engulf',
    regimes: ['trend', 'range', 'expansion'],
    expirations: [1, 2],
    behavior: 'continuation',
    thesis: 'continuation',
    entryMode: 'market',
    action: 'engolfo de confirmação',
    minCandles: 14,
  },
  impulseEngulf: {
    name: 'Engolfo de Impulso',
    family: 'engulf',
    regimes: ['trend', 'range', 'expansion'],
    expirations: [1, 2],
    behavior: 'continuation',
    thesis: 'continuation',
    entryMode: 'market',
    action: 'engolfo de impulso',
    minCandles: 16,
  },
};

const $ = (id) => document.getElementById(id);

const state = {
  pair: PAIRS[0],
  tf: TIMEFRAMES[3],
  speed: SPEEDS[1],
  running: true,
  fromImage: false,
  visionConfidence: 88,
  candles: [],
  simPhase: 'impulse',
  simPhaseLeft: 5,
  simTrend: 1,
  signalBudget: 1,
  activeSignal: null,
  lastDecision: null,
  history: [],
  simTimer: null,
  tickTimer: null,
  audioCtx: null,
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function fnv1a(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wilsonLower(wins, n, z = 1.28) {
  if (!n || n <= 0) return 0;
  const p = clamp(wins / n, 0, 1);
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = p + z2 / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  return clamp((center - margin) / denom, 0, 1);
}

function requiredSpaceForWindow(candlesCount) {
  const c = clamp(Math.round(candlesCount || 1), 1, 3);
  return 0.14 + 0.1 * (c - 1);
}

class Simulator {
  static nextPhase(phase, trend) {
    if (phase === 'impulse') {
      return Math.random() < 0.72
        ? { phase: 'pullback', left: 1 + Math.floor(Math.random() * 2), trend }
        : { phase: 'range', left: 4 + Math.floor(Math.random() * 5), trend };
    }
    if (phase === 'pullback') {
      return { phase: 'resume', left: 1 + Math.floor(Math.random() * 2), trend };
    }
    if (phase === 'resume') {
      if (Math.random() < 0.45) {
        const nextTrend = Math.random() < 0.25 ? -trend : trend;
        return { phase: 'impulse', left: 4 + Math.floor(Math.random() * 4), trend: nextTrend };
      }
      return { phase: 'range', left: 4 + Math.floor(Math.random() * 5), trend };
    }
    if (phase === 'exhaust') {
      return { phase: 'impulse', left: 4 + Math.floor(Math.random() * 4), trend: -trend };
    }
    const r = Math.random();
    if (r < 0.4) return { phase: 'impulse', left: 4 + Math.floor(Math.random() * 4), trend };
    if (r < 0.6) return { phase: 'exhaust', left: 3 + Math.floor(Math.random() * 2), trend };
    return { phase: 'range', left: 4 + Math.floor(Math.random() * 5), trend };
  }

  static generateCandle(pair, tf, prevCandle, phase, trend) {
    const rangeRef = pair.vol * tf.volScale;
    const minP = pair.base * 0.975;
    const maxP = pair.base * 1.025;
    const open = clamp(prevCandle ? prevCandle.close : pair.base, minP, maxP);

    let dir = trend;
    let bodyMult = 0.58;
    if (phase === 'impulse' || phase === 'resume') {
      dir = Math.random() < 0.78 ? trend : -trend;
      bodyMult = phase === 'impulse' ? 0.95 + Math.random() * 0.5 : 0.75 + Math.random() * 0.35;
    } else if (phase === 'pullback') {
      dir = Math.random() < 0.72 ? -trend : trend;
      bodyMult = 0.48 + Math.random() * 0.35;
    } else if (phase === 'exhaust') {
      dir = Math.random() < 0.65 ? trend : -trend;
      bodyMult = 0.38 + Math.random() * 0.3;
    } else {
      dir = Math.random() < 0.5 ? 1 : -1;
      bodyMult = 0.42 + Math.random() * 0.35;
    }

    const noise = (Math.random() * 2 - 1) * 0.07 * rangeRef;
    const bodySize = rangeRef * bodyMult;
    const close = clamp(open + dir * bodySize + noise, minP, maxP);

    const upperWick = rangeRef * (0.14 + Math.random() * 0.42);
    const lowerWick = rangeRef * (0.14 + Math.random() * 0.42);
    const high = clamp(Math.max(open, close) + upperWick, minP, maxP);
    const low = clamp(Math.min(open, close) - lowerWick, minP, maxP);

    return { open, close, high, low, ts: Date.now() };
  }

  static seed(pair, tf, count = 90) {
    let phase = 'impulse';
    let left = 5;
    let trend = Math.random() < 0.5 ? 1 : -1;
    let cur = {
      open: pair.base,
      close: pair.base,
      high: pair.base + pair.vol * tf.volScale * 0.3,
      low: pair.base - pair.vol * tf.volScale * 0.3,
      ts: Date.now() - count * tf.sec * 1000,
    };
    const out = [];
    for (let i = 0; i < count; i++) {
      if (left <= 0) {
        const nxt = Simulator.nextPhase(phase, trend);
        phase = nxt.phase;
        left = nxt.left;
        trend = nxt.trend;
      }
      cur = Simulator.generateCandle(pair, tf, cur, phase, trend);
      out.push(cur);
      left -= 1;
    }
    return { candles: out, phase, left, trend };
  }

  static loadSeries(rawCandles, pair, tf) {
    const trimmed = rawCandles.slice(-MAX_SERIES);
    const last14Ranges = trimmed
      .slice(-14)
      .map((c) => Math.max(c.high - c.low, pair.pip))
      .sort((a, b) => a - b);
    const medianRange = last14Ranges.length
      ? last14Ranges[Math.floor(last14Ranges.length / 2)]
      : pair.vol * tf.volScale;

    const last10 = trimmed.slice(-10);
    const slope10 =
      last10.length >= 2 ? last10[last10.length - 1].close - last10[0].close : 0;
    const trend = slope10 >= 0 ? 1 : -1;

    return {
      candles: trimmed,
      phase: 'range',
      left: 4,
      trend,
      anchoredVol: medianRange,
    };
  }
}

function extractCandlesFromImage(imgElement, pair, filename = '') {
  const canvas = document.createElement('canvas');
  const w = Math.min(320, imgElement.naturalWidth || 240);
  const h = Math.min(200, imgElement.naturalHeight || 160);
  canvas.width = Math.max(80, w);
  canvas.height = Math.max(60, h);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const cols = 24;
  const colW = canvas.width / cols;
  const candles = [];
  const amp = pair.base * 0.006;
  let price = pair.base;

  for (let i = 0; i < cols; i++) {
    const x0 = Math.floor(i * colW);
    const x1 = Math.max(x0 + 1, Math.floor((i + 1) * colW));
    let greenHits = 0;
    let redHits = 0;
    let minY = canvas.height;
    let maxY = 0;

    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const idx = (y * canvas.width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (g > r + 24 && g > b + 18) {
          greenHits++;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        } else if (r > g + 24 && r > b + 18) {
          redHits++;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (greenHits + redHits >= 3) {
      const isUp = greenHits >= redHits;
      const ratio = clamp((maxY - minY) / Math.max(1, canvas.height), 0.04, 0.35);
      const open = price;
      const close = open + (isUp ? 1 : -1) * amp * ratio * 2.2;
      const high = Math.max(open, close) + amp * ratio * 0.5;
      const low = Math.min(open, close) - amp * ratio * 0.5;
      candles.push({ open, close, high, low, ts: Date.now() - (cols - i) * 1000 });
      price = close;
    }
  }

  const detectedCount = candles.length;
  const confidence =
    detectedCount >= MIN_CANDLES
      ? clamp(Math.round(58 + (detectedCount / cols) * 38), 20, 98)
      : clamp(Math.round(20 + detectedCount * 2.5), 20, 50);

  return {
    candles,
    confidence,
    ok: detectedCount >= MIN_CANDLES && confidence >= 55,
  };
}

function emaSeries(values, period) {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

function rsiSeries(closes, period = 14) {
  const out = new Array(closes.length).fill(50);
  if (closes.length <= period) return out;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const g = diff > 0 ? diff : 0;
    const l = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function bollingerAt(closes, period = 20, mult = 2.0) {
  if (closes.length < period) {
    const last = closes[closes.length - 1] || 1;
    return { mid: last, upper: last * 1.002, lower: last * 0.998, width: last * 0.004 };
  }
  const slice = closes.slice(-period);
  const mid = slice.reduce((a, b) => a + b, 0) / period;
  const variance = slice.reduce((acc, v) => acc + Math.pow(v - mid, 2), 0) / period;
  const sd = Math.sqrt(variance);
  return {
    mid,
    upper: mid + mult * sd,
    lower: mid - mult * sd,
    width: Math.max(sd * 2 * mult, 1e-9),
  };
}

function analyzeContext(candles) {
  const n = candles.length;
  const ranges = candles.map((c) => Math.max(c.high - c.low, 1e-9));
  const avgRange = Math.max(
    ranges.slice(-10).reduce((a, b) => a + b, 0) / Math.min(10, ranges.length),
    1e-9
  );

  const closes = candles.map((c) => c.close);
  const ema9Arr = emaSeries(closes.slice(-26), 9);
  const ema21Arr = emaSeries(closes.slice(-36), 21);
  const ema50Arr = emaSeries(closes.slice(-56), 50);
  const ema9 = ema9Arr[ema9Arr.length - 1];
  const ema21 = ema21Arr[ema21Arr.length - 1];
  const ema50 = ema50Arr[ema50Arr.length - 1];
  const prevEma9 = ema9Arr.length >= 2 ? ema9Arr[ema9Arr.length - 2] : ema9;
  const emaSlope = (ema9 - prevEma9) / avgRange;

  const regSlice = closes.slice(-12);
  const m = regSlice.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < m; i++) {
    sumX += i;
    sumY += regSlice[i];
    sumXY += i * regSlice[i];
    sumXX += i * i;
  }
  const denom = m * sumXX - sumX * sumX || 1;
  const regSlope = (m * sumXY - sumX * sumY) / denom;
  const slopeNorm = (regSlope * (m - 1)) / avgRange;

  let trendDir = 0;
  if (slopeNorm >= 0.14 && emaSlope > 0.015) trendDir = 1;
  else if (slopeNorm <= -0.14 && emaSlope < -0.015) trendDir = -1;

  const trendStrength = clamp(Math.abs(slopeNorm) / 0.85, 0, 1);

  const srSlice = candles.slice(Math.max(0, n - 24), Math.max(1, n - 2));
  const resistance = srSlice.length
    ? Math.max(...srSlice.map((c) => c.high))
    : Math.max(...closes);
  const support = srSlice.length
    ? Math.min(...srSlice.map((c) => c.low))
    : Math.min(...closes);

  const lastClose = closes[n - 1];
  const distToResistanceAtr = (resistance - lastClose) / avgRange;
  const distToSupportAtr = (lastClose - support) / avgRange;

  let runUp = 0;
  let runDown = 0;
  for (let i = n - 1; i >= 0; i--) {
    if (candles[i].close > candles[i].open) {
      if (runDown > 0) break;
      runUp++;
    } else if (candles[i].close < candles[i].open) {
      if (runUp > 0) break;
      runDown++;
    } else {
      break;
    }
  }

  return {
    avgRange,
    ema9,
    ema21,
    ema50,
    emaSlope,
    slopeNorm,
    trendDir,
    trendStrength,
    support,
    resistance,
    distToSupportAtr,
    distToResistanceAtr,
    runUp,
    runDown,
  };
}

function detectRegime(candles, ctx) {
  if (candles.length < MIN_REGIME_CANDLES) {
    return {
      key: 'locked',
      label: 'Aguardando velas',
      tradeable: false,
      reason: `Mínimo de ${MIN_REGIME_CANDLES} velas para classificar o regime (${candles.length}/${MIN_REGIME_CANDLES}).`,
    };
  }

  const last10 = candles.slice(-10);
  const atr = ctx.avgRange;
  const max10 = Math.max(...last10.map((c) => c.high));
  const min10 = Math.min(...last10.map((c) => c.low));
  const widthAtr = (max10 - min10) / atr;
  const recentRangeAtr =
    last10.reduce((s, c) => s + (c.high - c.low), 0) / last10.length / atr;
  const avgBodyAtr =
    last10.reduce((s, c) => s + Math.abs(c.close - c.open), 0) / last10.length / atr;

  let flips = 0;
  let prevDir = 0;
  for (const c of last10) {
    const d = c.close > c.open ? 1 : c.close < c.open ? -1 : 0;
    if (d !== 0 && prevDir !== 0 && d !== prevDir) flips++;
    if (d !== 0) prevDir = d;
  }

  if (widthAtr <= 1.75 && recentRangeAtr <= 0.85) {
    return {
      key: 'compressed',
      label: 'Faixa comprimida',
      tradeable: false,
      reason: 'Faixa comprimida e volatilidade recente baixa.',
    };
  }
  if (recentRangeAtr <= 0.55 && avgBodyAtr <= 0.35) {
    return {
      key: 'dead',
      label: 'Velas mortas',
      tradeable: false,
      reason: 'Mercado parado com velas pequenas e sem deslocamento.',
    };
  }
  if (flips >= 8 && Math.abs(ctx.slopeNorm) <= 0.12 && widthAtr <= 2.3) {
    return {
      key: 'choppy',
      label: 'Ruído lateral',
      tradeable: false,
      reason: 'Excesso de alternâncias sem direção definida.',
    };
  }

  if (recentRangeAtr >= 1.65 || widthAtr >= 4.8) {
    return {
      key: 'expansion',
      label: 'Expansão',
      tradeable: true,
      reason: 'Expansão de amplitude ativa.',
    };
  }

  if (ctx.trendDir !== 0 && ctx.trendStrength >= 0.22 && widthAtr >= 1.9) {
    return {
      key: 'trend',
      label: ctx.trendDir > 0 ? 'Tendência de Alta' : 'Tendência de Baixa',
      tradeable: true,
      reason: ctx.trendDir > 0 ? 'Tendência de alta estruturada.' : 'Tendência de baixa estruturada.',
    };
  }

  return {
    key: 'range',
    label: ctx.trendStrength < 0.15 ? 'Lateralidade fraca' : 'Lateralização',
    tradeable: true,
    reason: 'Lateralização operável com flexibilidade para zonas e reação.',
  };
}

function candleParts(c) {
  const body = Math.abs(c.close - c.open);
  const range = Math.max(c.high - c.low, 1e-9);
  const upperWick = c.high - Math.max(c.open, c.close);
  const lowerWick = Math.min(c.open, c.close) - c.low;
  const dir = c.close > c.open ? 1 : c.close < c.open ? -1 : 0;
  return { body, range, upperWick, lowerWick, dir };
}

function checkBarrierSpace(dir, ctx, minWindowCandles = 1) {
  const req = requiredSpaceForWindow(minWindowCandles);
  const dist = dir === 1 ? ctx.distToResistanceAtr : ctx.distToSupportAtr;
  if (dist <= 0 && Math.abs(dist) <= 0.18) {
    return { ok: false, hardFail: true, reason: 'Barreira colada no preço atual.' };
  }
  if (dist < req * 0.85) {
    return {
      ok: false,
      hardFail: true,
      reason: `Espaço até a barreira (${dist.toFixed(2)} ATR) menor que o exigido.`,
    };
  }
  return { ok: true, hardFail: false, reason: 'Espaço livre suficiente.' };
}

function evaluateSingleStrategy(key, candles, ctx, regime) {
  const meta = STRATEGY_META[key];
  const n = candles.length;
  const atr = ctx.avgRange;
  const c0 = candles[n - 1];
  const c1 = candles[n - 2] || c0;
  const c2 = candles[n - 3] || c1;
  const p0 = candleParts(c0);
  const p1 = candleParts(c1);
  const tags = [];
  const checks = [];
  let hardBlocked = false;
  let score = 48;
  let dir = 0;

  if (n < meta.minCandles) {
    return {
      key,
      name: meta.name,
      family: meta.family,
      direction: 0,
      status: 'near',
      score: 30,
      qualityOk: false,
      regimeFit: meta.regimes.includes(regime.key),
      tags: ['aguardando histórico'],
      checks: [],
      reason: `Requer ao menos ${meta.minCandles} velas.`,
    };
  }

  const closes = candles.map((c) => c.close);
  const ema21Arr = emaSeries(closes.slice(-36), 21);
  const ema21 = ema21Arr[ema21Arr.length - 1];
  const prevEma21 = ema21Arr.length >= 2 ? ema21Arr[ema21Arr.length - 2] : ema21;
  const rsiArr = rsiSeries(closes, 14);
  const rsi = rsiArr[rsiArr.length - 1];
  const bb = bollingerAt(closes, 20, 2.0);
  const prevBb = bollingerAt(closes.slice(0, -1), 20, 2.0);

  if (key === 'pullback') {
    dir = ctx.trendDir || (p0.dir !== 0 ? p0.dir : 1);
    const hasTrend = ctx.trendDir === dir || ctx.trendStrength >= 0.2;
    const recuo = dir === 1 ? p1.dir === -1 : p1.dir === 1;
    const impBody = Math.max(p2.body, atr * 0.45);
    const corrRatio = p1.body / impBody;
    const rej = dir === 1 ? p1.lowerWick / p1.range : p1.upperWick / p1.range;
    const resumed = dir === 1 ? p0.dir === 1 && c0.close >= c1.close : p0.dir === -1 && c0.close <= c1.close;

    score = 46 + ctx.trendStrength * 14;
    if (corrRatio <= 0.85) score += 8;
    if (corrRatio <= 0.98) score += 5;
    if (rej >= 0.22) {
      score += 8;
      tags.push('pavio de rejeição');
    }
    if (resumed) {
      score += 11;
      tags.push('confirmação de retomada');
    }
    if (corrRatio < 0.8) tags.push('corpo de correção curto');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'tendênciaClara', ok: hasTrend, hard: false },
      { label: 'recuoContido', ok: recuo && corrRatio <= 0.98, hard: false },
      { label: 'retomadaLimpa', ok: resumed, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'emaPullback') {
    dir = ctx.trendDir || (c0.close >= ctx.ema9 ? 1 : -1);
    const ema9Arr = emaSeries(closes.slice(-36), 9);
    const ema9 = ema9Arr[ema9Arr.length - 1];
    const prevEma9 = ema9Arr.length >= 2 ? ema9Arr[ema9Arr.length - 2] : ema9;
    const fastSlope = (ema9 - prevEma9) / atr;
    const slowSlope = (ema21 - prevEma21) / atr;

    const aligned =
      dir === 1
        ? ema9 >= ema21 * 0.999 && (fastSlope > 0.01 || ctx.trendDir === 1)
        : ema9 <= ema21 * 1.001 && (fastSlope < -0.01 || ctx.trendDir === -1);
    const touchEma9 =
      dir === 1
        ? c0.low <= ema9 + 0.28 * atr && c0.high >= ema21 - 0.45 * atr
        : c0.high >= ema9 - 0.28 * atr && c0.low <= ema21 + 0.45 * atr;
    const rej = dir === 1 ? p0.lowerWick / p0.range : p0.upperWick / p0.range;
    const stretchEma21 = Math.abs(c0.close - ema21) / atr;
    const coherent = p0.dir === dir || rej >= 0.26;

    score = 56 + clamp(Math.abs(fastSlope) * 20, 0, 12) + ctx.trendStrength * 8;
    if (touchEma9) {
      score += 10;
      tags.push('toque na EMA 9');
    }
    if (rej >= 0.26) {
      score += 8;
      tags.push('pavio de rejeição na média');
    }
    if (p0.dir === dir) {
      score += 8;
      tags.push('vela coerente com a tendência');
    }
    if (stretchEma21 > 2.3) score -= 8;
    if (aligned) tags.push('EMAs 9/21 alinhadas');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'emasAlinhadas', ok: aligned, hard: false },
      { label: 'respiroMedia', ok: touchEma9, hard: false },
      { label: 'esticamentoEma21', ok: stretchEma21 <= 2.5, hard: false },
      { label: 'coerenciaVela', ok: coherent, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'reversal') {
    const nearHigh = ctx.distToResistanceAtr <= 1.05;
    const nearLow = ctx.distToSupportAtr <= 1.05;
    dir = nearLow && (!nearHigh || ctx.distToSupportAtr <= ctx.distToResistanceAtr) ? 1 : -1;
    const distZone = dir === 1 ? ctx.distToSupportAtr : ctx.distToResistanceAtr;
    const rej = dir === 1 ? p0.lowerWick / p0.range : p0.upperWick / p0.range;
    const engulfLoss = p0.dir === dir && p0.body > p1.body * 0.85;
    const steepSlope = Math.abs(ctx.slopeNorm) >= 0.65;

    if (steepSlope && rej < 0.2 && !engulfLoss) {
      hardBlocked = true;
      score = 26;
      tags.push('armadilha anti-virada');
    } else {
      score = 48 + (distZone <= 0.45 ? 10 : 5) + rej * 28;
      if (engulfLoss) {
        score += 8;
        tags.push('engolfo de perda de força');
      }
      if (rej >= 0.3) tags.push('pavio de rejeição');
      if (distZone <= 1.05) tags.push('toque na zona extrema');
    }

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'zonaRelevante', ok: distZone <= 1.05, hard: false },
      { label: 'perdaDeForca', ok: rej >= 0.3 || engulfLoss, hard: false },
      { label: 'semViradaForcada', ok: !hardBlocked, hard: true },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'rsiExtreme') {
    dir = rsi <= 36 ? 1 : rsi >= 64 ? -1 : ctx.trendDir === 1 ? -1 : 1;
    const isExtreme = (dir === 1 && rsi <= 34) || (dir === -1 && rsi >= 66);
    const againstStrongTrend = ctx.trendStrength >= 0.55 && ctx.trendDir === -dir;
    const rej = dir === 1 ? p0.lowerWick / p0.range : p0.upperWick / p0.range;
    const rec = p0.dir === dir || rej >= 0.25;

    if (againstStrongTrend) hardBlocked = true;
    score = 52 + Math.min(22, Math.abs(rsi - 50) * 0.85) + (rec ? 8 : 0);
    if (isExtreme) tags.push(`RSI ${rsi.toFixed(1)} em extremo`);
    if (rec) tags.push('vela de recuperação');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'rsiExtremo', ok: isExtreme, hard: false },
      { label: 'recuperacaoVela', ok: rec, hard: false },
      { label: 'contexto', ok: !againstStrongTrend, hard: true },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'bollinger') {
    const touchLow = c0.low <= bb.lower * 1.0005 || c0.close <= bb.lower;
    const touchHigh = c0.high >= bb.upper * 0.9995 || c0.close >= bb.upper;
    dir = touchLow ? 1 : touchHigh ? -1 : c0.close < bb.mid ? 1 : -1;
    const rej = dir === 1 ? p0.lowerWick / p0.range : p0.upperWick / p0.range;
    const rec =
      (dir === 1 && (c0.close > bb.lower || rej >= 0.3)) ||
      (dir === -1 && (c0.close < bb.upper || rej >= 0.3));
    const oscOk = dir === 1 ? rsi <= 46 : rsi >= 54;
    const expandingBreak = bb.width > prevBb.width && p0.body / p0.range >= 0.68 && p0.dir === dir;

    if (expandingBreak) hardBlocked = true;
    score = 52 + Math.min(20, Math.abs(rsi - 50) * 0.8) + (rec ? 10 : 0) + (oscOk ? 8 : 0);
    if (touchLow || touchHigh) tags.push('toque na banda');
    if (rec) tags.push('recuperação na vela');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'toqueBanda', ok: touchLow || touchHigh, hard: false },
      { label: 'recuperacaoVela', ok: rec, hard: false },
      { label: 'oscilador', ok: oscOk, hard: false },
      { label: 'semRompimento', ok: !expandingBreak, hard: true },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'flow') {
    const last4 = candles.slice(-4);
    const upCount = last4.filter((x) => x.close > x.open).length;
    const downCount = last4.filter((x) => x.close < x.open).length;
    dir = upCount >= downCount ? 1 : -1;
    const sameCount = dir === 1 ? upCount : downCount;
    const avgBody =
      last4.reduce((s, x) => s + Math.abs(x.close - x.open) / Math.max(x.high - x.low, 1e-9), 0) /
      last4.length;
    const oppWickAvg =
      last4.reduce((s, x) => {
        const r = Math.max(x.high - x.low, 1e-9);
        const w = dir === 1 ? x.high - Math.max(x.open, x.close) : Math.min(x.open, x.close) - x.low;
        return s + w / r;
      }, 0) / last4.length;

    const prev9 = candles.slice(-10, -1);
    const hi9 = Math.max(...prev9.map((x) => x.high));
    const lo9 = Math.min(...prev9.map((x) => x.low));
    const broke = (dir === 1 && c0.close > hi9) || (dir === -1 && c0.close < lo9);
    const slopeAligned = dir === 1 ? ctx.slopeNorm >= 0.12 : ctx.slopeNorm <= -0.12;

    score = 54 + avgBody * 20 + Math.abs(ctx.slopeNorm) * 14 + (broke ? 8 : 0) + (oppWickAvg <= 0.32 ? 4 : 0);
    if (sameCount >= 3) tags.push(`${sameCount} velas de fluxo`);
    if (avgBody >= 0.58) tags.push('corpo dominante');
    if (broke) tags.push('rompimento de consolidação');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'fluxo', ok: sameCount >= 3, hard: false },
      { label: 'corpoDominante', ok: avgBody >= 0.56, hard: false },
      { label: 'pavioContrario', ok: oppWickAvg <= 0.34, hard: false },
      { label: 'inclinacao', ok: slopeAligned, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'microBreak') {
    const prev10 = candles.slice(-11, -1);
    const hi10 = Math.max(...prev10.map((x) => x.high));
    const lo10 = Math.min(...prev10.map((x) => x.low));
    const widthAtr = (hi10 - lo10) / atr;

    const upBreak = c0.close > hi10;
    const downBreak = c0.close < lo10;
    dir = upBreak ? 1 : downBreak ? -1 : ctx.trendDir || 1;
    const bufferAtr = dir === 1 ? (c0.close - hi10) / atr : (lo10 - c0.close) / atr;
    const bodyRatio = p0.body / p0.range;
    const oppWickRatio = (dir === 1 ? p0.upperWick : p0.lowerWick) / p0.range;
    const rangeAtr = p0.range / atr;

    const bufOk = bufferAtr >= 0.05 && bufferAtr <= 2.7;
    const bodyOk = bodyRatio >= 0.5 && p0.body >= 0.42 * atr;
    const wickOk = oppWickRatio <= 0.38;
    const liqOk = rangeAtr >= 0.6 && widthAtr >= 1.05;

    score = 52 + clamp(bufferAtr, 0, 1) * 20 + bodyRatio * 14 + (wickOk ? 6 : 0);
    if ((upBreak || downBreak) && bufOk) tags.push('rompimento de micro-estrutura');
    if (wickOk) tags.push('sem pavio bloqueando');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'bufferRompimento', ok: (upBreak || downBreak) && bufOk, hard: false },
      { label: 'corpoConsistente', ok: bodyOk, hard: false },
      { label: 'pavioBloqueio', ok: wickOk, hard: false },
      { label: 'liquidez', ok: liqOk, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'institutional') {
    const prev10 = candles.slice(-11, -1);
    const hi10 = Math.max(...prev10.map((x) => x.high));
    const lo10 = Math.min(...prev10.map((x) => x.low));
    const supZone = Math.min(lo10, ctx.support);
    const resZone = Math.max(hi10, ctx.resistance);

    const touchedSup = c0.low <= supZone + 0.1 * atr && c0.close >= supZone - 0.12 * atr;
    const touchedRes = c0.high >= resZone - 0.1 * atr && c0.close <= resZone + 0.12 * atr;
    dir = touchedSup ? 1 : touchedRes ? -1 : ctx.distToSupportAtr <= ctx.distToResistanceAtr ? 1 : -1;

    const rej = dir === 1 ? p0.lowerWick / p0.range : p0.upperWick / p0.range;
    const returnedInside =
      dir === 1 ? c0.close >= supZone + 0.04 * atr : c0.close <= resZone - 0.04 * atr;
    const strongBreak =
      p0.body / p0.range >= 0.65 &&
      ((dir === 1 && c0.close < supZone - 0.12 * atr) ||
        (dir === -1 && c0.close > resZone + 0.12 * atr));

    if (strongBreak) hardBlocked = true;
    score = 54 + (rej >= 0.3 ? 18 : 5) + (returnedInside ? 8 : 0);
    if (touchedSup || touchedRes) tags.push('toque na zona institucional');
    if (rej >= 0.3) tags.push('pavio de rejeição');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'zonaMapeada', ok: touchedSup || touchedRes, hard: false },
      { label: 'defesaNaZona', ok: (touchedSup || touchedRes) && (rej >= 0.3 || returnedInside), hard: false },
      { label: 'semRompimentoFranco', ok: !strongBreak, hard: true },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'structural') {
    const stretchedUp = ctx.runUp >= 3 || (c0.close - ctx.ema9) / atr >= 1.25;
    const stretchedDown = ctx.runDown >= 3 || (ctx.ema9 - c0.close) / atr >= 1.25;
    dir = stretchedUp ? -1 : stretchedDown ? 1 : ctx.runUp >= ctx.runDown ? -1 : 1;

    const oppWick = dir === 1 ? p0.lowerWick : p0.upperWick;
    const wickRatio = oppWick / Math.max(p0.body, 1e-9);
    const againstMove = p0.dir === dir;
    const wideCandle = p0.range >= atr * 0.9;

    score = 50 + Math.min(Math.max(ctx.runUp, ctx.runDown), 6) * 3 + Math.min(wickRatio, 2) * 10 + (againstMove ? 10 : 0);
    if (wickRatio >= 1.2) tags.push('pavio contrário dominante');
    if (againstMove) tags.push('fechamento contra o esticamento');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'esticamentoReal', ok: stretchedUp || stretchedDown, hard: false },
      { label: 'pavioContrario', ok: wickRatio >= 1.15, hard: false },
      { label: 'fechamentoContra', ok: againstMove, hard: false },
      { label: 'amplitudeConsistente', ok: wideCandle, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'pinbar') {
    const prev10 = candles.slice(-11, -1);
    const lo10 = Math.min(...prev10.map((x) => x.low));
    const hi10 = Math.max(...prev10.map((x) => x.high));
    const isBullPin = p0.lowerWick / p0.range >= 0.5 && p0.body / p0.range <= 0.38;
    const isBearPin = p0.upperWick / p0.range >= 0.5 && p0.body / p0.range <= 0.38;
    dir = isBullPin ? 1 : isBearPin ? -1 : ctx.distToSupportAtr <= ctx.distToResistanceAtr ? 1 : -1;

    const wickOk = dir === 1 ? isBullPin : isBearPin;
    const bodyOk = p0.body / p0.range <= 0.38;
    const closePos = (c0.close - c0.low) / p0.range;
    const halfOk = dir === 1 ? closePos >= 0.48 : closePos <= 0.52;
    const ctxOk =
      dir === 1
        ? c0.low <= lo10 + 0.45 * atr || ctx.distToSupportAtr <= 1.2
        : c0.high >= hi10 - 0.45 * atr || ctx.distToResistanceAtr <= 1.2;

    score = 50 + (dir === 1 ? p0.lowerWick / p0.range : p0.upperWick / p0.range) * 32 + (ctxOk ? 8 : 0);
    if (wickOk) tags.push('pavio de exaustão');
    if (ctxOk) tags.push('topo/fundo local');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'pavioDominante', ok: wickOk, hard: false },
      { label: 'corpoContido', ok: bodyOk, hard: false },
      { label: 'fechamentoFavoravel', ok: halfOk, hard: false },
      { label: 'contextoTopoFundo', ok: ctxOk, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  } else if (key === 'engulf' || key === 'impulseEngulf') {
    const isImpulse = key === 'impulseEngulf';
    const prevBodyTop = Math.max(c1.open, c1.close);
    const prevBodyBot = Math.min(c1.open, c1.close);
    const curBodyTop = Math.max(c0.open, c0.close);
    const curBodyBot = Math.min(c0.open, c0.close);

    const bullEngulf =
      p1.dir === -1 && p0.dir === 1 && curBodyBot <= prevBodyBot * 1.0002 && curBodyTop >= prevBodyTop * 0.9998;
    const bearEngulf =
      p1.dir === 1 && p0.dir === -1 && curBodyTop >= prevBodyTop * 0.9998 && curBodyBot <= prevBodyBot * 1.0002;
    dir = bullEngulf ? 1 : bearEngulf ? -1 : p0.dir || 1;

    const engOk = dir === 1 ? bullEngulf : bearEngulf;
    const multNeeded = isImpulse ? 1.05 : 0.95;
    const bodyRatio = p0.body / p0.range;
    const sizeOk = p0.body >= p1.body * multNeeded && (!isImpulse || bodyRatio >= 0.5);
    const rangeOk = isImpulse ? p0.range >= 0.6 * atr : p0.range >= 0.65 * atr && bodyRatio >= 0.45;
    const zoneDist = dir === 1 ? ctx.distToSupportAtr : ctx.distToResistanceAtr;
    const ctxOk = ctx.trendDir === dir || zoneDist <= (isImpulse ? 1.2 : 1.1) || regime.key === 'range';

    score = (isImpulse ? 54 : 52) + bodyRatio * (isImpulse ? 22 : 18) + (ctxOk ? 7 : 0);
    if (engOk) tags.push(isImpulse ? 'engolfo de impulso' : 'engolfo de confirmação');
    if (ctxOk) tags.push('contexto alinhado');

    const barrier = checkBarrierSpace(dir, ctx, 1);
    checks.push(
      { label: 'engolfoReal', ok: engOk, hard: false },
      { label: isImpulse ? 'impulsoReal' : 'corpoMaior', ok: sizeOk && rangeOk, hard: false },
      { label: 'contexto', ok: ctxOk, hard: false },
      { label: 'barrierSpace', ok: barrier.ok, hard: true }
    );
    if (!barrier.ok) hardBlocked = true;
  }

  const regimeFit = meta.regimes.includes(regime.key);
  const failedChecks = checks.filter((c) => !c.ok);
  const finalScore = clamp(Math.round(score), 15, 96);

  if (!regime.tradeable) {
    return {
      key,
      name: meta.name,
      family: meta.family,
      direction: dir,
      status: 'near',
      score: Math.min(finalScore, 62),
      qualityOk: false,
      regimeFit,
      tags,
      checks,
      reason: regime.reason,
    };
  }

  if (hardBlocked) {
    return {
      key,
      name: meta.name,
      family: meta.family,
      direction: dir,
      status: 'blocked',
      score: Math.min(finalScore, 42),
      qualityOk: false,
      regimeFit,
      tags,
      checks,
      reason: failedChecks.map((x) => x.label).join(', ') || 'Critério duro bloqueado.',
    };
  }

  const nonHardFailed = failedChecks.filter((c) => !c.hard);
  const qualityOk = nonHardFailed.length === 0 && finalScore >= 60;
  const status = qualityOk ? 'valid' : 'near';
  const adjustedScore = qualityOk ? finalScore : Math.min(finalScore, 64);

  return {
    key,
    name: meta.name,
    family: meta.family,
    direction: dir,
    status,
    score: adjustedScore,
    qualityOk,
    regimeFit,
    tags,
    checks,
    reason: qualityOk
      ? 'Critérios próprios validados.'
      : `Critérios próprios pendentes: ${nonHardFailed.map((x) => x.label).join(', ')}.`,
  };
}

function runStrategies(candles, ctx, regime) {
  return STRATEGY_ORDER.map((key) => evaluateSingleStrategy(key, candles, ctx, regime));
}

function backtestStrategies(candles, windowSize = BANK_WINDOW) {
  const n = candles.length;
  const effectiveWindow = clamp(windowSize, MIN_BANK_CANDLES, MAX_SERIES);
  const startIdx = Math.max(30, n - effectiveWindow);
  const endIdx = n - 4;
  const results = {};

  for (const key of STRATEGY_ORDER) {
    const meta = STRATEGY_META[key];
    let bestHorizonStat = null;

    for (const horizon of meta.expirations) {
      let samples = 0;
      let wins = 0;
      let losses = 0;
      let grossProfitUnits = 0;
      let equity = 0;
      let peakEquity = 0;
      let maxDd = 0;
      let mfeSum = 0;
      let maeSum = 0;
      let sustainedWins = 0;
      const entryRecords = [];

      for (let t = startIdx; t <= endIdx; t++) {
        if (t + horizon >= n) continue;
        const prefix = candles.slice(0, t + 1);
        const subCtx = analyzeContext(prefix);
        const subRegime = detectRegime(prefix, subCtx);
        if (!subRegime.tradeable) continue;

        const ev = evaluateSingleStrategy(key, prefix, subCtx, subRegime);
        if (ev.status !== 'valid' || (ev.direction !== 1 && ev.direction !== -1)) continue;

        const entryPrice = candles[t].close;
        const exitPrice = candles[t + horizon].close;
        const atr = subCtx.avgRange;

        let maxFav = 0;
        let maxAdv = 0;
        for (let k = t + 1; k <= t + horizon; k++) {
          const fav =
            ev.direction === 1
              ? (candles[k].high - entryPrice) / atr
              : (entryPrice - candles[k].low) / atr;
          const adv =
            ev.direction === 1
              ? (entryPrice - candles[k].low) / atr
              : (candles[k].high - entryPrice) / atr;
          if (fav > maxFav) maxFav = fav;
          if (adv > maxAdv) maxAdv = adv;
        }

        const finalMoveAtr =
          ev.direction === 1
            ? (exitPrice - entryPrice) / atr
            : (entryPrice - exitPrice) / atr;

        const isWin = ev.direction === 1 ? exitPrice > entryPrice : exitPrice < entryPrice;
        samples++;
        maeSum += Math.max(0, maxAdv);

        if (isWin) {
          wins++;
          mfeSum += Math.max(0, maxFav);
          equity += PAYOUT;
          grossProfitUnits += PAYOUT;
          if (maxFav > 0 && finalMoveAtr >= 0.35 * maxFav) {
            sustainedWins++;
          }
          entryRecords.push(1);
        } else {
          losses++;
          equity -= 1;
          grossProfitUnits -= 1;
          entryRecords.push(0);
        }

        if (equity > peakEquity) peakEquity = equity;
        const dd = peakEquity - equity;
        if (dd > maxDd) maxDd = dd;
      }

      if (samples > 0) {
        const rate = wins / samples;
        const recentSlice = entryRecords.slice(-Math.max(1, Math.ceil(entryRecords.length * 0.4)));
        const recentRate = recentSlice.reduce((a, b) => a + b, 0) / recentSlice.length;
        const net = grossProfitUnits;
        const wilson = wilsonLower(wins, samples, 1.28);
        const sustainedRate = wins > 0 ? sustainedWins / wins : 0;
        const ddPenalty = Math.min(1, maxDd / Math.max(4, samples * 0.6));
        const netNorm = clamp(0.5 + net / (samples * 2), 0, 1);
        const sustPenalty = sustainedRate < 0.55 ? (0.55 - sustainedRate) * 0.2 : 0;

        const rawScore =
          (0.45 * wilson +
            0.3 * recentRate +
            0.15 * netNorm +
            0.1 * (1 - ddPenalty) -
            sustPenalty) *
          100;
        const score = clamp(Math.round(rawScore), 0, 100);
        const eligible = samples >= MIN_BANK_SAMPLES;

        if (
          !bestHorizonStat ||
          score > bestHorizonStat.score ||
          (score === bestHorizonStat.score && samples > bestHorizonStat.samples)
        ) {
          bestHorizonStat = {
            strategyKey: key,
            family: meta.family,
            horizon,
            samples,
            wins,
            losses,
            rate: Math.round(rate * 100),
            recentRate: Math.round(recentRate * 100),
            net: Number(net.toFixed(2)),
            drawdown: Number(maxDd.toFixed(2)),
            avgMarginAtr: wins > 0 ? Number((mfeSum / wins).toFixed(2)) : 0,
            avgMaeAtr: Number((maeSum / samples).toFixed(2)),
            sustainedRate: Math.round(sustainedRate * 100),
            score,
            eligible,
            windowCandles: endIdx - startIdx + 1,
          };
        }
      }
    }

    results[key] = bestHorizonStat || {
      strategyKey: key,
      family: meta.family,
      horizon: meta.expirations[0],
      samples: 0,
      wins: 0,
      losses: 0,
      rate: 0,
      recentRate: 0,
      net: 0,
      drawdown: 0,
      avgMarginAtr: 0,
      avgMaeAtr: 0,
      sustainedRate: 0,
      score: 0,
      eligible: false,
      windowCandles: Math.max(0, endIdx - startIdx + 1),
    };
  }

  return results;
}

function simulatePattern(candles, strategyKey, direction, tfSec, ctx, entryPlan, windowCandles) {
  const meta = STRATEGY_META[strategyKey];
  const thesis = meta.thesis;
  const last24 = candles.slice(-24);
  const atr = ctx.avgRange;
  const lastClose = candles[candles.length - 1].close;

  const moves = [];
  for (let i = 1; i < last24.length; i++) {
    moves.push((last24[i].close - last24[i - 1].close) / atr);
  }
  if (!moves.length) moves.push(0.12 * direction);

  const last14Ranges = candles
    .slice(-14)
    .map((c) => Math.max(c.high - c.low, 1e-9))
    .sort((a, b) => a - b);
  const medRange = last14Ranges[Math.floor(last14Ranges.length / 2)] || atr;
  const volScale = clamp(medRange / atr, 0.6, 1.6);

  const last8 = candles.slice(-8);
  const avgUpWick = Math.max(
    0.16,
    last8.reduce((s, c) => s + (c.high - Math.max(c.open, c.close)) / atr, 0) / last8.length
  );
  const avgLoWick = Math.max(
    0.16,
    last8.reduce((s, c) => s + (Math.min(c.open, c.close) - c.low) / atr, 0) / last8.length
  );

  const seedStr =
    last24.map((c) => `${c.open.toFixed(5)}:${c.close.toFixed(5)}`).join('|') +
    `|dir=${direction}|tf=${tfSec}|thesis=${thesis}|w=${windowCandles}`;
  const rng = mulberry32(fnv1a(seedStr));

  const tiltMap = {
    continuation: 0.19,
    pullback: 0.17,
    breakout: 0.22,
    zone: 0.2,
    reversal: 0.19,
    exhaustion: 0.23,
  };
  const baseTilt = tiltMap[thesis] || 0.18;
  const recentDrift = clamp(ctx.slopeNorm * 0.25, -0.7, 0.7);
  const emaPull = (ctx.ema9 - lastClose) / atr;

  const chosenMode = entryPlan && entryPlan.mode ? entryPlan.mode : 'market';
  const horizonsToTest = windowCandles
    ? [windowCandles]
    : Array.from(new Set([...meta.expirations, 1, 2, 3])).slice(0, 3);

  const paths = [];
  for (let r = 0; r < MONTE_CARLO_RUNS; r++) {
    let p = lastClose;
    const pathCandles = [];
    const maxSteps = Math.max(4, ...horizonsToTest) + 3;

    for (let t = 0; t < maxSteps; t++) {
      const blockLen = 3 + Math.floor(rng() * 2);
      const startB = Math.floor(rng() * Math.max(1, moves.length - blockLen));
      let stepMove = 0;
      for (let b = 0; b < blockLen && startB + b < moves.length; b++) {
        stepMove += moves[startB + b] / blockLen;
      }

      const noise = (rng() * 2 - 1) * 0.03;
      let driftTerm = 0;
      if (thesis === 'continuation' || thesis === 'pullback' || thesis === 'breakout') {
        const alignedDrift =
          Math.sign(recentDrift) === direction ? recentDrift : recentDrift * 0.15;
        driftTerm = alignedDrift * Math.pow(0.86, t);
      } else {
        const pullTarget = clamp(emaPull, -1.4, 1.4);
        driftTerm = pullTarget * 0.11;
      }

      let retestTerm = 0;
      if (t === 0) {
        if (thesis === 'pullback') retestTerm = -direction * 0.2;
        else if (thesis === 'zone') retestTerm = -direction * 0.24;
        else if (thesis === 'reversal') retestTerm = -direction * 0.16;
        else if (thesis === 'exhaustion') retestTerm = -direction * 0.2;
      }

      const tiltMult = thesis === 'breakout' && t === 0 ? 0 : thesis === 'breakout' ? 1.15 : 1.0;
      const tiltTerm = direction * baseTilt * tiltMult * Math.pow(0.9, t);

      const totalAtrMove = stepMove * volScale + noise + driftTerm + retestTerm + tiltTerm;
      const nextOpen = p;
      let nextClose = nextOpen + totalAtrMove * atr;

      const devAtr = (nextClose - lastClose) / atr;
      if (Math.abs(devAtr) > 4.5) {
        const clampedDev = clamp(devAtr, -4.5, 4.5);
        nextClose = lastClose + (clampedDev + (devAtr - clampedDev) * 0.4) * atr;
      }

      const hi = Math.max(nextOpen, nextClose) + avgUpWick * atr * (0.6 + rng() * 0.8);
      const lo = Math.min(nextOpen, nextClose) - avgLoWick * atr * (0.6 + rng() * 0.8);

      pathCandles.push({ open: nextOpen, close: nextClose, high: hi, low: lo });
      p = nextClose;
    }
    paths.push(pathCandles);
  }

  const trainCount = Math.floor(paths.length * 0.6);
  const trainPaths = paths.slice(0, trainCount);
  const holdoutPaths = paths.slice(trainCount);

  function evalCombo(subset, mode, horizon) {
    let entries = 0;
    let wins = 0;
    const zonePrice =
      entryPlan && typeof entryPlan.zonePrice === 'number'
        ? entryPlan.zonePrice
        : lastClose - direction * 0.65 * atr;

    for (const path of subset) {
      let entryIdx = 0;
      let entryPx = path[0].open;

      if (mode === 'market') {
        entryPx = path[0].open - direction * 0.03 * atr;
        entryIdx = 0;
      } else {
        let filled = false;
        for (let k = 0; k < Math.min(3, path.length); k++) {
          const touched =
            direction === 1 ? path[k].low <= zonePrice : path[k].high >= zonePrice;
          if (touched) {
            const bestPx =
              direction === 1
                ? Math.min(path[k].open, zonePrice)
                : Math.max(path[k].open, zonePrice);
            entryPx = bestPx + direction * 0.02 * atr;
            entryIdx = k;
            filled = true;
            break;
          }
        }
        if (!filled) continue;
      }

      const exitIdx = entryIdx + horizon;
      if (exitIdx >= path.length) continue;

      let maxAdverseAtr = 0;
      for (let step = entryIdx; step <= exitIdx; step++) {
        const adv =
          direction === 1
            ? (entryPx - path[step].low) / atr
            : (path[step].high - entryPx) / atr;
        if (adv > maxAdverseAtr) maxAdverseAtr = adv;
      }

      entries++;
      const exitPx = path[exitIdx].close;
      const favClose = direction === 1 ? exitPx > entryPx : exitPx < entryPx;
      if (favClose && maxAdverseAtr <= MAE_LIMIT_ATR) {
        wins++;
      }
    }

    const fillRate = subset.length > 0 ? entries / subset.length : 0;
    const wilson = wilsonLower(wins, entries, 1.28);
    return {
      mode,
      horizon,
      entries,
      wins,
      fillRate,
      wilson,
      prob: Math.min(97, Math.round(wilson * 100)),
    };
  }

  let bestTrain = null;
  for (const h of horizonsToTest) {
    const tr = evalCombo(trainPaths, chosenMode, h);
    if (tr.entries < 24) continue;
    if (chosenMode === 'zone' && tr.fillRate < 0.25) continue;
    if (!bestTrain || tr.wilson > bestTrain.wilson) {
      bestTrain = tr;
    }
  }

  if (!bestTrain) {
    const fallbackH = windowCandles || horizonsToTest[0] || 1;
    const fallbackEval = evalCombo(paths, chosenMode, fallbackH);
    return {
      ok: false,
      mode: chosenMode,
      horizon: fallbackH,
      probability: fallbackEval.prob,
      windowTested: false,
      entries: fallbackEval.entries,
      reason: 'Amostra insuficiente na simulação Monte Carlo.',
    };
  }

  const ho = evalCombo(holdoutPaths, chosenMode, bestTrain.horizon);
  const windowTested = !windowCandles || bestTrain.horizon === windowCandles;
  const ok = ho.entries >= 15 && windowTested && ho.prob >= MIN_PROBABILITY;

  return {
    ok,
    mode: chosenMode,
    horizon: bestTrain.horizon,
    probability: ho.prob,
    windowTested,
    entries: ho.entries,
    wins: ho.wins,
    reason: ok
      ? `Simulação aprovada (${ho.prob}% no holdout).`
      : `Probabilidade simulada (${ho.prob}%) abaixo do piso de ${MIN_PROBABILITY}%.`,
  };
}

function buildCandleSetDiagnosis(candles, ctx, regime, winner, backtestMap, visionInfo, lastClosedAt) {
  const n = candles.length;
  const atr = ctx.avgRange;
  const c0 = candles[n - 1];
  const p0 = candleParts(c0);
  const meta = STRATEGY_META[winner.key];
  const dir = winner.direction || (p0.dir !== 0 ? p0.dir : 1);

  const recent10 = candles.slice(-10);
  const hi10 = Math.max(...recent10.map((x) => x.high));
  const lo10 = Math.min(...recent10.map((x) => x.low));
  const displacementAtr = (hi10 - lo10) / atr;

  let overlaps = 0;
  for (let i = 1; i < recent10.length; i++) {
    const a = recent10[i - 1];
    const b = recent10[i];
    const inter = Math.max(0, Math.min(a.high, b.high) - Math.max(a.low, b.low));
    const union = Math.max(1e-9, Math.max(a.high, b.high) - Math.min(a.low, b.low));
    overlaps += inter / union;
  }
  const overlapPct = Math.round((overlaps / Math.max(1, recent10.length - 1)) * 100);
  const efficiencyPct = Math.round(
    clamp(Math.abs(c0.close - candles[Math.max(0, n - 6)].close) / Math.max(1e-9, atr * 5), 0, 1) * 100
  );

  const bodyPct = Math.round((p0.body / p0.range) * 100);
  const upWickPct = Math.round((p0.upperWick / p0.range) * 100);
  const loWickPct = Math.round((p0.lowerWick / p0.range) * 100);

  const macroScore =
    regime.key === 'trend' && ctx.trendDir === dir
      ? 28
      : regime.key === 'range'
        ? 18
        : ctx.trendDir === -dir
          ? 10
          : 15;
  const propScore = overlapPct >= 78 && displacementAtr <= 0.85 ? 4 : bodyPct >= 45 ? 18 : 13;
  const trigScore = p0.dir === dir ? 17 : bodyPct <= 8 ? 3 : 8;
  const bankItem = backtestMap[winner.key];
  const histScore =
    bankItem && bankItem.eligible && n >= MIN_BANK_CANDLES
      ? Math.round((bankItem.score / 100) * 16)
      : 8;

  const candleSetScore = clamp(macroScore + propScore + trigScore + histScore, 0, 100);
  const suggestedExp =
    bodyPct <= 10 || overlapPct >= 75
      ? 1
      : winner.key === 'engulf' || winner.key === 'impulseEngulf'
        ? 2
        : meta.behavior === 'reaction'
          ? 1
          : 2;

  const softAlerts = [];
  const minSetScore = winner.qualityOk ? VALIDATED_CONFLUENCE_MIN : MIN_CONFLUENCE_SCORE;
  if (candleSetScore < minSetScore) {
    softAlerts.push(`score de confluência ${candleSetScore}/100 abaixo do piso de ${minSetScore} — registro`);
  }
  if (overlapPct >= 65) {
    softAlerts.push(`sobreposição de ${overlapPct}% nas últimas velas — registro`);
  }

  let hardBlockReason = null;
  if (overlapPct >= 80 && displacementAtr <= 0.8) {
    hardBlockReason = 'Zona travada crítica (alta sobreposição e baixa amplitude).';
  } else if (p0.dir === 0 && bodyPct <= 8) {
    hardBlockReason = 'Vela de gatilho neutra sem corpo.';
  } else if (candleSetScore < 38) {
    hardBlockReason = 'Score do conjunto abaixo do mínimo estrutural.';
  }

  let flips6 = 0;
  for (let i = Math.max(1, n - 6); i < n; i++) {
    const dPrev = candles[i - 1].close > candles[i - 1].open ? 1 : candles[i - 1].close < candles[i - 1].open ? -1 : 0;
    const dCur = candles[i].close > candles[i].open ? 1 : candles[i].close < candles[i].open ? -1 : 0;
    if (dPrev !== 0 && dCur !== 0 && dPrev !== dCur) flips6++;
  }

  const isIdle = Boolean(lastClosedAt && Date.now() - lastClosedAt >= IDLE_STRICT_MS);
  const reqAgreement = isIdle ? IDLE_MIN_AGREEMENT : MIN_AGREEMENT;
  const isReaction = meta.behavior === 'reaction';
  const trendAgrees = isReaction ? ctx.trendDir === -dir : ctx.trendDir === dir || ctx.trendDir === 0;

  const pillars = [
    {
      name: 'Leitura vela a vela',
      ok: p0.dir === dir || p0.dir === 0,
      weight: p0.dir === 0 ? 0.35 : isReaction ? 0.25 : 0.85,
    },
    {
      name: 'Tendência/inclinação',
      ok: trendAgrees,
      weight: isReaction ? 0.2 : 0.75,
    },
    {
      name: 'Regime de mercado',
      ok: winner.regimeFit,
      weight: winner.regimeFit ? 0.9 : 0.45,
    },
    {
      name: 'Visão / leitura de origem',
      ok: visionInfo.ok,
      weight: state.fromImage ? 0.9 : 0.4,
    },
  ];

  let okSum = 0;
  let totalSum = 0;
  let blockingFail = null;
  for (const pil of pillars) {
    totalSum += pil.weight;
    if (pil.ok) okSum += pil.weight;
    else if (pil.weight >= PILLAR_BLOCK_WEIGHT && !blockingFail) {
      blockingFail = `Pilar bloqueante: ${pil.name}.`;
    }
  }

  const agreement = (okSum + 2) / (totalSum + 2);
  const proApproved = flips6 < 5 && !hardBlockReason;
  const ok = !hardBlockReason && proApproved && !blockingFail && agreement >= reqAgreement;

  let reason = 'Aprovado no conjunto e no consenso V41.';
  if (hardBlockReason) reason = hardBlockReason;
  else if (!proApproved) reason = 'Leitura vela a vela instável no fechamento.';
  else if (blockingFail) reason = blockingFail;
  else if (agreement < reqAgreement) {
    reason = `Consenso (${Math.round(agreement * 100)}%) abaixo do exigido (${Math.round(reqAgreement * 100)}%).`;
  }

  return {
    ok,
    reason,
    candleSetScore,
    suggestedExp,
    agreement: Math.round(agreement * 100),
    isIdle,
    verdictLabel: ok ? 'APROVADO' : 'BLOQUEADO',
    structureText: `${regime.label}; EMA 9 ${ctx.ema9 >= ctx.ema21 ? '>' : '<'} EMA 21; suporte ${formatPrice(ctx.support, state.pair)} · resistência ${formatPrice(ctx.resistance, state.pair)}.`,
    proportionText: `Eficiência ${efficiencyPct}%; deslocamento ${displacementAtr.toFixed(2)} ATR; sobreposição ${overlapPct}%.`,
    triggerText: `${meta.behavior === 'continuation' ? 'Continuação' : 'Reação'} · corpo ${bodyPct}% · pavio sup ${upWickPct}% · pavio inf ${loWickPct}%.`,
    softAlerts,
  };
}

function evaluateEngine() {
  const candles = state.candles;
  if (candles.length < MIN_CANDLES) {
    return {
      status: 'AGUARDAR',
      reason: `Aguardando velas (${candles.length}/${MIN_CANDLES}).`,
      strategies: [],
      closest: null,
      regime: { key: 'locked', label: 'Aguardando velas', tradeable: false },
      candleSet: null,
      simulation: null,
    };
  }

  const ctx = analyzeContext(candles);
  const regime = detectRegime(candles, ctx);
  const rawStrategies = runStrategies(candles, ctx, regime);
  const backtestMap = backtestStrategies(candles, BANK_WINDOW);

  const visionInfo = state.fromImage
    ? { ok: state.visionConfidence >= 55 && candles.length >= MIN_CANDLES, confidence: state.visionConfidence }
    : { ok: candles.length >= MIN_CANDLES, confidence: 86 };

  const rankedAll = [...rawStrategies].sort((a, b) => b.score - a.score);
  const closest = rankedAll[0] || null;
  const referenceWinner = closest || {
    key: 'emaPullback',
    name: STRATEGY_META.emaPullback.name,
    family: 'pullback',
    direction: ctx.trendDir || 1,
    score: 50,
    qualityOk: false,
    regimeFit: true,
  };

  const lastClosedAt = state.history.length ? state.history[0].closedAt : null;
  const candleSetDiag = buildCandleSetDiagnosis(
    candles,
    ctx,
    regime,
    referenceWinner,
    backtestMap,
    visionInfo,
    lastClosedAt
  );

  if (!regime.tradeable) {
    return {
      status: 'AGUARDAR',
      reason: `AGUARDAR — ${regime.reason}`,
      regime,
      strategies: rawStrategies,
      closest,
      backtest: backtestMap,
      candleSet: candleSetDiag,
      simulation: null,
    };
  }

  // Aceita estratégias válidas ou próximas com score >= 62 quando não há bloqueio duro
  const candidates = rawStrategies.filter(
    (s) =>
      (s.direction === 1 || s.direction === -1) &&
      (s.status === 'valid' || (s.status === 'near' && s.score >= 62))
  );

  if (!candidates.length) {
    return {
      status: 'AGUARDAR',
      reason: 'AGUARDAR — Cenário sem oportunidade clara. Nenhuma das estratégias fechou estrutura válida.',
      regime,
      strategies: rawStrategies,
      closest,
      backtest: backtestMap,
      candleSet: candleSetDiag,
      simulation: null,
    };
  }

  const validOnly = candidates.filter((s) => s.status === 'valid');
  const pool = validOnly.length ? validOnly : candidates;
  const hasUp = pool.some((s) => s.direction === 1);
  const hasDown = pool.some((s) => s.direction === -1);

  if (hasUp && hasDown) {
    return {
      status: 'AGUARDAR',
      reason: 'AGUARDAR — Conflito entre estratégias de COMPRA e VENDA no mesmo ciclo.',
      regime,
      strategies: rawStrategies,
      closest,
      backtest: backtestMap,
      candleSet: candleSetDiag,
      simulation: null,
    };
  }

  const byFamily = new Map();
  for (const s of pool) {
    if (!byFamily.has(s.family)) byFamily.set(s.family, []);
    byFamily.get(s.family).push(s);
  }

  const familyChampions = [];
  for (const [, list] of byFamily.entries()) {
    const famUp = list.some((x) => x.direction === 1);
    const famDown = list.some((x) => x.direction === -1);
    if (famUp && famDown) continue;
    list.sort((a, b) => b.score - a.score);
    familyChampions.push(list[0]);
  }

  if (!familyChampions.length) {
    return {
      status: 'AGUARDAR',
      reason: 'AGUARDAR — Conflito interno dentro das famílias de estratégias.',
      regime,
      strategies: rawStrategies,
      closest,
      backtest: backtestMap,
      candleSet: candleSetDiag,
      simulation: null,
    };
  }

  const bankWeight = candles.length >= MIN_BANK_CANDLES ? 0.4 : 0;
  const liveWeight = 1 - bankWeight;

  const ranked = familyChampions
    .map((champ) => {
      const ownBank = backtestMap[champ.key];
      const famBank =
        ownBank && ownBank.eligible
          ? ownBank
          : Object.values(backtestMap).find((b) => b.family === champ.family && b.eligible);
      const bankScore = famBank && bankWeight > 0 ? famBank.score : 0;
      const combinedScore = champ.score * liveWeight + bankScore * bankWeight;
      return {
        ...champ,
        bankScore,
        combinedScore,
        horizonHint: famBank ? famBank.horizon : STRATEGY_META[champ.key].expirations[0],
      };
    })
    .sort((a, b) => b.combinedScore - a.combinedScore || b.score - a.score);

  const winner = ranked[0];
  const meta = STRATEGY_META[winner.key];
  const lastClose = candles[candles.length - 1].close;

  let windowCandles = clamp(winner.horizonHint || candleSetDiag.suggestedExp || 1, 1, 3);
  const nowSec = Math.floor(Date.now() / 1000);
  const secInCandle = nowSec % state.tf.sec;
  const remainingRatio = (state.tf.sec - secInCandle) / state.tf.sec;
  if (remainingRatio < 0.35 && windowCandles < 3) {
    windowCandles += 1;
  }

  const entryPlan =
    meta.entryMode === 'zone'
      ? {
          mode: 'zone',
          zonePrice:
            winner.key === 'emaPullback'
              ? ctx.ema9
              : lastClose - winner.direction * 0.45 * ctx.avgRange,
        }
      : {
          mode: 'market',
          zonePrice: null,
        };

  const simResult = simulatePattern(
    candles,
    winner.key,
    winner.direction,
    state.tf.sec,
    ctx,
    entryPlan,
    windowCandles
  );

  const winnerDiag = buildCandleSetDiagnosis(
    candles,
    ctx,
    regime,
    winner,
    backtestMap,
    visionInfo,
    lastClosedAt
  );

  if (!simResult.ok || simResult.probability < MIN_PROBABILITY) {
    return {
      status: 'AGUARDAR',
      reason: `AGUARDAR — ${simResult.reason || 'Simulação abaixo do piso.'}`,
      regime,
      strategies: rawStrategies,
      closest: winner,
      backtest: backtestMap,
      candleSet: winnerDiag,
      simulation: simResult,
    };
  }

  if (!winnerDiag.ok) {
    return {
      status: 'AGUARDAR',
      reason: `AGUARDAR — ${winnerDiag.reason}`,
      regime,
      strategies: rawStrategies,
      closest: winner,
      backtest: backtestMap,
      candleSet: winnerDiag,
      simulation: simResult,
    };
  }

  const nextCandleOpenMs = (Math.floor(Date.now() / 1000 / state.tf.sec) + 1) * state.tf.sec * 1000;
  const closeAtMs = nextCandleOpenMs + windowCandles * state.tf.sec * 1000;

  return {
    status: 'SINAL',
    regime,
    strategies: rawStrategies,
    closest: winner,
    backtest: backtestMap,
    candleSet: winnerDiag,
    simulation: simResult,
    signal: {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pair: state.pair.value,
      tf: state.tf.label,
      direction: winner.direction === 1 ? 'COMPRA' : 'VENDA',
      dirNum: winner.direction,
      strategyKey: winner.key,
      strategyName: winner.name,
      action: meta.action,
      mode: entryPlan.mode,
      entryPrice: entryPlan.mode === 'zone' ? entryPlan.zonePrice : lastClose,
      windowCandles,
      probability: simResult.probability,
      combinedScore: Math.round(winner.combinedScore),
      agreement: winnerDiag.agreement,
      entryAtMs: nextCandleOpenMs,
      closeAtMs,
      openedAt: Date.now(),
      zoneArmed: entryPlan.mode === 'market',
      zoneCandlesLeft: 3,
      entered: entryPlan.mode === 'market',
      settled: false,
      result: null,
    },
  };
}

function maybeActivateSignal(decision) {
  state.lastDecision = decision;
  if (state.activeSignal && !state.activeSignal.settled) {
    return;
  }
  if (decision.status === 'SINAL' && decision.signal && state.signalBudget > 0) {
    state.signalBudget -= 1;
    state.activeSignal = decision.signal;
    playBeep();
    showToast(
      `Sinal V41: ${decision.signal.direction} (${decision.signal.strategyName} · ${decision.signal.probability}%)`
    );
  }
}

function tickActiveSignal(nowMs) {
  const sig = state.activeSignal;
  if (!sig || sig.settled) return;

  if (sig.mode === 'market' && !sig.entered && nowMs >= sig.entryAtMs) {
    sig.entered = true;
    const curPrice = state.candles.length ? state.candles[state.candles.length - 1].close : sig.entryPrice;
    sig.entryPrice = curPrice;
  }

  if (sig.mode === 'zone' && !sig.zoneArmed && nowMs >= sig.entryAtMs) {
    sig.zoneArmed = true;
  }

  if (nowMs >= sig.closeAtMs) {
    if (sig.mode === 'zone' && !sig.entered) {
      sig.settled = true;
      sig.result = 'CANCELADO';
      sig.closedAt = nowMs;
      state.history.unshift({ ...sig });
      state.activeSignal = null;
      return;
    }

    const lastPrice = state.candles.length ? state.candles[state.candles.length - 1].close : sig.entryPrice;
    const isWin = sig.dirNum === 1 ? lastPrice > sig.entryPrice : lastPrice < sig.entryPrice;
    sig.settled = true;
    sig.exitPrice = lastPrice;
    sig.result = isWin ? 'WIN' : 'LOSS';
    sig.closedAt = nowMs;
    state.history.unshift({ ...sig });
    state.history = state.history.slice(0, 60);
    state.activeSignal = null;
  }
}

function formatPrice(val, pair) {
  if (!Number.isFinite(val)) return '—';
  if (pair.pip >= 1) return val.toFixed(2);
  if (pair.pip >= 0.01) return val.toFixed(3);
  return val.toFixed(5);
}

function drawChart() {
  const canvas = $('chart');
  if (!canvas) return;
  const parent = canvas.parentElement;
  const width = Math.max(260, parent ? parent.clientWidth : 340);
  const height = Math.max(190, parent ? parent.clientHeight : 230);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#070c16';
  ctx.fillRect(0, 0, width, height);

  const visible = state.candles.slice(-40);
  if (!visible.length) {
    ctx.restore();
    return;
  }

  const maxP = Math.max(...visible.map((c) => c.high));
  const minP = Math.min(...visible.map((c) => c.low));
  const span = Math.max(maxP - minP, state.pair.pip * 5);
  const padTop = 14;
  const padBottom = 16;
  const plotH = Math.max(40, height - padTop - padBottom);
  const toY = (p) => padTop + ((maxP - p) / span) * plotH;

  const slotW = (width - 16) / visible.length;
  const bodyW = Math.max(3, Math.min(12, slotW * 0.62));

  visible.forEach((c, i) => {
    const x = 8 + i * slotW + slotW / 2;
    const isUp = c.close >= c.open;
    const color = isUp ? '#10b981' : '#ef4444';

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, toY(c.high));
    ctx.lineTo(x, toY(c.low));
    ctx.stroke();

    const yOpen = toY(c.open);
    const yClose = toY(c.close);
    ctx.fillStyle = color;
    ctx.fillRect(x - bodyW / 2, Math.min(yOpen, yClose), bodyW, Math.max(2, Math.abs(yClose - yOpen)));
  });

  const ema9Arr = emaSeries(visible.map((c) => c.close), 9);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ema9Arr.forEach((val, i) => {
    const x = 8 + i * slotW + slotW / 2;
    const y = toY(val);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.restore();

  if ($('chartPair')) $('chartPair').textContent = state.pair.value;
  if ($('chartTf')) $('chartTf').textContent = state.tf.label;
  if ($('chartState')) {
    const last = visible[visible.length - 1];
    $('chartState').textContent = `${state.candles.length} velas · budget ${state.signalBudget} · ${formatPrice(last.close, state.pair)}`;
  }
}

function renderPanels() {
  const dec = state.lastDecision;
  const active = state.activeSignal;
  const signalPanel = $('signalPanel');
  const closestBox = $('closestReadBox');
  const regimeEl = $('regimeLabel');
  const setBox = $('candleSetBox');

  if (signalPanel) {
    if (active && !active.settled) {
      const color = active.direction === 'COMPRA' ? '#10b981' : '#ef4444';
      const remSec = Math.max(0, Math.ceil((active.closeAtMs - Date.now()) / 1000));
      signalPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${color}22;color:${color};">${active.direction}</span>
          <span style="font-size:12px;font-weight:700;color:${color};">${active.probability}% · ${remSec}s</span>
        </div>
        <strong style="font-size:16px;display:block;">${active.strategyName} · ${active.pair} (${active.tf})</strong>
        <p style="margin:6px 0 0;font-size:13px;opacity:.88;">Janela ${active.windowCandles} vela(s) · Modo ${active.mode} · Entrada ${formatPrice(active.entryPrice, state.pair)}</p>
      `;
    } else if (dec) {
      signalPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#f59e0b22;color:#f59e0b;">AGUARDAR</span>
          <span style="font-size:12px;opacity:.75;">sem sinal forçado · budget ${state.signalBudget}</span>
        </div>
        <p style="margin:0;font-size:14px;font-weight:600;line-height:1.4;">${dec.reason}</p>
      `;
    }
  }

  if (closestBox && dec && dec.closest) {
    const c = dec.closest;
    closestBox.innerHTML = `
      <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.15);">
        <div style="font-size:11px;opacity:.7;margin-bottom:4px;">Leitura mais próxima</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:13px;">${c.name}</strong>
          <span style="font-size:13px;font-weight:700;color:#38bdf8;">${c.score}%</span>
        </div>
        <div style="font-size:12px;opacity:.82;margin-top:4px;">${c.reason}</div>
      </div>
    `;
  }

  if (regimeEl && dec && dec.regime) {
    regimeEl.innerHTML = `
      <div style="margin-top:10px;font-size:12px;opacity:.82;">
        Cenário: <strong>${dec.regime.label}</strong>
      </div>
    `;
  }

  if (setBox && dec && dec.candleSet) {
    const cs = dec.candleSet;
    const isOk = cs.verdictLabel === 'APROVADO';
    const borderCol = isOk ? 'rgba(16,185,129,.35)' : 'rgba(239,68,68,.35)';
    const bgCol = isOk ? 'rgba(16,185,129,.08)' : 'rgba(127,29,29,.16)';
    const alertsHtml = cs.softAlerts && cs.softAlerts.length
      ? ` · avisos registrados: ${cs.softAlerts.join('; ')}`
      : '';

    setBox.innerHTML = `
      <div style="margin-top:8px;padding:12px;border-radius:12px;background:${bgCol};border:1px solid ${borderCol};font-size:12px;line-height:1.45;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <strong style="font-size:13px;">Conjunto de velas · ${dec.regime ? dec.regime.label : 'Análise'}</strong>
          <strong style="font-size:13px;color:${isOk ? '#10b981' : '#f87171'};">${cs.candleSetScore}/100</strong>
        </div>
        <div style="font-size:11px;font-weight:700;opacity:.9;margin-bottom:6px;">
          VEREDITO: ${cs.verdictLabel} · EXPIRAÇÃO SUGERIDA: ${cs.suggestedExp} VELA(S)
        </div>
        <div>• Conjunto: ${cs.structureText}</div>
        <div>• Proporção: ${cs.proportionText}</div>
        <div>• Gatilho: ${cs.triggerText}; consenso ${cs.agreement}%${alertsHtml}.</div>
      </div>
    `;
  }

  const stratList = $('strategyList');
  if (stratList && dec && Array.isArray(dec.strategies)) {
    stratList.innerHTML = dec.strategies
      .map((s) => {
        const badge =
          s.status === 'valid'
            ? '<span style="color:#10b981;font-weight:700;">VALID</span>'
            : s.status === 'blocked'
              ? '<span style="color:#ef4444;font-weight:700;">BLOCKED</span>'
              : `<span style="opacity:.8;">${s.score}%</span>`;
        return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:12px;">
            <div><strong>${s.name}</strong> <span style="opacity:.65;">(${s.family})</span></div>
            <div>${badge}</div>
          </div>
        `;
      })
      .join('');
  }

  const statsEl = $('stats');
  const histEl = $('historyList');
  const closed = state.history.filter((h) => h.result === 'WIN' || h.result === 'LOSS');
  const wins = closed.filter((h) => h.result === 'WIN').length;
  const acc = closed.length ? Math.round((wins / closed.length) * 100) : 0;

  if (statsEl) {
    statsEl.innerHTML = `
      <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px;margin-bottom:8px;">
        <span>Operações: <strong>${closed.length}</strong></span>
        <span>Wins: <strong style="color:#10b981;">${wins}</strong></span>
        <span>Assertividade: <strong>${acc}%</strong></span>
      </div>
    `;
  }

  if (histEl) {
    if (!state.history.length) {
      histEl.innerHTML = `<p style="font-size:13px;opacity:.65;margin:4px 0;">Sem operações encerradas ainda.</p>`;
    } else {
      histEl.innerHTML = state.history
        .slice(0, 12)
        .map((h) => {
          const c = h.result === 'WIN' ? '#10b981' : h.result === 'LOSS' ? '#ef4444' : '#94a3b8';
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:12px;">
              <div><strong>${h.direction}</strong> · ${h.pair} (${h.tf})<div style="opacity:.7;">${h.strategyName}</div></div>
              <span style="font-weight:700;color:${c};">${h.result} (${h.probability}%)</span>
            </div>
          `;
        })
        .join('');
    }
  }
}

function showToast(msg) {
  const toast = $('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 2400);
}

function playBeep() {
  if (!$('soundToggle')?.checked) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    state.audioCtx = state.audioCtx || new Ctx();
    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 760;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    osc.start();
    osc.stop(state.audioCtx.currentTime + 0.14);
  } catch (_) {}
}

function afterCandles() {
  if (state.candles.length > MAX_SERIES) {
    state.candles = state.candles.slice(-MAX_SERIES);
  }
  if (
    state.activeSignal &&
    state.activeSignal.mode === 'zone' &&
    state.activeSignal.zoneArmed &&
    !state.activeSignal.entered
  ) {
    const last = state.candles[state.candles.length - 1];
    const touched =
      state.activeSignal.dirNum === 1
        ? last.low <= state.activeSignal.entryPrice
        : last.high >= state.activeSignal.entryPrice;
    if (touched) {
      state.activeSignal.entered = true;
      state.activeSignal.entryPrice = last.close;
    } else {
      state.activeSignal.zoneCandlesLeft -= 1;
      if (state.activeSignal.zoneCandlesLeft <= 0) {
        state.activeSignal.settled = true;
        state.activeSignal.result = 'CANCELADO';
        state.activeSignal.closedAt = Date.now();
        state.history.unshift({ ...state.activeSignal });
        state.activeSignal = null;
      }
    }
  }
  drawChart();
  const decision = evaluateEngine();
  maybeActivateSignal(decision);
  renderPanels();
}

function onCandle() {
  if (!state.running) return;
  if (state.simPhaseLeft <= 0) {
    const nxt = Simulator.nextPhase(state.simPhase, state.simTrend);
    state.simPhase = nxt.phase;
    state.simPhaseLeft = nxt.left;
    state.simTrend = nxt.trend;
  }
  const prev = state.candles[state.candles.length - 1];
  const fresh = Simulator.generateCandle(
    state.pair,
    state.tf,
    prev,
    state.simPhase,
    state.simTrend
  );
  state.candles.push(fresh);
  state.simPhaseLeft -= 1;
  afterCandles();
}

function startFreshSim(label = 'cenário simulado V41') {
  state.fromImage = false;
  state.visionConfidence = 88;
  state.signalBudget = 1;
  state.activeSignal = null;
  const seeded = Simulator.seed(state.pair, state.tf, 90);
  state.candles = seeded.candles;
  state.simPhase = seeded.phase;
  state.simPhaseLeft = seeded.left;
  state.simTrend = seeded.trend;
  if ($('sourceLabel')) $('sourceLabel').textContent = label;
  afterCandles();
}

function restartSimLoop() {
  clearInterval(state.simTimer);
  const intervalMs = Math.max(200, Math.round(900 / state.speed.mult));
  state.simTimer = setInterval(onCandle, intervalMs);
  if ($('simState')) {
    $('simState').textContent = state.running ? `simulando (${state.speed.label})` : 'pausado';
  }
}

function startTickLoop() {
  clearInterval(state.tickTimer);
  state.tickTimer = setInterval(() => {
    tickActiveSignal(Date.now());
    renderPanels();
  }, 500);
}

function setupControls() {
  const pairSelect = $('pairSelect');
  if (pairSelect) {
    pairSelect.innerHTML = PAIRS.map((p) => `<option value="${p.value}">${p.label}</option>`).join('');
    pairSelect.addEventListener('change', () => {
      const found = PAIRS.find((p) => p.value === pairSelect.value);
      if (found) {
        state.pair = found;
        startFreshSim(`par ${found.value} · cenário V41`);
      }
    });
  }

  const tfChips = $('tfChips');
  if (tfChips) {
    tfChips.innerHTML = TIMEFRAMES.map(
      (t) =>
        `<button type="button" class="chip ${t.id === state.tf.id ? 'active' : ''}" data-tf="${t.id}">${t.label}</button>`
    ).join('');
    tfChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tf]');
      if (!btn) return;
      tfChips.querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      const found = TIMEFRAMES.find((t) => t.id === btn.dataset.tf);
      if (found) {
        state.tf = found;
        startFreshSim(`timeframe ${found.label} · cenário V41`);
      }
    });
  }

  const speedChips = $('speedChips');
  if (speedChips) {
    speedChips.innerHTML = SPEEDS.map(
      (s) =>
        `<button type="button" class="chip ${s.id === state.speed.id ? 'active' : ''}" data-sp="${s.id}">${s.label}</button>`
    ).join('');
    speedChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sp]');
      if (!btn) return;
      speedChips.querySelectorAll('.chip').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      const found = SPEEDS.find((s) => s.id === btn.dataset.sp);
      if (found) {
        state.speed = found;
        restartSimLoop();
        showToast(`Velocidade ajustada para ${found.label}`);
      }
    });
  }

  $('simBtn')?.addEventListener('click', () => {
    state.running = !state.running;
    restartSimLoop();
    showToast(state.running ? 'Simulação retomada' : 'Simulação pausada');
  });

  $('newScenarioBtn')?.addEventListener('click', () => {
    startFreshSim('novo cenário V41');
    showToast('Novo cenário gerado · budget 1');
  });

  $('clearHistoryBtn')?.addEventListener('click', () => {
    state.history = [];
    renderPanels();
    showToast('Histórico limpo');
  });

  $('analyzeBtn')?.addEventListener('click', () => $('fileInput')?.click());
  $('cameraBtn')?.addEventListener('click', () => $('cameraInput')?.click());

  const handleImageFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const extracted = extractCandlesFromImage(img, state.pair, file.name);
        state.fromImage = true;
        state.visionConfidence = extracted.confidence;
        state.signalBudget = 1;
        state.activeSignal = null;

        if (extracted.candles.length >= MIN_CANDLES) {
          const loaded = Simulator.loadSeries(extracted.candles, state.pair, state.tf);
          state.candles = loaded.candles;
          state.simPhase = loaded.phase;
          state.simPhaseLeft = loaded.left;
          state.simTrend = loaded.trend;
        }

        const preview = $('printPreview');
        const thumb = $('printThumb');
        const pName = $('printName');
        const pHint = $('printHint');
        if (thumb) thumb.src = String(reader.result || '');
        if (pName) pName.textContent = file.name || 'print.png';
        if (pHint) {
          pHint.textContent = `${extracted.candles.length} velas lidas · visão ${extracted.confidence}%`;
        }
        if (preview) preview.hidden = false;

        afterCandles();
        showToast('Print processado no motor V41');
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  $('fileInput')?.addEventListener('change', (e) => handleImageFile(e.target.files?.[0]));
  $('cameraInput')?.addEventListener('change', (e) => handleImageFile(e.target.files?.[0]));

  window.addEventListener('resize', drawChart);
}

document.addEventListener('DOMContentLoaded', () => {
  setupControls();
  startFreshSim('motor V41 · cenário inicial');
  restartSimLoop();
  startTickLoop();
});
