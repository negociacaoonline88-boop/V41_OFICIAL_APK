const SIGNAL_TYPES = Object.freeze({
  NONE: 'NONE',
  BUY: 'BUY',
  SELL: 'SELL'
});

function buildSignal({
  direction = SIGNAL_TYPES.NONE,
  confidence = 0,
  source = 'V41',
  reason = 'NEUTRAL',
  timestamp = null
} = {}) {
  const validDirections = new Set(Object.values(SIGNAL_TYPES));
  const normalizedDirection = validDirections.has(direction)
    ? direction
    : SIGNAL_TYPES.NONE;

  const numericConfidence = Number(confidence);
  const safeConfidence = Number.isFinite(numericConfidence)
    ? Math.min(Math.max(numericConfidence, 0), 1)
    : 0;

  return {
    direction: normalizedDirection,
    confidence: safeConfidence,
    source: typeof source === 'string' && source.trim() ? source.trim() : 'V41',
    reason: typeof reason === 'string' && reason.trim() ? reason.trim() : 'NEUTRAL',
    timestamp: timestamp || new Date().toISOString()
  };
}

function summarizeSignals(signals = []) {
  if (!Array.isArray(signals) || signals.length === 0) {
    return {
      total: 0,
      buyCount: 0,
      sellCount: 0,
      noneCount: 0,
      avgConfidence: 0
    };
  }

  let buyCount = 0;
  let sellCount = 0;
  let noneCount = 0;
  let confidenceSum = 0;

  for (const item of signals) {
    const sig = buildSignal(item);
    confidenceSum += sig.confidence;
    if (sig.direction === SIGNAL_TYPES.BUY) buyCount += 1;
    else if (sig.direction === SIGNAL_TYPES.SELL) sellCount += 1;
    else noneCount += 1;
  }

  return {
    total: signals.length,
    buyCount,
    sellCount,
    noneCount,
    avgConfidence: Number((confidenceSum / signals.length).toFixed(4))
  };
}

export {
  SIGNAL_TYPES,
  buildSignal,
  summarizeSignals
};
