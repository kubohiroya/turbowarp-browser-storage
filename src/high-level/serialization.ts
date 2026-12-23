import {StorageError} from '../errors.js';

export type ScratchValue = string | number | boolean;
export type DataKind = 'variable' | 'list' | 'structured' | 'snapshot';

export interface TargetSnapshot {
  name: string;
  isStage: boolean;
  variables: Record<string, unknown>;
  lists: Record<string, unknown>;
}

export interface Snapshot {
  scope: 'project' | 'sprite' | 'global';
  targets: TargetSnapshot[];
}

export interface SavedItem {
  kind: DataKind;
  data: unknown;
}

export const FORMAT_ID = 'turbowarp-browser-storage';
export const FORMAT_VERSION = 1;

/** JSON has no notation for these numbers, but Scratch variables can hold them. */
const SPECIAL_NUMBERS = new Map<string, number>([
  ['NaN', Number.NaN], ['Infinity', Infinity], ['-Infinity', -Infinity], ['-0', -0]
]);

export function encodeValue(value: unknown, name: string): unknown {
  if (typeof value === 'number') {
    if (Number.isFinite(value) && !Object.is(value, -0)) return value;
    return {$number: Object.is(value, -0) ? '-0' : String(value)};
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  throw new StorageError('UNSUPPORTED_VALUE', `"${name}" holds a value that is not text, a number, or a Boolean.`);
}

export function decodeValue(value: unknown): ScratchValue {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (isRecord(value) && Object.keys(value).length === 1) {
    const special = SPECIAL_NUMBERS.get(String(value['$number']));
    if (special !== undefined) return special;
  }
  throw new StorageError('INVALID_DATA', 'A variable value must be text, a number, or a Boolean.');
}

export function encodeList(values: readonly unknown[], name: string): unknown[] {
  return values.map(value => encodeValue(value, name));
}

export function decodeList(value: unknown): ScratchValue[] {
  if (!Array.isArray(value)) throw new StorageError('INVALID_DATA', 'A list must be a JSON array.');
  return value.map(decodeValue);
}

export function decodeSnapshot(value: unknown): Snapshot {
  const invalid = () => new StorageError('INVALID_DATA', 'The JSON is not a saved set of variables and lists.');
  if (!isRecord(value) || !['project', 'sprite', 'global'].includes(String(value['scope'])) || !Array.isArray(value['targets'])) {
    throw invalid();
  }
  for (const target of value['targets'] as unknown[]) {
    if (!isRecord(target) || typeof target['name'] !== 'string' || typeof target['isStage'] !== 'boolean' ||
        !isRecord(target['variables']) || !isRecord(target['lists'])) throw invalid();
  }
  return value as unknown as Snapshot;
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new StorageError('INVALID_DATA', `The JSON could not be read: ${String((error as Error).message)}`);
  }
}

export function encodeItem({kind, data}: SavedItem, pretty: boolean): string {
  return JSON.stringify(
    {format: FORMAT_ID, version: FORMAT_VERSION, kind, savedAt: new Date().toISOString(), data},
    null,
    pretty ? 2 : undefined
  );
}

export function decodeItem(text: string): SavedItem {
  const item = parseJson(text);
  if (!isRecord(item) || item['format'] !== FORMAT_ID || !('data' in item)) {
    throw new StorageError('INVALID_DATA', 'The item was not written by the save blocks.');
  }
  if (item['version'] !== FORMAT_VERSION) {
    throw new StorageError('UNSUPPORTED_VERSION', `Saved format version ${String(item['version'])} is not supported.`);
  }
  if (!['variable', 'list', 'structured', 'snapshot'].includes(String(item['kind']))) {
    throw new StorageError('INVALID_DATA', `Unknown kind of saved data: ${String(item['kind'])}`);
  }
  return {kind: item['kind'] as DataKind, data: item['data']};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
