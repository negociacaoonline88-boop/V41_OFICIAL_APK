const APP_CONFIG = {
  appId: 'com.visaov41.oficial',
  appName: 'Visão V41',
  version: '1.0.0',
  repository: 'V41_OFICIAL_APK',
  branch: 'main'
};

const MODULE_DEFAULTS = {
  engine: {
    engineId: 'V41',
    mode: 'SIMULATION',
    lookback: 20,
    threshold: 0.65
  },
  vision: {
    moduleId: 'VISAO_V41',
    minConfidence: 0.7,
    maxFrames: 100
  }
};

function getConfig() {
  return {
    app: { ...APP_CONFIG },
    engine: { ...MODULE_DEFAULTS.engine },
    vision: { ...MODULE_DEFAULTS.vision }
  };
}

export { APP_CONFIG, MODULE_DEFAULTS, getConfig };
