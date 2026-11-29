/**
 * SnapFind — Storage Helper Utilities
 * Provides resilient wrappers around localStorage & sessionStorage
 */

export const Storage = {
  get(key, fallback = null) {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch (e) {
      console.warn(`[Storage] Failed to read ${key} from localStorage:`, e);
      return fallback;
    }
  },

  set(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn(`[Storage] Failed to save ${key} to localStorage:`, e);
      return false;
    }
  },

  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn(`[Storage] Failed to remove ${key} from localStorage:`, e);
    }
  },

  getSession(key, fallback = null) {
    try {
      const item = window.sessionStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch (e) {
      console.warn(`[Storage] Failed to read ${key} from sessionStorage:`, e);
      return fallback;
    }
  },

  setSession(key, value) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn(`[Storage] Failed to save ${key} to sessionStorage:`, e);
      return false;
    }
  },

  removeSession(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch (e) {
      console.warn(`[Storage] Failed to remove ${key} from sessionStorage:`, e);
    }
  }
};
