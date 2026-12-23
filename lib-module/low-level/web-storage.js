import { StorageError, unavailable } from '../errors.js';
export function webArea(name) {
    if (name !== 'localStorage' && name !== 'sessionStorage') {
        throw new StorageError('INVALID_ARGUMENT', `Unknown Web Storage area: ${name}`);
    }
    // Reading the property throws SecurityError when the user blocks site data.
    const area = globalThis[name];
    if (!area)
        throw unavailable(name);
    return area;
}
export function webKeys(area, prefix) {
    const keys = [];
    for (let index = 0; index < area.length; index += 1) {
        const key = area.key(index);
        if (key?.startsWith(prefix))
            keys.push(key);
    }
    return keys.sort();
}
export function webClear(area, prefix) {
    // The origin's own settings and other projects live in the same area.
    if (prefix === '')
        throw new StorageError('INVALID_ARGUMENT', 'The key prefix must not be empty.');
    for (const key of webKeys(area, prefix))
        area.removeItem(key);
}
