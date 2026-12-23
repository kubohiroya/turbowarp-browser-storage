import { gunzip, gzip, isGzip } from '../bytes.js';
import { StorageError, requireText } from '../errors.js';
import { KeyedQueue } from '../keyed-queue.js';
import { decodeItem, encodeItem } from './serialization.js';
/** Named storages: which low-level API each uses, and how items are written to it. */
export class StorageRegistry {
    constructor() {
        this.storages = new Map();
        this.queue = new KeyedQueue();
    }
    define(name, settings, adapter) {
        requireText(name, 'The storage name');
        this.storages.set(name, { adapter, settings, format: this.storages.get(name)?.format ?? 'json' });
    }
    setFormat(name, format) {
        if (format !== 'json' && format !== 'pretty' && format !== 'gzip') {
            throw new StorageError('INVALID_ARGUMENT', `Unknown format: ${format}`);
        }
        this.require(name).format = format;
    }
    settings(name) {
        const { settings, format } = this.require(name);
        return { ...settings, format };
    }
    clear() {
        this.storages.clear();
    }
    save(name, key, item) {
        const { adapter, format } = this.require(name);
        // Encoded now: later blocks may change the data while an earlier save is still waiting.
        const text = encodeItem(item, format === 'pretty');
        return this.exclusive(name, key, async () => adapter.write(key, format === 'gzip' ? await gzip(text) : text));
    }
    load(name, key) {
        const { adapter } = this.require(name);
        return this.exclusive(name, key, async () => {
            const payload = await adapter.read(key);
            if (payload === undefined)
                throw new StorageError('NOT_FOUND', `"${key}" is not saved in "${name}".`);
            if (typeof payload === 'string')
                return decodeItem(payload);
            return decodeItem(isGzip(payload) ? await gunzip(payload) : new TextDecoder().decode(payload));
        });
    }
    has(name, key) {
        const { adapter } = this.require(name);
        return this.exclusive(name, key, () => adapter.has(key));
    }
    delete(name, key) {
        const { adapter } = this.require(name);
        return this.exclusive(name, key, () => adapter.delete(key));
    }
    async keys(name) {
        return (await this.require(name).adapter.keys()).sort();
    }
    /** Keeps overlapping saves and loads of one item in the order the scripts started them. */
    exclusive(name, key, operation) {
        requireText(key, 'The saved name');
        return this.queue.run(JSON.stringify([name, key]), operation);
    }
    require(name) {
        const storage = this.storages.get(name);
        if (!storage)
            throw new StorageError('STORAGE_NOT_SET_UP', `Run a set up storage block for "${name}" first.`);
        return storage;
    }
}
