import {unavailable} from '../errors.js';

// Cache keys must be HTTP URLs. The reserved .invalid domain never resolves, and a query
// parameter keeps keys such as ".." that a URL path would normalize away.
const KEY_BASE = 'https://turbowarp-browser-storage.invalid/?key=';

function cacheStorage(): CacheStorage {
  const value = globalThis.caches as CacheStorage | undefined;
  if (!value) throw unavailable('Cache API');
  return value;
}

/** Opening a cache creates it, so reads look for it first. */
async function existing(name: string): Promise<Cache | undefined> {
  return (await cacheStorage().has(name)) ? cacheStorage().open(name) : undefined;
}

const toUrl = (key: string) => KEY_BASE + encodeURIComponent(key);

export async function cachePut(name: string, key: string, body: string | Uint8Array<ArrayBuffer>): Promise<void> {
  await (await cacheStorage().open(name)).put(toUrl(key), new Response(body));
}

export async function cacheGet(name: string, key: string): Promise<Response | undefined> {
  return (await existing(name))?.match(toUrl(key));
}

export async function cacheDelete(name: string, key: string): Promise<void> {
  await (await existing(name))?.delete(toUrl(key));
}

export async function cacheKeys(name: string): Promise<string[]> {
  const requests = (await (await existing(name))?.keys()) ?? [];
  return requests
    .filter(({url}) => url.startsWith(KEY_BASE))
    .map(({url}) => decodeURIComponent(url.slice(KEY_BASE.length)))
    .sort();
}

export async function cacheDrop(name: string): Promise<void> {
  await cacheStorage().delete(name);
}
