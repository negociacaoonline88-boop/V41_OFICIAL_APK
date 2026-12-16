const DEFAULT_ENGINE_CONFIG = {
  engineId: 'V41',
  mode: 'SIMULATION',
  lookback: 20,
  threshold: 0.65
};

function createEngine(customConfig = {}) {
  const config = {
    ...DEFAULT_ENGINE_CONFIG,
    ...customConfig,
    lookback: Number.isFinite(Number(customConfig.lookback)) && Number(customConfig.lookback) > 0
      ? Math.floor(Number(customConfig.lookback))
      : DEFAULT_ENGINE_CONFIG.lookback,
    threshold: Number.isFinite(Number(customConfig.threshold))
      ? Number(customConfig.threshold)
      : DEFAULT_ENGINE_CONFIG.threshold
  };

  let lastSample = null;
  let signalCount = 0;

  function evaluate(sample = {}) {
    const price = Number(sample.price);
    const reference = Number.isFinite(Number(sample.reference)) ? Number(sample.reference) : price;

    if (!Number.isFinite(price)) {
      return {
        ok: false,
        reason: 'INVALID_PRICE',
        config,
        signalCount
      };
    }

    const delta = reference === 0 ? 0 : (price - reference) / Math.abs(reference);
    const direction = delta >= config.threshold
      ? 'BUY'
      : delta <= -config.threshold
        ? 'SELL'
        : 'NEUTRAL';

    if (direction !== 'NEUTRAL') {
      signalCount += 1;
    }

    lastSample = {
      price,
      reference,
      delta,
      direction,
      timestamp: sample.timestamp || new Date().toISOString()
    };

    return {
      ok: true,
      config,
      signalCount,
      lastSample
    };
  }

  function reset() {
    lastSample = null;
    signalCount = 0;
  }

  function getStatus() {
    return {
      engineId: config.engineId,
      mode: config.mode,
      signalCount,
      lastSample
    };
  }

  return {
    evaluate,
    reset,
    getStatus
  };
}

export { DEFAULT_ENGINE_CONFIG, createEngine };
