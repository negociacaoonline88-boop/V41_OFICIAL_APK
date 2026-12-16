import { createStore } from './state.js';
import { createAppController } from './controller.js';
import { createCycleRunner } from './runner.js';

function createV41Bridge({
  appName = 'Visão V41',
  appId = 'com.visaov41.oficial',
  config = {},
  analyzeFn = null,
  intervalMs = 1000
} = {}) {
  const store = createStore({
    appName,
    appId,
    running: false,
    mode: typeof analyzeFn === 'function' ? 'ENGINE_CONNECTED' : 'STANDBY'
  });

  const controller = createAppController({
    appName,
    appId,
    config
  });

  function setAnalyzer(nextAnalyzeFn) {
    if (typeof nextAnalyzeFn !== 'function') {
      store.setState({ mode: 'STANDBY' });
      return false;
    }
    analyzeFn = nextAnalyzeFn;
    store.setState({ mode: 'ENGINE_CONNECTED', lastError: null });
    controller.telemetry.recordEvent('BRIDGE_ANALYZER_SET');
    controller.bus.emit('bridge:analyzer', { connected: true });
    return true;
  }

  const runner = createCycleRunner({
    intervalMs,
    stepFn: async (tick) => {
      if (typeof analyzeFn !== 'function') {
        const idleSignal = controller.publishSignal({
          direction: 'NONE',
          confidence: 0,
          reason: 'NO_ANALYZER_CONNECTED'
        });
        store.setState({ lastSignal: idleSignal, lastReading: { tick, status: 'IDLE' } });
        return idleSignal;
      }

      const rawOutput = await analyzeFn({
        tick,
        state: store.getState(),
        controller
      });

      const published = controller.publishSignal(rawOutput || {});
      store.setState({
        lastSignal: published,
        lastReading: rawOutput || null,
        lastError: null
      });
      return published;
    },
    onError: (err) => {
      const message = err && err.message ? err.message : 'BRIDGE_STEP_ERROR';
      store.setState({ lastError: message });
      controller.telemetry.recordEvent('BRIDGE_STEP_ERROR', { message });
      controller.bus.emit('bridge:error', { message });
    }
  });

  function start() {
    const started = runner.start();
    if (started) {
      store.setState({ running: true, lastError: null });
      controller.telemetry.recordEvent('BRIDGE_STARTED');
      controller.bus.emit('bridge:start', store.getState());
    }
    return started;
  }

  function stop() {
    const stopped = runner.stop();
    if (stopped) {
      store.setState({ running: false });
      controller.telemetry.recordEvent('BRIDGE_STOPPED');
      controller.bus.emit('bridge:stop', store.getState());
    }
    return stopped;
  }

  function getSnapshot() {
    return {
      state: store.getState(),
      runner: runner.getStats(),
      controller: controller.getState()
    };
  }

  return {
    store,
    controller,
    runner,
    setAnalyzer,
    start,
    stop,
    getSnapshot
  };
}

export {
  createV41Bridge
};
