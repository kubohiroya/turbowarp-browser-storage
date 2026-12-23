import { StorageError, unavailable } from '../errors.js';
import { KeyedQueue } from '../keyed-queue.js';
const BLOCKED_TIMEOUT_MS = 5000;
/**
 * Each operation opens and closes its own connection. A connection kept open here
 * would block store creation in another tab, and there is no block for closing one.
 */
export class IndexedDbAccess {
    constructor() {
        this.queue = new KeyedQueue();
    }
    createStore(database, store) {
        // Two upgrades computed from the same version would otherwise race.
        return this.queue.run(database, async () => {
            const current = await openDatabase(database, 'create');
            if (current === undefined)
                return;
            const exists = current.objectStoreNames.contains(store);
            const next = current.version + 1;
            current.close();
            if (exists)
                return;
            const upgraded = await openDatabase(database, { version: next, store });
            upgraded?.close();
        });
    }
    async put(database, store, key, value) {
        await this.transact(database, store, 'readwrite', objectStore => objectStore.put(value, key), true);
    }
    get(database, store, key) {
        return this.transact(database, store, 'readonly', objectStore => objectStore.get(key));
    }
    async has(database, store, key) {
        return (await this.transact(database, store, 'readonly', objectStore => objectStore.getKey(key))) !== undefined;
    }
    async delete(database, store, key) {
        await this.transact(database, store, 'readwrite', objectStore => objectStore.delete(key));
    }
    async clear(database, store) {
        await this.transact(database, store, 'readwrite', objectStore => objectStore.clear());
    }
    async keys(database, store) {
        const keys = await this.transact(database, store, 'readonly', objectStore => objectStore.getAllKeys());
        return (keys ?? []).filter((key) => typeof key === 'string');
    }
    async stores(database) {
        const connection = await openDatabase(database, 'existing');
        if (!connection)
            return [];
        const names = [...connection.objectStoreNames];
        connection.close();
        return names;
    }
    deleteDatabase(database) {
        return this.queue.run(database, () => settle(factory().deleteDatabase(database), () => undefined));
    }
    /** Returns undefined for a missing database or store unless `required` is set. */
    async transact(database, store, mode, operation, required = false) {
        const connection = await openDatabase(database, 'existing');
        try {
            if (!connection?.objectStoreNames.contains(store)) {
                if (!required)
                    return undefined;
                throw new StorageError('STORE_NOT_FOUND', `Store "${store}" does not exist in database "${database}".`);
            }
            const transaction = connection.transaction(store, mode);
            const request = operation(transaction.objectStore(store));
            // A successful request is not durable until its transaction completes.
            await new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onabort = () => reject(transaction.error ?? request.error ?? new Error('The transaction was aborted.'));
            });
            return request.result;
        }
        finally {
            connection?.close();
        }
    }
}
function factory() {
    const value = globalThis.indexedDB;
    if (!value)
        throw unavailable('IndexedDB');
    return value;
}
async function openDatabase(name, mode) {
    const request = typeof mode === 'object' ? factory().open(name, mode.version) : factory().open(name);
    let missing = false;
    request.onupgradeneeded = event => {
        if (typeof mode === 'object') {
            if (!request.result.objectStoreNames.contains(mode.store))
                request.result.createObjectStore(mode.store);
        }
        else if (mode === 'existing' && event.oldVersion === 0) {
            // Reading must not leave an empty database behind.
            missing = true;
            request.transaction?.abort();
        }
    };
    try {
        return await settle(request, connection => {
            connection.onversionchange = () => connection.close();
            return connection;
        }, connection => connection.close());
    }
    catch (error) {
        if (missing)
            return undefined;
        throw error;
    }
}
function settle(request, success, late) {
    return new Promise((resolve, reject) => {
        let timer;
        let expired = false;
        request.onblocked = () => {
            timer ?? (timer = setTimeout(() => {
                expired = true;
                reject(new StorageError('DATABASE_BLOCKED', 'Another tab keeps this database open. Close it and try again.'));
            }, BLOCKED_TIMEOUT_MS));
        };
        request.onsuccess = () => {
            clearTimeout(timer);
            if (expired)
                late?.(request.result);
            else
                resolve(success(request.result));
        };
        request.onerror = event => {
            event.preventDefault();
            clearTimeout(timer);
            reject(request.error ?? new Error('IndexedDB request failed.'));
        };
    });
}
