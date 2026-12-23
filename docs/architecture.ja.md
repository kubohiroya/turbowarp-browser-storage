# アーキテクチャ

[English](architecture.md)

```text
保存・読み込みブロック
  -> high-level/project-data.ts      変数・リスト・構造化データ <-> JSON の値
  -> high-level/serialization.ts     JSON の値 <-> 版番号付きの保存形式
  -> high-level/storage-registry.ts  保存先の名前 -> アダプターと形式、処理の順序
  -> high-level/adapters.ts          StorageAdapter: write / read / has / delete / keys
  -> low-level/*                     Web Storage・IndexedDB・ファイル・Cache API
低レベルのブロック ---------------------^
```

- 2つの階層をつなぐ契約は `StorageAdapter` だけです。別の API に対応するには、低レベルのモジュール、アダプター、保存先の設定ブロックを1つずつ追加します。保存・読み込みのブロックは変わりません。
- 低レベルのモジュールは、変数や保存形式を扱いません。
- `extension.ts` はブロックの引数を呼び出しに、失敗をエラーコードに変えます。TurboWarp のコンパイラーは reject されたエラーを値として返すため、ブロックは reject しません。
- VM は1つの BlockUtility を使い回すため、最初の `await` の前に target と thread を控えます。
- 保存する文字列はブロックの開始時に作り、同じ項目への操作は順番に実行します。
- IndexedDB の接続は操作ごとに閉じ、他のタブでの更新を妨げません。存在しないデータベースやキャッシュを読んでも、作成しません。
- ファイルは一時的な複製へ書き、成功したときに置き換えます。Worker 経由の書き込みは直接上書きするため、この保護がありません。

## 互換性

拡張 ID・opcode・引数 ID・メニューの値・エラーコード・保存形式は、作品や利用者のデータに残ります。互換性のない保存形式には新しい `version` を付け、バージョン 1 も読めるようにします。
