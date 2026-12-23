import {StorageError, requireText} from '../errors.js';
import type {BlockUtility, ScratchRuntime, ScratchTarget, ScratchVariable} from '../runtime-api.js';
import {
  decodeList, decodeSnapshot, decodeValue, encodeList, encodeValue, parseJson,
  type Snapshot, type TargetSnapshot
} from './serialization.js';

export type SingleKind = 'variable' | 'list' | 'structured';

const SCALAR = '';
const LIST = 'list';
const STRUCTURED_DATA_ID = 'kubohiroyastructureddata';

/** The parts of BlockUtility that stay valid after an await; the VM reuses the object itself. */
export type BlockContext = Pick<BlockUtility, 'target' | 'thread'>;

/** Moves data between the running project and plain JSON values. */
export class ProjectData {
  public constructor(private readonly runtime: () => ScratchRuntime | undefined) {}

  public read(kind: SingleKind, name: string, context: BlockContext): unknown {
    requireText(name, 'The name');
    if (kind === 'structured') return parseJson(String(this.structured('toJson', {NAME: name}, context)));
    const variable = findVariable(context.target, name, kind);
    return kind === 'list' ? encodeList(variable.value as unknown[], name) : encodeValue(variable.value, name);
  }

  public write(kind: SingleKind, name: string, data: unknown, context: BlockContext): void {
    requireText(name, 'The name');
    if (kind === 'structured') {
      this.structured('parseJson', {NAME: name, TEXT: JSON.stringify(data)}, context);
      return;
    }
    const value = kind === 'list' ? decodeList(data) : decodeValue(data);
    const variable = findVariable(context.target, name, kind);
    if (variable.isCloud) throw new StorageError('CLOUD_VARIABLE', `"${name}" is a cloud variable. Load into another variable first.`);
    assign(variable, value);
  }

  public readSnapshot(scope: string, context: BlockContext): Snapshot {
    if (scope !== 'project' && scope !== 'sprite' && scope !== 'global') {
      throw new StorageError('INVALID_ARGUMENT', `Unknown scope: ${scope}`);
    }
    const targets = scope === 'sprite' ? [context.target]
      : this.originals().filter(target => scope === 'project' || target.isStage);
    return {scope, targets: targets.map(captureTarget)};
  }

  /** Checks everything before changing anything. Returns the entries that matched nothing. */
  public writeSnapshot(data: unknown, context: BlockContext): string[] {
    const snapshot = decodeSnapshot(data);
    const changes: (() => void)[] = [];
    const skipped: string[] = [];
    for (const saved of snapshot.targets) {
      const target = snapshot.scope === 'sprite' ? context.target
        : this.originals().find(({isStage, sprite}) => isStage === saved.isStage && (isStage || sprite.name === saved.name));
      const entries = [
        ...Object.entries(saved.variables).map(([name, value]) => [name, SCALAR, decodeValue(value)] as const),
        ...Object.entries(saved.lists).map(([name, value]) => [name, LIST, decodeList(value)] as const)
      ];
      for (const [name, type, value] of entries) {
        const variable = target && Object.values(target.variables).find(item => item.name === name && item.type === type);
        if (!variable || variable.isCloud) skipped.push(saved.isStage ? name : `${saved.name}: ${name}`);
        else changes.push(() => assign(variable, value));
      }
    }
    for (const change of changes) change();
    return skipped;
  }

  private originals(): ScratchTarget[] {
    const runtime = this.runtime();
    if (!runtime) throw new StorageError('API_UNAVAILABLE', 'The project runtime is not available.');
    return runtime.targets.filter(target => target.isOriginal);
  }

  /** Uses the other extension's own blocks, so its limits and rules keep applying. */
  private structured(opcode: 'toJson' | 'parseJson', args: Record<string, string>, context: BlockContext): unknown {
    const block = this.runtime()?.getOpcodeFunction?.(`${STRUCTURED_DATA_ID}_${opcode}`);
    if (!block) {
      throw new StorageError('STRUCTURED_DATA_UNAVAILABLE', 'Load the Structured Data extension to use structured data.');
    }
    try {
      return block(args, context);
    } catch (error) {
      throw new StorageError('STRUCTURED_DATA_FAILED', String((error as {message?: unknown})?.message ?? error));
    }
  }
}

function findVariable(target: ScratchTarget, name: string, kind: 'variable' | 'list'): ScratchVariable {
  const variable = target.lookupVariableByNameAndType(name, kind === 'list' ? LIST : SCALAR);
  if (!variable) throw new StorageError('VARIABLE_NOT_FOUND', `There is no ${kind} named "${name}".`);
  return variable;
}

function assign(variable: ScratchVariable, value: unknown): void {
  variable.value = value;
  // List monitors redraw only when the VM marks them as changed.
  if (variable.type === LIST) variable._monitorUpToDate = false;
}

function captureTarget(target: ScratchTarget): TargetSnapshot {
  const variables = Object.values(target.variables).filter(({isCloud}) => !isCloud);
  return {
    name: target.sprite.name,
    isStage: target.isStage,
    variables: Object.fromEntries(variables.filter(({type}) => type === SCALAR)
      .map(({name, value}) => [name, encodeValue(value, name)])),
    lists: Object.fromEntries(variables.filter(({type}) => type === LIST)
      .map(({name, value}) => [name, encodeList(value as unknown[], name)]))
  };
}
