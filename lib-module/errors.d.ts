/** Stable codes: projects compare them, so changing one is a breaking change. */
export type StorageErrorCode = 'API_UNAVAILABLE' | 'CANCELLED' | 'CLOUD_VARIABLE' | 'DATABASE_BLOCKED' | 'FOLDER_NOT_EMPTY' | 'INVALID_ARGUMENT' | 'INVALID_DATA' | 'INVALID_PATH' | 'KIND_MISMATCH' | 'NOT_FOUND' | 'PERMISSION_DENIED' | 'QUOTA_EXCEEDED' | 'ROOT_NOT_OPEN' | 'STORAGE_FAILURE' | 'STORAGE_NOT_SET_UP' | 'STORE_NOT_FOUND' | 'STRUCTURED_DATA_FAILED' | 'STRUCTURED_DATA_UNAVAILABLE' | 'UNSUPPORTED_VALUE' | 'UNSUPPORTED_VERSION' | 'VARIABLE_NOT_FOUND';
export declare class StorageError extends Error {
    readonly code: StorageErrorCode;
    constructor(code: StorageErrorCode, message: string);
}
export declare function errorName(error: unknown): string;
export declare function toStorageError(error: unknown): StorageError;
export declare function requireText(value: string, label: string): string;
export declare function unavailable(api: string): StorageError;
