const DEFAULT_VISION_CONFIG = {
  moduleId: 'VISAO_V41',
  minConfidence: 0.7,
  maxFrames: 100
};

function createVisionAnalyzer(customConfig = {}) {
  const config = {
    ...DEFAULT_VISION_CONFIG,
    ...customConfig,
    minConfidence: Number.isFinite(Number(customConfig.minConfidence))
      ? Number(customConfig.minConfidence)
      : DEFAULT_VISION_CONFIG.minConfidence,
    maxFrames: Number.isFinite(Number(customConfig.maxFrames)) && Number(customConfig.maxFrames) > 0
      ? Math.floor(Number(customConfig.maxFrames))
      : DEFAULT_VISION_CONFIG.maxFrames
  };

  let history = [];
  let lastReading = null;

  function analyzeFrame(frame = {}) {
    const confidence = Number(frame.confidence);
    const label = typeof frame.label === 'string' && frame.label.trim()
      ? frame.label.trim()
      : 'UNLABELED';

    if (!Number.isFinite(confidence)) {
      return {
        ok: false,
        reason: 'INVALID_CONFIDENCE',
        config,
        lastReading
      };
    }

    const accepted = confidence >= config.minConfidence;
    const reading = {
      label,
      confidence,
      accepted,
      timestamp: frame.timestamp || new Date().toISOString()
    };

    lastReading = reading;
    history.push(reading);

    if (history.length > config.maxFrames) {
      history = history.slice(history.length - config.maxFrames);
    }

    return {
      ok: true,
      config,
      lastReading,
      historyCount: history.length
    };
  }

  function clearHistory() {
    history = [];
    lastReading = null;
  }

  function getSnapshot() {
    return {
      moduleId: config.moduleId,
      minConfidence: config.minConfidence,
      lastReading,
      historyCount: history.length
    };
  }

  return {
    analyzeFrame,
    clearHistory,
    getSnapshot
  };
}

export { DEFAULT_VISION_CONFIG, createVisionAnalyzer };
