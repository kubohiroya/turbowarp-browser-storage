/** Stable codes: projects compare them, so changing one is a breaking change. */
export type StorageErrorCode =
  | 'API_UNAVAILABLE'
  | 'CANCELLED'
  | 'CLOUD_VARIABLE'
  | 'DATABASE_BLOCKED'
  | 'FOLDER_NOT_EMPTY'
  | 'INVALID_ARGUMENT'
  | 'INVALID_DATA'
  | 'INVALID_PATH'
  | 'KIND_MISMATCH'
  | 'NOT_FOUND'
  | 'PERMISSION_DENIED'
  | 'QUOTA_EXCEEDED'
  | 'ROOT_NOT_OPEN'
  | 'STORAGE_FAILURE'
  | 'STORAGE_NOT_SET_UP'
  | 'STORE_NOT_FOUND'
  | 'STRUCTURED_DATA_FAILED'
  | 'STRUCTURED_DATA_UNAVAILABLE'
  | 'UNSUPPORTED_VALUE'
  | 'UNSUPPORTED_VERSION'
  | 'VARIABLE_NOT_FOUND';

export class StorageError extends Error {
  public constructor(public readonly code: StorageErrorCode, message: string) {
    super(message);
    this.name = 'StorageError';
  }
}

const DOM_CODES: Readonly<Record<string, StorageErrorCode>> = {
  AbortError: 'CANCELLED',
  InvalidModificationError: 'FOLDER_NOT_EMPTY',
  NotAllowedError: 'PERMISSION_DENIED',
  NotFoundError: 'NOT_FOUND',
  QuotaExceededError: 'QUOTA_EXCEEDED',
  SecurityError: 'PERMISSION_DENIED',
  TypeMismatchError: 'INVALID_PATH'
};

export function errorName(error: unknown): string {
  return typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : '';
}

export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  const name = errorName(error);
  const message = error instanceof Error || name ? String((error as {message?: unknown}).message ?? name) : String(error);
  return new StorageError(DOM_CODES[name] ?? 'STORAGE_FAILURE', message || name || 'Unknown storage failure.');
}

export function requireText(value: string, label: string): string {
  if (value === '') throw new StorageError('INVALID_ARGUMENT', `${label} must not be empty.`);
  return value;
}

export function unavailable(api: string): StorageError {
  return new StorageError('API_UNAVAILABLE', `${api} is not available in this browser or page.`);
}
