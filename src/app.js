// Integração principal da aplicação Visão V41: liga estado, par/timeframe,
// simulador, leitura de imagem (Visão IA), motor de decisão e renderização.

import { makeDecision } from './core/decision.js';
import { Simulator } from './core/simulator.js';
import { extractChartImage, readChartLabels } from './core/vision.js';
import { getPairById, getTimeframeById, PAIRS, TIMEFRAMES } from './pairs.js';
import { createInitialState, loadState, saveState } from './state.js';

export class VisaoV41App {
  constructor(options = {}) {
    this.state = {
      ...createInitialState(),
      ...loadState(),
    };
    this.onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
    this.simulator = null;
    this.#initSimulator(true);
    this.recompute();
  }

  #initSimulator(seedInitial = false) {
    if (this.simulator) {
      this.simulator.stop();
    }
    const pair = getPairById(this.state.pairId);
    const timeframe = getTimeframeById(this.state.timeframeId);
    this.simulator = new Simulator({
      pair,
      timeframe,
      onCandle: (_candle, candles) => {
        this.state.candles = candles.slice();
        this.recompute();
        this.#notify();
      },
    });
    if (seedInitial || !this.state.candles.length) {
      this.state.candles = this.simulator.seed(90);
    } else {
      this.simulator.loadSeries(this.state.candles);
    }
    if (this.state.simRunning) {
      this.simulator.start(this.state.simSpeed);
    }
  }

  #notify() {
    saveState(this.state);
    this.onChange(this.getSnapshot());
  }

  getCatalog() {
    return {
      pairs: PAIRS,
      timeframes: TIMEFRAMES,
    };
  }

  getSnapshot() {
    return {
      ...this.state,
      pair: getPairById(this.state.pairId),
      timeframe: getTimeframeById(this.state.timeframeId),
      simRunning: Boolean(this.simulator?.running),
    };
  }

  setPair(pairId) {
    const pair = getPairById(pairId);
    this.state.pairId = pair.id;
    this.state.visionMeta = null;
    this.#initSimulator(true);
    this.recompute();
    this.#notify();
  }

  setTimeframe(timeframeId) {
    const tf = getTimeframeById(timeframeId);
    this.state.timeframeId = tf.id;
    this.#initSimulator(false);
    this.recompute();
    this.#notify();
  }

  setPayout(payout) {
    const num = Number(payout);
    if (!Number.isFinite(num)) return;
    this.state.payout = Math.min(1, Math.max(0.5, num));
    this.recompute();
    this.#notify();
  }

  setWindow(windowSize) {
    const num = Math.round(Number(windowSize));
    if (!Number.isFinite(num)) return;
    this.state.window = Math.min(180, Math.max(40, num));
    this.recompute();
    this.#notify();
  }

  setSpeed(speed) {
    const num = Number(speed);
    if (!Number.isFinite(num) || num <= 0) return;
    this.state.simSpeed = num;
    this.simulator?.setSpeed(num);
    this.#notify();
  }

  toggleSimulation() {
    if (!this.simulator) return;
    if (this.simulator.running) {
      this.simulator.stop();
      this.state.simRunning = false;
    } else {
      this.simulator.start(this.state.simSpeed);
      this.state.simRunning = true;
    }
    this.#notify();
  }

  stepCandle() {
    if (!this.simulator) return;
    const candle = this.simulator.nextCandle();
    this.state.candles = [...this.simulator.candles, candle].slice(-200);
    this.simulator.candles = this.state.candles.slice();
    this.recompute();
    this.#notify();
  }

  async analyzeChartFile(file) {
    if (!file) return null;
    const labels = await readChartLabels(file);
    if (labels.pairId) {
      this.state.pairId = getPairById(labels.pairId).id;
    }
    if (labels.timeframeId) {
      this.state.timeframeId = getTimeframeById(labels.timeframeId).id;
    }
    const pair = getPairById(this.state.pairId);
    const extracted = await extractChartImage(file, pair);
    this.state.candles = extracted.candles;
    this.state.visionMeta = {
      ...extracted.meta,
      labels,
    };
    this.#initSimulator(false);
    this.recompute();
    if (this.state.lastDecision) {
      this.state.history = [
        ...this.state.history.slice(-99),
        {
          at: Date.now(),
          pairId: this.state.pairId,
          timeframeId: this.state.timeframeId,
          verdict: this.state.lastDecision.verdict,
          strategyKey: this.state.lastDecision.strategyKey,
          confidence: this.state.lastDecision.confidence,
        },
      ];
    }
    this.#notify();
    return this.state.lastDecision;
  }

  recompute() {
    const tf = getTimeframeById(this.state.timeframeId);
    this.state.lastDecision = makeDecision(this.state.candles, {
      timeframeSeconds: tf.seconds,
      payout: this.state.payout,
      window: this.state.window,
    });
    return this.state.lastDecision;
  }

  resetHistory() {
    this.state.history = [];
    this.#notify();
  }
}

export function createVisaoV41App(options = {}) {
  return new VisaoV41App(options);
}
