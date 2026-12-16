function createEventBus() {
  const listeners = new Map();

  function on(eventName, handler) {
    if (typeof eventName !== 'string' || !eventName.trim() || typeof handler !== 'function') {
      return () => {};
    }
    const key = eventName.trim();
    const set = listeners.get(key) || new Set();
    set.add(handler);
    listeners.set(key, set);

    return () => off(key, handler);
  }

  function once(eventName, handler) {
    if (typeof handler !== 'function') {
      return () => {};
    }
    const unsubscribe = on(eventName, (payload) => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  function off(eventName, handler) {
    if (typeof eventName !== 'string' || !eventName.trim()) return;
    const key = eventName.trim();
    const set = listeners.get(key);
    if (!set) return;
    if (typeof handler === 'function') {
      set.delete(handler);
    } else {
      set.clear();
    }
    if (set.size === 0) {
      listeners.delete(key);
    }
  }

  function emit(eventName, payload) {
    if (typeof eventName !== 'string' || !eventName.trim()) return 0;
    const key = eventName.trim();
    const set = listeners.get(key);
    if (!set || set.size === 0) return 0;

    let notified = 0;
    for (const handler of Array.from(set)) {
      try {
        handler(payload);
        notified += 1;
      } catch (_) {
        // Isola falhas de ouvintes para não interromper o barramento
      }
    }
    return notified;
  }

  function clear() {
    listeners.clear();
  }

  return {
    on,
    once,
    off,
    emit,
    clear
  };
}

export {
  createEventBus
};
