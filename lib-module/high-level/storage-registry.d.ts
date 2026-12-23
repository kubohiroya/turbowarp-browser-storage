import type { StorageAdapter } from './adapters.js';
import { type SavedItem } from './serialization.js';
export type SaveFormat = 'json' | 'pretty' | 'gzip';
/** Named storages: which low-level API each uses, and how items are written to it. */
export declare class StorageRegistry {
    private readonly storages;
    private readonly queue;
    define(name: string, settings: Record<string, string>, adapter: StorageAdapter): void;
    setFormat(name: string, format: string): void;
    settings(name: string): Record<string, string>;
    clear(): void;
    save(name: string, key: string, item: SavedItem): Promise<void>;
    load(name: string, key: string): Promise<SavedItem>;
    has(name: string, key: string): Promise<boolean>;
    delete(name: string, key: string): Promise<void>;
    keys(name: string): Promise<string[]>;
    /** Keeps overlapping saves and loads of one item in the order the scripts started them. */
    private exclusive;
    private require;
}
