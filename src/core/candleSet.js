// Análise de conjunto de velas, confluência, zonas de memória, proporção,
// gatilho e janela de expiração para o motor V41.

import { body, bodyRatio, clamp, direction, ema, lowerWick, mean, range, upperWick } from './candles.js';

export const MIN_CONFLUENCE_SCORE = 66;
export const VALIDATED_SCORE_TOLERANCE = 6;
export const STRONG_CONFLUENCE_SCORE = 88;

const round2 = (value) => Math.round(value * 100) / 100;
const round = (value) => Math.round(value);
const pct = (value) => `${round(clamp(value, 0, 1) * 100)}%`;

function readStructure(candles, ctx, avgRange) {
  const recent = candles.slice(-14);
  const firstHalf = recent.slice(0, Math.max(1, Math.floor(recent.length / 2)));
  const secondHalf = recent.slice(Math.max(1, Math.floor(recent.length / 2)));

  const firstHigh = Math.max(...firstHalf.map((c) => c.h));
  const firstLow = Math.min(...firstHalf.map((c) => c.l));
  const secondHigh = Math.max(...secondHalf.map((c) => c.h));
  const secondLow = Math.min(...secondHalf.map((c) => c.l));

  const highShift = (secondHigh - firstHigh) / avgRange;
  const lowShift = (secondLow - firstLow) / avgRange;
  const totalSpan = Math.max(
    Math.max(...recent.map((c) => c.h)) - Math.min(...recent.map((c) => c.l)),
    avgRange,
  );
  const netMove = (recent[recent.length - 1].c - recent[0].o) / totalSpan;

  let directionCode = 0;
  let label = 'Lateral / indefinida';
  if (highShift > 0.25 && lowShift > 0.25 && netMove > 0.15) {
    directionCode = 1;
    label = 'Alta estruturada';
  } else if (highShift < -0.25 && lowShift < -0.25 && netMove < -0.15) {
    directionCode = -1;
    label = 'Baixa estruturada';
  } else if (Math.abs(netMove) < 0.22 && Math.abs(highShift) < 0.6 && Math.abs(lowShift) < 0.6) {
    directionCode = 0;
    label = 'Consolidação lateral';
  } else if (ctx?.trendDir === 1) {
    directionCode = 1;
    label = 'Tendência de alta';
  } else if (ctx?.trendDir === -1) {
    directionCode = -1;
    label = 'Tendência de baixa';
  }

  const clarity = Math.round(
    clamp(
      (Math.abs(highShift) + Math.abs(lowShift)) * 22 + Math.abs(netMove) * 45 + 20,
      15,
      98,
    ),
  );

  return {
    direction: directionCode,
    label,
    clarity,
    highShift: round2(highShift),
    lowShift: round2(lowShift),
    netMove: round2(netMove),
  };
}

function readEmaFlow(candles, avgRange) {
  const closes = candles.slice(-26).map((c) => c.c);
  const series = ema(closes, 9);
  const now = series[series.length - 1] ?? closes[closes.length - 1];
  const prev = series[Math.max(0, series.length - 4)] ?? now;
  const slope = (now - prev) / Math.max(avgRange, 1e-9);
  const lastClose = closes[closes.length - 1];
  const stretch = (lastClose - now) / Math.max(avgRange, 1e-9);

  let flow = 'EMA 9 plana';
  if (slope > 0.08 && lastClose >= now) flow = 'EMA 9 ascendente';
  else if (slope < -0.08 && lastClose <= now) flow = 'EMA 9 descendente';

  return {
    now,
    slope: round2(slope),
    stretch: round2(stretch),
    overextended: Math.abs(stretch) >= 1.65,
    flow,
  };
}

function readMemoryZones(candles, avgRange, currentPrice) {
  const lookback = candles.slice(-36, -1);
  if (!lookback.length) {
    return {
      support: null,
      supportTouches: 0,
      supportValidated: false,
      resistance: null,
      resistanceTouches: 0,
      resistanceValidated: false,
    };
  }

  const tol = Math.max(avgRange * 0.35, 1e-9);
  const lows = lookback.map((c) => c.l).filter((v) => v <= currentPrice + tol * 0.5);
  const highs = lookback.map((c) => c.h).filter((v) => v >= currentPrice - tol * 0.5);

  const countTouches = (levels, target) =>
    levels.filter((level) => Math.abs(level - target) <= tol).length;

  const support = lows.length ? Math.min(...lows) : null;
  const resistance = highs.length ? Math.max(...highs) : null;
  const supportTouches = support !== null ? countTouches(lows, support) : 0;
  const resistanceTouches = resistance !== null ? countTouches(highs, resistance) : 0;

  return {
    support: support !== null ? round2(support) : null,
    supportTouches,
    supportValidated: supportTouches >= 2,
    resistance: resistance !== null ? round2(resistance) : null,
    resistanceTouches,
    resistanceValidated: resistanceTouches >= 2,
  };
}

function readProportion(candles, avgRange, ctx) {
  const win = Math.min(candles.length, 10);
  const slice = candles.slice(-win);
  const last = slice[slice.length - 1];

  const impulseCandles = [];
  const correctionCandles = [];
  for (const c of slice) {
    const dir = direction(c);
    if (ctx?.trendDir && dir === ctx.trendDir) impulseCandles.push(bodyRatio(c));
    else correctionCandles.push(bodyRatio(c));
  }

  const impulse = impulseCandles.length ? mean(impulseCandles) : bodyRatio(last);
  const correction = correctionCandles.length ? mean(correctionCandles) : bodyRatio(last) * 0.6;

  const netDisplacement = Math.abs(last.c - slice[0].o);
  const sumRanges = Math.max(
    slice.reduce((acc, c) => acc + range(c), 0),
    1e-9,
  );
  const efficiency = clamp(netDisplacement / sumRanges, 0, 1);
  const displacementAtr = round2(netDisplacement / Math.max(avgRange, 1e-9));

  const last8 = candles.slice(-Math.min(8, candles.length));
  let overlapped = 0;
  for (let i = 1; i < last8.length; i += 1) {
    const prev = last8[i - 1];
    const curr = last8[i];
    const overlap = Math.min(prev.h, curr.h) - Math.max(prev.l, curr.l);
    const minRange = Math.max(Math.min(range(prev), range(curr)), 1e-9);
    if (overlap / minRange >= 0.55) overlapped += 1;
  }
  const overlapRatio = last8.length > 1 ? overlapped / (last8.length - 1) : 0;
  const rangeCompression = mean(last8.map(range)) / Math.max(avgRange, 1e-9);
  const locked = overlapRatio >= 0.72 && displacementAtr < 0.85;

  const recentSlice = slice.slice(-3);
  const prevSlice = slice.slice(-6, -3);
  const recentBodyRatio = mean(recentSlice.map(bodyRatio));
  const previousBodyRatio = prevSlice.length ? mean(prevSlice.map(bodyRatio)) : recentBodyRatio;
  const bodyShrink = previousBodyRatio > 0.25 && recentBodyRatio < previousBodyRatio * 0.55;

  const avgUpper = mean(slice.map((c) => upperWick(c) / range(c)));
  const avgLower = mean(slice.map((c) => lowerWick(c) / range(c)));
  const wickLabel =
    avgUpper > avgLower + 0.12
      ? 'pavios superiores pesados'
      : avgLower > avgUpper + 0.12
        ? 'pavios inferiores pesados'
        : 'pavios equilibrados';

  const bullCount = slice.filter((c) => direction(c) === 1).length;
  const bearCount = slice.filter((c) => direction(c) === -1).length;
  const pressureLabel =
    bullCount > bearCount
      ? 'pressão compradora'
      : bearCount > bullCount
        ? 'pressão vendedora'
        : 'pressão equilibrada';

  const exhausted = bodyShrink || (efficiency < 0.22 && displacementAtr < 0.9);
  const label = locked
    ? 'Travado'
    : exhausted
      ? 'Exaustão'
      : efficiency >= 0.45
        ? 'Impulso limpo'
        : 'Proporção mista';

  return {
    window: win,
    label,
    impulse,
    correction,
    efficiency,
    displacementAtr,
    overlapRatio,
    rangeCompression,
    locked,
    recentBodyRatio,
    previousBodyRatio,
    bodyShrink,
    exhausted,
    wickLabel,
    pressureLabel,
  };
}

function readTrigger(candles, ctx, avgRange, tradeDir) {
  const last = candles[candles.length - 1];
  const r = range(last);
  const b = body(last);
  const bRatio = b / r;
  const upRatio = upperWick(last) / r;
  const lowRatio = lowerWick(last) / r;
  const dir = direction(last);

  let role = 'neutra';
  let roleLabel = 'vela neutra';
  let trigDir = 0;

  if (bRatio <= 0.15) {
    role = 'neutra';
    roleLabel = 'doji / corpo curto';
  } else if (lowRatio >= 0.45 && lowRatio > upRatio * 1.4 && dir >= 0) {
    role = 'rejeicao';
    roleLabel = 'rejeição inferior';
    trigDir = 1;
  } else if (upRatio >= 0.45 && upRatio > lowRatio * 1.4 && dir <= 0) {
    role = 'rejeicao';
    roleLabel = 'rejeição superior';
    trigDir = -1;
  } else if (bRatio >= 0.62 && dir !== 0) {
    role = 'forca';
    roleLabel = dir === 1 ? 'força de alta' : 'força de baixa';
    trigDir = dir;
  } else if (dir !== 0) {
    role = 'fluxo';
    roleLabel = dir === 1 ? 'vela de alta' : 'vela de baixa';
    trigDir = dir;
  }

  const aligned = tradeDir ? trigDir === tradeDir : trigDir !== 0;
  const usable = bRatio >= 0.25 && (aligned || role === 'rejeicao');

  return {
    role,
    roleLabel,
    direction: trigDir,
    bodyRatio: bRatio,
    upperRatio: upRatio,
    lowerRatio: lowRatio,
    aligned,
    usable,
    atrRatio: round2(r / Math.max(avgRange, 1e-9)),
    ctxAligned: tradeDir ? ctx?.trendDir === tradeDir : true,
  };
}

function confluencePoints({ structure, ema, memory, proportion, trigger, tradeDir, bankEntry, ctx }) {
  let score = 45;
  const breakdown = {};

  const structPts =
    tradeDir && structure.direction === tradeDir
      ? 16
      : structure.direction === 0
        ? 8
        : -8;
  score += structPts;
  breakdown.structure = structPts;

  const emaPts =
    tradeDir === 1 && ema.slope > 0.08
      ? 12
      : tradeDir === -1 && ema.slope < -0.08
        ? 12
        : ema.overextended
          ? -8
          : 5;
  score += emaPts;
  breakdown.ema = emaPts;

  const memPts =
    tradeDir === 1 && memory.supportValidated
      ? 12
      : tradeDir === -1 && memory.resistanceValidated
        ? 12
        : 4;
  score += memPts;
  breakdown.memory = memPts;

  const propPts = proportion.locked
    ? -18
    : proportion.exhausted
      ? -10
      : Math.round(proportion.efficiency * 14);
  score += propPts;
  breakdown.proportion = propPts;

  const trigPts = trigger.aligned ? 12 : trigger.role === 'neutra' ? -8 : -4;
  score += trigPts;
  breakdown.trigger = trigPts;

  const bankPts = bankEntry?.eligible ? clamp(Math.round((bankEntry.score - 50) * 0.2), -6, 10) : 0;
  score += bankPts;
  breakdown.bank = bankPts;

  const ctxPts = tradeDir && ctx?.trendDir === tradeDir ? 4 : 0;
  score += ctxPts;
  breakdown.context = ctxPts;

  return {
    score: clamp(Math.round(score), 0, 100),
    breakdown,
  };
}

function chooseExpiration({ structure, proportion, trigger, score, strategyKey }) {
  const fastKeys = ['reversal', 'rsiExtreme', 'bollinger', 'institutional', 'structural', 'pinbar'];
  if (fastKeys.includes(strategyKey) || trigger.role === 'rejeicao') {
    return { candles: 1, basis: 'resposta rápida / rejeição' };
  }
  if (score >= STRONG_CONFLUENCE_SCORE && !proportion.exhausted && structure.clarity >= 65) {
    return { candles: 2, basis: 'confluência forte com deslocamento' };
  }
  return { candles: 1, basis: 'leitura padrão de fechamento' };
}

export function analyzeCandleSet(candles, ctx, options = {}) {
  if (!Array.isArray(candles) || candles.length < 6) {
    return {
      available: false,
      blocked: true,
      blockReasons: ['velas insuficientes para ler o conjunto'],
      expirationCandles: 1,
      expirationBasis: 'sem leitura suficiente',
      justification: 'Conjunto de velas ainda sem amostra mínima para diagnóstico.',
      justificationLines: ['Conjunto de velas ainda sem amostra mínima para diagnóstico.'],
    };
  }

  const avgRange = Math.max(ctx?.avgRange ?? mean(candles.slice(-10).map(range)), 1e-9);
  const tradeDir = options.tradeDir === 1 || options.tradeDir === -1 ? options.tradeDir : 0;
  // A estratégia vencedora já validou o padrão estrutural próprio quando o
  // motor chama o conjunto com `strategyValidated: true`. Nesse caso as
  // leituras limítrofes de corpo/exaustão/estrutura viram aviso, não trava.
  const strategyValidated = Boolean(options.strategyValidated);
  const structure = readStructure(candles, ctx, avgRange);
  const ema = readEmaFlow(candles, avgRange);
  const memory = readMemoryZones(candles, avgRange, candles[candles.length - 1].c);
  const proportion = readProportion(candles, avgRange, ctx);
  const trigger = readTrigger(candles, ctx, avgRange, tradeDir);
  const points = confluencePoints({
    structure,
    ema,
    memory,
    proportion,
    trigger,
    tradeDir,
    bankEntry: options.bankEntry || null,
    ctx,
  });

  const diagnosis = proportion.locked
    ? 'Travado'
    : proportion.exhausted
      ? 'Exaustão'
      : structure.label;

  const blockReasons = [];
  // Avisos registrados: leitura limítrofe que não reprova o sinal quando a
  // estratégia vencedora já fechou o padrão dela. Aparecem no card como
  // diagnóstico, sem duplicar a trava que a própria estratégia já cobrou.
  const softAlerts = [];
  const borderline = (text) => (strategyValidated ? softAlerts : blockReasons).push(text);
  // Zona travada real (sobreposição alta de verdade) continua barrando mesmo
  // com a estratégia validada; travamento de fronteira vira registro.
  if (proportion.locked) {
    const lockedCritical = proportion.overlapRatio >= 0.75 && proportion.rangeCompression <= 0.85;
    const lockedText = `ZONA TRAVADA / RUÍDO: ${pct(
      proportion.overlapRatio,
    )} das últimas 8 velas sobrepostas sem deslocamento líquido`;
    if (lockedCritical) blockReasons.push(lockedText);
    else softAlerts.push(`${lockedText} — registro`);
  }
  // Gatilho neutro só trava no caso crítico (corpo quase nulo). Entre 0,15 e
  // 0,25 de corpo a vela sem dominância é registro, não reprovação.
  // Gatilho neutro só trava com vela praticamente sem corpo (mercado morto).
  // Corpo pequeno mas com movimento real é registro informativo.
  if (tradeDir && trigger.role === 'neutra' && trigger.bodyRatio <= 0.08) {
    blockReasons.push('vela de gatilho sem corpo real — mercado parado, sem gatilho');
  } else if (tradeDir && trigger.role === 'neutra') {
    softAlerts.push(
      `vela de gatilho neutra de fronteira (corpo ${pct(trigger.bodyRatio)}) — registro`,
    );
  } else if (tradeDir && !trigger.usable) {
    borderline(`vela de gatilho sem dominância (${trigger.roleLabel}) — registro`);
  }
  // Zona validada de retomada (memória com 2+ toques): gatilho/estrutura no
  // sentido contrário é retomada, não conflito.
  const memoryAlignedToDir =
    tradeDir === 1
      ? (ctx?.distanceToSupport ?? Infinity) <= 0.9 && memory.supportValidated
      : tradeDir === -1
        ? (ctx?.distanceToResistance ?? Infinity) <= 0.9 && memory.resistanceValidated
        : false;
  if (tradeDir && trigger.direction && trigger.direction !== tradeDir) {
    const strongOpposite =
      (trigger.role === 'forca' || trigger.role === 'engolfo') && trigger.bodyRatio >= 0.6;
    if (memoryAlignedToDir) {
      softAlerts.push(
        `gatilho contra a direção (${trigger.roleLabel}) coberto por zona validada de retomada`,
      );
    } else if (strongOpposite) {
      // Gatilho forte totalmente contra, sem zona sólida, continua trava real.
      blockReasons.push(
        `anatomia da vela de gatilho (${trigger.roleLabel}) contra a direção ${tradeDir === 1 ? 'CALL' : 'PUT'}`,
      );
    } else {
      softAlerts.push(
        `anatomia da vela de gatilho (${trigger.roleLabel}) contra a direção ${
          tradeDir === 1 ? 'CALL' : 'PUT'
        }, sem corpo dominante — registro`,
      );
    }
  }
  if (tradeDir && structure.direction !== 0 && structure.direction !== tradeDir && !memoryAlignedToDir) {
    const structureText = `estrutura do conjunto (${structure.label}) contra a direção ${
      tradeDir === 1 ? 'CALL' : 'PUT'
    } sem zona validada de retomada`;
    // Estratégias de reação operam contra a estrutura por definição. Só a
    // continuação contra estrutura totalmente invertida e com clareza máxima
    // trava; nos demais casos é registro.
    const continuationKeys = [
      'pullback',
      'emaPullback',
      'flow',
      'microBreak',
      'impulseEngulf',
    ];
    const continuation = continuationKeys.includes(String(options.strategyKey || ''));
    if (continuation && structure.clarity >= 90) blockReasons.push(structureText);
    else softAlerts.push(`${structureText} — registro`);
  }
  if (tradeDir && proportion.exhausted) {
    borderline(
      `exaustão no conjunto (${proportion.label.toLowerCase()}) — registro, sem força extra para sustentar até o fechamento`,
    );
  }
  if (tradeDir && ema.overextended) {
    borderline(
      `preço esticado ${Math.abs(ema.stretch)} ATR da EMA 9 — registro de risco de correção`,
    );
  }
  if (tradeDir && proportion.bodyShrink && proportion.recentBodyRatio < 0.25) {
    borderline(
      `perda de força relevante: corpos recentes ${pct(proportion.recentBodyRatio)} vs ${pct(
        proportion.previousBodyRatio,
      )} anteriores — registro`,
    );
  }
  const scoreFloor = strategyValidated
    ? MIN_CONFLUENCE_SCORE - VALIDATED_SCORE_TOLERANCE
    : MIN_CONFLUENCE_SCORE;
  if (points.score < 40) {
    // Só conjunto realmente fraco trava. Abaixo do piso mas com estrutura
    // viva é registro: a estratégia vencedora já cumpriu os critérios dela.
    blockReasons.push(
      `score de confluência ${points.score}/100 abaixo do mínimo de 40`,
    );
  } else if (points.score < scoreFloor) {
    softAlerts.push(
      `score de confluência ${points.score}/100 abaixo do piso de ${scoreFloor} — registro`,
    );
  } else if (points.score < MIN_CONFLUENCE_SCORE) {
    softAlerts.push(
      `score de confluência ${points.score}/100 no limite do piso de ${MIN_CONFLUENCE_SCORE} com a estratégia já validada — registro`,
    );
  }

  const blocked = blockReasons.length > 0;
  const verdict = blocked
    ? 'BLOQUEADO'
    : tradeDir === 1
      ? 'CALL'
      : tradeDir === -1
        ? 'PUT'
        : 'BLOQUEADO';
  const expiration = chooseExpiration({
    structure,
    proportion,
    trigger,
    score: points.score,
    strategyKey: options.strategyKey || '',
  });

  const supportText = memory.supportValidated
    ? `suporte validado em ${memory.support} (${memory.supportTouches} toques)`
    : memory.support
      ? `suporte frágil em ${memory.support} (${memory.supportTouches} toque)`
      : 'sem suporte validado próximo';
  const resistanceText = memory.resistanceValidated
    ? `resistência validada em ${memory.resistance} (${memory.resistanceTouches} toques)`
    : memory.resistance
      ? `resistência frágil em ${memory.resistance} (${memory.resistanceTouches} toque)`
      : 'sem resistência validada próxima';

  const proportionLabel = `${proportion.label} · corpo médio impulso ${round(
    proportion.impulse * 100,
  )}% vs correção ${round(proportion.correction * 100)}% · eficiência ${pct(
    proportion.efficiency,
  )} · deslocamento ${proportion.displacementAtr} ATR · sobreposição ${pct(
    proportion.overlapRatio,
  )} · ${proportion.pressureLabel} · ${proportion.wickLabel}`;
  const memoryLabel = `${supportText} · ${resistanceText}`;
  const triggerLabel = `${trigger.roleLabel} · corpo ${pct(trigger.bodyRatio)} · pavio superior ${pct(
    trigger.upperRatio,
  )} · pavio inferior ${pct(trigger.lowerRatio)}`;

  const justificationLines = [
    `Conjunto: ${diagnosis}${diagnosis === structure.label ? '' : ` (${structure.label})`}; ${ema.flow}; ${proportion.pressureLabel}.`,
    `Proporção: ${proportion.label}; eficiência ${pct(proportion.efficiency)}; deslocamento ${
      proportion.displacementAtr
    } ATR; sobreposição ${pct(proportion.overlapRatio)}; ${memoryLabel}.`,
    `Gatilho: ${triggerLabel}; score ${points.score}/100; expiração sugerida ${expiration.candles} ${
      expiration.candles === 1 ? 'vela' : 'velas'
    }; risco filtrado: ${blockReasons[0] || 'nenhum bloqueio do conjunto'}${
      softAlerts.length ? `; avisos registrados: ${softAlerts.join(' · ')}` : ''
    }.`,
  ];

  return {
    available: true,
    diagnosis,
    structure,
    ema,
    memory,
    proportion,
    trigger,
    components: points,
    score: points.score,
    verdict,
    blocked,
    blockReasons,
    softAlerts,
    expirationCandles: expiration.candles,
    expirationBasis: expiration.basis,
    proportionLabel,
    memoryLabel,
    triggerLabel,
    justification: justificationLines.join(' '),
    justificationLines,
    window: {
      macro: Math.min(candles.length, 50),
      proportion: proportion.window,
      trigger: 'última vela fechada',
    },
    tradeDir,
  };
}
