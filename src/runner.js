function createCycleRunner({
  stepFn,
  onTick = null,
  onError = null,
  intervalMs = 1000
} = {}) {
  if (typeof stepFn !== 'function') {
    throw new Error('CYCLE_RUNNER_REQUIRES_STEP_FN');
  }

  let timerId = null;
  let running = false;
  let busy = false;
  let tickCount = 0;

  const safeInterval = Number.isFinite(Number(intervalMs)) && Number(intervalMs) >= 50
    ? Math.floor(Number(intervalMs))
    : 1000;

  async function executeOnce() {
    if (busy) return null;
    busy = true;
    tickCount += 1;
    const currentTick = tickCount;

    try {
      const result = await stepFn(currentTick);
      if (typeof onTick === 'function') {
        onTick(result, currentTick);
      }
      return result;
    } catch (err) {
      if (typeof onError === 'function') {
        onError(err, currentTick);
      }
      return null;
    } finally {
      busy = false;
    }
  }

  function start() {
    if (running) return false;
    running = true;
    timerId = setInterval(() => {
      void executeOnce();
    }, safeInterval);
    return true;
  }

  function stop() {
    if (!running && timerId === null) return false;
    running = false;
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    return true;
  }

  function isRunning() {
    return running;
  }

  function getStats() {
    return {
      running,
      busy,
      tickCount,
      intervalMs: safeInterval
    };
  }

  return {
    executeOnce,
    start,
    stop,
    isRunning,
    getStats
  };
}

export {
  createCycleRunner
};
