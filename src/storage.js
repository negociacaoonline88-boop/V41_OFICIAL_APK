const STORAGE_PREFIX = 'visao_v41_oficial:';
const memoryStore = new Map();

function getLocalStorageSafe() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const testKey = `${STORAGE_PREFIX}__probe__`;
      globalThis.localStorage.setItem(testKey, '1');
      globalThis.localStorage.removeItem(testKey);
      return globalThis.localStorage;
    }
  } catch (_) {
    // Fallback para armazenamento em memória
  }
  return null;
}

function buildKey(key) {
  return `${STORAGE_PREFIX}${String(key || '').trim()}`;
}

function readItem(key, fallback = null) {
  const fullKey = buildKey(key);
  const ls = getLocalStorageSafe();

  if (ls) {
    try {
      const raw = ls.getItem(fullKey);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  return memoryStore.has(fullKey) ? memoryStore.get(fullKey) : fallback;
}

function writeItem(key, value) {
  const fullKey = buildKey(key);
  const ls = getLocalStorageSafe();

  if (ls) {
    try {
      ls.setItem(fullKey, JSON.stringify(value));
      return true;
    } catch (_) {
      memoryStore.set(fullKey, value);
      return true;
    }
  }

  memoryStore.set(fullKey, value);
  return true;
}

function removeItem(key) {
  const fullKey = buildKey(key);
  const ls = getLocalStorageSafe();

  if (ls) {
    try {
      ls.removeItem(fullKey);
    } catch (_) {
      // Ignora falha de remoção no storage
    }
  }

  memoryStore.delete(fullKey);
}

export {
  STORAGE_PREFIX,
  readItem,
  writeItem,
  removeItem
};
