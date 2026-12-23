import { unavailable } from '../errors.js';
// Cache keys must be HTTP URLs. The reserved .invalid domain never resolves, and a query
// parameter keeps keys such as ".." that a URL path would normalize away.
const KEY_BASE = 'https://turbowarp-browser-storage.invalid/?key=';
function cacheStorage() {
    const value = globalThis.caches;
    if (!value)
        throw unavailable('Cache API');
    return value;
}
/** Opening a cache creates it, so reads look for it first. */
async function existing(name) {
    return (await cacheStorage().has(name)) ? cacheStorage().open(name) : undefined;
}
const toUrl = (key) => KEY_BASE + encodeURIComponent(key);
export async function cachePut(name, key, body) {
    await (await cacheStorage().open(name)).put(toUrl(key), new Response(body));
}
export async function cacheGet(name, key) {
    return (await existing(name))?.match(toUrl(key));
}
export async function cacheDelete(name, key) {
    await (await existing(name))?.delete(toUrl(key));
}
export async function cacheKeys(name) {
    const requests = (await (await existing(name))?.keys()) ?? [];
    return requests
        .filter(({ url }) => url.startsWith(KEY_BASE))
        .map(({ url }) => decodeURIComponent(url.slice(KEY_BASE.length)))
        .sort();
}
export async function cacheDrop(name) {
    await cacheStorage().delete(name);
}
