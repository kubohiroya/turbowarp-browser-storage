import {gunzip, gzip, isGzip} from '../bytes.js';
import {StorageError, requireText} from '../errors.js';
import {KeyedQueue} from '../keyed-queue.js';
import type {StorageAdapter} from './adapters.js';
import {decodeItem, encodeItem, type SavedItem} from './serialization.js';

export type SaveFormat = 'json' | 'pretty' | 'gzip';

interface NamedStorage {
  adapter: StorageAdapter;
  settings: Record<string, string>;
  format: SaveFormat;
}

/** Named storages: which low-level API each uses, and how items are written to it. */
export class StorageRegistry {
  private readonly storages = new Map<string, NamedStorage>();
  private readonly queue = new KeyedQueue();

  public define(name: string, settings: Record<string, string>, adapter: StorageAdapter): void {
    requireText(name, 'The storage name');
    this.storages.set(name, {adapter, settings, format: this.storages.get(name)?.format ?? 'json'});
  }

  public setFormat(name: string, format: string): void {
    if (format !== 'json' && format !== 'pretty' && format !== 'gzip') {
      throw new StorageError('INVALID_ARGUMENT', `Unknown format: ${format}`);
    }
    this.require(name).format = format;
  }

  public settings(name: string): Record<string, string> {
    const {settings, format} = this.require(name);
    return {...settings, format};
  }

  public clear(): void {
    this.storages.clear();
  }

  public save(name: string, key: string, item: SavedItem): Promise<void> {
    const {adapter, format} = this.require(name);
    // Encoded now: later blocks may change the data while an earlier save is still waiting.
    const text = encodeItem(item, format === 'pretty');
    return this.exclusive(name, key, async () => adapter.write(key, format === 'gzip' ? await gzip(text) : text));
  }

  public load(name: string, key: string): Promise<SavedItem> {
    const {adapter} = this.require(name);
    return this.exclusive(name, key, async () => {
      const payload = await adapter.read(key);
      if (payload === undefined) throw new StorageError('NOT_FOUND', `"${key}" is not saved in "${name}".`);
      if (typeof payload === 'string') return decodeItem(payload);
      return decodeItem(isGzip(payload) ? await gunzip(payload) : new TextDecoder().decode(payload));
    });
  }

  public has(name: string, key: string): Promise<boolean> {
    const {adapter} = this.require(name);
    return this.exclusive(name, key, () => adapter.has(key));
  }

  public delete(name: string, key: string): Promise<void> {
    const {adapter} = this.require(name);
    return this.exclusive(name, key, () => adapter.delete(key));
  }

  public async keys(name: string): Promise<string[]> {
    return (await this.require(name).adapter.keys()).sort();
  }

  /** Keeps overlapping saves and loads of one item in the order the scripts started them. */
  private exclusive<T>(name: string, key: string, operation: () => Promise<T>): Promise<T> {
    requireText(key, 'The saved name');
    return this.queue.run(JSON.stringify([name, key]), operation);
  }

  private require(name: string): NamedStorage {
    const storage = this.storages.get(name);
    if (!storage) throw new StorageError('STORAGE_NOT_SET_UP', `Run a set up storage block for "${name}" first.`);
    return storage;
  }
}
