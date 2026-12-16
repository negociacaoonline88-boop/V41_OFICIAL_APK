// Classificação do regime de mercado e travas/ajustes contextuais do motor V41.

import { bodyRatio, clamp, mean, range } from './candles.js';

const round2 = (value) => Math.round(value * 100) / 100;

/**
 * Classifica o regime actual das velas para filtrar estratégias incompatíveis:
 * - 'trend'        → tendência direcional clara e com deslocamento
 * - 'range'        → lateralização definida entre suporte e resistência
 * - 'chop'         → ruído / sobreposição alta sem direcção útil
 * - 'volatile'     → expansão brusca de amplitude / espigões
 * - 'transitional' → transição entre impulsos ou indefinição moderada
 */
export function classifyRegime(candles, ctx) {
  if (!Array.isArray(candles) || candles.length < 10) {
    return {
      code: 'transitional',
      label: 'Transição / amostra curta',
      confidence: 35,
      allowContinuation: false,
      allowReversal: false,
      chopRatio: 0,
      volatilityRatio: 1,
      blockedStrategies: [],
      reasons: ['histórico curto para classificar regime'],
    };
  }

  const avgRange = Math.max(ctx?.avgRange ?? mean(candles.slice(-10).map(range)), 1e-9);
  const recent = candles.slice(-8);

  let overlaps = 0;
  for (let i = 1; i < recent.length; i += 1) {
    const prev = recent[i - 1];
    const curr = recent[i];
    const overlap = Math.min(prev.h, curr.h) - Math.max(prev.l, curr.l);
    const minR = Math.max(Math.min(range(prev), range(curr)), 1e-9);
    if (overlap / minR >= 0.55) overlaps += 1;
  }
  const chopRatio = recent.length > 1 ? overlaps / (recent.length - 1) : 0;

  const baseWindow = candles.slice(-24, -4);
  const baseRange = baseWindow.length ? Math.max(mean(baseWindow.map(range)), 1e-9) : avgRange;
  const recentRange = mean(candles.slice(-4).map(range));
  const volatilityRatio = recentRange / baseRange;

  const netDisplacement = Math.abs(recent[recent.length - 1].c - recent[0].o);
  const pathSum = Math.max(
    recent.reduce((acc, c) => acc + range(c), 0),
    1e-9,
  );
  const efficiency = clamp(netDisplacement / pathSum, 0, 1);
  const avgBody = mean(recent.map(bodyRatio));
  const trendDir = ctx?.trendDir || 0;
  const trendStrength = ctx?.trendStrength || 0;

  let code = 'transitional';
  let label = 'Transição moderada';
  let confidence = 60;
  const reasons = [];
  const blockedStrategies = [];

  if (chopRatio >= 0.72 && efficiency < 0.22) {
    code = 'chop';
    label = 'Ruído / sobreposição alta';
    confidence = Math.round(clamp(65 + chopRatio * 30, 60, 96));
    reasons.push(`sobreposição elevada (${Math.round(chopRatio * 100)}%) sem deslocamento`);
    blockedStrategies.push('pullback', 'emaPullback', 'flow', 'microBreak', 'impulseEngulf');
  } else if (volatilityRatio >= 1.85 && avgBody < 0.42) {
    code = 'volatile';
    label = 'Volatilidade errática / espigões';
    confidence = Math.round(clamp(60 + (volatilityRatio - 1) * 20, 60, 94));
    reasons.push(`amplitude recente ${round2(volatilityRatio)}x acima da média com pavios longos`);
    blockedStrategies.push('microBreak', 'flow', 'pullback');
  } else if (trendDir !== 0 && trendStrength >= 0.32 && efficiency >= 0.36) {
    code = 'trend';
    label = trendDir === 1 ? 'Tendência de alta' : 'Tendência de baixa';
    confidence = Math.round(clamp(58 + trendStrength * 25 + efficiency * 20, 60, 97));
    reasons.push(`direcção clara com eficiência de ${Math.round(efficiency * 100)}%`);
  } else if (trendDir === 0 && chopRatio < 0.68) {
    code = 'range';
    label = 'Lateralização controlada';
    confidence = Math.round(clamp(56 + (1 - efficiency) * 25, 55, 90));
    reasons.push('preço oscilando entre suporte e resistência sem inclinação');
    blockedStrategies.push('pullback', 'emaPullback', 'flow');
  } else {
    code = 'transitional';
    label = 'Transição de fluxo';
    confidence = 54;
    reasons.push('estrutura em ajuste entre impulsos');
  }

  return {
    code,
    label,
    confidence,
    trendDir,
    allowContinuation: code === 'trend' || code === 'transitional',
    allowReversal: code === 'range' || code === 'transitional' || code === 'trend',
    chopRatio: round2(chopRatio),
    volatilityRatio: round2(volatilityRatio),
    efficiency: round2(efficiency),
    blockedStrategies,
    reasons,
  };
}
