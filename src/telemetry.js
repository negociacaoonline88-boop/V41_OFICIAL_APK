const MAX_TELEMETRY_EVENTS = 200;

function createTelemetryCollector(options = {}) {
  const limit = Number.isFinite(Number(options.maxEvents)) && Number(options.maxEvents) > 0
    ? Math.floor(Number(options.maxEvents))
    : MAX_TELEMETRY_EVENTS;

  const events = [];
  const counters = new Map();

  function recordEvent(name, payload = null) {
    const eventName = typeof name === 'string' && name.trim() ? name.trim() : 'UNKNOWN_EVENT';
    counters.set(eventName, (counters.get(eventName) || 0) + 1);

    events.push({
      name: eventName,
      payload,
      timestamp: new Date().toISOString()
    });

    if (events.length > limit) {
      events.splice(0, events.length - limit);
    }
  }

  function getSnapshot() {
    const counts = {};
    for (const [key, val] of counters.entries()) {
      counts[key] = val;
    }

    return {
      totalRecorded: events.length,
      counts,
      recentEvents: events.slice()
    };
  }

  function reset() {
    events.length = 0;
    counters.clear();
  }

  return {
    recordEvent,
    getSnapshot,
    reset
  };
}

export {
  MAX_TELEMETRY_EVENTS,
  createTelemetryCollector
};
