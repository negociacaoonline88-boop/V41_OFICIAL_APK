// Leitura objetiva de price action e validação profissional pré-entrada.

import {
  body,
  bodyRatio,
  clamp,
  direction,
  lowerWick,
  mean,
  range,
  upperWick,
  wickRatio,
} from './candles.js';

export const BLOCK_LEVEL = 0.55;

export const OBJECTIVE_KEYS = new Set([
  'rsiExtreme',
  'bollinger',
  'flow',
  'microBreak',
  'institutional',
  'structural',
]);

const round2 = (value) => Math.round(value * 100) / 100;
const pct = (value) => `${Math.round(clamp(value, 0, 1) * 100)}%`;

function requiredSpaceForWindow(windowCandles) {
  const win = Math.max(1, Math.round(Number(windowCandles) || 1));
  return clamp(0.45 + win * 0.16, 0.55, 1.35);
}

/**
 * Avalia se o contexto geral apoia a direção do sinal.
 * Trend (1/-1): exige direção no mesmo sentido ou reversão em extremo claro.
 * Range (0): exige distância mínima ao topo/fundo para evitar entrada no meio.
 */
export function trendAgrees(ctx, dir) {
  if (!ctx || !dir) return { ok: false, reason: 'sem contexto' };
  const last = ctx.last;
  const r = Math.max(range(last), ctx.avgRange, 1e-9);
  const posInCandle = (last.c - last.l) / r;

  if (ctx.trendDir === dir) {
    if (ctx.runUp >= 4 && dir === 1) {
      return { ok: false, reason: `sequência longa de alta (${ctx.runUp} velas)` };
    }
    if (ctx.runDown >= 4 && dir === -1) {
      return { ok: false, reason: `sequência longa de baixa (${ctx.runDown} velas)` };
    }
    if (dir === 1 && ctx.distanceToResistance < 0.35) {
      return { ok: false, reason: 'colado na resistência recente' };
    }
    if (dir === -1 && ctx.distanceToSupport < 0.35) {
      return { ok: false, reason: 'colado no suporte recente' };
    }
    return { ok: true, reason: 'a favor da tendência' };
  }

  if (ctx.trendDir === 0) {
    if (dir === 1) {
      if (ctx.distanceToSupport > 1.3 && posInCandle > 0.35) {
        return { ok: false, reason: 'no meio da lateralização (longe do fundo)' };
      }
      if (ctx.distanceToResistance < 0.45) {
        return { ok: false, reason: 'perto do topo da lateralização' };
      }
      return { ok: true, reason: 'próximo ao fundo da lateralização' };
    }
    if (dir === -1) {
      if (ctx.distanceToResistance > 1.3 && posInCandle < 0.65) {
        return { ok: false, reason: 'no meio da lateralização (longe do topo)' };
      }
      if (ctx.distanceToSupport < 0.45) {
        return { ok: false, reason: 'perto do fundo da lateralização' };
      }
      return { ok: true, reason: 'próximo ao topo da lateralização' };
    }
  }

  if (dir === 1 && ctx.distanceToSupport < 0.5 && posInCandle <= 0.45 && ctx.runDown >= 2) {
    return { ok: true, reason: 'teste de fundo após queda' };
  }
  if (dir === -1 && ctx.distanceToResistance < 0.5 && posInCandle >= 0.55 && ctx.runUp >= 2) {
    return { ok: true, reason: 'teste de topo após alta' };
  }

  return { ok: false, reason: 'contra a tendência principal sem extremo claro' };
}

/**
 * Leitura objetiva de price action na última vela fechada e na janela recente.
 */
export function analyzePriceAction(candles, ctx) {
  const n = candles.length;
  const last = candles[n - 1];
  const prev = n >= 2 ? candles[n - 2] : last;
  const avgRange = Math.max(ctx?.avgRange ?? mean(candles.slice(-10).map(range)), 1e-9);
  const lastRange = range(last);
  const lastBody = body(last);
  const bRatio = bodyRatio(last);
  const upRatio = wickRatio(last, 'up');
  const downRatio = wickRatio(last, 'down');
  const dir = direction(last);

  const recent = candles.slice(-Math.min(8, n));
  let overlaps = 0;
  for (let i = 1; i < recent.length; i += 1) {
    const a = recent[i - 1];
    const b = recent[i];
    const ov = Math.min(a.h, b.h) - Math.max(a.l, b.l);
    const minR = Math.max(Math.min(range(a), range(b)), 1e-9);
    if (ov / minR >= 0.55) overlaps += 1;
  }
  const chopRatio = recent.length > 1 ? overlaps / (recent.length - 1) : 0;

  const prevBody = body(prev);
  const prevDir = direction(prev);
  const engulfsPrev =
    dir !== 0 &&
    prevDir !== 0 &&
    dir !== prevDir &&
    lastBody > prevBody * 1.05 &&
    Math.max(last.o, last.c) >= Math.max(prev.o, prev.c) - avgRange * 0.05 &&
    Math.min(last.o, last.c) <= Math.min(prev.o, prev.c) + avgRange * 0.05;

  const pinUp = upRatio >= 0.5 && downRatio <= 0.25 && bRatio <= 0.35;
  const pinDown = downRatio >= 0.5 && upRatio <= 0.25 && bRatio <= 0.35;

  const spike = lastRange > avgRange * 2.2;
  const dead = lastRange < avgRange * 0.25 || bRatio < 0.12;

  const callReasons = [];
  const putReasons = [];
  const callWarnings = [];
  const putWarnings = [];

  if (pinDown) callReasons.push(`pavio inferior longo (${pct(downRatio)})`);
  if (dir === 1 && bRatio >= 0.5) callReasons.push(`vela de alta limpa (corpo ${pct(bRatio)})`);
  if (engulfsPrev && dir === 1) callReasons.push('engolfo de alta sobre a vela anterior');
  if (ctx?.distanceToSupport <= 0.45) callReasons.push('próximo ao suporte');

  if (pinUp) putReasons.push(`pavio superior longo (${pct(upRatio)})`);
  if (dir === -1 && bRatio >= 0.5) putReasons.push(`vela de baixa limpa (corpo ${pct(bRatio)})`);
  if (engulfsPrev && dir === -1) putReasons.push('engolfo de baixa sobre a vela anterior');
  if (ctx?.distanceToResistance <= 0.45) putReasons.push('próximo à resistência');

  if (chopRatio >= 0.65) {
    callWarnings.push(`mercado picotado (${pct(chopRatio)} de sobreposição)`);
    putWarnings.push(`mercado picotado (${pct(chopRatio)} de sobreposição)`);
  }
  if (spike) {
    callWarnings.push(`vela atípica (${round2(lastRange / avgRange)}x a média)`);
    putWarnings.push(`vela atípica (${round2(lastRange / avgRange)}x a média)`);
  }
  if (dead) {
    callWarnings.push('vela sem força/volume visual');
    putWarnings.push('vela sem força/volume visual');
  }
  if (ctx?.distanceToResistance < 0.35) {
    callWarnings.push('resistência muito próxima acima');
  }
  if (ctx?.distanceToSupport < 0.35) {
    putWarnings.push('suporte muito próximo abaixo');
  }

  return {
    last: {
      direction: dir,
      bodyRatio: round2(bRatio),
      upperWickRatio: round2(upRatio),
      lowerWickRatio: round2(downRatio),
      rangeVsAvg: round2(lastRange / avgRange),
      engulfsPrev,
      pinUp,
      pinDown,
      spike,
      dead,
    },
    chopRatio: round2(chopRatio),
    call: {
      score: callReasons.length - callWarnings.length,
      reasons: callReasons,
      warnings: callWarnings,
    },
    put: {
      score: putReasons.length - putWarnings.length,
      reasons: putReasons,
      warnings: putWarnings,
    },
  };
}

/**
 * Aprovação profissional pré-entrada:
 * age como um trader disciplinado que recusa operar quando a leitura
 * objetiva de price action, contexto ou janela aponta risco elevado.
 */
export function professionalTraderApproval(signal, candles, ctx, options = {}) {
  const reasons = [];
  let risk = 0;
  // Quando a estratégia vencedora já fechou o padrão dela no conjunto, as
  // leituras de fronteira (pavios, recuo em zona, sequência longa) são
  // registadas como observação sem bloquear o sinal, salvo travas críticas.
  const strategyValidated = Boolean(options.strategyValidated);

  if (!signal || (signal.direction !== 1 && signal.direction !== -1)) {
    return {
      approved: false,
      level: 'bloqueado',
      risk: 1,
      reasons: ['sem direção definida'],
      record: [],
      premeditation: {
        verdict: 'bloqueado',
        summary: 'Sem direção definida para avaliar.',
        checks: [],
      },
    };
  }

  const pa = options.priceAction || analyzePriceAction(candles, ctx);
  const dir = signal.direction;
  const side = dir === 1 ? pa.call : pa.put;
  const opp = dir === 1 ? pa.put : pa.call;
  const avgRange = Math.max(ctx?.avgRange ?? mean(candles.slice(-10).map(range)), 1e-9);
  const last = candles[candles.length - 1];
  const lastRange = range(last);
  const bRatio = bodyRatio(last);
  const wickSameDir = dir === 1 ? upperWick(last) : lowerWick(last);
  const wickOppDir = dir === 1 ? lowerWick(last) : upperWick(last);
  const oppWickRatio = wickOppDir / lastRange;
  const sameWickRatio = wickSameDir / lastRange;
  const distTarget = dir === 1 ? ctx?.distanceToResistance : ctx?.distanceToSupport;
  const distReturn = dir === 1 ? ctx?.distanceToSupport : ctx?.distanceToResistance;
  const runSameDir = dir === 1 ? ctx?.runUp || 0 : ctx?.runDown || 0;
  const runOppDir = dir === 1 ? ctx?.runDown || 0 : ctx?.runUp || 0;
  const objective = OBJECTIVE_KEYS.has(signal.key);
  const horizonCandles = Math.max(1, Math.min(3, Math.round(Number(options.horizonCandles) || 1)));
  const minSpace = requiredSpaceForWindow(horizonCandles);
  const checks = [];
  // Observações de fronteira: não reprovam o sinal sozinhas quando a
  // estratégia já validou a estrutura; ficam registradas como diagnóstico.
  const record = [];
  const note = (text) => record.push(text);
  // Trava só quando o obstáculo é duro (não é simples leitura de fronteira).
  const hard = (pts, text, { critical = false } = {}) => {
    risk += pts;
    if (strategyValidated && !critical) {
      note(`${text} — registro`);
      return;
    }
    reasons.push(text);
  };

  // 1. Anatomia da última vela: pavio contrário muito longo ou vela morta/esticada.
  if (pa.last.dead) {
    risk += 0.35;
    reasons.push('última vela sem amplitude/corpo útil');
    checks.push({ label: 'Anatomia da vela', status: 'falha', detail: 'vela morta / corpo mínimo' });
  } else if (oppWickRatio >= 0.45 && bRatio < 0.25) {
    risk += 0.3;
    reasons.push(`pavio contrário dominante (${pct(oppWickRatio)}) com corpo fraco`);
    checks.push({ label: 'Anatomia da vela', status: 'falha', detail: 'rejeição contra na última vela' });
  } else if (pa.last.spike && bRatio < 0.35) {
    risk += 0.25;
    reasons.push(`espigão atípico (${pa.last.rangeVsAvg}x ATR) sem corpo firme`);
    checks.push({ label: 'Anatomia da vela', status: 'alerta', detail: 'espigão atípico sem corpo firme' });
  } else if (sameWickRatio >= 0.5 && dir === 1) {
    // Pavio superior longo em CALL não reprova sozinho se for leitura de zona/reversão.
    risk += 0.14;
    if (strategyValidated) {
      note(`pavio superior alongado (${pct(sameWickRatio)}) na leitura de CALL — registro`);
    } else {
      reasons.push(`pavio superior alongado (${pct(sameWickRatio)}) trava o topo da CALL`);
    }
    checks.push({ label: 'Anatomia da vela', status: 'alerta', detail: 'pavio superior alongado' });
  } else if (sameWickRatio >= 0.5 && dir === -1) {
    risk += 0.14;
    if (strategyValidated) {
      note(`pavio inferior alongado (${pct(sameWickRatio)}) na leitura de PUT — registro`);
    } else {
      reasons.push(`pavio inferior alongado (${pct(sameWickRatio)}) trava o fundo da PUT`);
    }
    checks.push({ label: 'Anatomia da vela', status: 'alerta', detail: 'pavio inferior alongado' });
  } else {
    checks.push({ label: 'Anatomia da vela', status: 'ok', detail: 'corpo e pavios dentro do esperado' });
  }

  // 2. Espaço até o alvo e recuo para a zona de retorno.
  if (typeof distTarget === 'number' && Number.isFinite(distTarget) && distTarget < minSpace) {
    hard(
      0.28,
      `espaço curto até o alvo (${round2(distTarget)} ATR < ${round2(minSpace)} ATR para ${horizonCandles}v)`,
    );
    checks.push({ label: 'Espaço até o alvo', status: 'falha', detail: `${round2(distTarget)} ATR disponíveis` });
  } else {
    checks.push({
      label: 'Espaço até o alvo',
      status: 'ok',
      detail: Number.isFinite(distTarget) ? `${round2(distTarget)} ATR livres` : 'sem teto imediato',
    });
  }

  if (
    !objective &&
    signal.key !== 'flow' &&
    signal.key !== 'microBreak' &&
    typeof distReturn === 'number' &&
    Number.isFinite(distReturn) &&
    distReturn > 1.45
  ) {
    risk += 0.18;
    if (strategyValidated) {
      note(`distância até a zona de retorno em ${round2(distReturn)} ATR — registro`);
    } else {
      reasons.push(`longe da zona de retorno (${round2(distReturn)} ATR)`);
    }
    checks.push({ label: 'Zona de retorno', status: 'alerta', detail: `${round2(distReturn)} ATR da zona` });
  } else {
    checks.push({ label: 'Zona de retorno', status: 'ok', detail: 'posição coerente com a zona' });
  }

  // 3. Sequência de velas e leitura de price action.
  if (runSameDir >= 4) {
    hard(0.24, `sequência esticada de ${runSameDir} velas na mesma direção`);
    checks.push({ label: 'Fôlego da sequência', status: 'falha', detail: `${runSameDir} velas seguidas` });
  } else if (runOppDir >= 3 && signal.key !== 'reversal' && signal.key !== 'rsiExtreme') {
    risk += 0.16;
    if (strategyValidated) {
      note(`recuo de ${runOppDir} velas contra antes do sinal — registro`);
    } else {
      reasons.push(`recuo de ${runOppDir} velas contra antes do sinal`);
    }
    checks.push({ label: 'Fôlego da sequência', status: 'alerta', detail: `${runOppDir} velas de recuo` });
  } else {
    checks.push({ label: 'Fôlego da sequência', status: 'ok', detail: 'sem exaustão de sequência' });
  }

  if (pa.chopRatio >= 0.72) {
    hard(0.25, `ruído alto / sobreposição de velas (${pct(pa.chopRatio)})`, { critical: true });
    checks.push({ label: 'Qualidade do fluxo', status: 'falha', detail: `${pct(pa.chopRatio)} de sobreposição` });
  } else if (opp.score > side.score + 1 && !objective) {
    risk += 0.22;
    reasons.push('leitura de price action favorece o lado oposto');
    checks.push({ label: 'Qualidade do fluxo', status: 'falha', detail: 'pressão oposta no price action' });
  } else {
    checks.push({ label: 'Qualidade do fluxo', status: 'ok', detail: side.reasons[0] || 'fluxo limpo' });
  }

  if (ctx && Math.abs(ctx.emaSlope || 0) < 0.02 && pa.chopRatio >= 0.55) {
    risk += 0.12;
    reasons.push('média sem inclinação em faixa estreita');
  }

  const level = risk >= BLOCK_LEVEL ? 'bloqueado' : risk >= 0.25 ? 'atencao' : 'aprovado';
  const approved = level !== 'bloqueado' && reasons.length === 0;
  const verdict = approved
    ? level === 'atencao'
      ? 'aprovado com atenção'
      : 'aprovado'
    : 'bloqueado';

  const summary = approved
    ? level === 'atencao'
      ? `Entrada validada com atenção (${checks.filter((c) => c.status === 'ok').length}/${checks.length} critérios limpos).`
      : `Entrada aprovada (${checks.filter((c) => c.status === 'ok').length}/${checks.length} critérios alinhados).`
    : `Entrada bloqueada: ${reasons[0] || 'risco acima do limite'}.`;

  return {
    approved,
    level,
    risk: round2(clamp(risk, 0, 1)),
    reasons,
    record,
    premeditation: {
      verdict,
      summary,
      checks,
      horizonCandles,
      minSpace: round2(minSpace),
      avgRange: round2(avgRange),
      lastRange: round2(lastRange),
    },
  };
}
