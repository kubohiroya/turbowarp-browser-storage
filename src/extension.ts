import definitions from './block-definitions.json' with {type: 'json'};
import {compressionAvailable, parseDataUrl, toBase64} from './bytes.js';
import {extensionConfig} from './config.js';
import {StorageError, requireText, toStorageError} from './errors.js';
import {CacheAdapter, FileAdapter, IndexedDbAdapter, WebStorageAdapter} from './high-level/adapters.js';
import {ProjectData, type BlockContext, type SingleKind} from './high-level/project-data.js';
import {decodeValue, encodeValue, parseJson, type DataKind} from './high-level/serialization.js';
import {StorageRegistry} from './high-level/storage-registry.js';
import {cacheDelete, cacheDrop, cacheGet, cacheKeys, cachePut} from './low-level/cache-storage.js';
import {FileStorage, parsePath, privateStorageAvailable} from './low-level/file-storage.js';
import {IndexedDbAccess} from './low-level/indexed-db.js';
import {UserPrompt} from './low-level/user-prompt.js';
import {webArea, webClear, webKeys, type WebArea} from './low-level/web-storage.js';
import {hostTranslations, uiText} from './localization.js';
import type {BlockUtility, ScratchApi, TurboWarpExtension} from './runtime-api.js';

interface BlockDefinition {
  opcode: string;
  blockType: 'COMMAND' | 'REPORTER' | 'BOOLEAN';
  section: string;
  text: string;
  arguments: Record<string, {type: 'STRING'; defaultValue: string; menu?: string}>;
}

type Args = Record<string, unknown>;

const blockDefinitions = definitions.blocks as unknown as readonly BlockDefinition[];

export class BrowserStorageExtension implements TurboWarpExtension {
  private readonly database = new IndexedDbAccess();
  private readonly prompt = new UserPrompt();
  private readonly files: FileStorage;
  private readonly storages = new StorageRegistry();
  private readonly project: ProjectData;
  /** Keyed by script, so scripts running side by side do not overwrite each other's result. */
  private readonly errors = new WeakMap<object, StorageError>();
  private readonly skipped = new WeakMap<object, string[]>();

  public constructor(private readonly scratch: ScratchApi) {
    scratch.translate.setup?.(hostTranslations);
    const runtime = scratch.vm?.runtime;
    this.project = new ProjectData(() => runtime);
    this.files = new FileStorage(this.database, this.prompt, {
      chooseFolder: root => this.promptText(uiText.chooseFolder, uiText.choose, root),
      chooseFile: root => this.promptText(uiText.chooseFile, uiText.choose, root),
      permission: root => this.promptText(uiText.permission, uiText.allow, root)
    });
    runtime?.on?.('PROJECT_STOP_ALL', () => this.prompt.cancelAll());
    runtime?.on?.('RUNTIME_DISPOSED', () => {
      // Another project is about to load: it must not inherit storages or folder access.
      this.prompt.cancelAll();
      this.storages.clear();
      this.files.closeAll();
    });
  }

  public getInfo(): Record<string, unknown> {
    const label = this.scratch.BlockType.LABEL;
    return {
      id: extensionConfig.id,
      name: this.scratch.translate(definitions.extensionName),
      docsURI: extensionConfig.docsURI,
      blockIconURI: extensionConfig.blockIconURI,
      color1: '#2f6f8f',
      color2: '#275d78',
      color3: '#1f4b61',
      blocks: definitions.sections.flatMap(section => [
        ...(label ? [{blockType: label, text: this.scratch.translate(section.text)}] : []),
        ...blockDefinitions.filter(block => block.section === section.id).map(block => this.toScratchBlock(block))
      ]),
      menus: Object.fromEntries(Object.entries(definitions.menus).map(([id, menu]) => [id, {
        acceptReporters: menu.acceptReporters,
        items: menu.items.map(({value, text}) => ({value, text: this.scratch.translate(text)}))
      }]))
    };
  }

  // High level: choose where to save

  public useIndexedDb(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => {
      const [database, store] = [this.required(args, 'DATABASE'), this.required(args, 'STORE')];
      this.storages.define(this.text(args, 'STORAGE'), {api: 'indexedDB', database, store},
        new IndexedDbAdapter(this.database, database, store));
    });
  }

  public useWebStorage(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => {
      const [area, prefix] = [this.text(args, 'AREA'), this.required(args, 'PREFIX')];
      webArea(area);
      this.storages.define(this.text(args, 'STORAGE'), {api: area, prefix}, new WebStorageAdapter(area as WebArea, prefix));
    });
  }

  public useFolder(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => {
      const root = this.required(args, 'ROOT');
      const path = parsePath(this.text(args, 'PATH')).join('/');
      this.storages.define(this.text(args, 'STORAGE'), {api: 'files', root, path}, new FileAdapter(this.files, root, path));
    });
  }

  public useCache(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => {
      const cache = this.required(args, 'CACHE');
      this.storages.define(this.text(args, 'STORAGE'), {api: 'caches', cache}, new CacheAdapter(cache));
    });
  }

  public setFormat(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => this.storages.setFormat(this.text(args, 'STORAGE'), this.text(args, 'FORMAT')));
  }

  public storageSettings(args: Args, util?: BlockUtility): string {
    return this.attempt(util, '', () => JSON.stringify(this.storages.settings(this.text(args, 'STORAGE'))));
  }

  // High level: save and load

  public saveData(args: Args, util: BlockUtility): Promise<void> {
    return this.run(util, undefined, async context => {
      const kind = this.kind(args);
      const data = this.project.read(kind, this.text(args, 'NAME'), context);
      await this.storages.save(this.text(args, 'STORAGE'), this.text(args, 'KEY'), {kind, data});
    });
  }

  public loadData(args: Args, util: BlockUtility): Promise<void> {
    return this.run(util, undefined, async context => {
      const kind = this.kind(args);
      this.project.write(kind, this.text(args, 'NAME'), await this.loadKind(args, kind), context);
    });
  }

  public saveSnapshot(args: Args, util: BlockUtility): Promise<void> {
    return this.run(util, undefined, async context => {
      const data = this.project.readSnapshot(this.text(args, 'SCOPE'), context);
      await this.storages.save(this.text(args, 'STORAGE'), this.text(args, 'KEY'), {kind: 'snapshot', data});
    });
  }

  public loadSnapshot(args: Args, util: BlockUtility): Promise<void> {
    return this.run(util, undefined, async context => {
      this.skipped.delete(this.script(context));
      const data = await this.loadKind(args, 'snapshot');
      this.skipped.set(this.script(context), this.project.writeSnapshot(data, context));
    });
  }

  public skippedEntries(_args: Args, util?: BlockUtility): string {
    return JSON.stringify(this.skipped.get(this.script(util)) ?? []);
  }

  public saveValue(args: Args, util?: BlockUtility): Promise<void> {
    const value = args['VALUE'];
    return this.run(util, undefined, () => this.storages.save(this.text(args, 'STORAGE'), this.text(args, 'KEY'), {
      kind: 'variable', data: encodeValue(this.primitive(value), 'VALUE')
    }));
  }

  public loadValue(args: Args, util?: BlockUtility): Promise<string | number | boolean> {
    return this.run<string | number | boolean>(util, '', async () => decodeValue(await this.loadKind(args, 'variable')));
  }

  public hasItem(args: Args, util?: BlockUtility): Promise<boolean> {
    return this.run(util, false, () => this.storages.has(this.text(args, 'STORAGE'), this.text(args, 'KEY')));
  }

  public deleteItem(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.storages.delete(this.text(args, 'STORAGE'), this.text(args, 'KEY')));
  }

  public listItems(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '[]', async () => JSON.stringify(await this.storages.keys(this.text(args, 'STORAGE'))));
  }

  // High level: JSON conversion

  public serializeData(args: Args, util: BlockUtility): string {
    return this.attempt(util, '', context =>
      JSON.stringify(this.project.read(this.kind(args), this.text(args, 'NAME'), context)));
  }

  public deserializeData(args: Args, util: BlockUtility): void {
    this.attempt(util, undefined, context =>
      this.project.write(this.kind(args), this.text(args, 'NAME'), parseJson(this.text(args, 'TEXT')), context));
  }

  public serializeSnapshot(args: Args, util: BlockUtility): string {
    return this.attempt(util, '', context => JSON.stringify(this.project.readSnapshot(this.text(args, 'SCOPE'), context)));
  }

  public deserializeSnapshot(args: Args, util: BlockUtility): void {
    this.attempt(util, undefined, context => {
      this.skipped.delete(this.script(context));
      this.skipped.set(this.script(context), this.project.writeSnapshot(parseJson(this.text(args, 'TEXT')), context));
    });
  }

  // Status and support

  public lastError(args: Args, util?: BlockUtility): string {
    const error = this.errors.get(this.script(util));
    if (!error) return '';
    return this.text(args, 'PART') === 'message' ? error.message : error.code;
  }

  public apiAvailable(args: Args): boolean {
    try {
      switch (this.text(args, 'API')) {
        case 'localStorage': return Boolean(webArea('localStorage'));
        case 'sessionStorage': return Boolean(webArea('sessionStorage'));
        case 'indexedDB': return Boolean(globalThis.indexedDB);
        case 'opfs': return privateStorageAvailable();
        case 'pickers': return FileStorage.pickersAvailable();
        case 'caches': return Boolean(globalThis.caches);
        case 'compression': return compressionAvailable();
        default: return false;
      }
    } catch {
      // Blocked site data makes some of these properties throw.
      return false;
    }
  }

  public storageEstimate(args: Args, util?: BlockUtility): Promise<number> {
    return this.run(util, 0, async () => {
      const estimate = await storageManager().estimate();
      return (this.text(args, 'MEASURE') === 'quota' ? estimate.quota : estimate.usage) ?? 0;
    });
  }

  public isPersistent(_args: Args, util?: BlockUtility): Promise<boolean> {
    return this.run(util, false, () => storageManager().persisted());
  }

  public requestPersistence(_args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, async () => {
      if (!await storageManager().persist()) {
        throw new StorageError('PERMISSION_DENIED', 'The browser did not grant persistent storage.');
      }
    });
  }

  // Low level: Web Storage

  public webSet(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => webArea(this.text(args, 'AREA')).setItem(this.text(args, 'KEY'), this.text(args, 'VALUE')));
  }

  public webGet(args: Args, util?: BlockUtility): string {
    return this.attempt(util, '', () => webArea(this.text(args, 'AREA')).getItem(this.text(args, 'KEY')) ?? '');
  }

  public webHas(args: Args, util?: BlockUtility): boolean {
    return this.attempt(util, false, () => webArea(this.text(args, 'AREA')).getItem(this.text(args, 'KEY')) !== null);
  }

  public webRemove(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => webArea(this.text(args, 'AREA')).removeItem(this.text(args, 'KEY')));
  }

  public webKeys(args: Args, util?: BlockUtility): string {
    return this.attempt(util, '[]', () => JSON.stringify(webKeys(webArea(this.text(args, 'AREA')), this.text(args, 'PREFIX'))));
  }

  public webClear(args: Args, util?: BlockUtility): void {
    this.attempt(util, undefined, () => webClear(webArea(this.text(args, 'AREA')), this.text(args, 'PREFIX')));
  }

  // Low level: IndexedDB

  public idbCreateStore(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.database.createStore(this.required(args, 'DATABASE'), this.required(args, 'STORE')));
  }

  public idbPut(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () =>
      this.database.put(...this.record(args), this.primitive(args['VALUE'])));
  }

  public idbGet(args: Args, util?: BlockUtility): Promise<string | number | boolean> {
    return this.run<string | number | boolean>(util, '', async () => foreignValue(await this.database.get(...this.record(args))));
  }

  public idbHas(args: Args, util?: BlockUtility): Promise<boolean> {
    return this.run(util, false, () => this.database.has(...this.record(args)));
  }

  public idbDelete(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.database.delete(...this.record(args)));
  }

  public idbKeys(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '[]', async () =>
      JSON.stringify(await this.database.keys(this.required(args, 'DATABASE'), this.required(args, 'STORE'))));
  }

  public idbClear(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.database.clear(this.required(args, 'DATABASE'), this.required(args, 'STORE')));
  }

  public idbStores(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '[]', async () => JSON.stringify(await this.database.stores(this.required(args, 'DATABASE'))));
  }

  public idbDeleteDatabase(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.database.deleteDatabase(this.required(args, 'DATABASE')));
  }

  // Low level: files

  public writeFile(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, async () => {
      const data = this.text(args, 'DATA');
      await this.files.write(...this.location(args), this.isDataUrl(args) ? parseDataUrl(data) : data);
    });
  }

  public appendFile(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.append(...this.location(args), this.text(args, 'TEXT')));
  }

  public readFile(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '', async () => {
      const file = await this.requireFile(args);
      if (!this.isDataUrl(args)) return file.text();
      const bytes = new Uint8Array(await file.arrayBuffer());
      return `data:${file.type || 'application/octet-stream'};base64,${toBase64(bytes)}`;
    });
  }

  public pathExists(args: Args, util?: BlockUtility): Promise<boolean> {
    return this.run(util, false, () => this.files.exists(...this.location(args)));
  }

  public fileInfo(args: Args, util?: BlockUtility): Promise<number | string> {
    return this.run<number | string>(util, '', async () => {
      const file = await this.requireFile(args);
      return this.text(args, 'INFO') === 'modified' ? file.lastModified : file.size;
    });
  }

  public listFolder(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '[]', async () => JSON.stringify(await this.files.list(...this.location(args))));
  }

  public createFolder(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.createFolder(...this.location(args)));
  }

  public deletePath(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.delete(...this.location(args)));
  }

  // Low level: folders and files on this device

  public chooseFolder(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.chooseFolder(this.text(args, 'ROOT')));
  }

  public chooseFile(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () =>
      this.files.chooseFile(this.text(args, 'ROOT'), this.text(args, 'MODE'), this.text(args, 'FILENAME')));
  }

  public rootIsOpen(args: Args): boolean {
    return this.files.isOpen(this.text(args, 'ROOT'));
  }

  public rememberRoot(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.remember(this.text(args, 'ROOT')));
  }

  public restoreRoot(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.restore(this.text(args, 'ROOT')));
  }

  public forgetRoot(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => this.files.forget(this.text(args, 'ROOT')));
  }

  // Low level: Cache API

  public cachePut(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => cachePut(this.required(args, 'CACHE'), this.text(args, 'KEY'), this.text(args, 'VALUE')));
  }

  public cacheGet(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '', async () => (await (await cacheGet(this.required(args, 'CACHE'), this.text(args, 'KEY')))?.text()) ?? '');
  }

  public cacheHas(args: Args, util?: BlockUtility): Promise<boolean> {
    return this.run(util, false, async () => (await cacheGet(this.required(args, 'CACHE'), this.text(args, 'KEY'))) !== undefined);
  }

  public cacheDelete(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => cacheDelete(this.required(args, 'CACHE'), this.text(args, 'KEY')));
  }

  public cacheKeys(args: Args, util?: BlockUtility): Promise<string> {
    return this.run(util, '[]', async () => JSON.stringify(await cacheKeys(this.required(args, 'CACHE'))));
  }

  public cacheDrop(args: Args, util?: BlockUtility): Promise<void> {
    return this.run(util, undefined, () => cacheDrop(this.required(args, 'CACHE')));
  }

  /**
   * Blocks never reject: the compiler would turn a rejected reporter into error text that
   * looks like data. Failures return `fallback` and are read with the last error block.
   */
  private async run<T>(util: BlockUtility | undefined, fallback: T, operation: (context: BlockContext) => Promise<T>): Promise<T> {
    const context = capture(util);
    const script = this.script(context);
    this.errors.delete(script);
    try {
      return await operation(context);
    } catch (error) {
      return this.fail(script, error, fallback);
    }
  }

  private attempt<T>(util: BlockUtility | undefined, fallback: T, operation: (context: BlockContext) => T): T {
    const context = capture(util);
    const script = this.script(context);
    this.errors.delete(script);
    try {
      return operation(context);
    } catch (error) {
      return this.fail(script, error, fallback);
    }
  }

  private fail<T>(script: object, error: unknown, fallback: T): T {
    const failure = toStorageError(error);
    this.errors.set(script, failure);
    console.warn(`[${extensionConfig.name}] ${failure.code}: ${failure.message}`);
    return fallback;
  }

  private script(util: {thread?: object} | undefined): object {
    return util?.thread ?? this;
  }

  private async loadKind(args: Args, expected: DataKind): Promise<unknown> {
    const key = this.text(args, 'KEY');
    const {kind, data} = await this.storages.load(this.text(args, 'STORAGE'), key);
    if (kind !== expected) throw new StorageError('KIND_MISMATCH', `"${key}" holds ${kind} data, not ${expected} data.`);
    return data;
  }

  private kind(args: Args): SingleKind {
    const kind = this.text(args, 'KIND');
    if (kind !== 'variable' && kind !== 'list' && kind !== 'structured') {
      throw new StorageError('INVALID_ARGUMENT', `Unknown kind of data: ${kind}`);
    }
    return kind;
  }

  private text(args: Args, name: string): string {
    return this.scratch.Cast.toString(args[name]);
  }

  private required(args: Args, name: string): string {
    return requireText(this.text(args, name), name);
  }

  private primitive(value: unknown): string | number | boolean {
    return typeof value === 'number' || typeof value === 'boolean' ? value : this.scratch.Cast.toString(value);
  }

  private record(args: Args): [string, string, string] {
    return [this.required(args, 'DATABASE'), this.required(args, 'STORE'), this.text(args, 'KEY')];
  }

  private location(args: Args): [string, string] {
    return [this.required(args, 'ROOT'), this.text(args, 'PATH')];
  }

  private isDataUrl(args: Args): boolean {
    return this.text(args, 'FORMAT') === 'dataURL';
  }

  private async requireFile(args: Args): Promise<File> {
    const [root, path] = this.location(args);
    const file = await this.files.read(root, path);
    if (!file) throw new StorageError('NOT_FOUND', `File "${path}" does not exist.`);
    return file;
  }

  private promptText(message: string, proceed: string, root: string) {
    return {
      message: this.scratch.translate({default: message}, {name: root}),
      proceed: this.scratch.translate(proceed),
      cancel: this.scratch.translate(uiText.cancel)
    };
  }

  private toScratchBlock(block: BlockDefinition): Record<string, unknown> {
    return {
      opcode: block.opcode,
      blockType: this.scratch.BlockType[block.blockType],
      text: this.scratch.translate(block.text),
      ...(block.blockType === 'COMMAND' ? {} : {disableMonitor: true}),
      arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => [name, {
        ...argument,
        type: this.scratch.ArgumentType[argument.type]
      }]))
    };
  }
}

/** The VM reuses one BlockUtility for every block, so its fields change during an await. */
function capture(util: BlockUtility | undefined): BlockContext {
  return util ? {target: util.target, ...(util.thread ? {thread: util.thread} : {})} : {} as BlockContext;
}

function storageManager(): StorageManager {
  const manager = globalThis.navigator?.storage as StorageManager | undefined;
  if (!manager?.estimate) throw new StorageError('API_UNAVAILABLE', 'Storage information is not available in this browser or page.');
  return manager;
}

/** Other programs may have stored any cloneable value under the same key. */
function foreignValue(value: unknown): string | number | boolean {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  return value === undefined ? '' : JSON.stringify(value) ?? '';
}
