/**
 * Each operation opens and closes its own connection. A connection kept open here
 * would block store creation in another tab, and there is no block for closing one.
 */
export declare class IndexedDbAccess {
    private readonly queue;
    createStore(database: string, store: string): Promise<void>;
    put(database: string, store: string, key: string, value: unknown): Promise<void>;
    get(database: string, store: string, key: string): Promise<unknown>;
    has(database: string, store: string, key: string): Promise<boolean>;
    delete(database: string, store: string, key: string): Promise<void>;
    clear(database: string, store: string): Promise<void>;
    keys(database: string, store: string): Promise<string[]>;
    stores(database: string): Promise<string[]>;
    deleteDatabase(database: string): Promise<void>;
    /** Returns undefined for a missing database or store unless `required` is set. */
    private transact;
}
