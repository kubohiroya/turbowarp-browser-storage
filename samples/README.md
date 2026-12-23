# 実行できるサンプル

`count-visits.sb3` は、緑の旗を押すたびに変数 `Visits` を IndexedDB から読み込み、1 増やして保存します。
ページを再読み込みしても数が続きます。

| 操作 | `Visits` | `Save error` |
|---|---|---|
| 初めて緑の旗を押す | 1 | 空 |
| もう一度押す、または再読み込みして押す | 2 | 空 |

最初の読み込みは項目がないため `NOT_FOUND` になりますが、その後の保存が成功するので、最後に表示する `Save error` は空です。
データはデータベース `browser-storage-sample` に入ります。`IndexedDB delete database` ブロックで消せます。

- `count-visits/project.json` と `backdrop.svg` が編集用の元データです。
- 元データまたは拡張を変更したら `pnpm run samples:build` で SB3 を作り直します。
- サンドボックスなしで動くため、SB3 には拡張の JavaScript を同梱しています。
