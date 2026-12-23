# Architecture

[日本語](architecture.ja.md)

```text
save / load blocks
  -> high-level/project-data.ts      variables, lists, Structured Data <-> plain JSON values
  -> high-level/serialization.ts     plain JSON values <-> versioned envelope text
  -> high-level/storage-registry.ts  storage name -> adapter and format; order of operations
  -> high-level/adapters.ts          StorageAdapter: write / read / has / delete / keys
  -> low-level/*                     Web Storage, IndexedDB, files, Cache API
low-level blocks ----------------------^
```

- `StorageAdapter` is the only contract between the levels. To support another API, add its low-level module, an adapter, and one set up block. Save and load blocks do not change.
- Low-level modules know nothing about variables or the envelope.
- `extension.ts` turns block arguments into calls and failures into error codes. Blocks never reject, because the TurboWarp compiler would return the error as reporter text.
- The VM reuses one block utility object, so target and thread are copied before the first `await`.
- The serialized text is made when a save block starts. Operations on one item are then queued.
- An IndexedDB connection lasts for one operation, so this extension does not block upgrades in other tabs. Reading a missing database or cache does not create it.
- File writes go to a temporary copy that replaces the file on success. The worker fallback writes in place, without that protection.

## Compatibility

The extension ID, opcodes, argument IDs, menu values, error codes, and the envelope are saved in projects or user data. An incompatible envelope needs a new `version`, and loading must keep reading version 1.
