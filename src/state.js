function createStore(initialState = {}) {
  let state = {
    appName: 'Visão V41',
    appId: 'com.visaov41.oficial',
    running: false,
    mode: 'SIMULATION',
    lastSignal: null,
    lastReading: null,
    lastError: null,
    ...(initialState && typeof initialState === 'object' ? initialState : {})
  };

  const subscribers = new Set();

  function getState() {
    return { ...state };
  }

  function setState(updater) {
    const prevState = state;
    const patch = typeof updater === 'function' ? updater(getState()) : updater;

    if (!patch || typeof patch !== 'object') {
      return getState();
    }

    state = {
      ...prevState,
      ...patch
    };

    const snapshot = getState();
    for (const listener of Array.from(subscribers)) {
      try {
        listener(snapshot, prevState);
      } catch (_) {
        // Isola falhas de assinantes para manter o estado íntegro
      }
    }

    return snapshot;
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') {
      return () => {};
    }
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }

  return {
    getState,
    setState,
    subscribe
  };
}

export {
  createStore
};
