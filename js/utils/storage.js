/**
 * SnapFind — Storage Helper Utilities
 * Provides resilient wrappers around localStorage & sessionStorage
 */

/**
 * SnapFind — Storage Helper Utilities
 * Resilient wrappers around localStorage & sessionStorage with Node.js in-memory fallback
 */

const memoryStore = new Map();
const sessionMemoryStore = new Map();

export const Storage = {
  get(key, fallback = null) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const item = window.localStorage.getItem(key);
        return item ? JSON.parse(item) : fallback;
      }
      return memoryStore.has(key) ? JSON.parse(memoryStore.get(key)) : fallback;
    } catch (e) {
      return fallback;
    }
  },

  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, serialized);
        return true;
      }
      memoryStore.set(key, serialized);
      return true;
    } catch (e) {
      return false;
    }
  },

  remove(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      } else {
        memoryStore.delete(key);
      }
    } catch (e) {}
  },

  getLocal(key, fallback = null) {
    return this.get(key, fallback);
  },

  setLocal(key, value) {
    return this.set(key, value);
  },

  getSession(key, fallback = null) {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const item = window.sessionStorage.getItem(key);
        return item ? JSON.parse(item) : fallback;
      }
      return sessionMemoryStore.has(key) ? JSON.parse(sessionMemoryStore.get(key)) : fallback;
    } catch (e) {
      return fallback;
    }
  },

  setSession(key, value) {
    try {
      const serialized = JSON.stringify(value);
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(key, serialized);
        return true;
      }
      sessionMemoryStore.set(key, serialized);
      return true;
    } catch (e) {
      return false;
    }
  },

  removeSession(key) {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(key);
      } else {
        sessionMemoryStore.delete(key);
      }
    } catch (e) {}
  }
};
