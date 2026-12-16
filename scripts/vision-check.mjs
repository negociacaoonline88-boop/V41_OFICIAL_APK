import { simulatePattern, analyzePattern } from '../src/core/scenario.js';
import { Simulator } from '../src/core/simulator.js';
import { runStrategies } from '../src/core/strategies.js';
import { assessVisualConfluence } from '../src/core/vision.js';
import { PAIRS, TIMEFRAMES } from '../src/data/pairs.js';

const sim = new Simulator({ pair: PAIRS[6], timeframe: TIMEFRAMES[3] });
const candles = sim.seed(240);
let checks = 0;

for (let i = 90; i <= candles.length; i += 3) {
  const slice = candles.slice(0, i);
  const { ctx, results } = runStrategies(slice);
  const candidate = results.filter((r) => r.status === 'valid').sort((a, b) => b.score - a.score)[0];
  if (!candidate) continue;
  const pattern = analyzePattern(slice, ctx);
  const simulation = simulatePattern(slice, candidate, TIMEFRAMES[3].seconds, {
    ctx,
    pattern,
    runs: 300,
  });
  if (!simulation.ok) continue;

  const vision = assessVisualConfluence({
    candles: slice,
    candidate,
    pattern,
    simulation,
    timeframe: TIMEFRAMES[3],
  });
  checks += 1;

  if (!vision || typeof vision.score !== 'number' || vision.score < 0 || vision.score > 100) {
    throw new Error('pontuação visual inválida');
  }
  if (!['a-plus', 'clean', 'mixed', 'noisy'].includes(vision.tier)) {
    throw new Error(`tier visual inválido: ${vision.tier}`);
  }
}

if (checks < 5) {
  throw new Error(`amostra insuficiente na verificação visual: ${checks}`);
}

console.log(`OK — verificação visual validada em ${checks} cenários.`);
