import { APP_CONFIG, MODULE_DEFAULTS, getConfig } from './config.js';
import { APP_STATE, renderApp } from './app.js';
import { DEFAULT_ENGINE_CONFIG, createEngine } from './engine.js';
import { DEFAULT_VISION_CONFIG, createVisionAnalyzer } from './vision.js';

function initV41System(options = {}) {
  const baseConfig = getConfig();
  const engine = createEngine({
    ...baseConfig.engine,
    ...(options.engine || {})
  });
  const vision = createVisionAnalyzer({
    ...baseConfig.vision,
    ...(options.vision || {})
  });

  if (options.container) {
    renderApp(options.container);
  }

  return {
    config: baseConfig,
    state: APP_STATE,
    engine,
    vision
  };
}

export {
  APP_CONFIG,
  MODULE_DEFAULTS,
  DEFAULT_ENGINE_CONFIG,
  DEFAULT_VISION_CONFIG,
  APP_STATE,
  getConfig,
  createEngine,
  createVisionAnalyzer,
  renderApp,
  initV41System
};
