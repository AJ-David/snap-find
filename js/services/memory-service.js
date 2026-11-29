/**
 * SnapFind — Persistent Search & Conversation Memory Service
 * Manages search state, conversation history, and deterministic filter persistence
 * across page refreshes, product details navigation, and Firestore synchronization.
 */
import { Storage } from '../utils/storage.js';
import { detectProductGroup } from '../utils/taxonomy.js';

const ACTIVE_SEARCH_KEY = 'snapfind_active_search';
const SEARCH_DOC_PREFIX = 'snapfind_search_doc_';

class MemoryService {
  constructor() {
    this.memoryCache = new Map();
  }

  /**
   * Generates a collision-resistant unique search session identifier
   * @returns {string}
   */
  generateSearchId() {
    const time = Date.now().toString(36);
    const rand = Math.random().toString(36).substring(2, 8);
    return `srch_${time}_${rand}`;
  }

  /**
   * Initializes or updates an authoritative search document
   * @param {Object} payload
   * @returns {Object} Full search document
   */
  initSearchSession({
    searchId = null,
    imageUrl,
    queryName = '',
    detectedAttributes = null,
    queryEmbedding = null,
    initialFilters = null,
    initialSort = 'best_match'
  }) {
    const id = searchId || this.generateSearchId();
    const now = Date.now();

    const productTypeGroup = detectedAttributes
      ? detectProductGroup(detectedAttributes.productType, detectedAttributes.category, detectedAttributes.visualDescription)
      : null;

    const defaultFilters = {
      category: detectedAttributes?.category || null,
      productTypeGroup: productTypeGroup,
      colors: [],
      materials: [],
      styles: [],
      minScore: 0,
      maxPrice: null
    };

    const searchDoc = {
      searchId: id,
      imageUrl: imageUrl || '',
      queryName: queryName || '',
      detectedAttributes: detectedAttributes || null,
      queryEmbedding: queryEmbedding || null,
      currentFilters: initialFilters ? { ...defaultFilters, ...initialFilters } : defaultFilters,
      currentSort: initialSort || 'best_match',
      messages: [
        {
          id: `msg_welcome_${now}`,
          role: 'assistant',
          content: 'I analyzed your photo and found matching products. Tell me how you would like to refine your search (e.g., "Same but black", "Under NGN 25k", "Show cheaper ones").',
          timestamp: now
        }
      ],
      history: [],
      createdAt: now,
      updatedAt: now
    };

    this.saveSearchState(id, searchDoc);
    this.setActiveSearchId(id);

    return searchDoc;
  }

  /**
   * Gets the active search session ID from URL query parameters or sessionStorage
   * @returns {string|null}
   */
  getActiveSearchId() {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlSearchId = urlParams.get('searchId');
      if (urlSearchId) return urlSearchId;
    }

    const sessionData = Storage.getSession(ACTIVE_SEARCH_KEY);
    return sessionData?.searchId || null;
  }

  /**
   * Sets the active search ID in sessionStorage and local pointer
   * @param {string} searchId
   */
  setActiveSearchId(searchId) {
    if (!searchId) return;
    const existing = Storage.getSession(ACTIVE_SEARCH_KEY) || {};
    Storage.setSession(ACTIVE_SEARCH_KEY, {
      ...existing,
      searchId,
      lastActive: Date.now()
    });
  }

  /**
   * Retrieves authoritative search state from cache, session, local store, or Firestore
   * @param {string} searchId
   * @returns {Object|null}
   */
  getSearchState(searchId) {
    const targetId = searchId || this.getActiveSearchId();
    if (!targetId) return null;

    // 1. In-memory hot cache
    if (this.memoryCache.has(targetId)) {
      return this.memoryCache.get(targetId);
    }

    // 2. Local storage document
    const localDoc = Storage.get(`${SEARCH_DOC_PREFIX}${targetId}`);
    if (localDoc && localDoc.searchId === targetId) {
      this.memoryCache.set(targetId, localDoc);
      return localDoc;
    }

    // 3. Fallback to active session search object
    const activeSession = Storage.getSession(ACTIVE_SEARCH_KEY);
    if (activeSession && (activeSession.searchId === targetId || !targetId)) {
      const recoveredDoc = {
        searchId: activeSession.searchId || targetId,
        imageUrl: activeSession.imageUrl || '',
        queryName: activeSession.queryName || '',
        detectedAttributes: activeSession.detectedAttributes || null,
        queryEmbedding: activeSession.queryEmbedding || null,
        currentFilters: activeSession.currentFilters || {
          category: activeSession.detectedAttributes?.category || null,
          productTypeGroup: activeSession.detectedAttributes ? detectProductGroup(activeSession.detectedAttributes.productType, activeSession.detectedAttributes.category) : null,
          colors: [],
          materials: [],
          styles: [],
          minScore: 0,
          maxPrice: null
        },
        currentSort: activeSession.currentSort || 'best_match',
        messages: activeSession.messages || [
          {
            id: `msg_welcome_${Date.now()}`,
            role: 'assistant',
            content: 'How can I refine these visual discoveries for you?',
            timestamp: Date.now()
          }
        ],
        history: activeSession.history || [],
        createdAt: activeSession.timestamp || Date.now(),
        updatedAt: Date.now()
      };

      // Store directly in memoryCache and persistent store without recursive saveSearchState
      this.memoryCache.set(recoveredDoc.searchId, recoveredDoc);
      Storage.set(`${SEARCH_DOC_PREFIX}${recoveredDoc.searchId}`, recoveredDoc);
      return recoveredDoc;
    }

    return null;
  }

  /**
   * Persists updated search state to memory, session, local store, and remote backend
   * @param {string} searchId
   * @param {Object} updates
   * @returns {Object} Updated full document
   */
  saveSearchState(searchId, updates) {
    if (!searchId) return null;

    // Retrieve directly from cache or storage to prevent recursion
    const existing = this.memoryCache.get(searchId)
      || Storage.get(`${SEARCH_DOC_PREFIX}${searchId}`)
      || {};

    const merged = {
      ...existing,
      ...updates,
      searchId,
      updatedAt: Date.now()
    };

    // Update in-memory cache
    this.memoryCache.set(searchId, merged);

    // Update persistent stores
    Storage.set(`${SEARCH_DOC_PREFIX}${searchId}`, merged);

    const activeSession = Storage.getSession(ACTIVE_SEARCH_KEY) || {};
    if (activeSession.searchId === searchId || !activeSession.searchId) {
      Storage.setSession(ACTIVE_SEARCH_KEY, {
        ...activeSession,
        ...merged
      });
    }

    // Asynchronously synchronize with backend Firestore if available
    this.syncToFirestore(searchId, merged).catch(() => {});

    return merged;
  }

  /**
   * Appends a user or assistant message to the persistent conversation log
   * @param {string} searchId
   * @param {Object} message { role, content, refinementJSON? }
   * @returns {Array} Updated messages list
   */
  addMessage(searchId, { role = 'user', content = '', refinementJSON = null }) {
    const doc = this.getSearchState(searchId);
    if (!doc) return [];

    const newMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      role,
      content: content.trim(),
      refinementJSON: refinementJSON || null,
      timestamp: Date.now()
    };

    const messages = Array.isArray(doc.messages) ? [...doc.messages, newMessage] : [newMessage];
    this.saveSearchState(searchId, { messages });
    return messages;
  }

  /**
   * Gets conversation message history
   * @param {string} searchId
   * @returns {Array}
   */
  getMessages(searchId) {
    const doc = this.getSearchState(searchId);
    return doc?.messages || [];
  }

  /**
   * Records a filter state transition in search history
   * @param {string} searchId
   * @param {Object} historyItem
   */
  recordHistory(searchId, historyItem) {
    const doc = this.getSearchState(searchId);
    if (!doc) return;

    const historyEntry = {
      id: `hist_${Date.now()}`,
      timestamp: Date.now(),
      ...historyItem
    };

    const history = Array.isArray(doc.history) ? [...doc.history, historyEntry] : [historyEntry];
    this.saveSearchState(searchId, { history });
  }

  /**
   * Updates active search filters and sort order in persistent state and records history
   * @param {string} searchId
   * @param {Object} newFilters
   * @param {string} [newSort]
   * @param {string} [trigger]
   * @returns {Object} Updated full document
   */
  updateSearchFilters(searchId, newFilters, newSort = null, trigger = 'refinement') {
    const doc = this.getSearchState(searchId);
    if (!doc) return null;

    const previousFilters = { ...doc.currentFilters };
    const currentFilters = { ...doc.currentFilters, ...newFilters };
    const currentSort = newSort || doc.currentSort;

    // Record filter change history
    this.recordHistory(searchId, {
      trigger,
      previousFilters,
      updatedFilters: currentFilters,
      sort: currentSort
    });

    return this.saveSearchState(searchId, {
      currentFilters,
      currentSort
    });
  }

  /**
   * Background synchronization with Cloud Firestore
   */
  async syncToFirestore(searchId, doc) {
    try {
      if (typeof window !== 'undefined' && window.firebase && window.firebase.firestore) {
        const db = window.firebase.firestore();
        await db.collection('searches').doc(searchId).set({
          ...doc,
          updatedAt: new Date()
        }, { merge: true });
      }
    } catch (e) {
      // Non-blocking in offline or unconfigured environments
    }
  }

  /**
   * Resets active search state
   */
  clearActiveSearch() {
    const active = this.getActiveSearchId();
    if (active) {
      this.memoryCache.delete(active);
    }
    Storage.removeSession(ACTIVE_SEARCH_KEY);
  }
}

export const memoryService = new MemoryService();

