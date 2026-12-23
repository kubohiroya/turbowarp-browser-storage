import {unavailable} from '../errors.js';

/** Self-contained: this source runs in a worker without access to the module scope. */
const WORKER_SOURCE = `onmessage = async ({data: {segments, body, append}}) => {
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

export function writeOpfsInWorker(segments: string[], body: string | Uint8Array<ArrayBuffer>, append: boolean): Promise<void> {
  if (typeof Worker === 'undefined') throw unavailable('Writing to the private file system');
  const url = URL.createObjectURL(new Blob([WORKER_SOURCE], {type: 'text/javascript'}));
  const worker = new Worker(url);
  return new Promise<void>((resolve, reject) => {
    worker.onmessage = ({data}: MessageEvent<{name?: string; message?: string}>) => {
      if (data.name) reject(new DOMException(data.message, data.name));
      else resolve();
    };
    worker.onerror = event => reject(new Error(event.message || 'The file worker could not start.'));
    worker.postMessage({segments, body, append});
  }).finally(() => {
    worker.terminate();
    URL.revokeObjectURL(url);
  });
}
