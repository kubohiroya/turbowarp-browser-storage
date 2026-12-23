export declare function cachePut(name: string, key: string, body: string | Uint8Array<ArrayBuffer>): Promise<void>;
export declare function cacheGet(name: string, key: string): Promise<Response | undefined>;
export declare function cacheDelete(name: string, key: string): Promise<void>;
export declare function cacheKeys(name: string): Promise<string[]>;
export declare function cacheDrop(name: string): Promise<void>;
