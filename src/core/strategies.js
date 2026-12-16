// Catálogo das 12 estratégias objetivas do motor V41 e avaliação `runStrategies`.

import {
  analyzeContext,
  body,
  bodyRatio,
  clamp,
  direction,
  lowerWick,
  mean,
  range,
  upperWick,
} from './candles.js';
import { bollingerAt, emaPairAt, lastRsi } from './indicators.js';

export const ALL_STRATEGY_KEYS = [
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

export const STRATEGY_LABEL = {
  pullback: 'Pullback em tendência',
  emaPullback: 'Pullback na EMA 9',
  reversal: 'Reversão em extremo',
  rsiExtreme: 'RSI(14) extremo',
  bollinger: 'Bandas de Bollinger',
  flow: 'Fluxo de velas',
  microBreak: 'Micro-rompimento',
  institutional: 'Zona institucional',
  structural: 'Reversão estrutural',
  pinbar: 'Pinbar / rejeição',
  engulf: 'Engolfo',
  impulseEngulf: 'Engolfo de impulso',
};

export const STRATEGY_FAMILY = {
  pullback: 'tendencia',
  emaPullback: 'tendencia',
  reversal: 'reversao',
  rsiExtreme: 'reversao',
  bollinger: 'reversao',
  flow: 'fluxo',
  microBreak: 'rompimento',
  institutional: 'zona',
  structural: 'reversao',
  pinbar: 'reversao',
  engulf: 'confirmacao',
  impulseEngulf: 'confirmacao',
};

export const STRATEGY_EXPIRATIONS = {
  pullback: [1, 2, 3],
  emaPullback: [1, 2, 3],
  reversal: [1, 2],
  rsiExtreme: [1, 2],
  bollinger: [1, 2],
  flow: [1, 2, 3],
  microBreak: [1, 2, 3],
  institutional: [1, 2],
  structural: [1, 2],
  pinbar: [1, 2],
  engulf: [1, 2, 3],
  impulseEngulf: [1, 2, 3],
};

const round2 = (value) => Math.round(value * 100) / 100;
const pct = (value) => `${Math.round(clamp(value, 0, 1) * 100)}%`;

function makeResult(key, status, directionCode, confidence, reasons, horizons = STRATEGY_EXPIRATIONS[key] || [1, 2]) {
  return {
    key,
    label: STRATEGY_LABEL[key] || key,
    family: STRATEGY_FAMILY[key] || key,
    status,
    direction: status === 'valid' ? directionCode : 0,
    confidence: status === 'valid' ? Math.round(clamp(confidence, 45, 97)) : 0,
    reasons,
    horizons,
  };
}

function evalPullback(candles, ctx) {
  const key = 'pullback';
  if (!ctx || ctx.trendDir === 0 || ctx.trendStrength < 0.25) {
    return makeResult(key, 'invalid', 0, 0, ['sem tendência direcional clara']);
  }
  const dir = ctx.trendDir;
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] || last;
  const bRatio = bodyRatio(last);
  const alignedCandle = direction(last) === dir && bRatio >= 0.35;
  const pullbackBefore = direction(prev) === -dir || (dir === 1 ? last.l <= ctx.emaNow * 1.001 : last.h >= ctx.emaNow * 0.999);
  if (!alignedCandle || !pullbackBefore) {
    return makeResult(key, 'invalid', 0, 0, ['sem recuo prévio seguido de vela de retomada']);
  }
  const conf = 64 + ctx.trendStrength * 18 + bRatio * 14;
  return makeResult(key, 'valid', dir, conf, [
    `retomada ${dir === 1 ? 'CALL' : 'PUT'} a favor da tendência (${pct(ctx.trendStrength)} força)`,
    `corpo da vela de confirmação em ${pct(bRatio)}`,
  ]);
}

function evalEmaPullback(candles, ctx) {
  const key = 'emaPullback';
  const closes = candles.map((c) => c.c);
  const pair = emaPairAt(closes, ctx.avgRange, 9, 21, 4);
  const last = candles[candles.length - 1];
  const atr = Math.max(ctx.avgRange, 1e-9);
  if (!pair) {
    return makeResult(key, 'invalid', 0, 0, ['histórico insuficiente para EMA 9/21']);
  }
  const upTouch =
    pair.fast > pair.slow &&
    pair.fastSlope > 0.04 &&
    last.l <= pair.fast + atr * 0.25 &&
    last.c >= pair.fast &&
    direction(last) === 1;
  const downTouch =
    pair.fast < pair.slow &&
    pair.fastSlope < -0.04 &&
    last.h >= pair.fast - atr * 0.25 &&
    last.c <= pair.fast &&
    direction(last) === -1;

  if (!upTouch && !downTouch) {
    return makeResult(key, 'invalid', 0, 0, ['sem teste e defesa da EMA 9 alinhada à EMA 21']);
  }
  const dir = upTouch ? 1 : -1;
  return makeResult(key, 'valid', dir, 72 + bodyRatio(last) * 18, [
    `defesa da EMA 9 alinhada à EMA 21 (${dir === 1 ? 'CALL' : 'PUT'})`,
    `inclinação da EMA 9 em ${round2(Math.abs(pair.fastSlope))} ATR`,
  ]);
}

function evalReversal(candles, ctx) {
  const key = 'reversal';
  const last = candles[candles.length - 1];
  const r = range(last);
  const upW = upperWick(last) / r;
  const loW = lowerWick(last) / r;
  const dirLast = direction(last);

  if (loW >= 0.48 && upW <= 0.25 && dirLast >= 0 && (ctx.distanceToSupport <= 0.75 || ctx.runDown >= 2)) {
    return makeResult(key, 'valid', 1, 66 + loW * 24, [
      `rejeição inferior (${pct(loW)}) em zona de fundo/exaustão`,
      'sinal de reversão para CALL',
    ]);
  }
  if (upW >= 0.48 && loW <= 0.25 && dirLast <= 0 && (ctx.distanceToResistance <= 0.75 || ctx.runUp >= 2)) {
    return makeResult(key, 'valid', -1, 66 + upW * 24, [
      `rejeição superior (${pct(upW)}) em zona de topo/exaustão`,
      'sinal de reversão para PUT',
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem pavio de rejeição dominante em extremo']);
}

function evalRsiExtreme(candles) {
  const key = 'rsiExtreme';
  const closes = candles.map((c) => c.c);
  const rsi = lastRsi(closes, 14);
  const last = candles[candles.length - 1];
  if (rsi === null) {
    return makeResult(key, 'invalid', 0, 0, ['histórico insuficiente para RSI(14)']);
  }
  if (rsi <= 26 && direction(last) >= 0) {
    return makeResult(key, 'valid', 1, 68 + (26 - rsi) * 0.8, [
      `RSI(14) em sobrevenda extrema (${round2(rsi)})`,
      'retorno à média para CALL',
    ]);
  }
  if (rsi >= 74 && direction(last) <= 0) {
    return makeResult(key, 'valid', -1, 68 + (rsi - 74) * 0.8, [
      `RSI(14) em sobrecompra extrema (${round2(rsi)})`,
      'retorno à média para PUT',
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, [`RSI(14) em ${round2(rsi)} (fora do extremo)`]);
}

function evalBollinger(candles) {
  const key = 'bollinger';
  const closes = candles.map((c) => c.c);
  const bb = bollingerAt(closes, 20, 2);
  const last = candles[candles.length - 1];
  if (!bb) {
    return makeResult(key, 'invalid', 0, 0, ['histórico insuficiente para Bandas de Bollinger']);
  }
  if (last.l <= bb.lower && last.c > bb.lower && direction(last) >= 0 && !bb.expanding) {
    return makeResult(key, 'valid', 1, 70, [
      'toque e fechamento acima da banda inferior de Bollinger',
      'retorno à média para CALL',
    ]);
  }
  if (last.h >= bb.upper && last.c < bb.upper && direction(last) <= 0 && !bb.expanding) {
    return makeResult(key, 'valid', -1, 70, [
      'toque e fechamento abaixo da banda superior de Bollinger',
      'retorno à média para PUT',
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem rejeição válida nas bandas sem expansão']);
}

function evalFlow(candles, ctx) {
  const key = 'flow';
  const slice = candles.slice(-3);
  if (slice.length < 3) {
    return makeResult(key, 'invalid', 0, 0, ['velas insuficientes para fluxo']);
  }
  const d0 = direction(slice[0]);
  const d1 = direction(slice[1]);
  const d2 = direction(slice[2]);
  if (d0 !== 0 && d0 === d1 && d1 === d2 && bodyRatio(slice[2]) >= 0.45) {
    return makeResult(key, 'valid', d2, 67 + bodyRatio(slice[2]) * 18, [
      `sequência de 3 velas alinhadas (${d2 === 1 ? 'CALL' : 'PUT'})`,
      `força do contexto em ${pct(ctx?.trendStrength || 0.4)}`,
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem sequência limpa de 3 velas de fluxo']);
}

function evalMicroBreak(candles, ctx) {
  const key = 'microBreak';
  if (candles.length < 8) {
    return makeResult(key, 'invalid', 0, 0, ['histórico curto para micro-rompimento']);
  }
  const last = candles[candles.length - 1];
  const prior = candles.slice(-7, -1);
  const microHigh = Math.max(...prior.map((c) => c.h));
  const microLow = Math.min(...prior.map((c) => c.l));
  const bRatio = bodyRatio(last);

  if (last.c > microHigh && direction(last) === 1 && bRatio >= 0.45) {
    return makeResult(key, 'valid', 1, 69 + bRatio * 18, [
      'rompimento de micro-topo com fechamento acima da máxima local',
      `corpo em ${pct(bRatio)}`,
    ]);
  }
  if (last.c < microLow && direction(last) === -1 && bRatio >= 0.45) {
    return makeResult(key, 'valid', -1, 69 + bRatio * 18, [
      'rompimento de micro-fundo com fechamento abaixo da mínima local',
      `corpo em ${pct(bRatio)}`,
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem rompimento limpo da micro-estrutura']);
}

function evalInstitutional(candles, ctx) {
  const key = 'institutional';
  const last = candles[candles.length - 1];
  const r = range(last);
  const upW = upperWick(last) / r;
  const loW = lowerWick(last) / r;
  if (ctx.distanceToSupport <= 0.4 && loW >= 0.4 && direction(last) >= 0) {
    return makeResult(key, 'valid', 1, 71 + loW * 16, [
      `reação em zona de suporte (${round2(ctx.distanceToSupport)} ATR)`,
      `pavio inferior em ${pct(loW)}`,
    ]);
  }
  if (ctx.distanceToResistance <= 0.4 && upW >= 0.4 && direction(last) <= 0) {
    return makeResult(key, 'valid', -1, 71 + upW * 16, [
      `reação em zona de resistência (${round2(ctx.distanceToResistance)} ATR)`,
      `pavio superior em ${pct(upW)}`,
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem reação em zona relevante próxima']);
}

function evalStructural(candles, ctx) {
  const key = 'structural';
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] || last;
  if (ctx.runDown >= 3 && direction(prev) === -1 && direction(last) === 1 && bodyRatio(last) >= 0.4) {
    return makeResult(key, 'valid', 1, 68, [
      `quebra de sequência de queda (${ctx.runDown} velas) com vela de alta`,
      'reversão estrutural para CALL',
    ]);
  }
  if (ctx.runUp >= 3 && direction(prev) === 1 && direction(last) === -1 && bodyRatio(last) >= 0.4) {
    return makeResult(key, 'valid', -1, 68, [
      `quebra de sequência de alta (${ctx.runUp} velas) com vela de baixa`,
      'reversão estrutural para PUT',
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem quebra de sequência após exaustão']);
}

function evalPinbar(candles) {
  const key = 'pinbar';
  const last = candles[candles.length - 1];
  const r = range(last);
  const bRatio = bodyRatio(last);
  const upW = upperWick(last) / r;
  const loW = lowerWick(last) / r;
  if (loW >= 0.55 && upW <= 0.2 && bRatio <= 0.35) {
    return makeResult(key, 'valid', 1, 67 + loW * 20, [
      `pinbar de fundo com pavio inferior de ${pct(loW)}`,
      `corpo contido em ${pct(bRatio)}`,
    ]);
  }
  if (upW >= 0.55 && loW <= 0.2 && bRatio <= 0.35) {
    return makeResult(key, 'valid', -1, 67 + upW * 20, [
      `pinbar de topo com pavio superior de ${pct(upW)}`,
      `corpo contido em ${pct(bRatio)}`,
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem anatomia de pinbar']);
}

function evalEngulf(candles) {
  const key = 'engulf';
  if (candles.length < 2) {
    return makeResult(key, 'invalid', 0, 0, ['velas insuficientes para engolfo']);
  }
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const dLast = direction(last);
  const dPrev = direction(prev);
  if (
    dLast !== 0 &&
    dPrev !== 0 &&
    dLast !== dPrev &&
    body(last) > body(prev) &&
    Math.max(last.o, last.c) >= Math.max(prev.o, prev.c) &&
    Math.min(last.o, last.c) <= Math.min(prev.o, prev.c)
  ) {
    return makeResult(key, 'valid', dLast, 68 + bodyRatio(last) * 18, [
      `engolfo de ${dLast === 1 ? 'alta (CALL)' : 'baixa (PUT)'} sobre a vela anterior`,
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['sem engolfo completo sobre a vela anterior']);
}

function evalImpulseEngulf(candles, ctx) {
  const key = 'impulseEngulf';
  const base = evalEngulf(candles);
  if (base.status !== 'valid') {
    return makeResult(key, 'invalid', 0, 0, ['sem engolfo base para impulso']);
  }
  const last = candles[candles.length - 1];
  const atr = Math.max(ctx?.avgRange || mean(candles.slice(-10).map(range)), 1e-9);
  if (range(last) >= atr * 1.15 && bodyRatio(last) >= 0.55) {
    return makeResult(key, 'valid', base.direction, 76 + bodyRatio(last) * 15, [
      `engolfo de impulso (${round2(range(last) / atr)}x ATR, corpo ${pct(bodyRatio(last))})`,
      `direção ${base.direction === 1 ? 'CALL' : 'PUT'}`,
    ]);
  }
  return makeResult(key, 'invalid', 0, 0, ['engolfo sem amplitude/corpo de impulso']);
}

const EVALUATORS = {
  pullback: evalPullback,
  emaPullback: evalEmaPullback,
  reversal: evalReversal,
  rsiExtreme: evalRsiExtreme,
  bollinger: evalBollinger,
  flow: evalFlow,
  microBreak: evalMicroBreak,
  institutional: evalInstitutional,
  structural: evalStructural,
  pinbar: evalPinbar,
  engulf: evalEngulf,
  impulseEngulf: evalImpulseEngulf,
};

export function runStrategies(candles, existingCtx = null) {
  const ctx = existingCtx || analyzeContext(candles);
  const results = ALL_STRATEGY_KEYS.map((key) => EVALUATORS[key](candles, ctx));
  const valid = results.filter((item) => item.status === 'valid');
  return { ctx, results, valid };
}
