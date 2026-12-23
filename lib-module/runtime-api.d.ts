/** Structural host contract; owners may extend it for optional TurboWarp capabilities. */
export interface TurboWarpExtension {
    getInfo(): Record<string, unknown>;
}
export interface ScratchTranslate {
    (text: string): string;
    (message: {
        default: string;
        description?: string;
    }, placeholders?: Record<string, string | number>): string;
    /** Present in unsandboxed TurboWarp. */
    setup?(translations: Record<string, Record<string, string>>): void;
}
export interface ScratchVariable {
    name: string;
    /** Empty text for a variable, `list` for a list. */
    type: string;
    value: unknown;
    isCloud?: boolean;
    _monitorUpToDate?: boolean;
}
export interface ScratchTarget {
    isStage: boolean;
    isOriginal: boolean;
    sprite: {
        name: string;
    };
    variables: Record<string, ScratchVariable>;
    lookupVariableByNameAndType(name: string, type: string): ScratchVariable | null | undefined;
}
export interface BlockUtility {
    target: ScratchTarget;
    thread?: object;
}
export interface ScratchRuntime {
    targets: ScratchTarget[];
    getOpcodeFunction?(opcode: string): ((args: Record<string, unknown>, util: BlockUtility) => unknown) | undefined;
    on?(event: string, listener: () => void): void;
}
export interface ScratchApi {
    extensions: {
        unsandboxed: boolean;
        register(extension: TurboWarpExtension): void;
    };
    BlockType: Record<'COMMAND' | 'REPORTER' | 'BOOLEAN' | 'HAT', string> & {
        LABEL?: string;
    };
    ArgumentType: Record<'STRING' | 'NUMBER' | 'BOOLEAN', string>;
    Cast: {
        toString(value: unknown): string;
        toNumber(value: unknown): number;
        toBoolean(value: unknown): boolean;
    };
    translate: ScratchTranslate;
    /** Present only when the extension runs unsandboxed. */
    vm?: {
        runtime: ScratchRuntime;
    };
}
export interface ExtensionModuleMetadata {
    readonly formatVersion: 1;
    readonly id: string;
    readonly unsandboxed: 'required' | 'optional' | 'not-needed';
}
