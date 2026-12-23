# TurboWarp-Browser-Storage

<img src="assets/block-icon.svg" alt="" width="48" height="48">

[English](README.md) | 日本語

変数・リスト・構造化データを、作品が選んだブラウザのストレージ API に保存・復元し、同じ API を低レベルのブロックとして直接使うこともできる TurboWarp 機能拡張です。

## できること

**高レベル API。** 保存先に名前を付け、使う API を決めてから、その名前で保存・読み込みをします。保存先の変更は「保存先に…を使う」ブロックの差し替えだけで済み、保存・読み込みのブロックは変わりません。

```text
保存先 [save data] に IndexedDB のデータベース [my-project] ストア [data] を使う
[変数] [score] を保存先 [save data] に [score] として保存する
[変数] [score] に保存先 [save data] の [score] を読み込む
```

| 保存先の設定 | 1件の保存場所 | 向いている用途 |
|---|---|---|
| IndexedDB | オブジェクトストアの1レコード | ほとんどの作品 |
| `localStorage`／`sessionStorage` | 接頭辞を付けた1キー | 小さな設定、そのタブだけのデータ |
| `opfs` のファイル | 非公開領域の1ファイル | 大きなデータ |
| 選んだフォルダー・ファイル | 利用者に見える `.json` ファイル | バックアップ、受け渡し |
| Cache API | キャッシュの1項目 | 上記の代わり |

**低レベル API。** Web Storage、IndexedDB、ファイル（非公開領域と選んだフォルダー）、ファイル選択、Cache API を直接操作します。

## 実行できるサンプル

[**TurboWarp Plus Editor で「Count Visits」を開く**](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-browser-storage%2Fsamples%2Fcount-visits.sb3) · [SB3 をダウンロード](https://kubohiroya.github.io/turbowarp-browser-storage/samples/count-visits.sb3)

緑の旗を押すと `Visits` が 1 になります。もう一度押すか、再読み込みしてから押すと、保存した数の続きから増えます。

## 動作条件と安全上の注意

- **サンドボックスなし**で実行します。作品の変数を読み書きし、ページのストレージを使うためです。信頼できる拡張だけを読み込んでください。
- **ストレージは作品どうしで共有されます。** `turbowarp.org` など同じサイトで開いた作品は、同じデータベース・キー・ファイル・キャッシュを読み書きできます。データベース名・接頭辞・フォルダー名・キャッシュ名は作品固有にし、秘密の情報は保存しないでください。
- 空き容量が少ないときや、Safari でしばらく訪問しなかったときに、ブラウザがデータを消すことがあります。残す必要があるデータには保護を求めるブロックを使うか、選んだファイルへ保存します。
- フォルダーとファイルの選択は、パソコンの Chrome・Edge などの Chromium 系ブラウザで使えます。`[ファイルとフォルダーの選択] を使える` で確認できます。
- `createWritable` がない版の Safari では、非公開領域のファイルを Worker 経由で書き込みます。

## インストール

[`dist/browser-storage.js`](dist/browser-storage.js?raw=1) をダウンロードし、TurboWarp の **拡張機能 → カスタム拡張機能** からファイルを読み込み、**サンドボックスなしで実行する** を有効にします。

版を固定してパッケージとして使う場合:

```bash
pnpm add --save-exact @kubohiroya/turbowarp-browser-storage@0.1.0
```

## 重要な動作

| 状況 | 動作 |
|---|---|
| ブロックが失敗した | スクリプトは続きます。命令は何も変えず、値のブロックは空文字列・`0`・`[]` を返します。同じスクリプトの次の位置で `直前の保存エラーの [コード]` を読みます |
| 読み込みに失敗した | 変数・リストは元の値のままです。一括読み込みは全体を検査してから反映します |
| 対応する変数がない項目がある | 飛ばして、`直前の読み込みで読み飛ばした項目` に示します |
| クラウド変数 | 一括保存に含めず、読み込み先にもできません |
| 値の型 | 文字列・数値・真偽値の区別を保ちます。`NaN` や `Infinity` も復元します |
| 同じ項目の保存が重なった | ブロックを開始した順に書き込みます |
| 作品の停止 | 開始済みの保存は最後まで行います。表示中の確認画面は閉じます |
| 別の作品の読み込み | 保存先の設定と選んだフォルダーを忘れます。保存済みのデータは残ります |
| 選んだ単独のファイル | 1件だけ保存できます。保存名は使わず、一覧は空になります |

設定していない保存先を使うと `STORAGE_NOT_SET_UP` になります。別の作品のデータを誤って上書きしないよう、既定の保存先は設けていません。エラーコードの一覧は[英語版](README.md#error-codes)にあります。

## 構造化データ

[TurboWarp-Structured-Data](https://github.com/kubohiroya/turbowarp-structured-data) を `STRUCTURED_DATA_MVP` を有効にして読み込むと、種類に「構造化データ」を選んで名前付きの値を保存・復元できます。値の読み書きには、その拡張の `to JSON`・`parse JSON` を使います。そのため上限（読み込み時 256 KiB）はその拡張に従い、名前はブロックを実行したスプライトのものになります。

文字列のキー・値だけを保存する場合や、サーバー向けにコンパイルする場合は、より小さい [TurboWarp-KVS](https://github.com/kubohiroya/turbowarp-kvs) が引き続き適しています。2つの拡張のデータベースは別です。

## 保存形式

```json
{"format":"turbowarp-browser-storage","version":1,"kind":"list","savedAt":"2026-12-23T00:00:00.000Z","data":["a",2,true]}
```

`kind` は `variable`・`list`・`structured`・`snapshot` のいずれかです。JSON で表せない数値は `{"$number":"NaN"}` のように書きます。JSON 変換のブロックが返すのは `data` の部分だけです。[アーキテクチャ](docs/architecture.ja.md)も参照してください。

## ブロックリファレンス

<!-- BEGIN GENERATED BLOCKS -->

### 高レベル: 保存先の設定

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `保存先 [STORAGE] に IndexedDB のデータベース [DATABASE] ストア [STORE] を使う` | `useIndexedDb` | 命令 | 名前付きの保存先を、IndexedDB の1つのオブジェクトストアに割り当てます。データベースとストアは最初の保存時に作られます。 |
| `保存先 [STORAGE] に [AREA] をキーの接頭辞 [PREFIX] で使う` | `useWebStorage` | 命令 | 名前付きの保存先を localStorage または sessionStorage に割り当てます。キーは「接頭辞＋保存名」になります。接頭辞は空にできません。 |
| `保存先 [STORAGE] に [ROOT] のフォルダー [PATH] のファイルを使う` | `useFolder` | 命令 | 保存名ごとに1ファイルを作る保存先です。ROOT は非公開領域の opfs、または選択ブロックで開いたフォルダー・ファイルの名前です。1つのファイルを選んだ場合は、そのファイルに1件だけを保存し、保存名は使いません。 |
| `保存先 [STORAGE] にキャッシュ [CACHE] を使う` | `useCache` | 命令 | 名前付きの保存先を Cache API のキャッシュに割り当てます。 |
| `保存先 [STORAGE] の形式を [FORMAT] にする` | `setFormat` | 命令 | 以後の保存形式を選びます。圧縮しない JSON（初期設定）、字下げした JSON、gzip 圧縮した JSON があります。読み込み時は形式を自動判別するので、以前の保存も読めます。 |
| `保存先 [STORAGE] の設定 (JSON)` | `storageSettings` | 値 | 保存先の現在の設定を JSON で返します。 |

### 高レベル: 保存と読み込み

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `[KIND] [NAME] を保存先 [STORAGE] に [KEY] として保存する` | `saveData` | 命令 | 変数・リスト・構造化データ（Structured Data 拡張）を1つシリアライズして書き込みます。同名の場合は「このスプライトのみ」の変数を優先します。 |
| `[KIND] [NAME] に保存先 [STORAGE] の [KEY] を読み込む` | `loadData` | 命令 | 保存した1件を読み込み、既存の変数・リスト、または構造化データへ復元します。項目がない・壊れている・種類が違う場合は何も変更しません。 |
| `[SCOPE] の全変数とリストを保存先 [STORAGE] に [KEY] として保存する` | `saveSnapshot` | 命令 | 範囲内のすべての変数とリストを1件にまとめて保存します。クラウド変数とクローンは含みません。 |
| `保存先 [STORAGE] の [KEY] から全変数とリストを読み込む` | `loadSnapshot` | 命令 | スプライト名と変数名を照合して復元します。「このスプライトのみ」で保存したものは、ブロックを実行したスプライトへ復元します。対応する変数がない項目は飛ばし、「読み飛ばした項目」ブロックで確認できます。 |
| `直前の読み込みで読み飛ばした項目 (JSON)` | `skippedEntries` | 値 | このスクリプトで直前に行った一括読み込みで、対応する変数がなかった項目名を JSON 配列で返します。 |
| `値 [VALUE] を保存先 [STORAGE] に [KEY] として保存する` | `saveValue` | 命令 | 変数を使わずに値を1つ保存します。 |
| `保存先 [STORAGE] の [KEY] の値` | `loadValue` | 値 | 「値を保存する」または変数から保存した値を返します。失敗時は空文字列です。 |
| `保存先 [STORAGE] に [KEY] がある` | `hasItem` | 真偽 | 項目があるかどうかを返します。 |
| `保存先 [STORAGE] から [KEY] を削除する` | `deleteItem` | 命令 | 項目を1つ削除します。項目がなくてもエラーになりません。選択した単独のファイルは削除せず、空にします。 |
| `保存先 [STORAGE] にある保存名の一覧 (JSON)` | `listItems` | 値 | 保存名を並べ替えて JSON 配列で返します。 |

### 高レベル: JSON 変換

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `[KIND] [NAME] の JSON` | `serializeData` | 値 | 変数・リスト・構造化データを、保存せずに JSON へシリアライズします。 |
| `[KIND] [NAME] を JSON [TEXT] から復元する` | `deserializeData` | 命令 | JSON をデシリアライズし、既存の変数・リスト、または構造化データへ入れます。 |
| `[SCOPE] の全変数とリストの JSON` | `serializeSnapshot` | 値 | 範囲内のすべての変数とリストを1つの JSON にします。 |
| `全変数とリストを JSON [TEXT] から復元する` | `deserializeSnapshot` | 命令 | 上のブロックで作った JSON から復元します。照合の規則は一括読み込みと同じです。 |

### 状態と対応状況

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `直前の保存エラーの [PART]` | `lastError` | 値 | 同じスクリプトで直前に実行したこの拡張のブロックのエラーを返します。成功していれば空文字列です。 |
| `[API] を使える` | `apiAvailable` | 真偽 | このブラウザとページで API を使えるかどうかを返します。 |
| `ブラウザの保存領域の [MEASURE] (バイト)` | `storageEstimate` | 値 | このサイト全体の推定値を返します。同じサイトで開いた全作品の合計です。 |
| `保存領域は自動削除から保護されている` | `isPersistent` | 真偽 | 永続ストレージが許可されているかどうかを返します。 |
| `保存領域を自動削除から保護するようブラウザに求める` | `requestPersistence` | 命令 | 永続ストレージを要求します。許可はブラウザが判断するので、結果は上のブロックで確認します。 |

### 低レベル: Web Storage

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `[AREA] の [KEY] を [VALUE] にする` | `webSet` | 命令 | setItem を呼びます。 |
| `[AREA] の [KEY] の値` | `webGet` | 値 | getItem を呼びます。キーがなければ空文字列です。 |
| `[AREA] に [KEY] がある` | `webHas` | 真偽 | キーがあるかどうかを返します。 |
| `[AREA] から [KEY] を削除する` | `webRemove` | 命令 | removeItem を呼びます。 |
| `[AREA] の [PREFIX] で始まるキーの一覧 (JSON)` | `webKeys` | 値 | 一致するキーを並べ替えて JSON 配列で返します。 |
| `[AREA] から [PREFIX] で始まるキーをすべて削除する` | `webClear` | 命令 | 一致するキーを削除します。同じ領域にエディターの設定や他の作品のデータもあるため、空の接頭辞は拒否します。 |

### 低レベル: IndexedDB

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `IndexedDB データベース [DATABASE] にストア [STORE] を作る` | `idbCreateStore` | 命令 | データベースとオブジェクトストアがなければ作ります。必要に応じてデータベースの版を上げます。 |
| `IndexedDB [DATABASE] のストア [STORE] の [KEY] に [VALUE] を入れる` | `idbPut` | 命令 | 文字列・数値・真偽値を1つ書き込みます。ストアが必要です。 |
| `IndexedDB [DATABASE] のストア [STORE] の [KEY] の値` | `idbGet` | 値 | 値を型ごと読み出します。なければ空文字列です。他のプログラムが書いたオブジェクトは JSON で返します。 |
| `IndexedDB [DATABASE] のストア [STORE] に [KEY] がある` | `idbHas` | 真偽 | キーがあるかどうかを返します。データベースやストアがなければ false です。 |
| `IndexedDB [DATABASE] のストア [STORE] から [KEY] を削除する` | `idbDelete` | 命令 | キーを1つ削除します。 |
| `IndexedDB [DATABASE] のストア [STORE] のキー一覧 (JSON)` | `idbKeys` | 値 | 文字列のキーを IndexedDB の順で JSON 配列にして返します。 |
| `IndexedDB [DATABASE] のストア [STORE] を空にする` | `idbClear` | 命令 | ストアの全レコードを削除します。 |
| `IndexedDB [DATABASE] のストア一覧 (JSON)` | `idbStores` | 値 | オブジェクトストア名を JSON 配列で返します。データベースがなければ空の配列です。 |
| `IndexedDB データベース [DATABASE] を削除する` | `idbDeleteDatabase` | 命令 | このサイトのデータベースを丸ごと削除します。この拡張が作ったもの以外も対象になるので注意してください。 |

### 低レベル: ファイル

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `[ROOT] のファイル [PATH] に [DATA] を [FORMAT] として書き込む` | `writeFile` | 命令 | ファイルを置き換えます。ファイルや途中のフォルダーがなければ作ります。ROOT が単独のファイルなら PATH を空にします。 |
| `[ROOT] のファイル [PATH] の末尾に [TEXT] を追加する` | `appendFile` | 命令 | ファイルの末尾に文字列を追加します。なければ作ります。 |
| `[ROOT] のファイル [PATH] を [FORMAT] で読む` | `readFile` | 値 | ファイルを UTF-8 の文字列、またはバイナリ用のデータ URL として読みます。 |
| `[ROOT] にファイルかフォルダー [PATH] がある` | `pathExists` | 真偽 | ファイルまたはフォルダーがあるかどうかを返します。 |
| `[ROOT] のファイル [PATH] の [INFO]` | `fileInfo` | 値 | サイズ（バイト）、または更新時刻（1970年からのミリ秒）を返します。 |
| `[ROOT] のフォルダー [PATH] にある名前の一覧 (JSON)` | `listFolder` | 値 | 名前を並べ替えて JSON 配列で返します。フォルダー名の末尾には / が付きます。PATH が空なら最上位です。 |
| `[ROOT] にフォルダー [PATH] を作る` | `createFolder` | 命令 | フォルダーと途中のフォルダーを作ります。 |
| `[ROOT] のファイルか空のフォルダー [PATH] を削除する` | `deletePath` | 命令 | ファイルまたは空のフォルダーを1つ削除します。中身のあるフォルダーは削除しません。 |

### 低レベル: 端末のフォルダーとファイル

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `フォルダーを選んでもらい [ROOT] とする` | `chooseFolder` | 命令 | フォルダーの選択画面を開き、選ばれたフォルダーに、ファイルのブロックで使う名前を付けます。ブラウザがクリックを必要とする場合は確認画面を出します。 |
| `[MODE] ファイルを選んでもらい [ROOT] とする 候補名 [FILENAME]` | `chooseFile` | 命令 | ファイルの選択画面を開き、選ばれたファイルに名前を付けます。候補名は保存用のときだけ使います。 |
| `[ROOT] が開いている` | `rootIsOpen` | 真偽 | 選択したフォルダーやファイルが、この名前で使えるかどうかを返します。 |
| `[ROOT] を次回のために記憶する` | `rememberRoot` | 命令 | 中身ではなく参照だけを IndexedDB に記憶します。 |
| `記憶した [ROOT] を開き直す` | `restoreRoot` | 命令 | 記憶したフォルダーやファイルを開き直します。ブラウザが再び許可を求める場合があります。 |
| `[ROOT] を閉じて記憶を消す` | `forgetRoot` | 命令 | 名前を閉じ、記憶した参照を消します。ファイル自体は変わりません。 |

### 低レベル: Cache API

| ブロック | Opcode | 種類 | 説明 |
|---|---|---|---|
| `キャッシュ [CACHE] の [KEY] に [VALUE] を入れる` | `cachePut` | 命令 | 文字列をキャッシュに入れます。 |
| `キャッシュ [CACHE] の [KEY] の値` | `cacheGet` | 値 | 文字列を読みます。なければ空文字列です。 |
| `キャッシュ [CACHE] に [KEY] がある` | `cacheHas` | 真偽 | キーがあるかどうかを返します。 |
| `キャッシュ [CACHE] から [KEY] を削除する` | `cacheDelete` | 命令 | キーを1つ削除します。 |
| `キャッシュ [CACHE] のキー一覧 (JSON)` | `cacheKeys` | 値 | この拡張が書いたキーを並べ替えて JSON 配列で返します。 |
| `キャッシュ [CACHE] を削除する` | `cacheDrop` | 命令 | このサイトのキャッシュを丸ごと削除します。 |

<!-- END GENERATED BLOCKS -->

## 開発

[turbowarp-extension-template](https://github.com/kubohiroya/turbowarp-extension-template) から作成しました。貢献・コーディング・配布・Pages の各手順はテンプレートの文書に従います。Node.js 24 以上が必要です。

```bash
pnpm install --frozen-lockfile
pnpm run docs           # src/block-definitions.json の編集後
pnpm run build
pnpm run samples:build
pnpm run check
```

## ライセンス

SPDX-License-Identifier: MPL-2.0
