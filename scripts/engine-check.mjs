import { evaluate } from '../src/core/decision.js';
import { simulatePattern, analyzePattern } from '../src/core/scenario.js';
import { Simulator } from '../src/core/simulator.js';
import { runStrategies } from '../src/core/strategies.js';
import { PAIRS, TIMEFRAMES } from '../src/data/pairs.js';

const summary = {
  windows: 0,
  structural: 0,
  simulations: 0,
  passGate: 0,
  dirty: 0,
  insufficient: 0,
  probabilities: [],
  expirations: {},
  entryModes: {},
  byStrategy: {},
};
const problems = [];

for (const pair of [PAIRS[0], PAIRS[6], PAIRS[9], PAIRS[10]]) {
  const timeframe = TIMEFRAMES[3];
  const sim = new Simulator({ pair, timeframe });
  const candles = sim.seed(320);

  for (let i = 80; i <= candles.length; i += 1) {
    const slice = candles.slice(0, i);
    const { ctx, results } = runStrategies(slice);
    const structural = results.filter((r) => r.status === 'valid');
    summary.windows += 1;
    if (!structural.length) continue;
    summary.structural += 1;
    const candidate = structural.sort((a, b) => b.score - a.score)[0];
    const simulation = simulatePattern(slice, candidate, timeframe.seconds, {
      ctx,
      pattern: analyzePattern(slice, ctx),
      runs: 400,
    });
    summary.simulations += 1;
    if (!simulation.ok) {
      if (simulation.reason.includes('lateral')) summary.dirty += 1;
      else summary.insufficient += 1;
      continue;
    }
    summary.probabilities.push(simulation.probability);
    summary.byStrategy[candidate.key] = (summary.byStrategy[candidate.key] || 0) + 1;
    summary.expirations[`${simulation.expiration.seconds}s/${simulation.expiration.candles}v`] =
      (summary.expirations[`${simulation.expiration.seconds}s/${simulation.expiration.candles}v`] || 0) + 1;
    summary.entryModes[simulation.entryMode] =
      (summary.entryModes[simulation.entryMode] || 0) + 1;
    if (simulation.probability >= 85) summary.passGate += 1;
    if (simulation.probability < 0 || simulation.probability > 100) {
      problems.push('probabilidade fora de 0–100');
    }
    if (simulation.sample < 30) problems.push('amostra abaixo do mínimo');
  }
}

const sorted = [...summary.probabilities].sort((a, b) => a - b);
const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
const p90 = sorted.length ? sorted[Math.floor(sorted.length * 0.9)] : null;

console.log(
  JSON.stringify(
    {
      ...summary,
      probabilities: undefined,
      medianProbability: median,
      p90Probability: p90,
      maxProbability: sorted.at(-1) ?? null,
      problems: [...new Set(problems)],
    },
    null,
    2,
  ),
);

if (!summary.simulations) problems.push('nenhuma simulação executada');
if (!summary.passGate) problems.push('nenhum cenário alcançou o gate de 85%');
if (Object.keys(summary.expirations).length < 2) problems.push('expiração não variou');
if (summary.dirty === 0 && summary.insufficient === 0) {
  problems.push('filtros de cenário sujo/amostra não foram exercitados');
}

if (problems.length) {
  console.error('FALHOU:', problems.join(' · '));
  process.exit(1);
}
console.log('OK — simulação ancorada gerou cenários, expirações dinâmicas e aprovações no gate de 85%.');
