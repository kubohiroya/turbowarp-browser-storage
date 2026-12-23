import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {BrowserStorageExtension} from '../src/extension.js';
import {host, installBrowser, target} from './helpers/environment.js';

let extension: BrowserStorageExtension;
let browser: ReturnType<typeof installBrowser>;
const util = {target: target('Stage', []), thread: {}};
const code = () => extension.lastError({PART: 'code'}, util);

beforeEach(() => {
  browser = installBrowser();
  extension = new BrowserStorageExtension(host().scratch);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('Web Storage: distinguishes empty from missing and clears only a prefix', () => {
  const at = (KEY: string) => ({AREA: 'localStorage', KEY});
  extension.webSet({...at('p:a'), VALUE: ''}, util);
  extension.webSet({...at('editor'), VALUE: 'keep'}, util);
  expect([extension.webHas(at('p:a'), util), extension.webHas(at('p:b'), util)]).toEqual([true, false]);
  extension.webClear({AREA: 'localStorage', PREFIX: ''}, util);
  expect(code()).toBe('INVALID_ARGUMENT');
  extension.webClear({AREA: 'localStorage', PREFIX: 'p:'}, util);
  expect(extension.webKeys({AREA: 'localStorage', PREFIX: ''}, util)).toBe('["editor"]');
  extension.webGet({AREA: 'cookie', KEY: 'x'}, util);
  expect(code()).toBe('INVALID_ARGUMENT');
});

it('IndexedDB: keeps types, needs a store, and reading creates nothing', async () => {
  const at = {DATABASE: 'db', STORE: 'one', KEY: 'k'};
  expect(await extension.idbGet(at, util)).toBe('');
  expect(await indexedDB.databases()).toEqual([]);
  await extension.idbPut({...at, VALUE: 1}, util);
  expect(code()).toBe('STORE_NOT_FOUND');
  await Promise.all(['one', 'two', 'three'].map(STORE => extension.idbCreateStore({DATABASE: 'db', STORE}, util)));
  expect(JSON.parse(await extension.idbStores(at, util))).toEqual(['one', 'three', 'two']);
  for (const VALUE of [1, true, 'text']) {
    await extension.idbPut({...at, VALUE}, util);
    expect(await extension.idbGet(at, util)).toBe(VALUE);
  }
  expect(await extension.idbKeys(at, util)).toBe('["k"]');
  await extension.idbClear(at, util);
  expect(await extension.idbHas(at, util)).toBe(false);
  await extension.idbDeleteDatabase(at, util);
  expect(await extension.idbStores(at, util)).toBe('[]');
  expect(code()).toBe('');
});

it('files: writes nested paths, appends in order, and handles binary data', async () => {
  const at = {ROOT: 'opfs', PATH: 'a/b.txt', FORMAT: 'text'};
  await Promise.all(['1', '2', '3'].map(TEXT => extension.appendFile({...at, TEXT}, util)));
  expect(await extension.readFile(at, util)).toBe('123');
  expect(await extension.fileInfo({...at, INFO: 'size'}, util)).toBe(3);
  expect(await extension.listFolder({ROOT: 'opfs', PATH: ''}, util)).toBe('["a/"]');
  await extension.deletePath({ROOT: 'opfs', PATH: 'a'}, util);
  expect(code()).toBe('FOLDER_NOT_EMPTY');
  const url = 'data:application/octet-stream;base64,AP+A';
  await extension.writeFile({ROOT: 'opfs', PATH: 'x.bin', FORMAT: 'dataURL', DATA: url}, util);
  expect(await extension.readFile({ROOT: 'opfs', PATH: 'x.bin', FORMAT: 'dataURL'}, util)).toBe(url);
  expect(await extension.pathExists({ROOT: 'opfs', PATH: 'a'}, util)).toBe(true);
  expect(await extension.pathExists({ROOT: 'opfs', PATH: 'none/deep'}, util)).toBe(false);
  await extension.readFile({...at, PATH: '../b.txt'}, util);
  expect(code()).toBe('INVALID_PATH');
  await extension.readFile({...at, PATH: 'none'}, util);
  expect(code()).toBe('NOT_FOUND');
});

it('Cache API: keeps keys a URL would normalize, and reading creates nothing', async () => {
  expect(await extension.cacheGet({CACHE: 'c', KEY: 'k'}, util)).toBe('');
  expect(browser.caches.size).toBe(0);
  for (const KEY of ['..', 'a b/c?d#e', '日本']) await extension.cachePut({CACHE: 'c', KEY, VALUE: KEY}, util);
  expect(JSON.parse(await extension.cacheKeys({CACHE: 'c'}, util))).toEqual(['..', 'a b/c?d#e', '日本']);
  expect(await extension.cacheGet({CACHE: 'c', KEY: '..'}, util)).toBe('..');
  await extension.cacheDrop({CACHE: 'c'}, util);
  expect(await extension.cacheHas({CACHE: 'c', KEY: '..'}, util)).toBe(false);
});

it('reports missing APIs without throwing', async () => {
  for (const name of ['indexedDB', 'localStorage', 'caches', 'navigator']) vi.stubGlobal(name, undefined);
  for (const API of ['indexedDB', 'localStorage', 'caches', 'opfs', 'pickers']) expect(extension.apiAvailable({API})).toBe(false);
  await extension.idbGet({DATABASE: 'd', STORE: 's', KEY: 'k'}, util);
  expect(code()).toBe('API_UNAVAILABLE');
  await extension.readFile({ROOT: 'opfs', PATH: 'a', FORMAT: 'text'}, util);
  expect(code()).toBe('API_UNAVAILABLE');
  await extension.chooseFolder({ROOT: 'f'}, util);
  expect(code()).toBe('API_UNAVAILABLE');
});
