const CACHE_STORAGE_KEY = 'bs_detector_response_cache_v1';
const LAST_RESPONSE_KEY = 'bs_detector_last_response_v1';
const MAX_CACHED_DOCS = 15;

/**
 * Computes a deterministic SHA-256 hex digest for any string (image base64, raw text, etc.).
 * Falls back to a fast 64-bit FNV-like hash if crypto.subtle is unavailable.
 */
export async function computeContentHash(input) {
  const str = String(input || '');
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(str);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function readCacheMap(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return {};
  try {
    const raw = storage.getItem(CACHE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCacheMap(map, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try {
    const entries = Object.entries(map).sort((a, b) => (b[1]?.savedAt || 0) - (a[1]?.savedAt || 0));
    const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHED_DOCS));
    storage.setItem(CACHE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedAnalysis(hash, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!hash) return null;
  const map = readCacheMap(storage);
  return map[hash]?.analysis || null;
}

export function saveCachedAnalysis(
  hash,
  analysis,
  meta = {},
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!hash || !analysis) return;
  const map = readCacheMap(storage);
  map[hash] = { analysis, savedAt: Date.now(), ...meta };
  writeCacheMap(map, storage);

  if (storage) {
    try {
      storage.setItem(
        LAST_RESPONSE_KEY,
        JSON.stringify({ hash, analysis, savedAt: Date.now(), ...meta })
      );
    } catch {
      // Ignore quota errors
    }
  }
}

export function getLastCachedResponse(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_RESPONSE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
