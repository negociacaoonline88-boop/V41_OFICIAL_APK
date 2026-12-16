// Orquestração central da decisão do motor V41: combina contexto, regime,
// estratégias, backtest comparativo, cenário/Monte Carlo v40, price action,
// leitura do conjunto de velas, aprovação profissional e plano de tempo.

import { analyzeContext, clamp } from './candles.js';
import { backtestStrategies, DEFAULT_PAYOUT, DEFAULT_WINDOW } from './backtest.js';
import { analyzeCandleSet, MIN_CONFLUENCE_SCORE } from './candleSet.js';
import { analyzePriceAction, professionalTraderApproval, trendAgrees } from './priceAction.js';
import { classifyRegime } from './regime.js';
import { evaluateScenario } from './scenario.js';
import { runStrategies } from './strategies.js';
import { planOperation } from './timing.js';

const round2 = (value) => Math.round(value * 100) / 100;

export function makeDecision(candles, options = {}) {
  const timeframeSeconds = Math.max(1, Math.round(Number(options.timeframeSeconds) || 60));
  const now = Number.isFinite(options.now) ? Number(options.now) : Date.now();
  const payout = clamp(
    Number.isFinite(options.payout) ? Number(options.payout) : DEFAULT_PAYOUT,
    0.5,
    1,
  );
  const windowSize = clamp(
    Math.round(Number(options.window) || DEFAULT_WINDOW),
    40,
    180,
  );

  if (!Array.isArray(candles) || candles.length < 12) {
    return {
      verdict: 'BLOQUEADO',
      blocked: true,
      direction: 0,
      strategyKey: null,
      strategyLabel: null,
      confidence: 0,
      reasons: ['histórico insuficiente de velas para decisão segura'],
      timing: planOperation({ now, timeframeSeconds, candles: 1 }),
    };
  }

  const ctx = options.context || analyzeContext(candles);
  const regime = classifyRegime(candles, ctx);
  const priceAction = analyzePriceAction(candles, ctx);
  const { results, valid } = runStrategies(candles, ctx);
  const bank = backtestStrategies(candles, timeframeSeconds, {
    payout,
    window: windowSize,
  });

  const allowedValid = valid.filter(
    (item) => !regime.blockedStrategies.includes(item.key),
  );
  const pool = allowedValid.length ? allowedValid : valid;

  const scored = pool.map((strat) => {
    const bankEntry = bank.entries.find((e) => e.key === strat.key) || null;
    const trendCheck = trendAgrees(ctx, strat.direction);
    const scenario = evaluateScenario(candles, ctx, {
      direction: strat.direction,
      horizon: bankEntry?.candles || strat.horizons?.[0] || 1,
      payout,
    });
    const bankBonus = bankEntry?.eligible ? (bankEntry.score - 50) * 0.28 : 0;
    const trendBonus = trendCheck.ok ? 8 : -10;
    const scenBonus = (scenario.score - 50) * 0.22;
    const totalScore = clamp(
      Math.round(strat.confidence + bankBonus + trendBonus + scenBonus),
      0,
      99,
    );
    return {
      strat,
      bankEntry,
      trendCheck,
      scenario,
      totalScore,
    };
  });

  scored.sort((a, b) => b.totalScore - a.totalScore || b.strat.confidence - a.strat.confidence);
  const picked = scored[0] || null;

  if (!picked || (picked.strat.direction !== 1 && picked.strat.direction !== -1)) {
    return {
      verdict: 'BLOQUEADO',
      blocked: true,
      direction: 0,
      strategyKey: null,
      strategyLabel: null,
      confidence: 0,
      regime,
      priceAction,
      strategies: results,
      bank,
      reasons: [
        valid.length
          ? 'estratégias válidas bloqueadas pelo regime actual'
          : 'nenhuma estratégia validada no fechamento da vela',
      ],
      timing: planOperation({ now, timeframeSeconds, candles: 1 }),
    };
  }

  const { strat, bankEntry, trendCheck, scenario, totalScore } = picked;
  const strategyValidated = strat.status === 'valid';
  const horizonCandles = clamp(
    bankEntry?.eligible ? bankEntry.candles : strat.horizons?.[0] || 1,
    1,
    3,
  );

  const candleSet = analyzeCandleSet(candles, ctx, {
    tradeDir: strat.direction,
    strategyKey: strat.key,
    strategyValidated,
    bankEntry,
  });

  const approval = professionalTraderApproval(strat, candles, ctx, {
    priceAction,
    strategyValidated,
    horizonCandles,
  });

  const timing = planOperation({
    now,
    timeframeSeconds,
    candles: horizonCandles,
    strategyKey: strat.key,
  });

  const blockReasons = [];
  if (regime.code === 'chop' && regime.confidence >= 80) {
    blockReasons.push(...regime.reasons);
  }
  if (candleSet.blocked && Array.isArray(candleSet.blockReasons)) {
    blockReasons.push(...candleSet.blockReasons);
  }
  if (!approval.approved && Array.isArray(approval.reasons)) {
    blockReasons.push(...approval.reasons);
  }

  const blocked = blockReasons.length > 0;
  const verdict = blocked
    ? 'BLOQUEADO'
    : strat.direction === 1
      ? 'CALL'
      : 'PUT';

  const confluenceOk = (candleSet.score ?? 0) >= MIN_CONFLUENCE_SCORE;
  const confidence = blocked
    ? Math.min(totalScore, 45)
    : clamp(
        Math.round(totalScore * 0.72 + (candleSet.score ?? 65) * 0.28 + (confluenceOk ? 3 : -4)),
        50,
        97,
      );

  return {
    verdict,
    blocked,
    direction: blocked ? 0 : strat.direction,
    rawDirection: strat.direction,
    strategyKey: strat.key,
    strategyLabel: strat.label,
    strategyFamily: strat.family,
    confidence: round2(confidence),
    strategyConfidence: strat.confidence,
    trendAgreement: trendCheck,
    regime,
    scenario,
    priceAction,
    candleSet,
    approval,
    bank,
    bankEntry,
    strategies: results,
    reasons: blockReasons.length
      ? blockReasons
      : [
          ...strat.reasons,
          trendCheck.reason,
          candleSet.justificationLines?.[0] || '',
        ].filter(Boolean),
    timing,
  };
}
