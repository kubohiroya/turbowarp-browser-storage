import { StorageError, errorName, requireText, unavailable } from '../errors.js';
import { KeyedQueue } from '../keyed-queue.js';
import { writeOpfsInWorker } from './opfs-worker.js';
export const PRIVATE_ROOT = 'opfs';
const HANDLE_DATABASE = 'turbowarp-browser-storage-handles';
const HANDLE_STORE = 'handles';
/** OPFS and folders chosen by the user, addressed the same way: a root name and a path. */
export class FileStorage {
    constructor(database, prompt, text) {
        this.database = database;
        this.prompt = prompt;
        this.text = text;
        this.roots = new Map();
        this.queue = new KeyedQueue();
    }
    static pickersAvailable() {
        const host = globalThis;
        return Boolean(host.showDirectoryPicker && host.showOpenFilePicker && host.showSaveFilePicker);
    }
    isOpen(root) {
        return root === PRIVATE_ROOT ? privateStorageAvailable() : this.roots.has(root);
    }
    isSingleFile(root) {
        return this.roots.get(root)?.kind === 'file';
    }
    closeAll() {
        this.roots.clear();
    }
    async chooseFolder(root) {
        requireChosenName(root);
        const host = globalThis;
        if (!host.showDirectoryPicker)
            throw unavailable('The folder picker');
        this.roots.set(root, await this.prompt.run(this.text.chooseFolder(root), () => host.showDirectoryPicker({ mode: 'readwrite' })));
    }
    async chooseFile(root, mode, suggestedName) {
        requireChosenName(root);
        if (mode !== 'open' && mode !== 'save')
            throw new StorageError('INVALID_ARGUMENT', `Unknown picker mode: ${mode}`);
        const host = globalThis;
        if (!host.showOpenFilePicker || !host.showSaveFilePicker)
            throw unavailable('The file picker');
        const handle = await this.prompt.run(this.text.chooseFile(root), async () => mode === 'save'
            ? host.showSaveFilePicker(suggestedName ? { suggestedName } : {})
            : (await host.showOpenFilePicker())[0]);
        if (handle)
            this.roots.set(root, handle);
    }
    async remember(root) {
        const handle = this.chosen(root);
        await this.database.createStore(HANDLE_DATABASE, HANDLE_STORE);
        await this.database.put(HANDLE_DATABASE, HANDLE_STORE, root, handle);
    }
    async restore(root) {
        requireChosenName(root);
        const handle = (await this.database.get(HANDLE_DATABASE, HANDLE_STORE, root));
        if (!handle)
            throw new StorageError('NOT_FOUND', `No remembered folder or file is named "${root}".`);
        await this.ensurePermission(root, handle, 'readwrite');
        this.roots.set(root, handle);
    }
    async forget(root) {
        requireChosenName(root);
        this.roots.delete(root);
        await this.database.delete(HANDLE_DATABASE, HANDLE_STORE, root);
    }
    write(root, path, body) {
        return this.exclusive(root, path, segments => this.writeUnlocked(root, segments, body, false));
    }
    append(root, path, body) {
        return this.exclusive(root, path, segments => this.writeUnlocked(root, segments, body, true));
    }
    /** Waits for writes to the same path that started earlier. Returns undefined when missing. */
    read(root, path) {
        return this.exclusive(root, path, segments => missingAsUndefined(async () => {
            const handle = await this.fileHandle(root, segments, false, 'read');
            return handle.getFile();
        }));
    }
    exists(root, path) {
        return this.exclusive(root, path, async (segments) => {
            const base = await this.base(root, 'read');
            if (base.kind === 'file' || segments.length === 0)
                return true;
            const found = await missingAsUndefined(async () => {
                const parent = await walk(base, segments.slice(0, -1), false);
                const name = segments.at(-1);
                try {
                    return await parent.getFileHandle(name);
                }
                catch (error) {
                    if (errorName(error) !== 'TypeMismatchError')
                        throw error;
                    return parent.getDirectoryHandle(name);
                }
            });
            return found !== undefined;
        });
    }
    async list(root, path) {
        const folder = await walk(await this.folder(root, 'read'), parsePath(path), false);
        const names = [];
        for await (const [name, handle] of folder.entries()) {
            names.push(handle.kind === 'directory' ? `${name}/` : name);
        }
        return names.sort();
    }
    async createFolder(root, path) {
        await walk(await this.folder(root, 'readwrite'), parsePath(path), true);
    }
    /** Never recursive: ROOT may be a real folder of the user. A missing entry is not an error. */
    delete(root, path) {
        return this.exclusive(root, path, async (segments) => {
            const name = segments.at(-1);
            if (name === undefined)
                throw new StorageError('INVALID_PATH', 'Name the file or folder to delete.');
            const folder = await this.folder(root, 'readwrite');
            await missingAsUndefined(async () => (await walk(folder, segments.slice(0, -1), false)).removeEntry(name));
        });
    }
    exclusive(root, path, operation) {
        const segments = parsePath(path);
        return this.queue.run(JSON.stringify([root, ...segments]), () => operation(segments));
    }
    async writeUnlocked(root, segments, body, append) {
        const handle = await this.fileHandle(root, segments, true, 'readwrite');
        if (typeof handle.createWritable !== 'function') {
            // Safari before 26 can write OPFS files only through a worker.
            if (root !== PRIVATE_ROOT)
                throw unavailable('Writing to chosen files');
            return writeOpfsInWorker(segments, body, append);
        }
        const writable = await handle.createWritable({ keepExistingData: append });
        try {
            if (append)
                await writable.seek((await handle.getFile()).size);
            await writable.write(body);
        }
        catch (error) {
            // Discards the temporary copy, so the previous contents stay intact.
            await writable.abort().catch(() => undefined);
            throw error;
        }
        await writable.close();
    }
    async fileHandle(root, segments, create, mode) {
        const base = await this.base(root, mode);
        if (base.kind === 'file') {
            if (segments.length > 0)
                throw new StorageError('INVALID_PATH', `"${root}" is a single file. Leave the path empty.`);
            return base;
        }
        const name = segments.at(-1);
        if (name === undefined)
            throw new StorageError('INVALID_PATH', 'The path must name a file.');
        return (await walk(base, segments.slice(0, -1), create)).getFileHandle(name, { create });
    }
    async folder(root, mode) {
        const base = await this.base(root, mode);
        if (base.kind === 'file')
            throw new StorageError('INVALID_PATH', `"${root}" is a file, not a folder.`);
        return base;
    }
    async base(root, mode) {
        if (root === PRIVATE_ROOT) {
            if (!privateStorageAvailable())
                throw unavailable('The private file system');
            return navigator.storage.getDirectory();
        }
        const handle = this.chosen(root);
        await this.ensurePermission(root, handle, mode);
        return handle;
    }
    chosen(root) {
        const handle = this.roots.get(root);
        if (!handle)
            throw new StorageError('ROOT_NOT_OPEN', `No folder or file is open as "${root}".`);
        return handle;
    }
    async ensurePermission(root, handle, mode) {
        const permissioned = handle;
        if (!permissioned.queryPermission || !permissioned.requestPermission)
            return;
        let state = await permissioned.queryPermission({ mode });
        if (state === 'prompt') {
            state = await this.prompt.run(this.text.permission(root), () => permissioned.requestPermission({ mode }));
        }
        if (state !== 'granted')
            throw new StorageError('PERMISSION_DENIED', `Access to "${root}" was not allowed.`);
    }
}
export function privateStorageAvailable() {
    return typeof globalThis.navigator?.storage?.getDirectory === 'function';
}
export function parsePath(path) {
    const segments = path.split('/').filter(segment => segment !== '');
    if (segments.some(segment => segment === '.' || segment === '..')) {
        throw new StorageError('INVALID_PATH', 'Paths must not contain "." or ".." segments.');
    }
    return segments;
}
async function walk(folder, segments, create) {
    let current = folder;
    for (const segment of segments)
        current = await current.getDirectoryHandle(segment, { create });
    return current;
}
async function missingAsUndefined(operation) {
    try {
        return await operation();
    }
    catch (error) {
        if (errorName(error) === 'NotFoundError')
            return undefined;
        throw error;
    }
}
function requireChosenName(root) {
    requireText(root, 'The folder or file name');
    if (root === PRIVATE_ROOT) {
        throw new StorageError('INVALID_ARGUMENT', `"${PRIVATE_ROOT}" always means the private file system. Use another name.`);
    }
}
