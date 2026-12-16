function formatConfidencePercent(confidence, decimals = 1) {
  const num = Number(confidence);
  const safeDecimals = Math.max(0, Math.min(4, Math.floor(Number(decimals) || 0)));
  if (!Number.isFinite(num)) return `${(0).toFixed(safeDecimals)}%`;
  const clamped = Math.min(Math.max(num, 0), 1);
  return `${(clamped * 100).toFixed(safeDecimals)}%`;
}

function formatSignalBadge(signal) {
  if (!signal || typeof signal !== 'object') {
    return 'NONE (0.0%)';
  }
  const direction = typeof signal.direction === 'string' && signal.direction.trim()
    ? signal.direction.trim().toUpperCase()
    : 'NONE';
  const pct = formatConfidencePercent(signal.confidence, 1);
  return `${direction} (${pct})`;
}

function formatStatusLine(appName = 'Visão V41', status = 'READY', detail = '') {
  const safeApp = typeof appName === 'string' && appName.trim() ? appName.trim() : 'Visão V41';
  const safeStatus = typeof status === 'string' && status.trim() ? status.trim() : 'READY';
  const safeDetail = typeof detail === 'string' && detail.trim() ? ` — ${detail.trim()}` : '';
  return `[${safeApp}] ${safeStatus}${safeDetail}`;
}

export {
  formatConfidencePercent,
  formatSignalBadge,
  formatStatusLine
};
