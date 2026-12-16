// Catálogo de pares/ativos, escalas de volatilidade e timeframes do Visão V41.

export const PAIRS = [
  { id: 'EURUSD', label: 'EUR/USD', base: 1.085, vol: 0.00042, decimals: 5 },
  { id: 'GBPUSD', label: 'GBP/USD', base: 1.272, vol: 0.00048, decimals: 5 },
  { id: 'USDJPY', label: 'USD/JPY', base: 154.5, vol: 0.055, decimals: 3 },
  { id: 'AUDUSD', label: 'AUD/USD', base: 0.662, vol: 0.00038, decimals: 5 },
  { id: 'USDCAD', label: 'USD/CAD', base: 1.388, vol: 0.0004, decimals: 5 },
  { id: 'EURJPY', label: 'EUR/JPY', base: 167.6, vol: 0.062, decimals: 3 },
  { id: 'XAUUSD', label: 'XAU/USD', base: 2650.0, vol: 2.8, decimals: 2 },
  { id: 'BTCUSD', label: 'BTC/USD', base: 96500.0, vol: 140.0, decimals: 2 },
  { id: 'ETHUSD', label: 'ETH/USD', base: 3450.0, vol: 8.5, decimals: 2 },
  { id: 'OTC-EURUSD', label: 'EUR/USD OTC', base: 1.084, vol: 0.00046, decimals: 5, otc: true },
  { id: 'OTC-GBPUSD', label: 'GBP/USD OTC', base: 1.27, vol: 0.00052, decimals: 5, otc: true },
  { id: 'OTC-USDJPY', label: 'USD/JPY OTC', base: 154.2, vol: 0.06, decimals: 3, otc: true },
];

export const TIMEFRAMES = [
  { id: '1s', label: '1s', seconds: 1, volScale: 0.35 },
  { id: '5s', label: '5s', seconds: 5, volScale: 0.55 },
  { id: '10s', label: '10s', seconds: 10, volScale: 0.7 },
  { id: '15s', label: '15s', seconds: 15, volScale: 0.8 },
  { id: '30s', label: '30s', seconds: 30, volScale: 0.9 },
  { id: '1m', label: '1m', seconds: 60, volScale: 1.0 },
  { id: '5m', label: '5m', seconds: 300, volScale: 1.45 },
];

export function getPairById(id) {
  return PAIRS.find((p) => p.id === id) || PAIRS[0];
}

export function getTimeframeById(id) {
  return TIMEFRAMES.find((t) => t.id === id) || TIMEFRAMES.find((t) => t.id === '1m') || TIMEFRAMES[0];
}
