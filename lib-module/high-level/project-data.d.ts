import type { BlockUtility, ScratchRuntime } from '../runtime-api.js';
import { type Snapshot } from './serialization.js';
export type SingleKind = 'variable' | 'list' | 'structured';
/** The parts of BlockUtility that stay valid after an await; the VM reuses the object itself. */
export type BlockContext = Pick<BlockUtility, 'target' | 'thread'>;
/** Moves data between the running project and plain JSON values. */
export declare class ProjectData {
    private readonly runtime;
    constructor(runtime: () => ScratchRuntime | undefined);
    read(kind: SingleKind, name: string, context: BlockContext): unknown;
    write(kind: SingleKind, name: string, data: unknown, context: BlockContext): void;
    readSnapshot(scope: string, context: BlockContext): Snapshot;
    /** Checks everything before changing anything. Returns the entries that matched nothing. */
    writeSnapshot(data: unknown, context: BlockContext): string[];
    private originals;
    /** Uses the other extension's own blocks, so its limits and rules keep applying. */
    private structured;
}
