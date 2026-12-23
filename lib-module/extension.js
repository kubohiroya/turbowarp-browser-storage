import definitions from './block-definitions.json' with { type: 'json' };
import { compressionAvailable, parseDataUrl, toBase64 } from './bytes.js';
import { extensionConfig } from './config.js';
import { StorageError, requireText, toStorageError } from './errors.js';
import { CacheAdapter, FileAdapter, IndexedDbAdapter, WebStorageAdapter } from './high-level/adapters.js';
import { ProjectData } from './high-level/project-data.js';
import { decodeValue, encodeValue, parseJson } from './high-level/serialization.js';
import { StorageRegistry } from './high-level/storage-registry.js';
import { cacheDelete, cacheDrop, cacheGet, cacheKeys, cachePut } from './low-level/cache-storage.js';
import { FileStorage, parsePath, privateStorageAvailable } from './low-level/file-storage.js';
import { IndexedDbAccess } from './low-level/indexed-db.js';
import { UserPrompt } from './low-level/user-prompt.js';
import { webArea, webClear, webKeys } from './low-level/web-storage.js';
import { hostTranslations, uiText } from './localization.js';
const blockDefinitions = definitions.blocks;
export class BrowserStorageExtension {
    constructor(scratch) {
        this.scratch = scratch;
        this.database = new IndexedDbAccess();
        this.prompt = new UserPrompt();
        this.storages = new StorageRegistry();
        /** Keyed by script, so scripts running side by side do not overwrite each other's result. */
        this.errors = new WeakMap();
        this.skipped = new WeakMap();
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
    getInfo() {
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
                ...(label ? [{ blockType: label, text: this.scratch.translate(section.text) }] : []),
                ...blockDefinitions.filter(block => block.section === section.id).map(block => this.toScratchBlock(block))
            ]),
            menus: Object.fromEntries(Object.entries(definitions.menus).map(([id, menu]) => [id, {
                    acceptReporters: menu.acceptReporters,
                    items: menu.items.map(({ value, text }) => ({ value, text: this.scratch.translate(text) }))
                }]))
        };
    }
    // High level: choose where to save
    useIndexedDb(args, util) {
        this.attempt(util, undefined, () => {
            const [database, store] = [this.required(args, 'DATABASE'), this.required(args, 'STORE')];
            this.storages.define(this.text(args, 'STORAGE'), { api: 'indexedDB', database, store }, new IndexedDbAdapter(this.database, database, store));
        });
    }
    useWebStorage(args, util) {
        this.attempt(util, undefined, () => {
            const [area, prefix] = [this.text(args, 'AREA'), this.required(args, 'PREFIX')];
            webArea(area);
            this.storages.define(this.text(args, 'STORAGE'), { api: area, prefix }, new WebStorageAdapter(area, prefix));
        });
    }
    useFolder(args, util) {
        this.attempt(util, undefined, () => {
            const root = this.required(args, 'ROOT');
            const path = parsePath(this.text(args, 'PATH')).join('/');
            this.storages.define(this.text(args, 'STORAGE'), { api: 'files', root, path }, new FileAdapter(this.files, root, path));
        });
    }
    useCache(args, util) {
        this.attempt(util, undefined, () => {
            const cache = this.required(args, 'CACHE');
            this.storages.define(this.text(args, 'STORAGE'), { api: 'caches', cache }, new CacheAdapter(cache));
        });
    }
    setFormat(args, util) {
        this.attempt(util, undefined, () => this.storages.setFormat(this.text(args, 'STORAGE'), this.text(args, 'FORMAT')));
    }
    storageSettings(args, util) {
        return this.attempt(util, '', () => JSON.stringify(this.storages.settings(this.text(args, 'STORAGE'))));
    }
    // High level: save and load
    saveData(args, util) {
        return this.run(util, undefined, async (context) => {
            const kind = this.kind(args);
            const data = this.project.read(kind, this.text(args, 'NAME'), context);
            await this.storages.save(this.text(args, 'STORAGE'), this.text(args, 'KEY'), { kind, data });
        });
    }
    loadData(args, util) {
        return this.run(util, undefined, async (context) => {
            const kind = this.kind(args);
            this.project.write(kind, this.text(args, 'NAME'), await this.loadKind(args, kind), context);
        });
    }
    saveSnapshot(args, util) {
        return this.run(util, undefined, async (context) => {
            const data = this.project.readSnapshot(this.text(args, 'SCOPE'), context);
            await this.storages.save(this.text(args, 'STORAGE'), this.text(args, 'KEY'), { kind: 'snapshot', data });
        });
    }
    loadSnapshot(args, util) {
        return this.run(util, undefined, async (context) => {
            this.skipped.delete(this.script(context));
            const data = await this.loadKind(args, 'snapshot');
            this.skipped.set(this.script(context), this.project.writeSnapshot(data, context));
        });
    }
    skippedEntries(_args, util) {
        return JSON.stringify(this.skipped.get(this.script(util)) ?? []);
    }
    saveValue(args, util) {
        const value = args['VALUE'];
        return this.run(util, undefined, () => this.storages.save(this.text(args, 'STORAGE'), this.text(args, 'KEY'), {
            kind: 'variable', data: encodeValue(this.primitive(value), 'VALUE')
        }));
    }
    loadValue(args, util) {
        return this.run(util, '', async () => decodeValue(await this.loadKind(args, 'variable')));
    }
    hasItem(args, util) {
        return this.run(util, false, () => this.storages.has(this.text(args, 'STORAGE'), this.text(args, 'KEY')));
    }
    deleteItem(args, util) {
        return this.run(util, undefined, () => this.storages.delete(this.text(args, 'STORAGE'), this.text(args, 'KEY')));
    }
    listItems(args, util) {
        return this.run(util, '[]', async () => JSON.stringify(await this.storages.keys(this.text(args, 'STORAGE'))));
    }
    // High level: JSON conversion
    serializeData(args, util) {
        return this.attempt(util, '', context => JSON.stringify(this.project.read(this.kind(args), this.text(args, 'NAME'), context)));
    }
    deserializeData(args, util) {
        this.attempt(util, undefined, context => this.project.write(this.kind(args), this.text(args, 'NAME'), parseJson(this.text(args, 'TEXT')), context));
    }
    serializeSnapshot(args, util) {
        return this.attempt(util, '', context => JSON.stringify(this.project.readSnapshot(this.text(args, 'SCOPE'), context)));
    }
    deserializeSnapshot(args, util) {
        this.attempt(util, undefined, context => {
            this.skipped.delete(this.script(context));
            this.skipped.set(this.script(context), this.project.writeSnapshot(parseJson(this.text(args, 'TEXT')), context));
        });
    }
    // Status and support
    lastError(args, util) {
        const error = this.errors.get(this.script(util));
        if (!error)
            return '';
        return this.text(args, 'PART') === 'message' ? error.message : error.code;
    }
    apiAvailable(args) {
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
        }
        catch {
            // Blocked site data makes some of these properties throw.
            return false;
        }
    }
    storageEstimate(args, util) {
        return this.run(util, 0, async () => {
            const estimate = await storageManager().estimate();
            return (this.text(args, 'MEASURE') === 'quota' ? estimate.quota : estimate.usage) ?? 0;
        });
    }
    isPersistent(_args, util) {
        return this.run(util, false, () => storageManager().persisted());
    }
    requestPersistence(_args, util) {
        return this.run(util, undefined, async () => {
            if (!await storageManager().persist()) {
                throw new StorageError('PERMISSION_DENIED', 'The browser did not grant persistent storage.');
            }
        });
    }
    // Low level: Web Storage
    webSet(args, util) {
        this.attempt(util, undefined, () => webArea(this.text(args, 'AREA')).setItem(this.text(args, 'KEY'), this.text(args, 'VALUE')));
    }
    webGet(args, util) {
        return this.attempt(util, '', () => webArea(this.text(args, 'AREA')).getItem(this.text(args, 'KEY')) ?? '');
    }
    webHas(args, util) {
        return this.attempt(util, false, () => webArea(this.text(args, 'AREA')).getItem(this.text(args, 'KEY')) !== null);
    }
    webRemove(args, util) {
        this.attempt(util, undefined, () => webArea(this.text(args, 'AREA')).removeItem(this.text(args, 'KEY')));
    }
    webKeys(args, util) {
        return this.attempt(util, '[]', () => JSON.stringify(webKeys(webArea(this.text(args, 'AREA')), this.text(args, 'PREFIX'))));
    }
    webClear(args, util) {
        this.attempt(util, undefined, () => webClear(webArea(this.text(args, 'AREA')), this.text(args, 'PREFIX')));
    }
    // Low level: IndexedDB
    idbCreateStore(args, util) {
        return this.run(util, undefined, () => this.database.createStore(this.required(args, 'DATABASE'), this.required(args, 'STORE')));
    }
    idbPut(args, util) {
        return this.run(util, undefined, () => this.database.put(...this.record(args), this.primitive(args['VALUE'])));
    }
    idbGet(args, util) {
        return this.run(util, '', async () => foreignValue(await this.database.get(...this.record(args))));
    }
    idbHas(args, util) {
        return this.run(util, false, () => this.database.has(...this.record(args)));
    }
    idbDelete(args, util) {
        return this.run(util, undefined, () => this.database.delete(...this.record(args)));
    }
    idbKeys(args, util) {
        return this.run(util, '[]', async () => JSON.stringify(await this.database.keys(this.required(args, 'DATABASE'), this.required(args, 'STORE'))));
    }
    idbClear(args, util) {
        return this.run(util, undefined, () => this.database.clear(this.required(args, 'DATABASE'), this.required(args, 'STORE')));
    }
    idbStores(args, util) {
        return this.run(util, '[]', async () => JSON.stringify(await this.database.stores(this.required(args, 'DATABASE'))));
    }
    idbDeleteDatabase(args, util) {
        return this.run(util, undefined, () => this.database.deleteDatabase(this.required(args, 'DATABASE')));
    }
    // Low level: files
    writeFile(args, util) {
        return this.run(util, undefined, async () => {
            const data = this.text(args, 'DATA');
            await this.files.write(...this.location(args), this.isDataUrl(args) ? parseDataUrl(data) : data);
        });
    }
    appendFile(args, util) {
        return this.run(util, undefined, () => this.files.append(...this.location(args), this.text(args, 'TEXT')));
    }
    readFile(args, util) {
        return this.run(util, '', async () => {
            const file = await this.requireFile(args);
            if (!this.isDataUrl(args))
                return file.text();
            const bytes = new Uint8Array(await file.arrayBuffer());
            return `data:${file.type || 'application/octet-stream'};base64,${toBase64(bytes)}`;
        });
    }
    pathExists(args, util) {
        return this.run(util, false, () => this.files.exists(...this.location(args)));
    }
    fileInfo(args, util) {
        return this.run(util, '', async () => {
            const file = await this.requireFile(args);
            return this.text(args, 'INFO') === 'modified' ? file.lastModified : file.size;
        });
    }
    listFolder(args, util) {
        return this.run(util, '[]', async () => JSON.stringify(await this.files.list(...this.location(args))));
    }
    createFolder(args, util) {
        return this.run(util, undefined, () => this.files.createFolder(...this.location(args)));
    }
    deletePath(args, util) {
        return this.run(util, undefined, () => this.files.delete(...this.location(args)));
    }
    // Low level: folders and files on this device
    chooseFolder(args, util) {
        return this.run(util, undefined, () => this.files.chooseFolder(this.text(args, 'ROOT')));
    }
    chooseFile(args, util) {
        return this.run(util, undefined, () => this.files.chooseFile(this.text(args, 'ROOT'), this.text(args, 'MODE'), this.text(args, 'FILENAME')));
    }
    rootIsOpen(args) {
        return this.files.isOpen(this.text(args, 'ROOT'));
    }
    rememberRoot(args, util) {
        return this.run(util, undefined, () => this.files.remember(this.text(args, 'ROOT')));
    }
    restoreRoot(args, util) {
        return this.run(util, undefined, () => this.files.restore(this.text(args, 'ROOT')));
    }
    forgetRoot(args, util) {
        return this.run(util, undefined, () => this.files.forget(this.text(args, 'ROOT')));
    }
    // Low level: Cache API
    cachePut(args, util) {
        return this.run(util, undefined, () => cachePut(this.required(args, 'CACHE'), this.text(args, 'KEY'), this.text(args, 'VALUE')));
    }
    cacheGet(args, util) {
        return this.run(util, '', async () => (await (await cacheGet(this.required(args, 'CACHE'), this.text(args, 'KEY')))?.text()) ?? '');
    }
    cacheHas(args, util) {
        return this.run(util, false, async () => (await cacheGet(this.required(args, 'CACHE'), this.text(args, 'KEY'))) !== undefined);
    }
    cacheDelete(args, util) {
        return this.run(util, undefined, () => cacheDelete(this.required(args, 'CACHE'), this.text(args, 'KEY')));
    }
    cacheKeys(args, util) {
        return this.run(util, '[]', async () => JSON.stringify(await cacheKeys(this.required(args, 'CACHE'))));
    }
    cacheDrop(args, util) {
        return this.run(util, undefined, () => cacheDrop(this.required(args, 'CACHE')));
    }
    /**
     * Blocks never reject: the compiler would turn a rejected reporter into error text that
     * looks like data. Failures return `fallback` and are read with the last error block.
     */
    async run(util, fallback, operation) {
        const context = capture(util);
        const script = this.script(context);
        this.errors.delete(script);
        try {
            return await operation(context);
        }
        catch (error) {
            return this.fail(script, error, fallback);
        }
    }
    attempt(util, fallback, operation) {
        const context = capture(util);
        const script = this.script(context);
        this.errors.delete(script);
        try {
            return operation(context);
        }
        catch (error) {
            return this.fail(script, error, fallback);
        }
    }
    fail(script, error, fallback) {
        const failure = toStorageError(error);
        this.errors.set(script, failure);
        console.warn(`[${extensionConfig.name}] ${failure.code}: ${failure.message}`);
        return fallback;
    }
    script(util) {
        return util?.thread ?? this;
    }
    async loadKind(args, expected) {
        const key = this.text(args, 'KEY');
        const { kind, data } = await this.storages.load(this.text(args, 'STORAGE'), key);
        if (kind !== expected)
            throw new StorageError('KIND_MISMATCH', `"${key}" holds ${kind} data, not ${expected} data.`);
        return data;
    }
    kind(args) {
        const kind = this.text(args, 'KIND');
        if (kind !== 'variable' && kind !== 'list' && kind !== 'structured') {
            throw new StorageError('INVALID_ARGUMENT', `Unknown kind of data: ${kind}`);
        }
        return kind;
    }
    text(args, name) {
        return this.scratch.Cast.toString(args[name]);
    }
    required(args, name) {
        return requireText(this.text(args, name), name);
    }
    primitive(value) {
        return typeof value === 'number' || typeof value === 'boolean' ? value : this.scratch.Cast.toString(value);
    }
    record(args) {
        return [this.required(args, 'DATABASE'), this.required(args, 'STORE'), this.text(args, 'KEY')];
    }
    location(args) {
        return [this.required(args, 'ROOT'), this.text(args, 'PATH')];
    }
    isDataUrl(args) {
        return this.text(args, 'FORMAT') === 'dataURL';
    }
    async requireFile(args) {
        const [root, path] = this.location(args);
        const file = await this.files.read(root, path);
        if (!file)
            throw new StorageError('NOT_FOUND', `File "${path}" does not exist.`);
        return file;
    }
    promptText(message, proceed, root) {
        return {
            message: this.scratch.translate({ default: message }, { name: root }),
            proceed: this.scratch.translate(proceed),
            cancel: this.scratch.translate(uiText.cancel)
        };
    }
    toScratchBlock(block) {
        return {
            opcode: block.opcode,
            blockType: this.scratch.BlockType[block.blockType],
            text: this.scratch.translate(block.text),
            ...(block.blockType === 'COMMAND' ? {} : { disableMonitor: true }),
            arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => [name, {
                    ...argument,
                    type: this.scratch.ArgumentType[argument.type]
                }]))
        };
    }
}
/** The VM reuses one BlockUtility for every block, so its fields change during an await. */
function capture(util) {
    return util ? { target: util.target, ...(util.thread ? { thread: util.thread } : {}) } : {};
}
function storageManager() {
    const manager = globalThis.navigator?.storage;
    if (!manager?.estimate)
        throw new StorageError('API_UNAVAILABLE', 'Storage information is not available in this browser or page.');
    return manager;
}
/** Other programs may have stored any cloneable value under the same key. */
function foreignValue(value) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
        return value;
    return value === undefined ? '' : JSON.stringify(value) ?? '';
}
