// Ponto de entrada principal da aplicação Visão V41.

export { VisaoV41App, createVisaoV41App } from './app.js';
export { PAIRS, TIMEFRAMES, getPairById, getTimeframeById } from './pairs.js';
export { createInitialState, loadState, saveState } from './state.js';
export * from './core/candles.js';
export * from './core/indicators.js';
export * from './core/timing.js';
export * from './core/simulator.js';
export * from './core/candleSet.js';
export * from './core/backtest.js';
export * from './core/vision.js';
export * from './core/priceAction.js';
export * from './core/scenario.js';
export * from './core/regime.js';
export * from './core/strategies.js';
export * from './core/decision.js';
