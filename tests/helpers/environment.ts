import {IDBFactory} from 'fake-indexeddb';
import {vi} from 'vitest';
import type {BlockUtility, ScratchApi, ScratchTarget, ScratchVariable} from '../../src/runtime-api.js';

export function fakeWebStorage(quota = Infinity): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      if (value.length > quota) throw new DOMException('Full', 'QuotaExceededError');
      values.set(key, value);
    },
    removeItem: key => void values.delete(key),
    clear: () => values.clear()
  };
}

/** In-memory stand-in for the file system handles, limited to what the extension calls. */
export class FakeFile {
  public readonly kind = 'file';
  public content: BlobPart = '';
  public modified = 0;
  public failNextWrite = false;
  public constructor(public readonly name: string) {}
  public async getFile() { return new File([this.content], this.name, {lastModified: this.modified}); }
  public async createWritable({keepExistingData = false} = {}) {
    let next = new Blob(keepExistingData ? [this.content] : []);
    return {
      seek: async () => undefined,
      write: async (data: BlobPart) => {
        if (this.failNextWrite) { this.failNextWrite = false; throw new DOMException('Full', 'QuotaExceededError'); }
        next = new Blob([next, data]);
      },
      abort: async () => undefined,
      close: async () => { this.content = next; this.modified = Date.now(); }
    };
  }
}

export class FakeFolder {
  public readonly kind = 'directory';
  public readonly children = new Map<string, FakeFile | FakeFolder>();
  public constructor(public readonly name = '') {}
  public async getFileHandle(name: string, {create = false} = {}) { return this.child(name, FakeFile, create); }
  public async getDirectoryHandle(name: string, {create = false} = {}) { return this.child(name, FakeFolder, create); }
  public async removeEntry(name: string) {
    const child = this.children.get(name);
    if (!child) throw new DOMException('Missing', 'NotFoundError');
    if (child instanceof FakeFolder && child.children.size) throw new DOMException('Not empty', 'InvalidModificationError');
    this.children.delete(name);
  }
  public async *entries() { yield* this.children.entries(); }
  private child<T extends FakeFile | FakeFolder>(name: string, type: new (name: string) => T, create: boolean): T {
    let child = this.children.get(name);
    if (!child && create) this.children.set(name, child = new type(name));
    if (!child) throw new DOMException('Missing', 'NotFoundError');
    if (!(child instanceof type)) throw new DOMException('Wrong type', 'TypeMismatchError');
    return child;
  }
}

export function installBrowser() {
  const opfs = new FakeFolder();
  const caches = new Map<string, Map<string, string>>();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', fakeWebStorage());
  vi.stubGlobal('sessionStorage', fakeWebStorage());
  vi.stubGlobal('navigator', {
    storage: {
      getDirectory: async () => opfs,
      estimate: async () => ({usage: 10, quota: 100}), persisted: async () => false, persist: async () => false
    },
    userActivation: {isActive: true}
  });
  vi.stubGlobal('caches', {
    has: async (name: string) => caches.has(name),
    delete: async (name: string) => caches.delete(name),
    open: async (name: string) => {
      if (!caches.has(name)) caches.set(name, new Map());
      const entries = caches.get(name)!;
      return {
        put: async (url: string, response: Response) => {
          entries.set(new URL(url).href, Buffer.from(await response.arrayBuffer()).toString('latin1'));
        },
        match: async (url: string) => {
          const body = entries.get(new URL(url).href);
          return body === undefined ? undefined : new Response(Buffer.from(body, 'latin1'));
        },
        delete: async (url: string) => entries.delete(new URL(url).href),
        keys: async () => [...entries.keys()].map(url => ({url}))
      };
    }
  });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  return {opfs, caches};
}

export function variable(name: string, value: unknown, extra: Partial<ScratchVariable> = {}): ScratchVariable {
  return {name, type: Array.isArray(value) ? 'list' : '', value, ...extra};
}

export function target(name: string, variables: ScratchVariable[], stage?: ScratchTarget): ScratchTarget {
  const find = (owner: ScratchTarget, key: string, type: string) =>
    Object.values(owner.variables).find(item => item.name === key && item.type === type);
  const self: ScratchTarget = {
    isStage: !stage, isOriginal: true, sprite: {name},
    variables: Object.fromEntries(variables.map((item, index) => [`${name}-${index}`, item])),
    lookupVariableByNameAndType: (key, type) => find(self, key, type) ?? (stage && find(stage, key, type)) ?? null
  };
  return self;
}

export function host(targets: ScratchTarget[] = []) {
  const listeners = new Map<string, () => void>();
  const opcodes: Record<string, (args: Record<string, unknown>, util: BlockUtility) => unknown> = {};
  const scratch: ScratchApi = {
    extensions: {unsandboxed: true, register: vi.fn()},
    BlockType: {COMMAND: 'command', REPORTER: 'reporter', BOOLEAN: 'Boolean', HAT: 'hat', LABEL: 'label'},
    ArgumentType: {STRING: 'string', NUMBER: 'number', BOOLEAN: 'Boolean'},
    Cast: {toString: String, toNumber: Number, toBoolean: Boolean},
    translate: (message: string | {default: string}, placeholders: Record<string, string | number> = {}) =>
      Object.entries(placeholders).reduce((text, [key, value]) => text.replace(`{${key}}`, String(value)),
        typeof message === 'string' ? message : message.default),
    vm: {runtime: {targets, getOpcodeFunction: opcode => opcodes[opcode], on: (event, listener) => void listeners.set(event, listener)}}
  };
  return {scratch, opcodes, emit: (event: string) => listeners.get(event)?.()};
}
