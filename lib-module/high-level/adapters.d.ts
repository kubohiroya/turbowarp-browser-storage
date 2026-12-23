import { type Bytes } from '../bytes.js';
import type { FileStorage } from '../low-level/file-storage.js';
import type { IndexedDbAccess } from '../low-level/indexed-db.js';
import { type WebArea } from '../low-level/web-storage.js';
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
export declare class WebStorageAdapter implements StorageAdapter {
    private readonly area;
    private readonly prefix;
    constructor(area: WebArea, prefix: string);
    write(key: string, payload: Payload): Promise<void>;
    read(key: string): Promise<Payload | undefined>;
    has(key: string): Promise<boolean>;
    delete(key: string): Promise<void>;
    keys(): Promise<string[]>;
}
export declare class IndexedDbAdapter implements StorageAdapter {
    private readonly access;
    private readonly database;
    private readonly store;
    constructor(access: IndexedDbAccess, database: string, store: string);
    write(key: string, payload: Payload): Promise<void>;
    read(key: string): Promise<Payload | undefined>;
    has(key: string): Promise<boolean>;
    delete(key: string): Promise<void>;
    keys(): Promise<string[]>;
}
export declare class CacheAdapter implements StorageAdapter {
    private readonly cache;
    constructor(cache: string);
    write(key: string, payload: Payload): Promise<void>;
    read(key: string): Promise<Payload | undefined>;
    has(key: string): Promise<boolean>;
    delete(key: string): Promise<void>;
    keys(): Promise<string[]>;
}
export declare class FileAdapter implements StorageAdapter {
    private readonly files;
    private readonly root;
    private readonly folder;
    constructor(files: FileStorage, root: string, folder: string);
    write(key: string, payload: Payload): Promise<void>;
    read(key: string): Promise<Payload | undefined>;
    has(key: string): Promise<boolean>;
    delete(key: string): Promise<void>;
    keys(): Promise<string[]>;
    private candidates;
    private paths;
}
/** Keeps readable names, Japanese included, and escapes what a file system rejects. */
export declare function encodeFileName(key: string): string;
export declare function decodeFileName(name: string): string;
