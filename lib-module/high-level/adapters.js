import { fromBase64, toBase64 } from '../bytes.js';
import { StorageError } from '../errors.js';
import { cacheDelete, cacheGet, cacheKeys, cachePut } from '../low-level/cache-storage.js';
import { webArea, webKeys } from '../low-level/web-storage.js';
const BASE64_MARK = 'gzip;base64,';
export class WebStorageAdapter {
    constructor(area, prefix) {
        this.area = area;
        this.prefix = prefix;
    }
    async write(key, payload) {
        webArea(this.area).setItem(this.prefix + key, typeof payload === 'string' ? payload : BASE64_MARK + toBase64(payload));
    }
    async read(key) {
        const text = webArea(this.area).getItem(this.prefix + key);
        if (text === null)
            return undefined;
        return text.startsWith(BASE64_MARK) ? fromBase64(text.slice(BASE64_MARK.length)) : text;
    }
    async has(key) {
        return webArea(this.area).getItem(this.prefix + key) !== null;
    }
    async delete(key) {
        webArea(this.area).removeItem(this.prefix + key);
    }
    async keys() {
        return webKeys(webArea(this.area), this.prefix).map(key => key.slice(this.prefix.length));
    }
}
export class IndexedDbAdapter {
    constructor(access, database, store) {
        this.access = access;
        this.database = database;
        this.store = store;
    }
    async write(key, payload) {
        await this.access.createStore(this.database, this.store);
        await this.access.put(this.database, this.store, key, payload);
    }
    async read(key) {
        const value = await this.access.get(this.database, this.store, key);
        if (value === undefined || typeof value === 'string')
            return value;
        if (value instanceof Uint8Array)
            return value;
        throw new StorageError('INVALID_DATA', `"${key}" was not written by the save blocks.`);
    }
    has(key) {
        return this.access.has(this.database, this.store, key);
    }
    delete(key) {
        return this.access.delete(this.database, this.store, key);
    }
    keys() {
        return this.access.keys(this.database, this.store);
    }
}
export class CacheAdapter {
    constructor(cache) {
        this.cache = cache;
    }
    write(key, payload) {
        return cachePut(this.cache, key, payload);
    }
    async read(key) {
        const response = await cacheGet(this.cache, key);
        return response && new Uint8Array(await response.arrayBuffer());
    }
    async has(key) {
        return (await cacheGet(this.cache, key)) !== undefined;
    }
    delete(key) {
        return cacheDelete(this.cache, key);
    }
    keys() {
        return cacheKeys(this.cache);
    }
}
const EXTENSIONS = ['.json', '.json.gz'];
export class FileAdapter {
    constructor(files, root, folder) {
        this.files = files;
        this.root = root;
        this.folder = folder;
    }
    async write(key, payload) {
        if (this.files.isSingleFile(this.root))
            return this.files.write(this.root, '', payload);
        const [plain, compressed] = this.paths(key);
        const [target, stale] = typeof payload === 'string' ? [plain, compressed] : [compressed, plain];
        await this.files.write(this.root, target, payload);
        // The format setting may have changed since the last save of this name.
        await this.files.delete(this.root, stale);
    }
    async read(key) {
        let newest;
        for (const path of this.candidates(key)) {
            const file = await this.files.read(this.root, path);
            // Both can exist only when a format change was interrupted; the later save wins.
            if (file && (!newest || file.lastModified >= newest.lastModified))
                newest = file;
        }
        if (!newest || (newest.size === 0 && this.files.isSingleFile(this.root)))
            return undefined;
        return new Uint8Array(await newest.arrayBuffer());
    }
    async has(key) {
        if (this.files.isSingleFile(this.root))
            return (await this.read(key)) !== undefined;
        for (const path of this.candidates(key))
            if (await this.files.exists(this.root, path))
                return true;
        return false;
    }
    async delete(key) {
        if (this.files.isSingleFile(this.root))
            return this.files.write(this.root, '', '');
        for (const path of this.candidates(key))
            await this.files.delete(this.root, path);
    }
    async keys() {
        if (this.files.isSingleFile(this.root))
            return [];
        if (!(await this.files.exists(this.root, this.folder)))
            return [];
        const keys = (await this.files.list(this.root, this.folder)).flatMap(name => {
            const extension = EXTENSIONS.find(suffix => name.endsWith(suffix));
            return extension ? [decodeFileName(name.slice(0, -extension.length))] : [];
        });
        return [...new Set(keys)].sort();
    }
    candidates(key) {
        return this.files.isSingleFile(this.root) ? [''] : this.paths(key);
    }
    paths(key) {
        const path = `${this.folder}/${encodeFileName(key)}`;
        return [path + EXTENSIONS[0], path + EXTENSIONS[1]];
    }
}
const percent = (character) => `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`;
/** Keeps readable names, Japanese included, and escapes what a file system rejects. */
export function encodeFileName(key) {
    return key
        // eslint-disable-next-line no-control-regex
        .replace(/[\\/:*?"<>|%\u0000-\u001f\u007f]/gu, percent)
        .replace(/^\./u, percent)
        // Windows reserves these device names even with an extension.
        .replace(/^(?:con|prn|aux|nul|com\d|lpt\d)(?=$|\.)/iu, name => percent(name) + name.slice(1));
}
export function decodeFileName(name) {
    return name.replace(/%([0-9a-f]{2})/giu, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}
