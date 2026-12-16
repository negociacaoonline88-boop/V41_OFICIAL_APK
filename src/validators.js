function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidConfidence(confidence) {
  const num = Number(confidence);
  return Number.isFinite(num) && num >= 0 && num <= 1;
}

function validateEngineConfig(config = {}) {
  const errors = [];
  if (!isPlainObject(config)) {
    return { valid: false, errors: ['CONFIG_MUST_BE_OBJECT'] };
  }

  const lookback = Number(config.lookback);
  if (!Number.isFinite(lookback) || lookback < 1) {
    errors.push('INVALID_LOOKBACK');
  }

  if (config.threshold !== undefined && !isValidConfidence(config.threshold)) {
    errors.push('INVALID_THRESHOLD');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

function validateSignalPayload(signal = {}) {
  const errors = [];
  if (!isPlainObject(signal)) {
    return { valid: false, errors: ['SIGNAL_MUST_BE_OBJECT'] };
  }

  const allowedDirections = new Set(['NONE', 'BUY', 'SELL']);
  if (!allowedDirections.has(signal.direction)) {
    errors.push('INVALID_DIRECTION');
  }

  if (!isValidConfidence(signal.confidence)) {
    errors.push('INVALID_CONFIDENCE');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export {
  isPlainObject,
  isValidConfidence,
  validateEngineConfig,
  validateSignalPayload
};
