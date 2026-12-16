// Gestão de estado persistente e em memória da aplicação Visão V41.

import { DEFAULT_PAYOUT, DEFAULT_WINDOW } from './core/backtest.js';
import { getPairById, getTimeframeById } from './pairs.js';

const STORAGE_KEY = 'visao_v41_state_v1';

export function createInitialState() {
  const defaultPair = getPairById('EURUSD');
  const defaultTf = getTimeframeById('1m');
  return {
    appId: 'com.visaov41.oficial',
    appName: 'Visão V41',
    pairId: defaultPair.id,
    timeframeId: defaultTf.id,
    payout: DEFAULT_PAYOUT,
    window: DEFAULT_WINDOW,
    simSpeed: 2,
    simRunning: false,
    candles: [],
    lastDecision: null,
    visionMeta: null,
    history: [],
  };
}

export function loadState() {
  const base = createInitialState();
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    const pair = getPairById(parsed.pairId || base.pairId);
    const tf = getTimeframeById(parsed.timeframeId || base.timeframeId);
    return {
      ...base,
      pairId: pair.id,
      timeframeId: tf.id,
      payout: Number.isFinite(Number(parsed.payout)) ? Number(parsed.payout) : base.payout,
      window: Number.isFinite(Number(parsed.window)) ? Number(parsed.window) : base.window,
      simSpeed: Number.isFinite(Number(parsed.simSpeed)) ? Number(parsed.simSpeed) : base.simSpeed,
      history: Array.isArray(parsed.history) ? parsed.history.slice(-100) : [],
    };
  } catch {
    return base;
  }
}

export function saveState(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    const payload = {
      pairId: state.pairId,
      timeframeId: state.timeframeId,
      payout: state.payout,
      window: state.window,
      simSpeed: state.simSpeed,
      history: Array.isArray(state.history) ? state.history.slice(-100) : [],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignora falhas de armazenamento local (modo privado/sem quota).
  }
}
