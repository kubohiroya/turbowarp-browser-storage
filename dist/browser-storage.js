// Name: TurboWarp-Browser-Storage
// ID: kubohiroyabrowserstorage
// Description: Save variables, lists and structured data through a storage you choose, or use browser storage APIs directly.
// By: Hiroya Kubo
// License: MPL-2.0

(function (Scratch) {
  'use strict';

// src/config.ts
var extensionConfig = Object.freeze({
	id: "kubohiroyabrowserstorage",
	slug: "browser-storage",
	name: "TurboWarp-Browser-Storage",
	description: "Save variables, lists and structured data through a storage you choose, or use browser storage APIs directly.",
	author: "Hiroya Kubo",
	license: "MPL-2.0",
	unsandboxed: true,
	docsURI: "https://kubohiroya.github.io/turbowarp-browser-storage/",
	blockIconURI: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0OCA0OCI+PHBhdGggZD0iTTYgMTF2MjRjMCAzLjMgNi4zIDYgMTQgNnMxNC0yLjcgMTQtNlYxMXoiIGZpbGw9IiMyRjZGOEYiLz48ZWxsaXBzZSBjeD0iMjAiIGN5PSIxMSIgcng9IjE0IiByeT0iNiIgZmlsbD0iIzlBRDRFQSIvPjxwYXRoIGQ9Ik02IDE5YzAgMy4zIDYuMyA2IDE0IDZzMTQtMi43IDE0LTZNNiAyN2MwIDMuMyA2LjMgNiAxNCA2czE0LTIuNyAxNC02IiBmaWxsPSJub25lIiBzdHJva2U9IiM5QUQ0RUEiIHN0cm9rZS13aWR0aD0iMi41Ii8+PHBhdGggZD0iTTI1IDI2aDdsMyAzaDl2MTRIMjV6IiBmaWxsPSIjRkZCRjAwIiBzdHJva2U9IiNmZmZmZmYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIvPjwvc3ZnPg=="
});
var block_definitions_default = {
	extensionName: "Browser Storage",
	extensionNameJa: "ブラウザストレージ",
	sections: [
		{
			"id": "setup",
			"text": "High level: choose where to save",
			"textJa": "高レベル: 保存先の設定"
		},
		{
			"id": "data",
			"text": "High level: save and load",
			"textJa": "高レベル: 保存と読み込み"
		},
		{
			"id": "serialization",
			"text": "High level: JSON conversion",
			"textJa": "高レベル: JSON 変換"
		},
		{
			"id": "status",
			"text": "Status and support",
			"textJa": "状態と対応状況"
		},
		{
			"id": "web",
			"text": "Low level: Web Storage",
			"textJa": "低レベル: Web Storage"
		},
		{
			"id": "idb",
			"text": "Low level: IndexedDB",
			"textJa": "低レベル: IndexedDB"
		},
		{
			"id": "files",
			"text": "Low level: files",
			"textJa": "低レベル: ファイル"
		},
		{
			"id": "pickers",
			"text": "Low level: folders and files on this device",
			"textJa": "低レベル: 端末のフォルダーとファイル"
		},
		{
			"id": "cache",
			"text": "Low level: Cache API",
			"textJa": "低レベル: Cache API"
		}
	],
	blocks: [
		{
			"opcode": "useIndexedDb",
			"blockType": "COMMAND",
			"section": "setup",
			"text": "set up storage [STORAGE] to use IndexedDB database [DATABASE] store [STORE]",
			"textJa": "保存先 [STORAGE] に IndexedDB のデータベース [DATABASE] ストア [STORE] を使う",
			"description": "Defines a named storage backed by one IndexedDB object store. The database and store are created on the first save.",
			"descriptionJa": "名前付きの保存先を、IndexedDB の1つのオブジェクトストアに割り当てます。データベースとストアは最初の保存時に作られます。",
			"arguments": {
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				}
			}
		},
		{
			"opcode": "useWebStorage",
			"blockType": "COMMAND",
			"section": "setup",
			"text": "set up storage [STORAGE] to use [AREA] with key prefix [PREFIX]",
			"textJa": "保存先 [STORAGE] に [AREA] をキーの接頭辞 [PREFIX] で使う",
			"description": "Defines a named storage in localStorage or sessionStorage. Every key is stored as the prefix followed by the saved name; the prefix must not be empty.",
			"descriptionJa": "名前付きの保存先を localStorage または sessionStorage に割り当てます。キーは「接頭辞＋保存名」になります。接頭辞は空にできません。",
			"arguments": {
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"PREFIX": {
					"type": "STRING",
					"defaultValue": "my-project:"
				}
			}
		},
		{
			"opcode": "useFolder",
			"blockType": "COMMAND",
			"section": "setup",
			"text": "set up storage [STORAGE] to use files in [ROOT] folder [PATH]",
			"textJa": "保存先 [STORAGE] に [ROOT] のフォルダー [PATH] のファイルを使う",
			"description": "Defines a named storage that keeps one file per saved name. ROOT is opfs for the private file system, or the name of a folder or file opened with a choose block. When ROOT is a single chosen file, that file holds one item and the saved name is not used.",
			"descriptionJa": "保存名ごとに1ファイルを作る保存先です。ROOT は非公開領域の opfs、または選択ブロックで開いたフォルダー・ファイルの名前です。1つのファイルを選んだ場合は、そのファイルに1件だけを保存し、保存名は使いません。",
			"arguments": {
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				},
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "useCache",
			"blockType": "COMMAND",
			"section": "setup",
			"text": "set up storage [STORAGE] to use cache [CACHE]",
			"textJa": "保存先 [STORAGE] にキャッシュ [CACHE] を使う",
			"description": "Defines a named storage backed by the Cache API.",
			"descriptionJa": "名前付きの保存先を Cache API のキャッシュに割り当てます。",
			"arguments": {
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"CACHE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "setFormat",
			"blockType": "COMMAND",
			"section": "setup",
			"text": "set format of storage [STORAGE] to [FORMAT]",
			"textJa": "保存先 [STORAGE] の形式を [FORMAT] にする",
			"description": "Chooses how later saves are written: compact JSON (the initial setting), indented JSON, or gzip-compressed JSON. Loading detects the format, so earlier saves stay readable.",
			"descriptionJa": "以後の保存形式を選びます。圧縮しない JSON（初期設定）、字下げした JSON、gzip 圧縮した JSON があります。読み込み時は形式を自動判別するので、以前の保存も読めます。",
			"arguments": {
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"FORMAT": {
					"type": "STRING",
					"menu": "formats",
					"defaultValue": "json"
				}
			}
		},
		{
			"opcode": "storageSettings",
			"blockType": "REPORTER",
			"section": "setup",
			"text": "settings of storage [STORAGE] as JSON",
			"textJa": "保存先 [STORAGE] の設定 (JSON)",
			"description": "Returns the current settings of a named storage as JSON.",
			"descriptionJa": "保存先の現在の設定を JSON で返します。",
			"arguments": { "STORAGE": {
				"type": "STRING",
				"defaultValue": "save data"
			} }
		},
		{
			"opcode": "saveData",
			"blockType": "COMMAND",
			"section": "data",
			"text": "save [KIND] [NAME] to storage [STORAGE] as [KEY]",
			"textJa": "[KIND] [NAME] を保存先 [STORAGE] に [KEY] として保存する",
			"description": "Serializes one variable, list, or named value of the Structured Data extension and writes it. A sprite-only variable is preferred over one for all sprites with the same name.",
			"descriptionJa": "変数・リスト・構造化データ（Structured Data 拡張）を1つシリアライズして書き込みます。同名の場合は「このスプライトのみ」の変数を優先します。",
			"arguments": {
				"KIND": {
					"type": "STRING",
					"menu": "dataKinds",
					"defaultValue": "variable"
				},
				"NAME": {
					"type": "STRING",
					"defaultValue": "score"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "score"
				}
			}
		},
		{
			"opcode": "loadData",
			"blockType": "COMMAND",
			"section": "data",
			"text": "load [KIND] [NAME] from storage [STORAGE] item [KEY]",
			"textJa": "[KIND] [NAME] に保存先 [STORAGE] の [KEY] を読み込む",
			"description": "Reads and deserializes one item into an existing variable or list, or into a Structured Data name. Nothing changes when the item is missing, damaged, or was saved as a different kind.",
			"descriptionJa": "保存した1件を読み込み、既存の変数・リスト、または構造化データへ復元します。項目がない・壊れている・種類が違う場合は何も変更しません。",
			"arguments": {
				"KIND": {
					"type": "STRING",
					"menu": "dataKinds",
					"defaultValue": "variable"
				},
				"NAME": {
					"type": "STRING",
					"defaultValue": "score"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "score"
				}
			}
		},
		{
			"opcode": "saveSnapshot",
			"blockType": "COMMAND",
			"section": "data",
			"text": "save all variables and lists of [SCOPE] to storage [STORAGE] as [KEY]",
			"textJa": "[SCOPE] の全変数とリストを保存先 [STORAGE] に [KEY] として保存する",
			"description": "Saves every variable and list in the scope as one item. Cloud variables and clones are not included.",
			"descriptionJa": "範囲内のすべての変数とリストを1件にまとめて保存します。クラウド変数とクローンは含みません。",
			"arguments": {
				"SCOPE": {
					"type": "STRING",
					"menu": "scopes",
					"defaultValue": "project"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "slot 1"
				}
			}
		},
		{
			"opcode": "loadSnapshot",
			"blockType": "COMMAND",
			"section": "data",
			"text": "load all variables and lists from storage [STORAGE] item [KEY]",
			"textJa": "保存先 [STORAGE] の [KEY] から全変数とリストを読み込む",
			"description": "Restores a saved set by sprite and variable name. An item saved with this sprite only is restored into the sprite running the block. Entries with no matching variable are skipped and reported by the skipped entries block.",
			"descriptionJa": "スプライト名と変数名を照合して復元します。「このスプライトのみ」で保存したものは、ブロックを実行したスプライトへ復元します。対応する変数がない項目は飛ばし、「読み飛ばした項目」ブロックで確認できます。",
			"arguments": {
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "slot 1"
				}
			}
		},
		{
			"opcode": "skippedEntries",
			"blockType": "REPORTER",
			"section": "data",
			"text": "entries skipped by the last load as JSON",
			"textJa": "直前の読み込みで読み飛ばした項目 (JSON)",
			"description": "Returns the names that the last set load in this script could not match, as a JSON array.",
			"descriptionJa": "このスクリプトで直前に行った一括読み込みで、対応する変数がなかった項目名を JSON 配列で返します。",
			"arguments": {}
		},
		{
			"opcode": "saveValue",
			"blockType": "COMMAND",
			"section": "data",
			"text": "save value [VALUE] to storage [STORAGE] as [KEY]",
			"textJa": "値 [VALUE] を保存先 [STORAGE] に [KEY] として保存する",
			"description": "Saves one value without needing a variable.",
			"descriptionJa": "変数を使わずに値を1つ保存します。",
			"arguments": {
				"VALUE": {
					"type": "STRING",
					"defaultValue": "hello"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "message"
				}
			}
		},
		{
			"opcode": "loadValue",
			"blockType": "REPORTER",
			"section": "data",
			"text": "value of [KEY] in storage [STORAGE]",
			"textJa": "保存先 [STORAGE] の [KEY] の値",
			"description": "Returns a value saved by the save value block or from a variable. Returns empty text on failure.",
			"descriptionJa": "「値を保存する」または変数から保存した値を返します。失敗時は空文字列です。",
			"arguments": {
				"KEY": {
					"type": "STRING",
					"defaultValue": "message"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				}
			}
		},
		{
			"opcode": "hasItem",
			"blockType": "BOOLEAN",
			"section": "data",
			"text": "[KEY] is saved in storage [STORAGE]?",
			"textJa": "保存先 [STORAGE] に [KEY] がある",
			"description": "Reports whether an item exists.",
			"descriptionJa": "項目があるかどうかを返します。",
			"arguments": {
				"KEY": {
					"type": "STRING",
					"defaultValue": "score"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				}
			}
		},
		{
			"opcode": "deleteItem",
			"blockType": "COMMAND",
			"section": "data",
			"text": "delete [KEY] from storage [STORAGE]",
			"textJa": "保存先 [STORAGE] から [KEY] を削除する",
			"description": "Deletes one item. A missing item is not an error. A single chosen file is emptied, not removed.",
			"descriptionJa": "項目を1つ削除します。項目がなくてもエラーになりません。選択した単独のファイルは削除せず、空にします。",
			"arguments": {
				"KEY": {
					"type": "STRING",
					"defaultValue": "score"
				},
				"STORAGE": {
					"type": "STRING",
					"defaultValue": "save data"
				}
			}
		},
		{
			"opcode": "listItems",
			"blockType": "REPORTER",
			"section": "data",
			"text": "names saved in storage [STORAGE] as JSON",
			"textJa": "保存先 [STORAGE] にある保存名の一覧 (JSON)",
			"description": "Returns the sorted saved names as a JSON array.",
			"descriptionJa": "保存名を並べ替えて JSON 配列で返します。",
			"arguments": { "STORAGE": {
				"type": "STRING",
				"defaultValue": "save data"
			} }
		},
		{
			"opcode": "serializeData",
			"blockType": "REPORTER",
			"section": "serialization",
			"text": "[KIND] [NAME] as JSON",
			"textJa": "[KIND] [NAME] の JSON",
			"description": "Serializes a variable, list, or Structured Data name to JSON without saving it.",
			"descriptionJa": "変数・リスト・構造化データを、保存せずに JSON へシリアライズします。",
			"arguments": {
				"KIND": {
					"type": "STRING",
					"menu": "dataKinds",
					"defaultValue": "variable"
				},
				"NAME": {
					"type": "STRING",
					"defaultValue": "score"
				}
			}
		},
		{
			"opcode": "deserializeData",
			"blockType": "COMMAND",
			"section": "serialization",
			"text": "set [KIND] [NAME] from JSON [TEXT]",
			"textJa": "[KIND] [NAME] を JSON [TEXT] から復元する",
			"description": "Deserializes JSON into an existing variable or list, or into a Structured Data name.",
			"descriptionJa": "JSON をデシリアライズし、既存の変数・リスト、または構造化データへ入れます。",
			"arguments": {
				"KIND": {
					"type": "STRING",
					"menu": "dataKinds",
					"defaultValue": "list"
				},
				"NAME": {
					"type": "STRING",
					"defaultValue": "items"
				},
				"TEXT": {
					"type": "STRING",
					"defaultValue": "[\"apple\",\"orange\"]"
				}
			}
		},
		{
			"opcode": "serializeSnapshot",
			"blockType": "REPORTER",
			"section": "serialization",
			"text": "all variables and lists of [SCOPE] as JSON",
			"textJa": "[SCOPE] の全変数とリストの JSON",
			"description": "Serializes every variable and list in the scope to one JSON text.",
			"descriptionJa": "範囲内のすべての変数とリストを1つの JSON にします。",
			"arguments": { "SCOPE": {
				"type": "STRING",
				"menu": "scopes",
				"defaultValue": "project"
			} }
		},
		{
			"opcode": "deserializeSnapshot",
			"blockType": "COMMAND",
			"section": "serialization",
			"text": "set all variables and lists from JSON [TEXT]",
			"textJa": "全変数とリストを JSON [TEXT] から復元する",
			"description": "Restores the JSON made by the block above, with the same matching rules as loading a saved set.",
			"descriptionJa": "上のブロックで作った JSON から復元します。照合の規則は一括読み込みと同じです。",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": ""
			} }
		},
		{
			"opcode": "lastError",
			"blockType": "REPORTER",
			"section": "status",
			"text": "last storage error [PART]",
			"textJa": "直前の保存エラーの [PART]",
			"description": "Returns the error of the most recent block of this extension in the same script, or empty text when it succeeded.",
			"descriptionJa": "同じスクリプトで直前に実行したこの拡張のブロックのエラーを返します。成功していれば空文字列です。",
			"arguments": { "PART": {
				"type": "STRING",
				"menu": "errorParts",
				"defaultValue": "code"
			} }
		},
		{
			"opcode": "apiAvailable",
			"blockType": "BOOLEAN",
			"section": "status",
			"text": "[API] is available?",
			"textJa": "[API] を使える",
			"description": "Reports whether this browser and page offer an API.",
			"descriptionJa": "このブラウザとページで API を使えるかどうかを返します。",
			"arguments": { "API": {
				"type": "STRING",
				"menu": "apis",
				"defaultValue": "indexedDB"
			} }
		},
		{
			"opcode": "storageEstimate",
			"blockType": "REPORTER",
			"section": "status",
			"text": "browser storage [MEASURE] in bytes",
			"textJa": "ブラウザの保存領域の [MEASURE] (バイト)",
			"description": "Returns the browser estimate for this site, shared by every project opened on it.",
			"descriptionJa": "このサイト全体の推定値を返します。同じサイトで開いた全作品の合計です。",
			"arguments": { "MEASURE": {
				"type": "STRING",
				"menu": "measures",
				"defaultValue": "usage"
			} }
		},
		{
			"opcode": "isPersistent",
			"blockType": "BOOLEAN",
			"section": "status",
			"text": "browser storage is protected from automatic deletion?",
			"textJa": "保存領域は自動削除から保護されている",
			"description": "Reports whether the browser has granted persistent storage.",
			"descriptionJa": "永続ストレージが許可されているかどうかを返します。",
			"arguments": {}
		},
		{
			"opcode": "requestPersistence",
			"blockType": "COMMAND",
			"section": "status",
			"text": "ask the browser to protect storage from automatic deletion",
			"textJa": "保存領域を自動削除から保護するようブラウザに求める",
			"description": "Requests persistent storage. The browser decides; check the result with the block above.",
			"descriptionJa": "永続ストレージを要求します。許可はブラウザが判断するので、結果は上のブロックで確認します。",
			"arguments": {}
		},
		{
			"opcode": "webSet",
			"blockType": "COMMAND",
			"section": "web",
			"text": "[AREA] set [KEY] to [VALUE]",
			"textJa": "[AREA] の [KEY] を [VALUE] にする",
			"description": "Calls setItem.",
			"descriptionJa": "setItem を呼びます。",
			"arguments": {
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "my-project:name"
				},
				"VALUE": {
					"type": "STRING",
					"defaultValue": "hello"
				}
			}
		},
		{
			"opcode": "webGet",
			"blockType": "REPORTER",
			"section": "web",
			"text": "[AREA] value of [KEY]",
			"textJa": "[AREA] の [KEY] の値",
			"description": "Calls getItem. Returns empty text when the key is missing.",
			"descriptionJa": "getItem を呼びます。キーがなければ空文字列です。",
			"arguments": {
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "my-project:name"
				}
			}
		},
		{
			"opcode": "webHas",
			"blockType": "BOOLEAN",
			"section": "web",
			"text": "[AREA] has [KEY]?",
			"textJa": "[AREA] に [KEY] がある",
			"description": "Reports whether a key exists.",
			"descriptionJa": "キーがあるかどうかを返します。",
			"arguments": {
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "my-project:name"
				}
			}
		},
		{
			"opcode": "webRemove",
			"blockType": "COMMAND",
			"section": "web",
			"text": "[AREA] remove [KEY]",
			"textJa": "[AREA] から [KEY] を削除する",
			"description": "Calls removeItem.",
			"descriptionJa": "removeItem を呼びます。",
			"arguments": {
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "my-project:name"
				}
			}
		},
		{
			"opcode": "webKeys",
			"blockType": "REPORTER",
			"section": "web",
			"text": "[AREA] keys starting with [PREFIX] as JSON",
			"textJa": "[AREA] の [PREFIX] で始まるキーの一覧 (JSON)",
			"description": "Returns the sorted matching keys as a JSON array.",
			"descriptionJa": "一致するキーを並べ替えて JSON 配列で返します。",
			"arguments": {
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"PREFIX": {
					"type": "STRING",
					"defaultValue": "my-project:"
				}
			}
		},
		{
			"opcode": "webClear",
			"blockType": "COMMAND",
			"section": "web",
			"text": "[AREA] remove all keys starting with [PREFIX]",
			"textJa": "[AREA] から [PREFIX] で始まるキーをすべて削除する",
			"description": "Removes the matching keys. An empty prefix is rejected, because the area also holds the settings of the editor and other projects.",
			"descriptionJa": "一致するキーを削除します。同じ領域にエディターの設定や他の作品のデータもあるため、空の接頭辞は拒否します。",
			"arguments": {
				"AREA": {
					"type": "STRING",
					"menu": "webAreas",
					"defaultValue": "localStorage"
				},
				"PREFIX": {
					"type": "STRING",
					"defaultValue": "my-project:"
				}
			}
		},
		{
			"opcode": "idbCreateStore",
			"blockType": "COMMAND",
			"section": "idb",
			"text": "IndexedDB create store [STORE] in database [DATABASE]",
			"textJa": "IndexedDB データベース [DATABASE] にストア [STORE] を作る",
			"description": "Creates the database and object store when missing, raising the database version as needed.",
			"descriptionJa": "データベースとオブジェクトストアがなければ作ります。必要に応じてデータベースの版を上げます。",
			"arguments": {
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				}
			}
		},
		{
			"opcode": "idbPut",
			"blockType": "COMMAND",
			"section": "idb",
			"text": "IndexedDB put [VALUE] at [KEY] in store [STORE] of [DATABASE]",
			"textJa": "IndexedDB [DATABASE] のストア [STORE] の [KEY] に [VALUE] を入れる",
			"description": "Writes one text, number, or Boolean. The store must exist.",
			"descriptionJa": "文字列・数値・真偽値を1つ書き込みます。ストアが必要です。",
			"arguments": {
				"VALUE": {
					"type": "STRING",
					"defaultValue": "hello"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				},
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "idbGet",
			"blockType": "REPORTER",
			"section": "idb",
			"text": "IndexedDB value at [KEY] in store [STORE] of [DATABASE]",
			"textJa": "IndexedDB [DATABASE] のストア [STORE] の [KEY] の値",
			"description": "Reads one value with its type. Returns empty text when missing; objects written by other programs are returned as JSON.",
			"descriptionJa": "値を型ごと読み出します。なければ空文字列です。他のプログラムが書いたオブジェクトは JSON で返します。",
			"arguments": {
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				},
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "idbHas",
			"blockType": "BOOLEAN",
			"section": "idb",
			"text": "IndexedDB has [KEY] in store [STORE] of [DATABASE]?",
			"textJa": "IndexedDB [DATABASE] のストア [STORE] に [KEY] がある",
			"description": "Reports whether a key exists. Returns false for a missing database or store.",
			"descriptionJa": "キーがあるかどうかを返します。データベースやストアがなければ false です。",
			"arguments": {
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				},
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "idbDelete",
			"blockType": "COMMAND",
			"section": "idb",
			"text": "IndexedDB delete [KEY] from store [STORE] of [DATABASE]",
			"textJa": "IndexedDB [DATABASE] のストア [STORE] から [KEY] を削除する",
			"description": "Deletes one key.",
			"descriptionJa": "キーを1つ削除します。",
			"arguments": {
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				},
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "idbKeys",
			"blockType": "REPORTER",
			"section": "idb",
			"text": "IndexedDB keys in store [STORE] of [DATABASE] as JSON",
			"textJa": "IndexedDB [DATABASE] のストア [STORE] のキー一覧 (JSON)",
			"description": "Returns the text keys in IndexedDB order as a JSON array.",
			"descriptionJa": "文字列のキーを IndexedDB の順で JSON 配列にして返します。",
			"arguments": {
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "idbClear",
			"blockType": "COMMAND",
			"section": "idb",
			"text": "IndexedDB clear store [STORE] of [DATABASE]",
			"textJa": "IndexedDB [DATABASE] のストア [STORE] を空にする",
			"description": "Deletes every record in one store.",
			"descriptionJa": "ストアの全レコードを削除します。",
			"arguments": {
				"STORE": {
					"type": "STRING",
					"defaultValue": "data"
				},
				"DATABASE": {
					"type": "STRING",
					"defaultValue": "my-project"
				}
			}
		},
		{
			"opcode": "idbStores",
			"blockType": "REPORTER",
			"section": "idb",
			"text": "IndexedDB stores in [DATABASE] as JSON",
			"textJa": "IndexedDB [DATABASE] のストア一覧 (JSON)",
			"description": "Returns the object store names as a JSON array, empty for a missing database.",
			"descriptionJa": "オブジェクトストア名を JSON 配列で返します。データベースがなければ空の配列です。",
			"arguments": { "DATABASE": {
				"type": "STRING",
				"defaultValue": "my-project"
			} }
		},
		{
			"opcode": "idbDeleteDatabase",
			"blockType": "COMMAND",
			"section": "idb",
			"text": "IndexedDB delete database [DATABASE]",
			"textJa": "IndexedDB データベース [DATABASE] を削除する",
			"description": "Deletes a whole database of this site. The name is not limited to databases made by this extension.",
			"descriptionJa": "このサイトのデータベースを丸ごと削除します。この拡張が作ったもの以外も対象になるので注意してください。",
			"arguments": { "DATABASE": {
				"type": "STRING",
				"defaultValue": "my-project"
			} }
		},
		{
			"opcode": "writeFile",
			"blockType": "COMMAND",
			"section": "files",
			"text": "write [DATA] as [FORMAT] to file [PATH] in [ROOT]",
			"textJa": "[ROOT] のファイル [PATH] に [DATA] を [FORMAT] として書き込む",
			"description": "Replaces the file, creating it and its parent folders when missing. Use an empty PATH when ROOT is a single chosen file.",
			"descriptionJa": "ファイルを置き換えます。ファイルや途中のフォルダーがなければ作ります。ROOT が単独のファイルなら PATH を空にします。",
			"arguments": {
				"DATA": {
					"type": "STRING",
					"defaultValue": "hello"
				},
				"FORMAT": {
					"type": "STRING",
					"menu": "fileFormats",
					"defaultValue": "text"
				},
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project/note.txt"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "appendFile",
			"blockType": "COMMAND",
			"section": "files",
			"text": "append [TEXT] to file [PATH] in [ROOT]",
			"textJa": "[ROOT] のファイル [PATH] の末尾に [TEXT] を追加する",
			"description": "Adds text to the end of a file, creating it when missing.",
			"descriptionJa": "ファイルの末尾に文字列を追加します。なければ作ります。",
			"arguments": {
				"TEXT": {
					"type": "STRING",
					"defaultValue": "one more line"
				},
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project/note.txt"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "readFile",
			"blockType": "REPORTER",
			"section": "files",
			"text": "file [PATH] in [ROOT] as [FORMAT]",
			"textJa": "[ROOT] のファイル [PATH] を [FORMAT] で読む",
			"description": "Reads a file as UTF-8 text or as a data URL for binary content.",
			"descriptionJa": "ファイルを UTF-8 の文字列、またはバイナリ用のデータ URL として読みます。",
			"arguments": {
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project/note.txt"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				},
				"FORMAT": {
					"type": "STRING",
					"menu": "fileFormats",
					"defaultValue": "text"
				}
			}
		},
		{
			"opcode": "pathExists",
			"blockType": "BOOLEAN",
			"section": "files",
			"text": "file or folder [PATH] exists in [ROOT]?",
			"textJa": "[ROOT] にファイルかフォルダー [PATH] がある",
			"description": "Reports whether a file or folder exists.",
			"descriptionJa": "ファイルまたはフォルダーがあるかどうかを返します。",
			"arguments": {
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project/note.txt"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "fileInfo",
			"blockType": "REPORTER",
			"section": "files",
			"text": "[INFO] of file [PATH] in [ROOT]",
			"textJa": "[ROOT] のファイル [PATH] の [INFO]",
			"description": "Returns the size in bytes or the modification time in milliseconds since 1970.",
			"descriptionJa": "サイズ（バイト）、または更新時刻（1970年からのミリ秒）を返します。",
			"arguments": {
				"INFO": {
					"type": "STRING",
					"menu": "fileInfos",
					"defaultValue": "size"
				},
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project/note.txt"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "listFolder",
			"blockType": "REPORTER",
			"section": "files",
			"text": "names in folder [PATH] of [ROOT] as JSON",
			"textJa": "[ROOT] のフォルダー [PATH] にある名前の一覧 (JSON)",
			"description": "Returns sorted names as a JSON array. Folder names end with a slash. An empty PATH means the root.",
			"descriptionJa": "名前を並べ替えて JSON 配列で返します。フォルダー名の末尾には / が付きます。PATH が空なら最上位です。",
			"arguments": {
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "createFolder",
			"blockType": "COMMAND",
			"section": "files",
			"text": "create folder [PATH] in [ROOT]",
			"textJa": "[ROOT] にフォルダー [PATH] を作る",
			"description": "Creates a folder and its parents.",
			"descriptionJa": "フォルダーと途中のフォルダーを作ります。",
			"arguments": {
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "deletePath",
			"blockType": "COMMAND",
			"section": "files",
			"text": "delete file or empty folder [PATH] in [ROOT]",
			"textJa": "[ROOT] のファイルか空のフォルダー [PATH] を削除する",
			"description": "Deletes one file or an empty folder. A folder with contents is refused.",
			"descriptionJa": "ファイルまたは空のフォルダーを1つ削除します。中身のあるフォルダーは削除しません。",
			"arguments": {
				"PATH": {
					"type": "STRING",
					"defaultValue": "my-project/note.txt"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "opfs"
				}
			}
		},
		{
			"opcode": "chooseFolder",
			"blockType": "COMMAND",
			"section": "pickers",
			"text": "ask to choose a folder as [ROOT]",
			"textJa": "フォルダーを選んでもらい [ROOT] とする",
			"description": "Opens the folder picker and gives the chosen folder a name for the file blocks. A dialog asks for a click when the browser needs one.",
			"descriptionJa": "フォルダーの選択画面を開き、選ばれたフォルダーに、ファイルのブロックで使う名前を付けます。ブラウザがクリックを必要とする場合は確認画面を出します。",
			"arguments": { "ROOT": {
				"type": "STRING",
				"defaultValue": "my folder"
			} }
		},
		{
			"opcode": "chooseFile",
			"blockType": "COMMAND",
			"section": "pickers",
			"text": "ask to choose a file to [MODE] as [ROOT] suggested name [FILENAME]",
			"textJa": "[MODE] ファイルを選んでもらい [ROOT] とする 候補名 [FILENAME]",
			"description": "Opens a file picker and names the chosen file. The suggested name is used only for saving.",
			"descriptionJa": "ファイルの選択画面を開き、選ばれたファイルに名前を付けます。候補名は保存用のときだけ使います。",
			"arguments": {
				"MODE": {
					"type": "STRING",
					"menu": "pickModes",
					"defaultValue": "open"
				},
				"ROOT": {
					"type": "STRING",
					"defaultValue": "my file"
				},
				"FILENAME": {
					"type": "STRING",
					"defaultValue": "save.json"
				}
			}
		},
		{
			"opcode": "rootIsOpen",
			"blockType": "BOOLEAN",
			"section": "pickers",
			"text": "[ROOT] is open?",
			"textJa": "[ROOT] が開いている",
			"description": "Reports whether a chosen folder or file is available under this name.",
			"descriptionJa": "選択したフォルダーやファイルが、この名前で使えるかどうかを返します。",
			"arguments": { "ROOT": {
				"type": "STRING",
				"defaultValue": "my folder"
			} }
		},
		{
			"opcode": "rememberRoot",
			"blockType": "COMMAND",
			"section": "pickers",
			"text": "remember [ROOT] for the next visit",
			"textJa": "[ROOT] を次回のために記憶する",
			"description": "Keeps the reference, not the contents, in IndexedDB.",
			"descriptionJa": "中身ではなく参照だけを IndexedDB に記憶します。",
			"arguments": { "ROOT": {
				"type": "STRING",
				"defaultValue": "my folder"
			} }
		},
		{
			"opcode": "restoreRoot",
			"blockType": "COMMAND",
			"section": "pickers",
			"text": "reopen remembered [ROOT]",
			"textJa": "記憶した [ROOT] を開き直す",
			"description": "Reopens a remembered folder or file. The browser may ask for permission again.",
			"descriptionJa": "記憶したフォルダーやファイルを開き直します。ブラウザが再び許可を求める場合があります。",
			"arguments": { "ROOT": {
				"type": "STRING",
				"defaultValue": "my folder"
			} }
		},
		{
			"opcode": "forgetRoot",
			"blockType": "COMMAND",
			"section": "pickers",
			"text": "close and forget [ROOT]",
			"textJa": "[ROOT] を閉じて記憶を消す",
			"description": "Closes the name and deletes the remembered reference. The files are not changed.",
			"descriptionJa": "名前を閉じ、記憶した参照を消します。ファイル自体は変わりません。",
			"arguments": { "ROOT": {
				"type": "STRING",
				"defaultValue": "my folder"
			} }
		},
		{
			"opcode": "cachePut",
			"blockType": "COMMAND",
			"section": "cache",
			"text": "cache [CACHE] put [VALUE] at [KEY]",
			"textJa": "キャッシュ [CACHE] の [KEY] に [VALUE] を入れる",
			"description": "Stores text in a cache.",
			"descriptionJa": "文字列をキャッシュに入れます。",
			"arguments": {
				"CACHE": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"VALUE": {
					"type": "STRING",
					"defaultValue": "hello"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				}
			}
		},
		{
			"opcode": "cacheGet",
			"blockType": "REPORTER",
			"section": "cache",
			"text": "cache [CACHE] value at [KEY]",
			"textJa": "キャッシュ [CACHE] の [KEY] の値",
			"description": "Reads text, or returns empty text when missing.",
			"descriptionJa": "文字列を読みます。なければ空文字列です。",
			"arguments": {
				"CACHE": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				}
			}
		},
		{
			"opcode": "cacheHas",
			"blockType": "BOOLEAN",
			"section": "cache",
			"text": "cache [CACHE] has [KEY]?",
			"textJa": "キャッシュ [CACHE] に [KEY] がある",
			"description": "Reports whether a key exists.",
			"descriptionJa": "キーがあるかどうかを返します。",
			"arguments": {
				"CACHE": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				}
			}
		},
		{
			"opcode": "cacheDelete",
			"blockType": "COMMAND",
			"section": "cache",
			"text": "cache [CACHE] delete [KEY]",
			"textJa": "キャッシュ [CACHE] から [KEY] を削除する",
			"description": "Deletes one key.",
			"descriptionJa": "キーを1つ削除します。",
			"arguments": {
				"CACHE": {
					"type": "STRING",
					"defaultValue": "my-project"
				},
				"KEY": {
					"type": "STRING",
					"defaultValue": "key"
				}
			}
		},
		{
			"opcode": "cacheKeys",
			"blockType": "REPORTER",
			"section": "cache",
			"text": "cache [CACHE] keys as JSON",
			"textJa": "キャッシュ [CACHE] のキー一覧 (JSON)",
			"description": "Returns the sorted keys written by this extension as a JSON array.",
			"descriptionJa": "この拡張が書いたキーを並べ替えて JSON 配列で返します。",
			"arguments": { "CACHE": {
				"type": "STRING",
				"defaultValue": "my-project"
			} }
		},
		{
			"opcode": "cacheDrop",
			"blockType": "COMMAND",
			"section": "cache",
			"text": "delete cache [CACHE]",
			"textJa": "キャッシュ [CACHE] を削除する",
			"description": "Deletes a whole cache of this site.",
			"descriptionJa": "このサイトのキャッシュを丸ごと削除します。",
			"arguments": { "CACHE": {
				"type": "STRING",
				"defaultValue": "my-project"
			} }
		}
	],
	menus: {
		"webAreas": {
			"acceptReporters": true,
			"items": [{
				"value": "localStorage",
				"text": "localStorage",
				"textJa": "localStorage"
			}, {
				"value": "sessionStorage",
				"text": "sessionStorage",
				"textJa": "sessionStorage"
			}]
		},
		"formats": {
			"acceptReporters": true,
			"items": [
				{
					"value": "json",
					"text": "JSON",
					"textJa": "JSON"
				},
				{
					"value": "pretty",
					"text": "indented JSON",
					"textJa": "字下げした JSON"
				},
				{
					"value": "gzip",
					"text": "gzip-compressed JSON",
					"textJa": "gzip 圧縮した JSON"
				}
			]
		},
		"dataKinds": {
			"acceptReporters": true,
			"items": [
				{
					"value": "variable",
					"text": "variable",
					"textJa": "変数"
				},
				{
					"value": "list",
					"text": "list",
					"textJa": "リスト"
				},
				{
					"value": "structured",
					"text": "structured data",
					"textJa": "構造化データ"
				}
			]
		},
		"scopes": {
			"acceptReporters": true,
			"items": [
				{
					"value": "project",
					"text": "the whole project",
					"textJa": "作品全体"
				},
				{
					"value": "sprite",
					"text": "this sprite only",
					"textJa": "このスプライトのみ"
				},
				{
					"value": "global",
					"text": "for all sprites",
					"textJa": "すべてのスプライト用"
				}
			]
		},
		"errorParts": {
			"acceptReporters": true,
			"items": [{
				"value": "code",
				"text": "code",
				"textJa": "コード"
			}, {
				"value": "message",
				"text": "message",
				"textJa": "説明"
			}]
		},
		"apis": {
			"acceptReporters": true,
			"items": [
				{
					"value": "localStorage",
					"text": "localStorage",
					"textJa": "localStorage"
				},
				{
					"value": "sessionStorage",
					"text": "sessionStorage",
					"textJa": "sessionStorage"
				},
				{
					"value": "indexedDB",
					"text": "IndexedDB",
					"textJa": "IndexedDB"
				},
				{
					"value": "opfs",
					"text": "private file system (OPFS)",
					"textJa": "非公開ファイル領域 (OPFS)"
				},
				{
					"value": "pickers",
					"text": "file and folder pickers",
					"textJa": "ファイルとフォルダーの選択"
				},
				{
					"value": "caches",
					"text": "Cache API",
					"textJa": "Cache API"
				},
				{
					"value": "compression",
					"text": "gzip compression",
					"textJa": "gzip 圧縮"
				}
			]
		},
		"measures": {
			"acceptReporters": true,
			"items": [{
				"value": "usage",
				"text": "usage",
				"textJa": "使用量"
			}, {
				"value": "quota",
				"text": "limit",
				"textJa": "上限"
			}]
		},
		"fileFormats": {
			"acceptReporters": true,
			"items": [{
				"value": "text",
				"text": "text",
				"textJa": "文字列"
			}, {
				"value": "dataURL",
				"text": "data URL",
				"textJa": "データ URL"
			}]
		},
		"fileInfos": {
			"acceptReporters": true,
			"items": [{
				"value": "size",
				"text": "size",
				"textJa": "サイズ"
			}, {
				"value": "modified",
				"text": "modification time",
				"textJa": "更新時刻"
			}]
		},
		"pickModes": {
			"acceptReporters": true,
			"items": [{
				"value": "open",
				"text": "open",
				"textJa": "開く"
			}, {
				"value": "save",
				"text": "save",
				"textJa": "保存する"
			}]
		}
	}
};
// src/errors.ts
var StorageError = class extends Error {
	constructor(code, message) {
		super(message);
		this.code = code;
		this.name = "StorageError";
	}
};
var DOM_CODES = {
	AbortError: "CANCELLED",
	InvalidModificationError: "FOLDER_NOT_EMPTY",
	NotAllowedError: "PERMISSION_DENIED",
	NotFoundError: "NOT_FOUND",
	QuotaExceededError: "QUOTA_EXCEEDED",
	SecurityError: "PERMISSION_DENIED",
	TypeMismatchError: "INVALID_PATH"
};
function errorName(error) {
	return typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
}
function toStorageError(error) {
	if (error instanceof StorageError) return error;
	const name = errorName(error);
	const message = error instanceof Error || name ? String(error.message ?? name) : String(error);
	return new StorageError(DOM_CODES[name] ?? "STORAGE_FAILURE", message || name || "Unknown storage failure.");
}
function requireText(value, label) {
	if (value === "") throw new StorageError("INVALID_ARGUMENT", `${label} must not be empty.`);
	return value;
}
function unavailable(api) {
	return new StorageError("API_UNAVAILABLE", `${api} is not available in this browser or page.`);
}
// src/bytes.ts
function toBase64(bytes) {
	let binary = "";
	for (let start = 0; start < bytes.length; start += 32768) binary += String.fromCharCode(...bytes.subarray(start, start + 32768));
	return btoa(binary);
}
function fromBase64(text) {
	let binary;
	try {
		binary = atob(text);
	} catch {
		throw new StorageError("INVALID_DATA", "The Base64 text is damaged.");
	}
	return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
function parseDataUrl(url) {
	const match = /^data:([^,]*),([\s\S]*)$/u.exec(url);
	if (!match) throw new StorageError("INVALID_DATA", "The value is not a data URL.");
	let body;
	try {
		body = decodeURIComponent(match[2]);
	} catch {
		throw new StorageError("INVALID_DATA", "The data URL is damaged.");
	}
	return /;base64$/iu.test(match[1]) ? fromBase64(body) : new TextEncoder().encode(body);
}
function compressionAvailable() {
	return typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";
}
async function gzip(text) {
	if (!compressionAvailable()) throw unavailable("gzip compression");
	return pipe(new Blob([text]), new CompressionStream("gzip"));
}
async function gunzip(bytes) {
	if (!compressionAvailable()) throw unavailable("gzip compression");
	try {
		return new TextDecoder().decode(await pipe(new Blob([bytes]), new DecompressionStream("gzip")));
	} catch {
		throw new StorageError("INVALID_DATA", "The compressed data is damaged.");
	}
}
function isGzip(bytes) {
	return bytes[0] === 31 && bytes[1] === 139;
}
async function pipe(source, transform) {
	return new Uint8Array(await new Response(source.stream().pipeThrough(transform)).arrayBuffer());
}
// src/low-level/cache-storage.ts
var KEY_BASE = "https://turbowarp-browser-storage.invalid/?key=";
function cacheStorage() {
	const value = globalThis.caches;
	if (!value) throw unavailable("Cache API");
	return value;
}
/** Opening a cache creates it, so reads look for it first. */
async function existing(name) {
	return await cacheStorage().has(name) ? cacheStorage().open(name) : void 0;
}
var toUrl = (key) => KEY_BASE + encodeURIComponent(key);
async function cachePut(name, key, body) {
	await (await cacheStorage().open(name)).put(toUrl(key), new Response(body));
}
async function cacheGet(name, key) {
	return (await existing(name))?.match(toUrl(key));
}
async function cacheDelete(name, key) {
	await (await existing(name))?.delete(toUrl(key));
}
async function cacheKeys(name) {
	return (await (await existing(name))?.keys() ?? []).filter(({ url }) => url.startsWith(KEY_BASE)).map(({ url }) => decodeURIComponent(url.slice(47))).sort();
}
async function cacheDrop(name) {
	await cacheStorage().delete(name);
}
// src/low-level/web-storage.ts
function webArea(name) {
	if (name !== "localStorage" && name !== "sessionStorage") throw new StorageError("INVALID_ARGUMENT", `Unknown Web Storage area: ${name}`);
	const area = globalThis[name];
	if (!area) throw unavailable(name);
	return area;
}
function webKeys(area, prefix) {
	const keys = [];
	for (let index = 0; index < area.length; index += 1) {
		const key = area.key(index);
		if (key?.startsWith(prefix)) keys.push(key);
	}
	return keys.sort();
}
function webClear(area, prefix) {
	if (prefix === "") throw new StorageError("INVALID_ARGUMENT", "The key prefix must not be empty.");
	for (const key of webKeys(area, prefix)) area.removeItem(key);
}
// src/high-level/adapters.ts
var BASE64_MARK = "gzip;base64,";
var WebStorageAdapter = class {
	constructor(area, prefix) {
		this.area = area;
		this.prefix = prefix;
	}
	async write(key, payload) {
		webArea(this.area).setItem(this.prefix + key, typeof payload === "string" ? payload : BASE64_MARK + toBase64(payload));
	}
	async read(key) {
		const text = webArea(this.area).getItem(this.prefix + key);
		if (text === null) return void 0;
		return text.startsWith(BASE64_MARK) ? fromBase64(text.slice(12)) : text;
	}
	async has(key) {
		return webArea(this.area).getItem(this.prefix + key) !== null;
	}
	async delete(key) {
		webArea(this.area).removeItem(this.prefix + key);
	}
	async keys() {
		return webKeys(webArea(this.area), this.prefix).map((key) => key.slice(this.prefix.length));
	}
};
var IndexedDbAdapter = class {
	constructor(access, database, store) {
		this.access = access;
		this.database = database;
		this.store = store;
	}
	async write(key, payload) {
		await this.access.createStore(this.database, this.store);
		await this.access.put(this.database, this.store, key, payload);
	}
	async read(key) {
		const value = await this.access.get(this.database, this.store, key);
		if (value === void 0 || typeof value === "string") return value;
		if (value instanceof Uint8Array) return value;
		throw new StorageError("INVALID_DATA", `"${key}" was not written by the save blocks.`);
	}
	has(key) {
		return this.access.has(this.database, this.store, key);
	}
	delete(key) {
		return this.access.delete(this.database, this.store, key);
	}
	keys() {
		return this.access.keys(this.database, this.store);
	}
};
var CacheAdapter = class {
	constructor(cache) {
		this.cache = cache;
	}
	write(key, payload) {
		return cachePut(this.cache, key, payload);
	}
	async read(key) {
		const response = await cacheGet(this.cache, key);
		return response && new Uint8Array(await response.arrayBuffer());
	}
	async has(key) {
		return await cacheGet(this.cache, key) !== void 0;
	}
	delete(key) {
		return cacheDelete(this.cache, key);
	}
	keys() {
		return cacheKeys(this.cache);
	}
};
var EXTENSIONS = [".json", ".json.gz"];
var FileAdapter = class {
	constructor(files, root, folder) {
		this.files = files;
		this.root = root;
		this.folder = folder;
	}
	async write(key, payload) {
		if (this.files.isSingleFile(this.root)) return this.files.write(this.root, "", payload);
		const [plain, compressed] = this.paths(key);
		const [target, stale] = typeof payload === "string" ? [plain, compressed] : [compressed, plain];
		await this.files.write(this.root, target, payload);
		await this.files.delete(this.root, stale);
	}
	async read(key) {
		let newest;
		for (const path of this.candidates(key)) {
			const file = await this.files.read(this.root, path);
			if (file && (!newest || file.lastModified >= newest.lastModified)) newest = file;
		}
		if (!newest || newest.size === 0 && this.files.isSingleFile(this.root)) return void 0;
		return new Uint8Array(await newest.arrayBuffer());
	}
	async has(key) {
		if (this.files.isSingleFile(this.root)) return await this.read(key) !== void 0;
		for (const path of this.candidates(key)) if (await this.files.exists(this.root, path)) return true;
		return false;
	}
	async delete(key) {
		if (this.files.isSingleFile(this.root)) return this.files.write(this.root, "", "");
		for (const path of this.candidates(key)) await this.files.delete(this.root, path);
	}
	async keys() {
		if (this.files.isSingleFile(this.root)) return [];
		if (!await this.files.exists(this.root, this.folder)) return [];
		const keys = (await this.files.list(this.root, this.folder)).flatMap((name) => {
			const extension = EXTENSIONS.find((suffix) => name.endsWith(suffix));
			return extension ? [decodeFileName(name.slice(0, -extension.length))] : [];
		});
		return [...new Set(keys)].sort();
	}
	candidates(key) {
		return this.files.isSingleFile(this.root) ? [""] : this.paths(key);
	}
	paths(key) {
		const path = `${this.folder}/${encodeFileName(key)}`;
		return [path + EXTENSIONS[0], path + EXTENSIONS[1]];
	}
};
var percent = (character) => `%${character.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`;
/** Keeps readable names, Japanese included, and escapes what a file system rejects. */
function encodeFileName(key) {
	return key.replace(/[\\/:*?"<>|%\u0000-\u001f\u007f]/gu, percent).replace(/^\./u, percent).replace(/^(?:con|prn|aux|nul|com\d|lpt\d)(?=$|\.)/iu, (name) => percent(name) + name.slice(1));
}
function decodeFileName(name) {
	return name.replace(/%([0-9a-f]{2})/giu, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}
// src/high-level/serialization.ts
var FORMAT_ID = "turbowarp-browser-storage";
/** JSON has no notation for these numbers, but Scratch variables can hold them. */
var SPECIAL_NUMBERS = /* @__PURE__ */ new Map([
	["NaN", NaN],
	["Infinity", Infinity],
	["-Infinity", -Infinity],
	["-0", -0]
]);
function encodeValue(value, name) {
	if (typeof value === "number") {
		if (Number.isFinite(value) && !Object.is(value, -0)) return value;
		return { $number: Object.is(value, -0) ? "-0" : String(value) };
	}
	if (typeof value === "string" || typeof value === "boolean") return value;
	throw new StorageError("UNSUPPORTED_VALUE", `"${name}" holds a value that is not text, a number, or a Boolean.`);
}
function decodeValue(value) {
	if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
	if (isRecord(value) && Object.keys(value).length === 1) {
		const special = SPECIAL_NUMBERS.get(String(value["$number"]));
		if (special !== void 0) return special;
	}
	throw new StorageError("INVALID_DATA", "A variable value must be text, a number, or a Boolean.");
}
function encodeList(values, name) {
	return values.map((value) => encodeValue(value, name));
}
function decodeList(value) {
	if (!Array.isArray(value)) throw new StorageError("INVALID_DATA", "A list must be a JSON array.");
	return value.map(decodeValue);
}
function decodeSnapshot(value) {
	const invalid = () => new StorageError("INVALID_DATA", "The JSON is not a saved set of variables and lists.");
	if (!isRecord(value) || ![
		"project",
		"sprite",
		"global"
	].includes(String(value["scope"])) || !Array.isArray(value["targets"])) throw invalid();
	for (const target of value["targets"]) if (!isRecord(target) || typeof target["name"] !== "string" || typeof target["isStage"] !== "boolean" || !isRecord(target["variables"]) || !isRecord(target["lists"])) throw invalid();
	return value;
}
function parseJson(text) {
	try {
		return JSON.parse(text);
	} catch (error) {
		throw new StorageError("INVALID_DATA", `The JSON could not be read: ${String(error.message)}`);
	}
}
function encodeItem({ kind, data }, pretty) {
	return JSON.stringify({
		format: FORMAT_ID,
		version: 1,
		kind,
		savedAt: (/* @__PURE__ */ new Date()).toISOString(),
		data
	}, null, pretty ? 2 : void 0);
}
function decodeItem(text) {
	const item = parseJson(text);
	if (!isRecord(item) || item["format"] !== "turbowarp-browser-storage" || !("data" in item)) throw new StorageError("INVALID_DATA", "The item was not written by the save blocks.");
	if (item["version"] !== 1) throw new StorageError("UNSUPPORTED_VERSION", `Saved format version ${String(item["version"])} is not supported.`);
	if (![
		"variable",
		"list",
		"structured",
		"snapshot"
	].includes(String(item["kind"]))) throw new StorageError("INVALID_DATA", `Unknown kind of saved data: ${String(item["kind"])}`);
	return {
		kind: item["kind"],
		data: item["data"]
	};
}
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
// src/high-level/project-data.ts
var SCALAR = "";
var LIST = "list";
var STRUCTURED_DATA_ID = "kubohiroyastructureddata";
/** Moves data between the running project and plain JSON values. */
var ProjectData = class {
	constructor(runtime) {
		this.runtime = runtime;
	}
	read(kind, name, context) {
		requireText(name, "The name");
		if (kind === "structured") return parseJson(String(this.structured("toJson", { NAME: name }, context)));
		const variable = findVariable(context.target, name, kind);
		return kind === "list" ? encodeList(variable.value, name) : encodeValue(variable.value, name);
	}
	write(kind, name, data, context) {
		requireText(name, "The name");
		if (kind === "structured") {
			this.structured("parseJson", {
				NAME: name,
				TEXT: JSON.stringify(data)
			}, context);
			return;
		}
		const value = kind === "list" ? decodeList(data) : decodeValue(data);
		const variable = findVariable(context.target, name, kind);
		if (variable.isCloud) throw new StorageError("CLOUD_VARIABLE", `"${name}" is a cloud variable. Load into another variable first.`);
		assign(variable, value);
	}
	readSnapshot(scope, context) {
		if (scope !== "project" && scope !== "sprite" && scope !== "global") throw new StorageError("INVALID_ARGUMENT", `Unknown scope: ${scope}`);
		return {
			scope,
			targets: (scope === "sprite" ? [context.target] : this.originals().filter((target) => scope === "project" || target.isStage)).map(captureTarget)
		};
	}
	/** Checks everything before changing anything. Returns the entries that matched nothing. */
	writeSnapshot(data, context) {
		const snapshot = decodeSnapshot(data);
		const changes = [];
		const skipped = [];
		for (const saved of snapshot.targets) {
			const target = snapshot.scope === "sprite" ? context.target : this.originals().find(({ isStage, sprite }) => isStage === saved.isStage && (isStage || sprite.name === saved.name));
			const entries = [...Object.entries(saved.variables).map(([name, value]) => [
				name,
				SCALAR,
				decodeValue(value)
			]), ...Object.entries(saved.lists).map(([name, value]) => [
				name,
				LIST,
				decodeList(value)
			])];
			for (const [name, type, value] of entries) {
				const variable = target && Object.values(target.variables).find((item) => item.name === name && item.type === type);
				if (!variable || variable.isCloud) skipped.push(saved.isStage ? name : `${saved.name}: ${name}`);
				else changes.push(() => assign(variable, value));
			}
		}
		for (const change of changes) change();
		return skipped;
	}
	originals() {
		const runtime = this.runtime();
		if (!runtime) throw new StorageError("API_UNAVAILABLE", "The project runtime is not available.");
		return runtime.targets.filter((target) => target.isOriginal);
	}
	/** Uses the other extension's own blocks, so its limits and rules keep applying. */
	structured(opcode, args, context) {
		const block = this.runtime()?.getOpcodeFunction?.(`${STRUCTURED_DATA_ID}_${opcode}`);
		if (!block) throw new StorageError("STRUCTURED_DATA_UNAVAILABLE", "Load the Structured Data extension to use structured data.");
		try {
			return block(args, context);
		} catch (error) {
			throw new StorageError("STRUCTURED_DATA_FAILED", String(error?.message ?? error));
		}
	}
};
function findVariable(target, name, kind) {
	const variable = target.lookupVariableByNameAndType(name, kind === "list" ? LIST : SCALAR);
	if (!variable) throw new StorageError("VARIABLE_NOT_FOUND", `There is no ${kind} named "${name}".`);
	return variable;
}
function assign(variable, value) {
	variable.value = value;
	if (variable.type === LIST) variable._monitorUpToDate = false;
}
function captureTarget(target) {
	const variables = Object.values(target.variables).filter(({ isCloud }) => !isCloud);
	return {
		name: target.sprite.name,
		isStage: target.isStage,
		variables: Object.fromEntries(variables.filter(({ type }) => type === SCALAR).map(({ name, value }) => [name, encodeValue(value, name)])),
		lists: Object.fromEntries(variables.filter(({ type }) => type === LIST).map(({ name, value }) => [name, encodeList(value, name)]))
	};
}
// src/keyed-queue.ts
/** Runs operations that share a key one after another, and unrelated keys independently. */
var KeyedQueue = class {
	constructor() {
		this.tails = /* @__PURE__ */ new Map();
	}
	run(key, operation) {
		const result = (this.tails.get(key) ?? Promise.resolve()).then(operation, operation);
		const tail = result.then(() => void 0, () => void 0).then(() => {
			if (this.tails.get(key) === tail) this.tails.delete(key);
		});
		this.tails.set(key, tail);
		return result;
	}
};
// src/high-level/storage-registry.ts
/** Named storages: which low-level API each uses, and how items are written to it. */
var StorageRegistry = class {
	constructor() {
		this.storages = /* @__PURE__ */ new Map();
		this.queue = new KeyedQueue();
	}
	define(name, settings, adapter) {
		requireText(name, "The storage name");
		this.storages.set(name, {
			adapter,
			settings,
			format: this.storages.get(name)?.format ?? "json"
		});
	}
	setFormat(name, format) {
		if (format !== "json" && format !== "pretty" && format !== "gzip") throw new StorageError("INVALID_ARGUMENT", `Unknown format: ${format}`);
		this.require(name).format = format;
	}
	settings(name) {
		const { settings, format } = this.require(name);
		return {
			...settings,
			format
		};
	}
	clear() {
		this.storages.clear();
	}
	save(name, key, item) {
		const { adapter, format } = this.require(name);
		const text = encodeItem(item, format === "pretty");
		return this.exclusive(name, key, async () => adapter.write(key, format === "gzip" ? await gzip(text) : text));
	}
	load(name, key) {
		const { adapter } = this.require(name);
		return this.exclusive(name, key, async () => {
			const payload = await adapter.read(key);
			if (payload === void 0) throw new StorageError("NOT_FOUND", `"${key}" is not saved in "${name}".`);
			if (typeof payload === "string") return decodeItem(payload);
			return decodeItem(isGzip(payload) ? await gunzip(payload) : new TextDecoder().decode(payload));
		});
	}
	has(name, key) {
		const { adapter } = this.require(name);
		return this.exclusive(name, key, () => adapter.has(key));
	}
	delete(name, key) {
		const { adapter } = this.require(name);
		return this.exclusive(name, key, () => adapter.delete(key));
	}
	async keys(name) {
		return (await this.require(name).adapter.keys()).sort();
	}
	/** Keeps overlapping saves and loads of one item in the order the scripts started them. */
	exclusive(name, key, operation) {
		requireText(key, "The saved name");
		return this.queue.run(JSON.stringify([name, key]), operation);
	}
	require(name) {
		const storage = this.storages.get(name);
		if (!storage) throw new StorageError("STORAGE_NOT_SET_UP", `Run a set up storage block for "${name}" first.`);
		return storage;
	}
};
// src/low-level/opfs-worker.ts
/** Self-contained: this source runs in a worker without access to the module scope. */
var WORKER_SOURCE = `onmessage = async ({data: {segments, body, append}}) => {
  let handle;
  try {
    let folder = await navigator.storage.getDirectory();
    for (const segment of segments.slice(0, -1)) folder = await folder.getDirectoryHandle(segment, {create: true});
    const file = await folder.getFileHandle(segments[segments.length - 1], {create: true});
    handle = await file.createSyncAccessHandle();
    const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
    const start = append ? handle.getSize() : 0;
    const written = handle.write(bytes, {at: start});
    if (written !== bytes.byteLength) throw new DOMException('The file could not be written completely.', 'QuotaExceededError');
    handle.truncate(start + written);
    handle.flush();
    handle.close();
    postMessage({});
  } catch (error) {
    if (handle) try { handle.close(); } catch {}
    postMessage({name: error.name, message: error.message});
  }
};`;
function writeOpfsInWorker(segments, body, append) {
	if (typeof Worker === "undefined") throw unavailable("Writing to the private file system");
	const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
	const worker = new Worker(url);
	return new Promise((resolve, reject) => {
		worker.onmessage = ({ data }) => {
			if (data.name) reject(new DOMException(data.message, data.name));
			else resolve();
		};
		worker.onerror = (event) => reject(new Error(event.message || "The file worker could not start."));
		worker.postMessage({
			segments,
			body,
			append
		});
	}).finally(() => {
		worker.terminate();
		URL.revokeObjectURL(url);
	});
}
// src/low-level/file-storage.ts
var PRIVATE_ROOT = "opfs";
var HANDLE_DATABASE = "turbowarp-browser-storage-handles";
var HANDLE_STORE = "handles";
/** OPFS and folders chosen by the user, addressed the same way: a root name and a path. */
var FileStorage = class {
	constructor(database, prompt, text) {
		this.database = database;
		this.prompt = prompt;
		this.text = text;
		this.roots = /* @__PURE__ */ new Map();
		this.queue = new KeyedQueue();
	}
	static pickersAvailable() {
		const host = globalThis;
		return Boolean(host.showDirectoryPicker && host.showOpenFilePicker && host.showSaveFilePicker);
	}
	isOpen(root) {
		return root === "opfs" ? privateStorageAvailable() : this.roots.has(root);
	}
	isSingleFile(root) {
		return this.roots.get(root)?.kind === "file";
	}
	closeAll() {
		this.roots.clear();
	}
	async chooseFolder(root) {
		requireChosenName(root);
		const host = globalThis;
		if (!host.showDirectoryPicker) throw unavailable("The folder picker");
		this.roots.set(root, await this.prompt.run(this.text.chooseFolder(root), () => host.showDirectoryPicker({ mode: "readwrite" })));
	}
	async chooseFile(root, mode, suggestedName) {
		requireChosenName(root);
		if (mode !== "open" && mode !== "save") throw new StorageError("INVALID_ARGUMENT", `Unknown picker mode: ${mode}`);
		const host = globalThis;
		if (!host.showOpenFilePicker || !host.showSaveFilePicker) throw unavailable("The file picker");
		const handle = await this.prompt.run(this.text.chooseFile(root), async () => mode === "save" ? host.showSaveFilePicker(suggestedName ? { suggestedName } : {}) : (await host.showOpenFilePicker())[0]);
		if (handle) this.roots.set(root, handle);
	}
	async remember(root) {
		const handle = this.chosen(root);
		await this.database.createStore(HANDLE_DATABASE, HANDLE_STORE);
		await this.database.put(HANDLE_DATABASE, HANDLE_STORE, root, handle);
	}
	async restore(root) {
		requireChosenName(root);
		const handle = await this.database.get(HANDLE_DATABASE, HANDLE_STORE, root);
		if (!handle) throw new StorageError("NOT_FOUND", `No remembered folder or file is named "${root}".`);
		await this.ensurePermission(root, handle, "readwrite");
		this.roots.set(root, handle);
	}
	async forget(root) {
		requireChosenName(root);
		this.roots.delete(root);
		await this.database.delete(HANDLE_DATABASE, HANDLE_STORE, root);
	}
	write(root, path, body) {
		return this.exclusive(root, path, (segments) => this.writeUnlocked(root, segments, body, false));
	}
	append(root, path, body) {
		return this.exclusive(root, path, (segments) => this.writeUnlocked(root, segments, body, true));
	}
	/** Waits for writes to the same path that started earlier. Returns undefined when missing. */
	read(root, path) {
		return this.exclusive(root, path, (segments) => missingAsUndefined(async () => {
			return (await this.fileHandle(root, segments, false, "read")).getFile();
		}));
	}
	exists(root, path) {
		return this.exclusive(root, path, async (segments) => {
			const base = await this.base(root, "read");
			if (base.kind === "file" || segments.length === 0) return true;
			return await missingAsUndefined(async () => {
				const parent = await walk(base, segments.slice(0, -1), false);
				const name = segments.at(-1);
				try {
					return await parent.getFileHandle(name);
				} catch (error) {
					if (errorName(error) !== "TypeMismatchError") throw error;
					return parent.getDirectoryHandle(name);
				}
			}) !== void 0;
		});
	}
	async list(root, path) {
		const folder = await walk(await this.folder(root, "read"), parsePath(path), false);
		const names = [];
		for await (const [name, handle] of folder.entries()) names.push(handle.kind === "directory" ? `${name}/` : name);
		return names.sort();
	}
	async createFolder(root, path) {
		await walk(await this.folder(root, "readwrite"), parsePath(path), true);
	}
	/** Never recursive: ROOT may be a real folder of the user. A missing entry is not an error. */
	delete(root, path) {
		return this.exclusive(root, path, async (segments) => {
			const name = segments.at(-1);
			if (name === void 0) throw new StorageError("INVALID_PATH", "Name the file or folder to delete.");
			const folder = await this.folder(root, "readwrite");
			await missingAsUndefined(async () => (await walk(folder, segments.slice(0, -1), false)).removeEntry(name));
		});
	}
	exclusive(root, path, operation) {
		const segments = parsePath(path);
		return this.queue.run(JSON.stringify([root, ...segments]), () => operation(segments));
	}
	async writeUnlocked(root, segments, body, append) {
		const handle = await this.fileHandle(root, segments, true, "readwrite");
		if (typeof handle.createWritable !== "function") {
			if (root !== "opfs") throw unavailable("Writing to chosen files");
			return writeOpfsInWorker(segments, body, append);
		}
		const writable = await handle.createWritable({ keepExistingData: append });
		try {
			if (append) await writable.seek((await handle.getFile()).size);
			await writable.write(body);
		} catch (error) {
			await writable.abort().catch(() => void 0);
			throw error;
		}
		await writable.close();
	}
	async fileHandle(root, segments, create, mode) {
		const base = await this.base(root, mode);
		if (base.kind === "file") {
			if (segments.length > 0) throw new StorageError("INVALID_PATH", `"${root}" is a single file. Leave the path empty.`);
			return base;
		}
		const name = segments.at(-1);
		if (name === void 0) throw new StorageError("INVALID_PATH", "The path must name a file.");
		return (await walk(base, segments.slice(0, -1), create)).getFileHandle(name, { create });
	}
	async folder(root, mode) {
		const base = await this.base(root, mode);
		if (base.kind === "file") throw new StorageError("INVALID_PATH", `"${root}" is a file, not a folder.`);
		return base;
	}
	async base(root, mode) {
		if (root === "opfs") {
			if (!privateStorageAvailable()) throw unavailable("The private file system");
			return navigator.storage.getDirectory();
		}
		const handle = this.chosen(root);
		await this.ensurePermission(root, handle, mode);
		return handle;
	}
	chosen(root) {
		const handle = this.roots.get(root);
		if (!handle) throw new StorageError("ROOT_NOT_OPEN", `No folder or file is open as "${root}".`);
		return handle;
	}
	async ensurePermission(root, handle, mode) {
		const permissioned = handle;
		if (!permissioned.queryPermission || !permissioned.requestPermission) return;
		let state = await permissioned.queryPermission({ mode });
		if (state === "prompt") state = await this.prompt.run(this.text.permission(root), () => permissioned.requestPermission({ mode }));
		if (state !== "granted") throw new StorageError("PERMISSION_DENIED", `Access to "${root}" was not allowed.`);
	}
};
function privateStorageAvailable() {
	return typeof globalThis.navigator?.storage?.getDirectory === "function";
}
function parsePath(path) {
	const segments = path.split("/").filter((segment) => segment !== "");
	if (segments.some((segment) => segment === "." || segment === "..")) throw new StorageError("INVALID_PATH", "Paths must not contain \".\" or \"..\" segments.");
	return segments;
}
async function walk(folder, segments, create) {
	let current = folder;
	for (const segment of segments) current = await current.getDirectoryHandle(segment, { create });
	return current;
}
async function missingAsUndefined(operation) {
	try {
		return await operation();
	} catch (error) {
		if (errorName(error) === "NotFoundError") return void 0;
		throw error;
	}
}
function requireChosenName(root) {
	requireText(root, "The folder or file name");
	if (root === "opfs") throw new StorageError("INVALID_ARGUMENT", `"${PRIVATE_ROOT}" always means the private file system. Use another name.`);
}
// src/low-level/indexed-db.ts
var BLOCKED_TIMEOUT_MS = 5e3;
/**
* Each operation opens and closes its own connection. A connection kept open here
* would block store creation in another tab, and there is no block for closing one.
*/
var IndexedDbAccess = class {
	constructor() {
		this.queue = new KeyedQueue();
	}
	createStore(database, store) {
		return this.queue.run(database, async () => {
			const current = await openDatabase(database, "create");
			if (current === void 0) return;
			const exists = current.objectStoreNames.contains(store);
			const next = current.version + 1;
			current.close();
			if (exists) return;
			(await openDatabase(database, {
				version: next,
				store
			}))?.close();
		});
	}
	async put(database, store, key, value) {
		await this.transact(database, store, "readwrite", (objectStore) => objectStore.put(value, key), true);
	}
	get(database, store, key) {
		return this.transact(database, store, "readonly", (objectStore) => objectStore.get(key));
	}
	async has(database, store, key) {
		return await this.transact(database, store, "readonly", (objectStore) => objectStore.getKey(key)) !== void 0;
	}
	async delete(database, store, key) {
		await this.transact(database, store, "readwrite", (objectStore) => objectStore.delete(key));
	}
	async clear(database, store) {
		await this.transact(database, store, "readwrite", (objectStore) => objectStore.clear());
	}
	async keys(database, store) {
		return (await this.transact(database, store, "readonly", (objectStore) => objectStore.getAllKeys()) ?? []).filter((key) => typeof key === "string");
	}
	async stores(database) {
		const connection = await openDatabase(database, "existing");
		if (!connection) return [];
		const names = [...connection.objectStoreNames];
		connection.close();
		return names;
	}
	deleteDatabase(database) {
		return this.queue.run(database, () => settle(factory().deleteDatabase(database), () => void 0));
	}
	/** Returns undefined for a missing database or store unless `required` is set. */
	async transact(database, store, mode, operation, required = false) {
		const connection = await openDatabase(database, "existing");
		try {
			if (!connection?.objectStoreNames.contains(store)) {
				if (!required) return void 0;
				throw new StorageError("STORE_NOT_FOUND", `Store "${store}" does not exist in database "${database}".`);
			}
			const transaction = connection.transaction(store, mode);
			const request = operation(transaction.objectStore(store));
			await new Promise((resolve, reject) => {
				transaction.oncomplete = () => resolve();
				transaction.onabort = () => reject(transaction.error ?? request.error ?? /* @__PURE__ */ new Error("The transaction was aborted."));
			});
			return request.result;
		} finally {
			connection?.close();
		}
	}
};
function factory() {
	const value = globalThis.indexedDB;
	if (!value) throw unavailable("IndexedDB");
	return value;
}
async function openDatabase(name, mode) {
	const request = typeof mode === "object" ? factory().open(name, mode.version) : factory().open(name);
	let missing = false;
	request.onupgradeneeded = (event) => {
		if (typeof mode === "object") {
			if (!request.result.objectStoreNames.contains(mode.store)) request.result.createObjectStore(mode.store);
		} else if (mode === "existing" && event.oldVersion === 0) {
			missing = true;
			request.transaction?.abort();
		}
	};
	try {
		return await settle(request, (connection) => {
			connection.onversionchange = () => connection.close();
			return connection;
		}, (connection) => connection.close());
	} catch (error) {
		if (missing) return void 0;
		throw error;
	}
}
function settle(request, success, late) {
	return new Promise((resolve, reject) => {
		let timer;
		let expired = false;
		request.onblocked = () => {
			timer ?? (timer = setTimeout(() => {
				expired = true;
				reject(new StorageError("DATABASE_BLOCKED", "Another tab keeps this database open. Close it and try again."));
			}, BLOCKED_TIMEOUT_MS));
		};
		request.onsuccess = () => {
			clearTimeout(timer);
			if (expired) late?.(request.result);
			else resolve(success(request.result));
		};
		request.onerror = (event) => {
			event.preventDefault();
			clearTimeout(timer);
			reject(request.error ?? /* @__PURE__ */ new Error("IndexedDB request failed."));
		};
	});
}
// src/low-level/user-prompt.ts
/**
* Pickers and permission requests need a recent click, which a running script often
* does not have. In that case a dialog supplies the click.
*/
var UserPrompt = class {
	constructor() {
		this.pending = /* @__PURE__ */ new Set();
		this.tail = Promise.resolve();
	}
	run(text, action) {
		const result = this.tail.then(() => this.attempt(text, action));
		this.tail = result.catch(() => void 0);
		return result;
	}
	cancelAll() {
		for (const cancel of [...this.pending]) cancel();
	}
	async attempt(text, action) {
		if (globalThis.navigator?.userActivation?.isActive) try {
			return await action();
		} catch (error) {
			if (errorName(error) !== "SecurityError") throw error;
		}
		return this.withDialog(text, action);
	}
	withDialog(text, action) {
		if (typeof document === "undefined") throw unavailable("A dialog");
		return new Promise((resolve, reject) => {
			const dialog = document.createElement("dialog");
			dialog.style.cssText = "max-width:22rem;padding:1.25rem;border:0;border-radius:.75rem;font:16px system-ui,sans-serif;color:#1d2b33;background:#fff;box-shadow:0 8px 40px #0006";
			const message = document.createElement("p");
			message.textContent = text.message;
			message.style.margin = "0 0 1rem";
			const buttons = document.createElement("div");
			buttons.style.cssText = "display:flex;gap:.5rem;justify-content:flex-end";
			const button = (label, style) => {
				const element = document.createElement("button");
				element.type = "button";
				element.textContent = label;
				element.style.cssText = `font:inherit;padding:.5rem 1rem;border-radius:.5rem;cursor:pointer;${style}`;
				buttons.append(element);
				return element;
			};
			const cancelButton = button(text.cancel, "border:1px solid #7a8a93;background:#fff;color:#1d2b33");
			const proceedButton = button(text.proceed, "border:1px solid #24586f;background:#24586f;color:#fff");
			dialog.append(message, buttons);
			const close = () => {
				this.pending.delete(cancel);
				dialog.remove();
			};
			const cancel = () => {
				close();
				reject(new StorageError("CANCELLED", "The user cancelled the request."));
			};
			this.pending.add(cancel);
			cancelButton.addEventListener("click", cancel);
			dialog.addEventListener("cancel", (event) => {
				event.preventDefault();
				cancel();
			});
			proceedButton.addEventListener("click", () => {
				close();
				action().then(resolve, reject);
			});
			for (const type of ["keydown", "keyup"]) dialog.addEventListener(type, (event) => event.stopPropagation());
			document.body.append(dialog);
			dialog.showModal();
			proceedButton.focus();
		});
	}
};
// src/localization.ts
var uiText = {
	chooseFolder: "The project asks you to choose a folder for \"{name}\". It will be able to read and change the files in it.",
	chooseFile: "The project asks you to choose a file for \"{name}\".",
	permission: "The project asks to use \"{name}\", which you chose before.",
	choose: "Choose",
	allow: "Continue",
	cancel: "Cancel"
};
var uiTextJa = {
	chooseFolder: "作品が「{name}」に使うフォルダーの選択を求めています。選んだフォルダーの中のファイルを読み書きできるようになります。",
	chooseFile: "作品が「{name}」に使うファイルの選択を求めています。",
	permission: "以前に選んだ「{name}」を、作品が使おうとしています。",
	choose: "選ぶ",
	allow: "続ける",
	cancel: "キャンセル"
};
var japanese = [
	[block_definitions_default.extensionName, block_definitions_default.extensionNameJa],
	...block_definitions_default.sections.map(({ text, textJa }) => [text, textJa]),
	...block_definitions_default.blocks.map(({ text, textJa }) => [text, textJa]),
	...Object.values(block_definitions_default.menus).flatMap(({ items }) => items.map(({ text, textJa }) => [text, textJa])),
	...Object.keys(uiText).map((key) => [uiText[key], uiTextJa[key]])
];
/** TurboWarp looks up a message by its English text with a leading underscore. */
var hostTranslations = { ja: Object.fromEntries(japanese.map(([text, translation]) => [`_${text}`, translation])) };
// src/extension.ts
var blockDefinitions = block_definitions_default.blocks;
var BrowserStorageExtension = class {
	constructor(scratch) {
		this.scratch = scratch;
		this.database = new IndexedDbAccess();
		this.prompt = new UserPrompt();
		this.storages = new StorageRegistry();
		this.errors = /* @__PURE__ */ new WeakMap();
		this.skipped = /* @__PURE__ */ new WeakMap();
		scratch.translate.setup?.(hostTranslations);
		const runtime = scratch.vm?.runtime;
		this.project = new ProjectData(() => runtime);
		this.files = new FileStorage(this.database, this.prompt, {
			chooseFolder: (root) => this.promptText(uiText.chooseFolder, uiText.choose, root),
			chooseFile: (root) => this.promptText(uiText.chooseFile, uiText.choose, root),
			permission: (root) => this.promptText(uiText.permission, uiText.allow, root)
		});
		runtime?.on?.("PROJECT_STOP_ALL", () => this.prompt.cancelAll());
		runtime?.on?.("RUNTIME_DISPOSED", () => {
			this.prompt.cancelAll();
			this.storages.clear();
			this.files.closeAll();
		});
	}
	getInfo() {
		const label = this.scratch.BlockType.LABEL;
		return {
			id: extensionConfig.id,
			name: this.scratch.translate(block_definitions_default.extensionName),
			docsURI: extensionConfig.docsURI,
			blockIconURI: extensionConfig.blockIconURI,
			color1: "#2f6f8f",
			color2: "#275d78",
			color3: "#1f4b61",
			blocks: block_definitions_default.sections.flatMap((section) => [...label ? [{
				blockType: label,
				text: this.scratch.translate(section.text)
			}] : [], ...blockDefinitions.filter((block) => block.section === section.id).map((block) => this.toScratchBlock(block))]),
			menus: Object.fromEntries(Object.entries(block_definitions_default.menus).map(([id, menu]) => [id, {
				acceptReporters: menu.acceptReporters,
				items: menu.items.map(({ value, text }) => ({
					value,
					text: this.scratch.translate(text)
				}))
			}]))
		};
	}
	useIndexedDb(args, util) {
		this.attempt(util, void 0, () => {
			const [database, store] = [this.required(args, "DATABASE"), this.required(args, "STORE")];
			this.storages.define(this.text(args, "STORAGE"), {
				api: "indexedDB",
				database,
				store
			}, new IndexedDbAdapter(this.database, database, store));
		});
	}
	useWebStorage(args, util) {
		this.attempt(util, void 0, () => {
			const [area, prefix] = [this.text(args, "AREA"), this.required(args, "PREFIX")];
			webArea(area);
			this.storages.define(this.text(args, "STORAGE"), {
				api: area,
				prefix
			}, new WebStorageAdapter(area, prefix));
		});
	}
	useFolder(args, util) {
		this.attempt(util, void 0, () => {
			const root = this.required(args, "ROOT");
			const path = parsePath(this.text(args, "PATH")).join("/");
			this.storages.define(this.text(args, "STORAGE"), {
				api: "files",
				root,
				path
			}, new FileAdapter(this.files, root, path));
		});
	}
	useCache(args, util) {
		this.attempt(util, void 0, () => {
			const cache = this.required(args, "CACHE");
			this.storages.define(this.text(args, "STORAGE"), {
				api: "caches",
				cache
			}, new CacheAdapter(cache));
		});
	}
	setFormat(args, util) {
		this.attempt(util, void 0, () => this.storages.setFormat(this.text(args, "STORAGE"), this.text(args, "FORMAT")));
	}
	storageSettings(args, util) {
		return this.attempt(util, "", () => JSON.stringify(this.storages.settings(this.text(args, "STORAGE"))));
	}
	saveData(args, util) {
		return this.run(util, void 0, async (context) => {
			const kind = this.kind(args);
			const data = this.project.read(kind, this.text(args, "NAME"), context);
			await this.storages.save(this.text(args, "STORAGE"), this.text(args, "KEY"), {
				kind,
				data
			});
		});
	}
	loadData(args, util) {
		return this.run(util, void 0, async (context) => {
			const kind = this.kind(args);
			this.project.write(kind, this.text(args, "NAME"), await this.loadKind(args, kind), context);
		});
	}
	saveSnapshot(args, util) {
		return this.run(util, void 0, async (context) => {
			const data = this.project.readSnapshot(this.text(args, "SCOPE"), context);
			await this.storages.save(this.text(args, "STORAGE"), this.text(args, "KEY"), {
				kind: "snapshot",
				data
			});
		});
	}
	loadSnapshot(args, util) {
		return this.run(util, void 0, async (context) => {
			this.skipped.delete(this.script(context));
			const data = await this.loadKind(args, "snapshot");
			this.skipped.set(this.script(context), this.project.writeSnapshot(data, context));
		});
	}
	skippedEntries(_args, util) {
		return JSON.stringify(this.skipped.get(this.script(util)) ?? []);
	}
	saveValue(args, util) {
		const value = args["VALUE"];
		return this.run(util, void 0, () => this.storages.save(this.text(args, "STORAGE"), this.text(args, "KEY"), {
			kind: "variable",
			data: encodeValue(this.primitive(value), "VALUE")
		}));
	}
	loadValue(args, util) {
		return this.run(util, "", async () => decodeValue(await this.loadKind(args, "variable")));
	}
	hasItem(args, util) {
		return this.run(util, false, () => this.storages.has(this.text(args, "STORAGE"), this.text(args, "KEY")));
	}
	deleteItem(args, util) {
		return this.run(util, void 0, () => this.storages.delete(this.text(args, "STORAGE"), this.text(args, "KEY")));
	}
	listItems(args, util) {
		return this.run(util, "[]", async () => JSON.stringify(await this.storages.keys(this.text(args, "STORAGE"))));
	}
	serializeData(args, util) {
		return this.attempt(util, "", (context) => JSON.stringify(this.project.read(this.kind(args), this.text(args, "NAME"), context)));
	}
	deserializeData(args, util) {
		this.attempt(util, void 0, (context) => this.project.write(this.kind(args), this.text(args, "NAME"), parseJson(this.text(args, "TEXT")), context));
	}
	serializeSnapshot(args, util) {
		return this.attempt(util, "", (context) => JSON.stringify(this.project.readSnapshot(this.text(args, "SCOPE"), context)));
	}
	deserializeSnapshot(args, util) {
		this.attempt(util, void 0, (context) => {
			this.skipped.delete(this.script(context));
			this.skipped.set(this.script(context), this.project.writeSnapshot(parseJson(this.text(args, "TEXT")), context));
		});
	}
	lastError(args, util) {
		const error = this.errors.get(this.script(util));
		if (!error) return "";
		return this.text(args, "PART") === "message" ? error.message : error.code;
	}
	apiAvailable(args) {
		try {
			switch (this.text(args, "API")) {
				case "localStorage": return Boolean(webArea("localStorage"));
				case "sessionStorage": return Boolean(webArea("sessionStorage"));
				case "indexedDB": return Boolean(globalThis.indexedDB);
				case "opfs": return privateStorageAvailable();
				case "pickers": return FileStorage.pickersAvailable();
				case "caches": return Boolean(globalThis.caches);
				case "compression": return compressionAvailable();
				default: return false;
			}
		} catch {
			return false;
		}
	}
	storageEstimate(args, util) {
		return this.run(util, 0, async () => {
			const estimate = await storageManager().estimate();
			return (this.text(args, "MEASURE") === "quota" ? estimate.quota : estimate.usage) ?? 0;
		});
	}
	isPersistent(_args, util) {
		return this.run(util, false, () => storageManager().persisted());
	}
	requestPersistence(_args, util) {
		return this.run(util, void 0, async () => {
			if (!await storageManager().persist()) throw new StorageError("PERMISSION_DENIED", "The browser did not grant persistent storage.");
		});
	}
	webSet(args, util) {
		this.attempt(util, void 0, () => webArea(this.text(args, "AREA")).setItem(this.text(args, "KEY"), this.text(args, "VALUE")));
	}
	webGet(args, util) {
		return this.attempt(util, "", () => webArea(this.text(args, "AREA")).getItem(this.text(args, "KEY")) ?? "");
	}
	webHas(args, util) {
		return this.attempt(util, false, () => webArea(this.text(args, "AREA")).getItem(this.text(args, "KEY")) !== null);
	}
	webRemove(args, util) {
		this.attempt(util, void 0, () => webArea(this.text(args, "AREA")).removeItem(this.text(args, "KEY")));
	}
	webKeys(args, util) {
		return this.attempt(util, "[]", () => JSON.stringify(webKeys(webArea(this.text(args, "AREA")), this.text(args, "PREFIX"))));
	}
	webClear(args, util) {
		this.attempt(util, void 0, () => webClear(webArea(this.text(args, "AREA")), this.text(args, "PREFIX")));
	}
	idbCreateStore(args, util) {
		return this.run(util, void 0, () => this.database.createStore(this.required(args, "DATABASE"), this.required(args, "STORE")));
	}
	idbPut(args, util) {
		return this.run(util, void 0, () => this.database.put(...this.record(args), this.primitive(args["VALUE"])));
	}
	idbGet(args, util) {
		return this.run(util, "", async () => foreignValue(await this.database.get(...this.record(args))));
	}
	idbHas(args, util) {
		return this.run(util, false, () => this.database.has(...this.record(args)));
	}
	idbDelete(args, util) {
		return this.run(util, void 0, () => this.database.delete(...this.record(args)));
	}
	idbKeys(args, util) {
		return this.run(util, "[]", async () => JSON.stringify(await this.database.keys(this.required(args, "DATABASE"), this.required(args, "STORE"))));
	}
	idbClear(args, util) {
		return this.run(util, void 0, () => this.database.clear(this.required(args, "DATABASE"), this.required(args, "STORE")));
	}
	idbStores(args, util) {
		return this.run(util, "[]", async () => JSON.stringify(await this.database.stores(this.required(args, "DATABASE"))));
	}
	idbDeleteDatabase(args, util) {
		return this.run(util, void 0, () => this.database.deleteDatabase(this.required(args, "DATABASE")));
	}
	writeFile(args, util) {
		return this.run(util, void 0, async () => {
			const data = this.text(args, "DATA");
			await this.files.write(...this.location(args), this.isDataUrl(args) ? parseDataUrl(data) : data);
		});
	}
	appendFile(args, util) {
		return this.run(util, void 0, () => this.files.append(...this.location(args), this.text(args, "TEXT")));
	}
	readFile(args, util) {
		return this.run(util, "", async () => {
			const file = await this.requireFile(args);
			if (!this.isDataUrl(args)) return file.text();
			const bytes = new Uint8Array(await file.arrayBuffer());
			return `data:${file.type || "application/octet-stream"};base64,${toBase64(bytes)}`;
		});
	}
	pathExists(args, util) {
		return this.run(util, false, () => this.files.exists(...this.location(args)));
	}
	fileInfo(args, util) {
		return this.run(util, "", async () => {
			const file = await this.requireFile(args);
			return this.text(args, "INFO") === "modified" ? file.lastModified : file.size;
		});
	}
	listFolder(args, util) {
		return this.run(util, "[]", async () => JSON.stringify(await this.files.list(...this.location(args))));
	}
	createFolder(args, util) {
		return this.run(util, void 0, () => this.files.createFolder(...this.location(args)));
	}
	deletePath(args, util) {
		return this.run(util, void 0, () => this.files.delete(...this.location(args)));
	}
	chooseFolder(args, util) {
		return this.run(util, void 0, () => this.files.chooseFolder(this.text(args, "ROOT")));
	}
	chooseFile(args, util) {
		return this.run(util, void 0, () => this.files.chooseFile(this.text(args, "ROOT"), this.text(args, "MODE"), this.text(args, "FILENAME")));
	}
	rootIsOpen(args) {
		return this.files.isOpen(this.text(args, "ROOT"));
	}
	rememberRoot(args, util) {
		return this.run(util, void 0, () => this.files.remember(this.text(args, "ROOT")));
	}
	restoreRoot(args, util) {
		return this.run(util, void 0, () => this.files.restore(this.text(args, "ROOT")));
	}
	forgetRoot(args, util) {
		return this.run(util, void 0, () => this.files.forget(this.text(args, "ROOT")));
	}
	cachePut(args, util) {
		return this.run(util, void 0, () => cachePut(this.required(args, "CACHE"), this.text(args, "KEY"), this.text(args, "VALUE")));
	}
	cacheGet(args, util) {
		return this.run(util, "", async () => await (await cacheGet(this.required(args, "CACHE"), this.text(args, "KEY")))?.text() ?? "");
	}
	cacheHas(args, util) {
		return this.run(util, false, async () => await cacheGet(this.required(args, "CACHE"), this.text(args, "KEY")) !== void 0);
	}
	cacheDelete(args, util) {
		return this.run(util, void 0, () => cacheDelete(this.required(args, "CACHE"), this.text(args, "KEY")));
	}
	cacheKeys(args, util) {
		return this.run(util, "[]", async () => JSON.stringify(await cacheKeys(this.required(args, "CACHE"))));
	}
	cacheDrop(args, util) {
		return this.run(util, void 0, () => cacheDrop(this.required(args, "CACHE")));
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
		} catch (error) {
			return this.fail(script, error, fallback);
		}
	}
	attempt(util, fallback, operation) {
		const context = capture(util);
		const script = this.script(context);
		this.errors.delete(script);
		try {
			return operation(context);
		} catch (error) {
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
		const key = this.text(args, "KEY");
		const { kind, data } = await this.storages.load(this.text(args, "STORAGE"), key);
		if (kind !== expected) throw new StorageError("KIND_MISMATCH", `"${key}" holds ${kind} data, not ${expected} data.`);
		return data;
	}
	kind(args) {
		const kind = this.text(args, "KIND");
		if (kind !== "variable" && kind !== "list" && kind !== "structured") throw new StorageError("INVALID_ARGUMENT", `Unknown kind of data: ${kind}`);
		return kind;
	}
	text(args, name) {
		return this.scratch.Cast.toString(args[name]);
	}
	required(args, name) {
		return requireText(this.text(args, name), name);
	}
	primitive(value) {
		return typeof value === "number" || typeof value === "boolean" ? value : this.scratch.Cast.toString(value);
	}
	record(args) {
		return [
			this.required(args, "DATABASE"),
			this.required(args, "STORE"),
			this.text(args, "KEY")
		];
	}
	location(args) {
		return [this.required(args, "ROOT"), this.text(args, "PATH")];
	}
	isDataUrl(args) {
		return this.text(args, "FORMAT") === "dataURL";
	}
	async requireFile(args) {
		const [root, path] = this.location(args);
		const file = await this.files.read(root, path);
		if (!file) throw new StorageError("NOT_FOUND", `File "${path}" does not exist.`);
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
			...block.blockType === "COMMAND" ? {} : { disableMonitor: true },
			arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => [name, {
				...argument,
				type: this.scratch.ArgumentType[argument.type]
			}]))
		};
	}
};
/** The VM reuses one BlockUtility for every block, so its fields change during an await. */
function capture(util) {
	return util ? {
		target: util.target,
		...util.thread ? { thread: util.thread } : {}
	} : {};
}
function storageManager() {
	const manager = globalThis.navigator?.storage;
	if (!manager?.estimate) throw new StorageError("API_UNAVAILABLE", "Storage information is not available in this browser or page.");
	return manager;
}
/** Other programs may have stored any cloneable value under the same key. */
function foreignValue(value) {
	if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
	return value === void 0 ? "" : JSON.stringify(value) ?? "";
}
Object.freeze({
	formatVersion: 1,
	id: extensionConfig.id,
	unsandboxed: extensionConfig.unsandboxed ? "required" : "not-needed"
});
/** The caller owns initialization order and registration; this function does not register. */
function createExtension(scratch) {
	return new BrowserStorageExtension(scratch);
}
// src/index.ts
if (extensionConfig.unsandboxed && !Scratch.extensions.unsandboxed) throw new Error(`${extensionConfig.name} must run unsandboxed.`);
Scratch.extensions.register(createExtension(Scratch));

})(Scratch);
