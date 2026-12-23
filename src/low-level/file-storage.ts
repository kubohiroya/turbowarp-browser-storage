import {StorageError, errorName, requireText, unavailable} from '../errors.js';
import {KeyedQueue} from '../keyed-queue.js';
import type {IndexedDbAccess} from './indexed-db.js';
import {writeOpfsInWorker} from './opfs-worker.js';
import type {PromptText, UserPrompt} from './user-prompt.js';

export const PRIVATE_ROOT = 'opfs';
const HANDLE_DATABASE = 'turbowarp-browser-storage-handles';
const HANDLE_STORE = 'handles';

type Handle = FileSystemDirectoryHandle | FileSystemFileHandle;
export type FileBody = string | Uint8Array<ArrayBuffer>;

/** Members that TypeScript's DOM library does not declare. */
interface PermissionedHandle {
  queryPermission?(options: {mode: 'read' | 'readwrite'}): Promise<PermissionState>;
  requestPermission?(options: {mode: 'read' | 'readwrite'}): Promise<PermissionState>;
}
interface PickerHost {
  showDirectoryPicker?(options: {mode: 'readwrite'}): Promise<FileSystemDirectoryHandle>;
  showOpenFilePicker?(): Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?(options: {suggestedName?: string}): Promise<FileSystemFileHandle>;
}

export interface FilePrompts {
  chooseFolder(root: string): PromptText;
  chooseFile(root: string): PromptText;
  permission(root: string): PromptText;
}

/** OPFS and folders chosen by the user, addressed the same way: a root name and a path. */
export class FileStorage {
  private readonly roots = new Map<string, Handle>();
  private readonly queue = new KeyedQueue();

  public constructor(
    private readonly database: IndexedDbAccess,
    private readonly prompt: UserPrompt,
    private readonly text: FilePrompts
  ) {}

  public static pickersAvailable(): boolean {
    const host = globalThis as PickerHost;
    return Boolean(host.showDirectoryPicker && host.showOpenFilePicker && host.showSaveFilePicker);
  }

  public isOpen(root: string): boolean {
    return root === PRIVATE_ROOT ? privateStorageAvailable() : this.roots.has(root);
  }

  public isSingleFile(root: string): boolean {
    return this.roots.get(root)?.kind === 'file';
  }

  public closeAll(): void {
    this.roots.clear();
  }

  public async chooseFolder(root: string): Promise<void> {
    requireChosenName(root);
    const host = globalThis as PickerHost;
    if (!host.showDirectoryPicker) throw unavailable('The folder picker');
    this.roots.set(root, await this.prompt.run(this.text.chooseFolder(root), () => host.showDirectoryPicker!({mode: 'readwrite'})));
  }

  public async chooseFile(root: string, mode: string, suggestedName: string): Promise<void> {
    requireChosenName(root);
    if (mode !== 'open' && mode !== 'save') throw new StorageError('INVALID_ARGUMENT', `Unknown picker mode: ${mode}`);
    const host = globalThis as PickerHost;
    if (!host.showOpenFilePicker || !host.showSaveFilePicker) throw unavailable('The file picker');
    const handle = await this.prompt.run(this.text.chooseFile(root), async () =>
      mode === 'save'
        ? host.showSaveFilePicker!(suggestedName ? {suggestedName} : {})
        : (await host.showOpenFilePicker!())[0]
    );
    if (handle) this.roots.set(root, handle);
  }

  public async remember(root: string): Promise<void> {
    const handle = this.chosen(root);
    await this.database.createStore(HANDLE_DATABASE, HANDLE_STORE);
    await this.database.put(HANDLE_DATABASE, HANDLE_STORE, root, handle);
  }

  public async restore(root: string): Promise<void> {
    requireChosenName(root);
    const handle = (await this.database.get(HANDLE_DATABASE, HANDLE_STORE, root)) as Handle | undefined;
    if (!handle) throw new StorageError('NOT_FOUND', `No remembered folder or file is named "${root}".`);
    await this.ensurePermission(root, handle, 'readwrite');
    this.roots.set(root, handle);
  }

  public async forget(root: string): Promise<void> {
    requireChosenName(root);
    this.roots.delete(root);
    await this.database.delete(HANDLE_DATABASE, HANDLE_STORE, root);
  }

  public write(root: string, path: string, body: FileBody): Promise<void> {
    return this.exclusive(root, path, segments => this.writeUnlocked(root, segments, body, false));
  }

  public append(root: string, path: string, body: string): Promise<void> {
    return this.exclusive(root, path, segments => this.writeUnlocked(root, segments, body, true));
  }

  /** Waits for writes to the same path that started earlier. Returns undefined when missing. */
  public read(root: string, path: string): Promise<File | undefined> {
    return this.exclusive(root, path, segments => missingAsUndefined(async () => {
      const handle = await this.fileHandle(root, segments, false, 'read');
      return handle.getFile();
    }));
  }

  public exists(root: string, path: string): Promise<boolean> {
    return this.exclusive(root, path, async segments => {
      const base = await this.base(root, 'read');
      if (base.kind === 'file' || segments.length === 0) return true;
      const found = await missingAsUndefined(async () => {
        const parent = await walk(base, segments.slice(0, -1), false);
        const name = segments.at(-1)!;
        try {
          return await parent.getFileHandle(name);
        } catch (error) {
          if (errorName(error) !== 'TypeMismatchError') throw error;
          return parent.getDirectoryHandle(name);
        }
      });
      return found !== undefined;
    });
  }

  public async list(root: string, path: string): Promise<string[]> {
    const folder = await walk(await this.folder(root, 'read'), parsePath(path), false);
    const names: string[] = [];
    for await (const [name, handle] of (folder as unknown as {entries(): AsyncIterable<[string, Handle]>}).entries()) {
      names.push(handle.kind === 'directory' ? `${name}/` : name);
    }
    return names.sort();
  }

  public async createFolder(root: string, path: string): Promise<void> {
    await walk(await this.folder(root, 'readwrite'), parsePath(path), true);
  }

  /** Never recursive: ROOT may be a real folder of the user. A missing entry is not an error. */
  public delete(root: string, path: string): Promise<void> {
    return this.exclusive(root, path, async segments => {
      const name = segments.at(-1);
      if (name === undefined) throw new StorageError('INVALID_PATH', 'Name the file or folder to delete.');
      const folder = await this.folder(root, 'readwrite');
      await missingAsUndefined(async () => (await walk(folder, segments.slice(0, -1), false)).removeEntry(name));
    });
  }

  private exclusive<T>(root: string, path: string, operation: (segments: string[]) => Promise<T>): Promise<T> {
    const segments = parsePath(path);
    return this.queue.run(JSON.stringify([root, ...segments]), () => operation(segments));
  }

  private async writeUnlocked(root: string, segments: string[], body: FileBody, append: boolean): Promise<void> {
    const handle = await this.fileHandle(root, segments, true, 'readwrite');
    if (typeof handle.createWritable !== 'function') {
      // Safari before 26 can write OPFS files only through a worker.
      if (root !== PRIVATE_ROOT) throw unavailable('Writing to chosen files');
      return writeOpfsInWorker(segments, body, append);
    }
    const writable = await handle.createWritable({keepExistingData: append});
    try {
      if (append) await writable.seek((await handle.getFile()).size);
      await writable.write(body);
    } catch (error) {
      // Discards the temporary copy, so the previous contents stay intact.
      await writable.abort().catch(() => undefined);
      throw error;
    }
    await writable.close();
  }

  private async fileHandle(root: string, segments: string[], create: boolean, mode: 'read' | 'readwrite'): Promise<FileSystemFileHandle> {
    const base = await this.base(root, mode);
    if (base.kind === 'file') {
      if (segments.length > 0) throw new StorageError('INVALID_PATH', `"${root}" is a single file. Leave the path empty.`);
      return base;
    }
    const name = segments.at(-1);
    if (name === undefined) throw new StorageError('INVALID_PATH', 'The path must name a file.');
    return (await walk(base, segments.slice(0, -1), create)).getFileHandle(name, {create});
  }

  private async folder(root: string, mode: 'read' | 'readwrite'): Promise<FileSystemDirectoryHandle> {
    const base = await this.base(root, mode);
    if (base.kind === 'file') throw new StorageError('INVALID_PATH', `"${root}" is a file, not a folder.`);
    return base;
  }

  private async base(root: string, mode: 'read' | 'readwrite'): Promise<Handle> {
    if (root === PRIVATE_ROOT) {
      if (!privateStorageAvailable()) throw unavailable('The private file system');
      return navigator.storage.getDirectory();
    }
    const handle = this.chosen(root);
    await this.ensurePermission(root, handle, mode);
    return handle;
  }

  private chosen(root: string): Handle {
    const handle = this.roots.get(root);
    if (!handle) throw new StorageError('ROOT_NOT_OPEN', `No folder or file is open as "${root}".`);
    return handle;
  }

  private async ensurePermission(root: string, handle: Handle, mode: 'read' | 'readwrite'): Promise<void> {
    const permissioned = handle as PermissionedHandle;
    if (!permissioned.queryPermission || !permissioned.requestPermission) return;
    let state = await permissioned.queryPermission({mode});
    if (state === 'prompt') {
      state = await this.prompt.run(this.text.permission(root), () => permissioned.requestPermission!({mode}));
    }
    if (state !== 'granted') throw new StorageError('PERMISSION_DENIED', `Access to "${root}" was not allowed.`);
  }
}

export function privateStorageAvailable(): boolean {
  return typeof globalThis.navigator?.storage?.getDirectory === 'function';
}

export function parsePath(path: string): string[] {
  const segments = path.split('/').filter(segment => segment !== '');
  if (segments.some(segment => segment === '.' || segment === '..')) {
    throw new StorageError('INVALID_PATH', 'Paths must not contain "." or ".." segments.');
  }
  return segments;
}

async function walk(folder: FileSystemDirectoryHandle, segments: string[], create: boolean): Promise<FileSystemDirectoryHandle> {
  let current = folder;
  for (const segment of segments) current = await current.getDirectoryHandle(segment, {create});
  return current;
}

async function missingAsUndefined<T>(operation: () => Promise<T>): Promise<T | undefined> {
  try {
    return await operation();
  } catch (error) {
    if (errorName(error) === 'NotFoundError') return undefined;
    throw error;
  }
}

function requireChosenName(root: string): void {
  requireText(root, 'The folder or file name');
  if (root === PRIVATE_ROOT) {
    throw new StorageError('INVALID_ARGUMENT', `"${PRIVATE_ROOT}" always means the private file system. Use another name.`);
  }
}
