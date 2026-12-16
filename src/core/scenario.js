// Avaliação de cenário de mercado e simulação Monte Carlo v40 para o motor V41.

import { clamp, mean, range } from './candles.js';

const round2 = (value) => Math.round(value * 100) / 100;

/** Limite inferior de confiança de Wilson para proporções em amostra finita. */
export function wilsonLower(wins, total, z = 1.64) {
  if (!total || total <= 0) return 0;
  const p = clamp(wins / total, 0, 1);
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const center = p + z2 / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * total)) / total);
  return clamp((center - margin) / denom, 0, 1);
}

/**
 * Simulação Monte Carlo v40 condicionada à tese direcional, com bootstrap
 * em blocos e holdout na janela recente.
 */
export function simulateMonteCarloV40(candles, ctx, dir, options = {}) {
  if (!Array.isArray(candles) || candles.length < 16 || (dir !== 1 && dir !== -1)) {
    return {
      available: false,
      probWin: 0.5,
      wilsonFloor: 0,
      pNull: 1,
      holdoutWinRate: 0.5,
      summary: 'Amostra insuficiente para simulação Monte Carlo v40.',
    };
  }

  const horizon = Math.max(1, Math.min(3, Math.round(Number(options.horizon) || 1)));
  const trials = Math.max(80, Math.min(600, Math.round(Number(options.trials) || 240)));
  const blockSize = Math.max(2, Math.min(6, Math.round(Number(options.blockSize) || 3)));
  const payout = clamp(Number.isFinite(options.payout) ? Number(options.payout) : 0.87, 0.5, 1);

  const returns = [];
  for (let i = 1; i < candles.length; i += 1) {
    const prevClose = Math.max(Math.abs(candles[i - 1].c), 1e-9);
    returns.push((candles[i].c - candles[i - 1].c) / prevClose);
  }

  const bias = dir === 1 ? 0.00018 : -0.00018;
  let wins = 0;
  let netSum = 0;

  for (let t = 0; t < trials; t += 1) {
    let cumulative = 0;
    for (let step = 0; step < horizon; step += 1) {
      const startIdx = Math.floor(Math.random() * Math.max(1, returns.length - blockSize + 1));
      const blockRet = returns.slice(startIdx, startIdx + blockSize).reduce((a, b) => a + b, 0);
      cumulative += blockRet / blockSize + bias;
    }
    const favorable = dir === 1 ? cumulative > 0 : cumulative < 0;
    if (favorable) {
      wins += 1;
      netSum += payout;
    } else {
      netSum -= 1;
    }
  }

  const probWin = wins / trials;
  const wilsonFloor = wilsonLower(wins, trials);
  const pNull = clamp(1 - Math.abs(probWin - 0.5) * 2, 0, 1);

  const splitIdx = Math.max(10, Math.floor(candles.length * 0.7));
  let holdoutWins = 0;
  let holdoutTotal = 0;
  for (let i = splitIdx; i + horizon < candles.length; i += 1) {
    const entry = candles[i].c;
    const exit = candles[i + horizon].c;
    const ok = dir === 1 ? exit > entry : exit < entry;
    if (ok) holdoutWins += 1;
    holdoutTotal += 1;
  }
  const holdoutWinRate = holdoutTotal ? holdoutWins / holdoutTotal : probWin;

  return {
    available: true,
    trials,
    horizon,
    probWin: round2(probWin),
    wilsonFloor: round2(wilsonFloor),
    pNull: round2(pNull),
    holdoutWinRate: round2(holdoutWinRate),
    avgNet: round2(netSum / trials),
    summary: `MC v40: acerto ${Math.round(probWin * 100)}% (piso ${Math.round(
      wilsonFloor * 100,
    )}%), holdout ${Math.round(holdoutWinRate * 100)}%, pNull ${round2(pNull)}`,
  };
}

/**
 * Avalia a consistência do cenário recente e integra a simulação Monte Carlo v40.
 */
export function evaluateScenario(candles, ctx, options = {}) {
  if (!Array.isArray(candles) || candles.length < 12) {
    return {
      available: false,
      score: 50,
      favorable: false,
      summary: 'Histórico curto para avaliação completa de cenário.',
      monteCarlo: null,
    };
  }

  const avgRange = Math.max(ctx?.avgRange ?? mean(candles.slice(-10).map(range)), 1e-9);
  const recent = candles.slice(-12);
  const netMove = (recent[recent.length - 1].c - recent[0].o) / avgRange;
  const totalPath = Math.max(
    recent.reduce((acc, c) => acc + range(c), 0),
    1e-9,
  );
  const efficiency = clamp(Math.abs(recent[recent.length - 1].c - recent[0].o) / totalPath, 0, 1);

  const dir = options.direction === 1 || options.direction === -1 ? options.direction : ctx?.trendDir || 0;
  const mc =
    dir === 1 || dir === -1
      ? simulateMonteCarloV40(candles, ctx, dir, options)
      : null;

  const trendBonus = dir && ctx?.trendDir === dir ? 14 : ctx?.trendDir === 0 ? 4 : -8;
  const effBonus = Math.round(efficiency * 22);
  const mcBonus = mc?.available ? Math.round((mc.probWin - 0.5) * 40) : 0;
  const score = Math.round(clamp(50 + trendBonus + effBonus + mcBonus, 0, 100));

  return {
    available: true,
    score,
    favorable: score >= 55 && (!mc?.available || mc.wilsonFloor >= 0.42),
    efficiency: round2(efficiency),
    netMoveAtr: round2(netMove),
    monteCarlo: mc,
    summary: mc?.available
      ? `Cenário ${score}/100 (eficiência ${Math.round(efficiency * 100)}%) · ${mc.summary}`
      : `Cenário ${score}/100 (eficiência ${Math.round(efficiency * 100)}%)`,
  };
}
