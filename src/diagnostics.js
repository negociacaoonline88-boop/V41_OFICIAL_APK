import { validateEngineConfig, validateSignalPayload } from './validators.js';
import { summarizeSignals } from './signals.js';
import { formatStatusLine } from './formatters.js';

function runSystemDiagnostics({
  appName = 'Visão V41',
  appId = 'com.visaov41.oficial',
  config = {},
  signals = [],
  telemetrySnapshot = null,
  lastSignal = null
} = {}) {
  const configCheck = validateEngineConfig(config);
  const signalSummary = summarizeSignals(signals);
  const lastSignalCheck = lastSignal
    ? validateSignalPayload(lastSignal)
    : { valid: true, errors: [] };

  const healthy = configCheck.valid && lastSignalCheck.valid;
  const status = healthy ? 'OK' : 'DEGRADED';
  const summaryLine = formatStatusLine(
    appName,
    status,
    `${appId} | sinais: ${signalSummary.total} | eventos: ${telemetrySnapshot?.totalRecorded ?? 0}`
  );

  return {
    healthy,
    status,
    appName,
    appId,
    summaryLine,
    configCheck,
    lastSignalCheck,
    signalSummary,
    telemetrySnapshot: telemetrySnapshot || { totalRecorded: 0, counts: {}, recentEvents: [] },
    checkedAt: new Date().toISOString()
  };
}

export {
  runSystemDiagnostics
};
