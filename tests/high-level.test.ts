import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {BrowserStorageExtension} from '../src/extension.js';
import type {ScratchVariable} from '../src/runtime-api.js';
import {FakeFile, FakeFolder, host, installBrowser, target, variable} from './helpers/environment.js';

let browser: ReturnType<typeof installBrowser>;
let score: ScratchVariable;
let items: ScratchVariable;
let own: ScratchVariable;

function project() {
  score = variable('score', 10);
  items = variable('items', ['a', 2, true]);
  own = variable('own', 'cat');
  const stage = target('Stage', [score, items, variable('☁ high', 5, {isCloud: true})]);
  const cat = target('Cat', [own], stage);
  const environment = host([stage, cat]);
  const extension = new BrowserStorageExtension(environment.scratch);
  const util = {target: cat, thread: {}};
  const code = (thread: object = util.thread) => extension.lastError({PART: 'code'}, {target: cat, thread});
  return {...environment, extension, util, stage, cat, code};
}

const setups: Record<string, (extension: BrowserStorageExtension) => void> = {
  IndexedDB: extension => extension.useIndexedDb({STORAGE: 's', DATABASE: 'db', STORE: 'data'}),
  localStorage: extension => extension.useWebStorage({STORAGE: 's', AREA: 'localStorage', PREFIX: 'p:'}),
  sessionStorage: extension => extension.useWebStorage({STORAGE: 's', AREA: 'sessionStorage', PREFIX: 'p:'}),
  files: extension => extension.useFolder({STORAGE: 's', ROOT: 'opfs', PATH: 'game/saves'}),
  cache: extension => extension.useCache({STORAGE: 's', CACHE: 'c'})
};

beforeEach(() => { browser = installBrowser(); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe.each(Object.entries(setups))('storage on %s', (_name, setUp) => {
  it.each(['json', 'pretty', 'gzip'])('round-trips variables and lists as %s', async format => {
    const {extension, util, code} = project();
    setUp(extension);
    extension.setFormat({STORAGE: 's', FORMAT: format});
    await extension.saveData({KIND: 'variable', NAME: 'score', STORAGE: 's', KEY: 'a/点数'}, util);
    await extension.saveData({KIND: 'list', NAME: 'items', STORAGE: 's', KEY: 'items'}, util);
    expect(code()).toBe('');
    score.value = 0;
    items.value = [];
    items._monitorUpToDate = true;
    await extension.loadData({KIND: 'variable', NAME: 'score', STORAGE: 's', KEY: 'a/点数'}, util);
    await extension.loadData({KIND: 'list', NAME: 'items', STORAGE: 's', KEY: 'items'}, util);
    expect(code()).toBe('');
    expect(score.value).toBe(10);
    expect(items.value).toEqual(['a', 2, true]);
    expect(items._monitorUpToDate).toBe(false);
    expect(JSON.parse(await extension.listItems({STORAGE: 's'}))).toEqual(['a/点数', 'items']);
    expect(await extension.hasItem({STORAGE: 's', KEY: 'items'})).toBe(true);
    await extension.deleteItem({STORAGE: 's', KEY: 'items'});
    expect(await extension.hasItem({STORAGE: 's', KEY: 'items'})).toBe(false);
  });

  it('reads items saved before the format changed, and keeps one copy', async () => {
    const {extension, util} = project();
    setUp(extension);
    await extension.saveValue({VALUE: 'old', STORAGE: 's', KEY: 'k'}, util);
    extension.setFormat({STORAGE: 's', FORMAT: 'gzip'});
    expect(await extension.loadValue({STORAGE: 's', KEY: 'k'}, util)).toBe('old');
    await extension.saveValue({VALUE: 'new', STORAGE: 's', KEY: 'k'}, util);
    expect(await extension.loadValue({STORAGE: 's', KEY: 'k'}, util)).toBe('new');
    expect(JSON.parse(await extension.listItems({STORAGE: 's'}))).toEqual(['k']);
    await extension.deleteItem({STORAGE: 's', KEY: 'k'});
    expect(await extension.hasItem({STORAGE: 's', KEY: 'k'})).toBe(false);
  });
});

describe('saving and loading', () => {
  it('reports a storage that was not set up instead of choosing one', async () => {
    const {extension, util, code} = project();
    await extension.saveValue({VALUE: 1, STORAGE: 'nowhere', KEY: 'k'}, util);
    expect(code()).toBe('STORAGE_NOT_SET_UP');
  });

  it('keeps numbers that JSON cannot represent', async () => {
    const {extension, util} = project();
    setups['IndexedDB']!(extension);
    for (const value of [Number.NaN, Infinity, -Infinity, -0]) {
      await extension.saveValue({VALUE: value, STORAGE: 's', KEY: 'n'}, util);
      expect(await extension.loadValue({STORAGE: 's', KEY: 'n'}, util)).toBe(value);
    }
  });

  it('leaves the variable unchanged for missing, damaged, foreign and mismatched items', async () => {
    const {extension, util, code} = project();
    setups['localStorage']!(extension);
    const load = (KEY: string) => extension.loadData({KIND: 'variable', NAME: 'score', STORAGE: 's', KEY}, util);
    localStorage.setItem('p:damaged', '{"format":');
    localStorage.setItem('p:foreign', '{"a":1}');
    localStorage.setItem('p:future', '{"format":"turbowarp-browser-storage","version":2,"kind":"variable","data":1}');
    localStorage.setItem('p:bad', '{"format":"turbowarp-browser-storage","version":1,"kind":"variable","data":{"x":1}}');
    await extension.saveData({KIND: 'list', NAME: 'items', STORAGE: 's', KEY: 'list'}, util);
    for (const [key, expected] of Object.entries({
      missing: 'NOT_FOUND', damaged: 'INVALID_DATA', foreign: 'INVALID_DATA', future: 'UNSUPPORTED_VERSION',
      bad: 'INVALID_DATA', list: 'KIND_MISMATCH'
    })) {
      await load(key);
      expect(code(), key).toBe(expected);
      expect(score.value).toBe(10);
    }
  });

  it('uses the sprite that started the block even though the VM reuses its utility object', async () => {
    const {extension, util, stage, cat} = project();
    setups['IndexedDB']!(extension);
    await extension.saveData({KIND: 'variable', NAME: 'own', STORAGE: 's', KEY: 'own'}, util);
    own.value = 'changed';
    const shared = {target: cat, thread: util.thread};
    const loading = extension.loadData({KIND: 'variable', NAME: 'own', STORAGE: 's', KEY: 'own'}, shared);
    shared.target = stage;
    shared.thread = {};
    await loading;
    expect(own.value).toBe('cat');
  });

  it('keeps errors of parallel scripts apart and clears them after a success', async () => {
    const {extension, cat, code} = project();
    setups['IndexedDB']!(extension);
    const [first, second] = [{}, {}];
    await Promise.all([
      extension.loadValue({STORAGE: 's', KEY: 'none'}, {target: cat, thread: first}),
      extension.saveValue({VALUE: 1, STORAGE: 's', KEY: 'k'}, {target: cat, thread: second})
    ]);
    expect([code(first), code(second)]).toEqual(['NOT_FOUND', '']);
    await extension.loadValue({STORAGE: 's', KEY: 'k'}, {target: cat, thread: first});
    expect(code(first)).toBe('');
  });

  it('applies overlapping saves in order', async () => {
    const {extension, util} = project();
    setups['files']!(extension);
    extension.setFormat({STORAGE: 's', FORMAT: 'gzip'});
    const large = extension.saveValue({VALUE: 'x'.repeat(200000), STORAGE: 's', KEY: 'k'}, util);
    extension.setFormat({STORAGE: 's', FORMAT: 'json'});
    const small = extension.saveValue({VALUE: 'last', STORAGE: 's', KEY: 'k'}, util);
    const value = extension.loadValue({STORAGE: 's', KEY: 'k'}, util);
    await Promise.all([large, small]);
    expect(await value).toBe('last');
  });

  it('refuses values it cannot restore and reports a full storage', async () => {
    const {extension, util, code} = project();
    setups['localStorage']!(extension);
    score.value = {object: true};
    await extension.saveData({KIND: 'variable', NAME: 'score', STORAGE: 's', KEY: 'k'}, util);
    expect(code()).toBe('UNSUPPORTED_VALUE');
    vi.stubGlobal('localStorage', {setItem() { throw new DOMException('Full', 'QuotaExceededError'); }});
    await extension.saveValue({VALUE: 1, STORAGE: 's', KEY: 'k'}, util);
    expect(code()).toBe('QUOTA_EXCEEDED');
  });

  it('forgets storages when another project is loaded', async () => {
    const {extension, util, code, emit} = project();
    setups['IndexedDB']!(extension);
    emit('RUNTIME_DISPOSED');
    await extension.listItems({STORAGE: 's'}, util);
    expect(code()).toBe('STORAGE_NOT_SET_UP');
  });
});

describe('sets of variables and lists', () => {
  it('restores by name, skips what no longer exists, and leaves cloud variables alone', async () => {
    const {extension, util, stage, cat, code} = project();
    setups['files']!(extension);
    await extension.saveSnapshot({SCOPE: 'project', STORAGE: 's', KEY: 'slot'}, util);
    score.value = 0; items.value = []; own.value = '';
    delete cat.variables['Cat-0'];
    await extension.loadSnapshot({STORAGE: 's', KEY: 'slot'}, util);
    expect(code()).toBe('');
    expect([score.value, items.value]).toEqual([10, ['a', 2, true]]);
    expect(own.value).toBe('');
    expect(JSON.parse(extension.skippedEntries({}, util))).toEqual(['Cat: own']);
    expect(stage.variables['Stage-2']?.value).toBe(5);
    expect(extension.serializeSnapshot({SCOPE: 'project'}, util)).not.toContain('high');
  });

  it('restores a sprite set into the running clone', () => {
    const {extension, util, stage} = project();
    const text = extension.serializeSnapshot({SCOPE: 'sprite'}, util);
    const cloneOwn = variable('own', 'clone');
    const clone = {...target('Cat', [cloneOwn], stage), isOriginal: false};
    own.value = 'original';
    extension.deserializeSnapshot({TEXT: text}, {target: clone, thread: {}});
    expect([cloneOwn.value, own.value]).toEqual(['cat', 'original']);
  });

  it('changes nothing when any entry is invalid', () => {
    const {extension, util, code} = project();
    const set = JSON.parse(extension.serializeSnapshot({SCOPE: 'global'}, util));
    set.targets[0].variables.score = 99;
    set.targets[0].lists.items = [{}];
    extension.deserializeSnapshot({TEXT: JSON.stringify(set)}, util);
    expect(code()).toBe('INVALID_DATA');
    expect(score.value).toBe(10);
  });
});

describe('JSON conversion', () => {
  it('produces plain JSON that other tools can use', () => {
    const {extension, util, code} = project();
    expect(extension.serializeData({KIND: 'list', NAME: 'items'}, util)).toBe('["a",2,true]');
    extension.deserializeData({KIND: 'list', NAME: 'items', TEXT: '[1,2]'}, util);
    expect(items.value).toEqual([1, 2]);
    extension.deserializeData({KIND: 'list', NAME: 'items', TEXT: '"x"'}, util);
    expect([code(), items.value]).toEqual(['INVALID_DATA', [1, 2]]);
    extension.deserializeData({KIND: 'variable', NAME: '☁ high', TEXT: '1'}, util);
    expect(code()).toBe('CLOUD_VARIABLE');
  });

  it('moves structured data through the other extension, and explains when it is missing', async () => {
    const {extension, util, opcodes, cat, code} = project();
    setups['cache']!(extension);
    await extension.saveData({KIND: 'structured', NAME: 'config', STORAGE: 's', KEY: 'c'}, util);
    expect(code()).toBe('STRUCTURED_DATA_UNAVAILABLE');
    const parse = vi.fn();
    opcodes['kubohiroyastructureddata_toJson'] = () => '{"a":[1,null]}';
    opcodes['kubohiroyastructureddata_parseJson'] = parse;
    await extension.saveData({KIND: 'structured', NAME: 'config', STORAGE: 's', KEY: 'c'}, util);
    await extension.loadData({KIND: 'structured', NAME: 'copy', STORAGE: 's', KEY: 'c'}, util);
    expect(code()).toBe('');
    expect(parse).toHaveBeenCalledWith({NAME: 'copy', TEXT: '{"a":[1,null]}'}, expect.objectContaining({target: cat}));
    parse.mockImplementation(() => { throw new Error('too large'); });
    await extension.loadData({KIND: 'structured', NAME: 'copy', STORAGE: 's', KEY: 'c'}, util);
    expect(extension.lastError({PART: 'message'}, util)).toBe('too large');
  });
});

describe('chosen folders and files', () => {
  it('stores items in a chosen folder with readable names', async () => {
    const {extension, util, code} = project();
    const folder = new FakeFolder('real');
    vi.stubGlobal('showDirectoryPicker', async () => folder);
    extension.useFolder({STORAGE: 's', ROOT: 'mine', PATH: ''});
    await extension.saveValue({VALUE: 1, STORAGE: 's', KEY: 'k'}, util);
    expect(code()).toBe('ROOT_NOT_OPEN');
    await extension.chooseFolder({ROOT: 'mine'}, util);
    for (const KEY of ['点数', 'a:b', 'CON', '.hidden', '50%']) await extension.saveValue({VALUE: 1, STORAGE: 's', KEY}, util);
    expect(code()).toBe('');
    expect([...folder.children.keys()].sort()).toEqual(['%2Ehidden.json', '%43ON.json', '50%25.json', 'a%3Ab.json', '点数.json']);
    expect(JSON.parse(await extension.listItems({STORAGE: 's'}, util))).toEqual(['.hidden', '50%', 'CON', 'a:b', '点数']);
  });

  it('uses a chosen single file as one slot', async () => {
    const {extension, util, code} = project();
    vi.stubGlobal('showOpenFilePicker', async () => []);
    vi.stubGlobal('showSaveFilePicker', async () => new FakeFile('save.json'));
    await extension.chooseFile({ROOT: 'f', MODE: 'save', FILENAME: 'save.json'}, util);
    extension.useFolder({STORAGE: 's', ROOT: 'f', PATH: ''});
    expect(await extension.hasItem({STORAGE: 's', KEY: 'x'}, util)).toBe(false);
    await extension.saveValue({VALUE: 7, STORAGE: 's', KEY: 'x'}, util);
    expect(await extension.loadValue({STORAGE: 's', KEY: 'anything'}, util)).toBe(7);
    expect(code()).toBe('');
  });

  it('keeps the previous file when a write fails', async () => {
    const {extension, util, code} = project();
    await extension.writeFile({DATA: 'good', FORMAT: 'text', PATH: 'a.txt', ROOT: 'opfs'}, util);
    (browser.opfs.children.get('a.txt') as FakeFile).failNextWrite = true;
    await extension.writeFile({DATA: 'bad', FORMAT: 'text', PATH: 'a.txt', ROOT: 'opfs'}, util);
    expect(code()).toBe('QUOTA_EXCEEDED');
    expect(await extension.readFile({FORMAT: 'text', PATH: 'a.txt', ROOT: 'opfs'}, util)).toBe('good');
  });
});
