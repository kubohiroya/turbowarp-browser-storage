# TurboWarp-Browser-Storage

<img src="assets/block-icon.svg" alt="" width="48" height="48">

English | [日本語](README.ja.md)

Saves variables, lists, and structured data through a browser storage API that the project selects, and exposes the same APIs directly as low-level blocks.

## What it does

**High level.** Give a storage a name, choose the API behind it, then save and load by name. Changing where data goes means changing one set up block; the save and load blocks stay the same.

```text
set up storage [save data] to use IndexedDB database [my-project] store [data]
save [variable] [score] to storage [save data] as [score]
load [variable] [score] from storage [save data] item [score]
```

| Set up block | Where each item goes | Suited to |
|---|---|---|
| IndexedDB | One record in an object store | Most projects |
| `localStorage` / `sessionStorage` | One key with your prefix | Small settings; data for this tab only |
| Files in `opfs` | One file in the private file system | Large data |
| Files in a chosen folder or file | A `.json` file the user can see | Backups and sharing |
| Cache API | One cache entry | Alternative to the above |

**Low level.** Direct blocks for Web Storage, IndexedDB, files (private file system and chosen folders), file pickers, and the Cache API.

## Runnable sample

[**Open Count Visits in TurboWarp Editor**](https://turbowarp.org/editor?project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-browser-storage%2Fsamples%2Fcount-visits.sb3) · [Download the SB3](https://kubohiroya.github.io/turbowarp-browser-storage/samples/count-visits.sb3)

Choose **Run without sandbox**, allow the extension, and click the green flag. `Visits` shows 1. Click again, or reload the page and click: it continues from the saved number.

## Requirements and safety

- The extension must run **unsandboxed**: it reads project variables and uses the storage of the page. Only load extension code that you trust.
- **Projects share storage.** Every project opened on the same site, such as `turbowarp.org`, can read and change the same databases, keys, files, and caches. Use a database, prefix, folder, or cache name unique to your project, and do not store secrets.
- Browsers may delete storage when space is low, and Safari may delete it after a period without visits. Use the protection block, or save to a chosen file, for data that must last.
- Choosing folders and files needs Chrome, Edge, or another Chromium browser on a computer. Check with `[file and folder pickers] is available?`.
- In Safari versions without `createWritable`, private files are written through a worker.

## Installation

Download [`dist/browser-storage.js`](dist/browser-storage.js?raw=1), open **Extensions → Custom Extension** in TurboWarp, load the file, and enable **Run extension without sandbox**.

As a version-pinned package:

```bash
pnpm add --save-exact @kubohiroya/turbowarp-browser-storage@0.1.0
```

## Important behavior

| Situation | Behavior |
|---|---|
| A block fails | The script continues. Commands change nothing, reporters return empty text, `0`, or `[]`. Read `last storage error [code]` next in the same script |
| Loading fails | The variable or list keeps its value. A set is checked completely before anything changes |
| A saved set has an entry with no matching variable | It is skipped and listed by `entries skipped by the last load` |
| Cloud variables | Not included in sets, and cannot be the destination of a load |
| Number types | Text, numbers, and Booleans keep their type, including `NaN` and `Infinity` |
| Two saves of the same item overlap | They are written in the order the blocks started |
| Project stop | A save already started finishes. Open confirmation dialogs close |
| Loading another project | Set up storages and chosen folders are forgotten; saved data stays |
| Single chosen file | Holds one item. The saved name is not used and the list of names is empty |

Saving to a storage that was not set up fails with `STORAGE_NOT_SET_UP`; there is no default, so that two projects do not overwrite each other by accident.

### Error codes

`API_UNAVAILABLE`, `CANCELLED`, `CLOUD_VARIABLE`, `DATABASE_BLOCKED`, `FOLDER_NOT_EMPTY`, `INVALID_ARGUMENT`, `INVALID_DATA`, `INVALID_PATH`, `KIND_MISMATCH`, `NOT_FOUND`, `PERMISSION_DENIED`, `QUOTA_EXCEEDED`, `ROOT_NOT_OPEN`, `STORAGE_FAILURE`, `STORAGE_NOT_SET_UP`, `STORE_NOT_FOUND`, `STRUCTURED_DATA_FAILED`, `STRUCTURED_DATA_UNAVAILABLE`, `UNSUPPORTED_VALUE`, `UNSUPPORTED_VERSION`, `VARIABLE_NOT_FOUND`

## Structured data

With [TurboWarp-Structured-Data](https://github.com/kubohiroya/turbowarp-structured-data) loaded and its `STRUCTURED_DATA_MVP` flag on, choose **structured data** as the kind to save or load a named value. The value is read and written through that extension's own `to JSON` and `parse JSON` blocks, so its limits apply (256 KiB when loading) and names belong to the sprite that runs the block.

[TurboWarp-KVS](https://github.com/kubohiroya/turbowarp-kvs) remains the smaller choice for plain key/value text, and its operations also compile for a server. The two extensions use separate databases.

## Saved format

```json
{"format":"turbowarp-browser-storage","version":1,"kind":"list","savedAt":"2026-12-23T00:00:00.000Z","data":["a",2,true]}
```

`kind` is `variable`, `list`, `structured`, or `snapshot`. Numbers that JSON cannot represent are written as `{"$number":"NaN"}`. The JSON conversion blocks produce only the `data` part. See [the architecture](docs/architecture.md).

## Block reference

<!-- BEGIN GENERATED BLOCKS -->

### High level: choose where to save

| Block | Opcode | Type | Description |
|---|---|---|---|
| `set up storage [STORAGE] to use IndexedDB database [DATABASE] store [STORE]` | `useIndexedDb` | Command | Defines a named storage backed by one IndexedDB object store. The database and store are created on the first save. |
| `set up storage [STORAGE] to use [AREA] with key prefix [PREFIX]` | `useWebStorage` | Command | Defines a named storage in localStorage or sessionStorage. Every key is stored as the prefix followed by the saved name; the prefix must not be empty. |
| `set up storage [STORAGE] to use files in [ROOT] folder [PATH]` | `useFolder` | Command | Defines a named storage that keeps one file per saved name. ROOT is opfs for the private file system, or the name of a folder or file opened with a choose block. When ROOT is a single chosen file, that file holds one item and the saved name is not used. |
| `set up storage [STORAGE] to use cache [CACHE]` | `useCache` | Command | Defines a named storage backed by the Cache API. |
| `set format of storage [STORAGE] to [FORMAT]` | `setFormat` | Command | Chooses how later saves are written: compact JSON (the initial setting), indented JSON, or gzip-compressed JSON. Loading detects the format, so earlier saves stay readable. |
| `settings of storage [STORAGE] as JSON` | `storageSettings` | Reporter | Returns the current settings of a named storage as JSON. |

### High level: save and load

| Block | Opcode | Type | Description |
|---|---|---|---|
| `save [KIND] [NAME] to storage [STORAGE] as [KEY]` | `saveData` | Command | Serializes one variable, list, or named value of the Structured Data extension and writes it. A sprite-only variable is preferred over one for all sprites with the same name. |
| `load [KIND] [NAME] from storage [STORAGE] item [KEY]` | `loadData` | Command | Reads and deserializes one item into an existing variable or list, or into a Structured Data name. Nothing changes when the item is missing, damaged, or was saved as a different kind. |
| `save all variables and lists of [SCOPE] to storage [STORAGE] as [KEY]` | `saveSnapshot` | Command | Saves every variable and list in the scope as one item. Cloud variables and clones are not included. |
| `load all variables and lists from storage [STORAGE] item [KEY]` | `loadSnapshot` | Command | Restores a saved set by sprite and variable name. An item saved with this sprite only is restored into the sprite running the block. Entries with no matching variable are skipped and reported by the skipped entries block. |
| `entries skipped by the last load as JSON` | `skippedEntries` | Reporter | Returns the names that the last set load in this script could not match, as a JSON array. |
| `save value [VALUE] to storage [STORAGE] as [KEY]` | `saveValue` | Command | Saves one value without needing a variable. |
| `value of [KEY] in storage [STORAGE]` | `loadValue` | Reporter | Returns a value saved by the save value block or from a variable. Returns empty text on failure. |
| `[KEY] is saved in storage [STORAGE]?` | `hasItem` | Boolean | Reports whether an item exists. |
| `delete [KEY] from storage [STORAGE]` | `deleteItem` | Command | Deletes one item. A missing item is not an error. A single chosen file is emptied, not removed. |
| `names saved in storage [STORAGE] as JSON` | `listItems` | Reporter | Returns the sorted saved names as a JSON array. |

### High level: JSON conversion

| Block | Opcode | Type | Description |
|---|---|---|---|
| `[KIND] [NAME] as JSON` | `serializeData` | Reporter | Serializes a variable, list, or Structured Data name to JSON without saving it. |
| `set [KIND] [NAME] from JSON [TEXT]` | `deserializeData` | Command | Deserializes JSON into an existing variable or list, or into a Structured Data name. |
| `all variables and lists of [SCOPE] as JSON` | `serializeSnapshot` | Reporter | Serializes every variable and list in the scope to one JSON text. |
| `set all variables and lists from JSON [TEXT]` | `deserializeSnapshot` | Command | Restores the JSON made by the block above, with the same matching rules as loading a saved set. |

### Status and support

| Block | Opcode | Type | Description |
|---|---|---|---|
| `last storage error [PART]` | `lastError` | Reporter | Returns the error of the most recent block of this extension in the same script, or empty text when it succeeded. |
| `[API] is available?` | `apiAvailable` | Boolean | Reports whether this browser and page offer an API. |
| `browser storage [MEASURE] in bytes` | `storageEstimate` | Reporter | Returns the browser estimate for this site, shared by every project opened on it. |
| `browser storage is protected from automatic deletion?` | `isPersistent` | Boolean | Reports whether the browser has granted persistent storage. |
| `ask the browser to protect storage from automatic deletion` | `requestPersistence` | Command | Requests persistent storage. The browser decides; check the result with the block above. |

### Low level: Web Storage

| Block | Opcode | Type | Description |
|---|---|---|---|
| `[AREA] set [KEY] to [VALUE]` | `webSet` | Command | Calls setItem. |
| `[AREA] value of [KEY]` | `webGet` | Reporter | Calls getItem. Returns empty text when the key is missing. |
| `[AREA] has [KEY]?` | `webHas` | Boolean | Reports whether a key exists. |
| `[AREA] remove [KEY]` | `webRemove` | Command | Calls removeItem. |
| `[AREA] keys starting with [PREFIX] as JSON` | `webKeys` | Reporter | Returns the sorted matching keys as a JSON array. |
| `[AREA] remove all keys starting with [PREFIX]` | `webClear` | Command | Removes the matching keys. An empty prefix is rejected, because the area also holds the settings of the editor and other projects. |

### Low level: IndexedDB

| Block | Opcode | Type | Description |
|---|---|---|---|
| `IndexedDB create store [STORE] in database [DATABASE]` | `idbCreateStore` | Command | Creates the database and object store when missing, raising the database version as needed. |
| `IndexedDB put [VALUE] at [KEY] in store [STORE] of [DATABASE]` | `idbPut` | Command | Writes one text, number, or Boolean. The store must exist. |
| `IndexedDB value at [KEY] in store [STORE] of [DATABASE]` | `idbGet` | Reporter | Reads one value with its type. Returns empty text when missing; objects written by other programs are returned as JSON. |
| `IndexedDB has [KEY] in store [STORE] of [DATABASE]?` | `idbHas` | Boolean | Reports whether a key exists. Returns false for a missing database or store. |
| `IndexedDB delete [KEY] from store [STORE] of [DATABASE]` | `idbDelete` | Command | Deletes one key. |
| `IndexedDB keys in store [STORE] of [DATABASE] as JSON` | `idbKeys` | Reporter | Returns the text keys in IndexedDB order as a JSON array. |
| `IndexedDB clear store [STORE] of [DATABASE]` | `idbClear` | Command | Deletes every record in one store. |
| `IndexedDB stores in [DATABASE] as JSON` | `idbStores` | Reporter | Returns the object store names as a JSON array, empty for a missing database. |
| `IndexedDB delete database [DATABASE]` | `idbDeleteDatabase` | Command | Deletes a whole database of this site. The name is not limited to databases made by this extension. |

### Low level: files

| Block | Opcode | Type | Description |
|---|---|---|---|
| `write [DATA] as [FORMAT] to file [PATH] in [ROOT]` | `writeFile` | Command | Replaces the file, creating it and its parent folders when missing. Use an empty PATH when ROOT is a single chosen file. |
| `append [TEXT] to file [PATH] in [ROOT]` | `appendFile` | Command | Adds text to the end of a file, creating it when missing. |
| `file [PATH] in [ROOT] as [FORMAT]` | `readFile` | Reporter | Reads a file as UTF-8 text or as a data URL for binary content. |
| `file or folder [PATH] exists in [ROOT]?` | `pathExists` | Boolean | Reports whether a file or folder exists. |
| `[INFO] of file [PATH] in [ROOT]` | `fileInfo` | Reporter | Returns the size in bytes or the modification time in milliseconds since 1970. |
| `names in folder [PATH] of [ROOT] as JSON` | `listFolder` | Reporter | Returns sorted names as a JSON array. Folder names end with a slash. An empty PATH means the root. |
| `create folder [PATH] in [ROOT]` | `createFolder` | Command | Creates a folder and its parents. |
| `delete file or empty folder [PATH] in [ROOT]` | `deletePath` | Command | Deletes one file or an empty folder. A folder with contents is refused. |

### Low level: folders and files on this device

| Block | Opcode | Type | Description |
|---|---|---|---|
| `ask to choose a folder as [ROOT]` | `chooseFolder` | Command | Opens the folder picker and gives the chosen folder a name for the file blocks. A dialog asks for a click when the browser needs one. |
| `ask to choose a file to [MODE] as [ROOT] suggested name [FILENAME]` | `chooseFile` | Command | Opens a file picker and names the chosen file. The suggested name is used only for saving. |
| `[ROOT] is open?` | `rootIsOpen` | Boolean | Reports whether a chosen folder or file is available under this name. |
| `remember [ROOT] for the next visit` | `rememberRoot` | Command | Keeps the reference, not the contents, in IndexedDB. |
| `reopen remembered [ROOT]` | `restoreRoot` | Command | Reopens a remembered folder or file. The browser may ask for permission again. |
| `close and forget [ROOT]` | `forgetRoot` | Command | Closes the name and deletes the remembered reference. The files are not changed. |

### Low level: Cache API

| Block | Opcode | Type | Description |
|---|---|---|---|
| `cache [CACHE] put [VALUE] at [KEY]` | `cachePut` | Command | Stores text in a cache. |
| `cache [CACHE] value at [KEY]` | `cacheGet` | Reporter | Reads text, or returns empty text when missing. |
| `cache [CACHE] has [KEY]?` | `cacheHas` | Boolean | Reports whether a key exists. |
| `cache [CACHE] delete [KEY]` | `cacheDelete` | Command | Deletes one key. |
| `cache [CACHE] keys as JSON` | `cacheKeys` | Reporter | Returns the sorted keys written by this extension as a JSON array. |
| `delete cache [CACHE]` | `cacheDrop` | Command | Deletes a whole cache of this site. |

<!-- END GENERATED BLOCKS -->

## Development

Created from [turbowarp-extension-template](https://github.com/kubohiroya/turbowarp-extension-template), whose contribution, style, distribution, and Pages guides apply here. Node.js 24 or newer is required.

```bash
pnpm install --frozen-lockfile
pnpm run docs           # after editing src/block-definitions.json
pnpm run build
pnpm run samples:build
pnpm run check
```

## License

SPDX-License-Identifier: MPL-2.0
