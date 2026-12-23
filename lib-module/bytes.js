import { StorageError, unavailable } from './errors.js';
export function toBase64(bytes) {
    let binary = '';
    // Spreading a large array into one call overflows the stack.
    for (let start = 0; start < bytes.length; start += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
    }
    return btoa(binary);
}
export function fromBase64(text) {
    let binary;
    try {
        binary = atob(text);
    }
    catch {
        throw new StorageError('INVALID_DATA', 'The Base64 text is damaged.');
    }
    return Uint8Array.from(binary, character => character.charCodeAt(0));
}
export function parseDataUrl(url) {
    const match = /^data:([^,]*),([\s\S]*)$/u.exec(url);
    if (!match)
        throw new StorageError('INVALID_DATA', 'The value is not a data URL.');
    let body;
    try {
        body = decodeURIComponent(match[2]);
    }
    catch {
        throw new StorageError('INVALID_DATA', 'The data URL is damaged.');
    }
    return /;base64$/iu.test(match[1]) ? fromBase64(body) : new TextEncoder().encode(body);
}
export function compressionAvailable() {
    return typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
}
export async function gzip(text) {
    if (!compressionAvailable())
        throw unavailable('gzip compression');
    return pipe(new Blob([text]), new CompressionStream('gzip'));
}
export async function gunzip(bytes) {
    if (!compressionAvailable())
        throw unavailable('gzip compression');
    try {
        return new TextDecoder().decode(await pipe(new Blob([bytes]), new DecompressionStream('gzip')));
    }
    catch {
        throw new StorageError('INVALID_DATA', 'The compressed data is damaged.');
    }
}
export function isGzip(bytes) {
    return bytes[0] === 0x1f && bytes[1] === 0x8b;
}
async function pipe(source, transform) {
    return new Uint8Array(await new Response(source.stream().pipeThrough(transform)).arrayBuffer());
}
