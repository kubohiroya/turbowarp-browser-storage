export class StorageError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = 'StorageError';
    }
}
const DOM_CODES = {
    AbortError: 'CANCELLED',
    InvalidModificationError: 'FOLDER_NOT_EMPTY',
    NotAllowedError: 'PERMISSION_DENIED',
    NotFoundError: 'NOT_FOUND',
    QuotaExceededError: 'QUOTA_EXCEEDED',
    SecurityError: 'PERMISSION_DENIED',
    TypeMismatchError: 'INVALID_PATH'
};
export function errorName(error) {
    return typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : '';
}
export function toStorageError(error) {
    if (error instanceof StorageError)
        return error;
    const name = errorName(error);
    const message = error instanceof Error || name ? String(error.message ?? name) : String(error);
    return new StorageError(DOM_CODES[name] ?? 'STORAGE_FAILURE', message || name || 'Unknown storage failure.');
}
export function requireText(value, label) {
    if (value === '')
        throw new StorageError('INVALID_ARGUMENT', `${label} must not be empty.`);
    return value;
}
export function unavailable(api) {
    return new StorageError('API_UNAVAILABLE', `${api} is not available in this browser or page.`);
}
