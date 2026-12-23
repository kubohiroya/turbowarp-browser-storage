import {fromBase64, toBase64, type Bytes} from '../bytes.js';
import {StorageError} from '../errors.js';
import {cacheDelete, cacheGet, cacheKeys, cachePut} from '../low-level/cache-storage.js';
import type {FileStorage} from '../low-level/file-storage.js';
import type {IndexedDbAccess} from '../low-level/indexed-db.js';
import {webArea, webKeys, type WebArea} from '../low-level/web-storage.js';

/** JSON is stored as text so other tools can read it; compressed data is stored as bytes. */
export type Payload = string | Bytes;

/** The only contract between the high-level blocks and a low-level storage API. */
export interface StorageAdapter {
  write(key: string, payload: Payload): Promise<void>;
  read(key: string): Promise<Payload | undefined>;
  has(key: string): Promise<boolean>;
  delete(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

const BASE64_MARK = 'gzip;base64,';

export class WebStorageAdapter implements StorageAdapter {
  public constructor(private readonly area: WebArea, private readonly prefix: string) {}

  public async write(key: string, payload: Payload): Promise<void> {
    webArea(this.area).setItem(this.prefix + key, typeof payload === 'string' ? payload : BASE64_MARK + toBase64(payload));
  }

  public async read(key: string): Promise<Payload | undefined> {
    const text = webArea(this.area).getItem(this.prefix + key);
    if (text === null) return undefined;
    return text.startsWith(BASE64_MARK) ? fromBase64(text.slice(BASE64_MARK.length)) : text;
  }

  public async has(key: string): Promise<boolean> {
    return webArea(this.area).getItem(this.prefix + key) !== null;
  }

  public async delete(key: string): Promise<void> {
    webArea(this.area).removeItem(this.prefix + key);
  }

  public async keys(): Promise<string[]> {
    return webKeys(webArea(this.area), this.prefix).map(key => key.slice(this.prefix.length));
  }
}

export class IndexedDbAdapter implements StorageAdapter {
  public constructor(
    private readonly access: IndexedDbAccess,
    private readonly database: string,
    private readonly store: string
  ) {}

  public async write(key: string, payload: Payload): Promise<void> {
    await this.access.createStore(this.database, this.store);
    await this.access.put(this.database, this.store, key, payload);
  }

  public async read(key: string): Promise<Payload | undefined> {
    const value = await this.access.get(this.database, this.store, key);
    if (value === undefined || typeof value === 'string') return value;
    if (value instanceof Uint8Array) return value as Bytes;
    throw new StorageError('INVALID_DATA', `"${key}" was not written by the save blocks.`);
  }

  public has(key: string): Promise<boolean> {
    return this.access.has(this.database, this.store, key);
  }

  public delete(key: string): Promise<void> {
    return this.access.delete(this.database, this.store, key);
  }

  public keys(): Promise<string[]> {
    return this.access.keys(this.database, this.store);
  }
}

export class CacheAdapter implements StorageAdapter {
  public constructor(private readonly cache: string) {}

  public write(key: string, payload: Payload): Promise<void> {
    return cachePut(this.cache, key, payload);
  }

  public async read(key: string): Promise<Payload | undefined> {
    const response = await cacheGet(this.cache, key);
    return response && new Uint8Array(await response.arrayBuffer());
  }

  public async has(key: string): Promise<boolean> {
    return (await cacheGet(this.cache, key)) !== undefined;
  }

  public delete(key: string): Promise<void> {
    return cacheDelete(this.cache, key);
  }

  public keys(): Promise<string[]> {
    return cacheKeys(this.cache);
  }
}

const EXTENSIONS = ['.json', '.json.gz'] as const;

export class FileAdapter implements StorageAdapter {
  public constructor(
    private readonly files: FileStorage,
    private readonly root: string,
    private readonly folder: string
  ) {}

  public async write(key: string, payload: Payload): Promise<void> {
    if (this.files.isSingleFile(this.root)) return this.files.write(this.root, '', payload);
    const [plain, compressed] = this.paths(key);
    const [target, stale] = typeof payload === 'string' ? [plain, compressed] : [compressed, plain];
    await this.files.write(this.root, target, payload);
    // The format setting may have changed since the last save of this name.
    await this.files.delete(this.root, stale);
  }

  public async read(key: string): Promise<Payload | undefined> {
    let newest: File | undefined;
    for (const path of this.candidates(key)) {
      const file = await this.files.read(this.root, path);
      // Both can exist only when a format change was interrupted; the later save wins.
      if (file && (!newest || file.lastModified >= newest.lastModified)) newest = file;
    }
    if (!newest || (newest.size === 0 && this.files.isSingleFile(this.root))) return undefined;
    return new Uint8Array(await newest.arrayBuffer());
  }

  public async has(key: string): Promise<boolean> {
    if (this.files.isSingleFile(this.root)) return (await this.read(key)) !== undefined;
    for (const path of this.candidates(key)) if (await this.files.exists(this.root, path)) return true;
    return false;
  }

  public async delete(key: string): Promise<void> {
    if (this.files.isSingleFile(this.root)) return this.files.write(this.root, '', '');
    for (const path of this.candidates(key)) await this.files.delete(this.root, path);
  }

  public async keys(): Promise<string[]> {
    if (this.files.isSingleFile(this.root)) return [];
    if (!(await this.files.exists(this.root, this.folder))) return [];
    const keys = (await this.files.list(this.root, this.folder)).flatMap(name => {
      const extension = EXTENSIONS.find(suffix => name.endsWith(suffix));
      return extension ? [decodeFileName(name.slice(0, -extension.length))] : [];
    });
    return [...new Set(keys)].sort();
  }

  private candidates(key: string): readonly string[] {
    return this.files.isSingleFile(this.root) ? [''] : this.paths(key);
  }

  private paths(key: string): [string, string] {
    const path = `${this.folder}/${encodeFileName(key)}`;
    return [path + EXTENSIONS[0], path + EXTENSIONS[1]];
  }
}

const percent = (character: string) => `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`;

/** Keeps readable names, Japanese included, and escapes what a file system rejects. */
export function encodeFileName(key: string): string {
  return key
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|%\u0000-\u001f\u007f]/gu, percent)
    .replace(/^\./u, percent)
    // Windows reserves these device names even with an extension.
    .replace(/^(?:con|prn|aux|nul|com\d|lpt\d)(?=$|\.)/iu, name => percent(name) + name.slice(1));
}

export function decodeFileName(name: string): string {
  return name.replace(/%([0-9a-f]{2})/giu, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));
}
