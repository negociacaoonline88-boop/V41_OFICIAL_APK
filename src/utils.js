function toFiniteNumber(value, fallback = null) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function clamp(value, min, max) {
  const num = toFiniteNumber(value);
  if (num === null) return min;
  return Math.min(Math.max(num, min), max);
}

function formatPercent(delta, decimals = 2) {
  const num = toFiniteNumber(delta);
  if (num === null) return '0.00%';
  const factor = 10 ** Math.max(0, Math.floor(decimals));
  const rounded = Math.round(num * 100 * factor) / factor;
  return `${rounded.toFixed(Math.max(0, Math.floor(decimals)))}%`;
}

function normalizeLabel(label, fallback = 'DEFAULT') {
  if (typeof label !== 'string') return fallback;
  const trimmed = label.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function nowIso() {
  return new Date().toISOString();
}

export {
  toFiniteNumber,
  clamp,
  formatPercent,
  normalizeLabel,
  nowIso
};
