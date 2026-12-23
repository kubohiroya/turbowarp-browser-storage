import {StorageError, unavailable} from '../errors.js';
import {KeyedQueue} from '../keyed-queue.js';

const BLOCKED_TIMEOUT_MS = 5000;

/**
 * Each operation opens and closes its own connection. A connection kept open here
 * would block store creation in another tab, and there is no block for closing one.
 */
export class IndexedDbAccess {
  private readonly queue = new KeyedQueue();

  public createStore(database: string, store: string): Promise<void> {
    // Two upgrades computed from the same version would otherwise race.
    return this.queue.run(database, async () => {
      const current = await openDatabase(database, 'create');
      if (current === undefined) return;
      const exists = current.objectStoreNames.contains(store);
      const next = current.version + 1;
      current.close();
      if (exists) return;
      const upgraded = await openDatabase(database, {version: next, store});
      upgraded?.close();
    });
  }

  public async put(database: string, store: string, key: string, value: unknown): Promise<void> {
    await this.transact(database, store, 'readwrite', objectStore => objectStore.put(value, key), true);
  }

  public get(database: string, store: string, key: string): Promise<unknown> {
    return this.transact(database, store, 'readonly', objectStore => objectStore.get(key));
  }

  public async has(database: string, store: string, key: string): Promise<boolean> {
    return (await this.transact(database, store, 'readonly', objectStore => objectStore.getKey(key))) !== undefined;
  }

  public async delete(database: string, store: string, key: string): Promise<void> {
    await this.transact(database, store, 'readwrite', objectStore => objectStore.delete(key));
  }

  public async clear(database: string, store: string): Promise<void> {
    await this.transact(database, store, 'readwrite', objectStore => objectStore.clear());
  }

  public async keys(database: string, store: string): Promise<string[]> {
    const keys = await this.transact(database, store, 'readonly', objectStore => objectStore.getAllKeys());
    return (keys ?? []).filter((key): key is string => typeof key === 'string');
  }

  public async stores(database: string): Promise<string[]> {
    const connection = await openDatabase(database, 'existing');
    if (!connection) return [];
    const names = [...connection.objectStoreNames];
    connection.close();
    return names;
  }

  public deleteDatabase(database: string): Promise<void> {
    return this.queue.run(database, () => settle(factory().deleteDatabase(database), () => undefined));
  }

  /** Returns undefined for a missing database or store unless `required` is set. */
  private async transact<T>(
    database: string,
    store: string,
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
    required = false
  ): Promise<T | undefined> {
    const connection = await openDatabase(database, 'existing');
    try {
      if (!connection?.objectStoreNames.contains(store)) {
        if (!required) return undefined;
        throw new StorageError('STORE_NOT_FOUND', `Store "${store}" does not exist in database "${database}".`);
      }
      const transaction = connection.transaction(store, mode);
      const request = operation(transaction.objectStore(store));
      // A successful request is not durable until its transaction completes.
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error ?? request.error ?? new Error('The transaction was aborted.'));
      });
      return request.result;
    } finally {
      connection?.close();
    }
  }
}

function factory(): IDBFactory {
  const value = globalThis.indexedDB as IDBFactory | undefined;
  if (!value) throw unavailable('IndexedDB');
  return value;
}

async function openDatabase(
  name: string,
  mode: 'existing' | 'create' | {version: number; store: string}
): Promise<IDBDatabase | undefined> {
  const request = typeof mode === 'object' ? factory().open(name, mode.version) : factory().open(name);
  let missing = false;
  request.onupgradeneeded = event => {
    if (typeof mode === 'object') {
      if (!request.result.objectStoreNames.contains(mode.store)) request.result.createObjectStore(mode.store);
    } else if (mode === 'existing' && event.oldVersion === 0) {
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
  } catch (error) {
    if (missing) return undefined;
    throw error;
  }
}

function settle<T, R>(request: IDBOpenDBRequest & IDBRequest<T>, success: (value: T) => R, late?: (value: T) => void): Promise<R> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let expired = false;
    request.onblocked = () => {
      timer ??= setTimeout(() => {
        expired = true;
        reject(new StorageError('DATABASE_BLOCKED', 'Another tab keeps this database open. Close it and try again.'));
      }, BLOCKED_TIMEOUT_MS);
    };
    request.onsuccess = () => {
      clearTimeout(timer);
      if (expired) late?.(request.result);
      else resolve(success(request.result));
    };
    request.onerror = event => {
      event.preventDefault();
      clearTimeout(timer);
      reject(request.error ?? new Error('IndexedDB request failed.'));
    };
  });
}
