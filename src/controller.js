import { createEventBus } from './bus.js';
import { createTelemetryCollector } from './telemetry.js';
import { buildSignal } from './signals.js';
import { runSystemDiagnostics } from './diagnostics.js';

function createAppController({
  appName = 'Visão V41',
  appId = 'com.visaov41.oficial',
  config = {}
} = {}) {
  const bus = createEventBus();
  const telemetry = createTelemetryCollector();
  const history = [];
  let lastSignal = buildSignal({ direction: 'NONE', confidence: 0, source: appName, reason: 'INIT' });

  function publishSignal(rawSignal = {}) {
    const signal = buildSignal({
      source: appName,
      ...rawSignal
    });
    lastSignal = signal;
    history.push(signal);
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }
    telemetry.recordEvent('SIGNAL_PUBLISHED', {
      direction: signal.direction,
      confidence: signal.confidence
    });
    bus.emit('signal:update', signal);
    return signal;
  }

  function inspectHealth() {
    const report = runSystemDiagnostics({
      appName,
      appId,
      config,
      signals: history,
      telemetrySnapshot: telemetry.getSnapshot(),
      lastSignal
    });
    telemetry.recordEvent('HEALTH_INSPECTED', { healthy: report.healthy });
    bus.emit('health:update', report);
    return report;
  }

  function getState() {
    return {
      appName,
      appId,
      lastSignal,
      historyCount: history.length,
      telemetry: telemetry.getSnapshot()
    };
  }

  return {
    bus,
    telemetry,
    publishSignal,
    inspectHealth,
    getState
  };
}

export {
  createAppController
};
