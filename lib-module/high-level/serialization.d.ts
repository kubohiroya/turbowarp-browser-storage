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
export declare const FORMAT_ID = "turbowarp-browser-storage";
export declare const FORMAT_VERSION = 1;
export declare function encodeValue(value: unknown, name: string): unknown;
export declare function decodeValue(value: unknown): ScratchValue;
export declare function encodeList(values: readonly unknown[], name: string): unknown[];
export declare function decodeList(value: unknown): ScratchValue[];
export declare function decodeSnapshot(value: unknown): Snapshot;
export declare function parseJson(text: string): unknown;
export declare function encodeItem({ kind, data }: SavedItem, pretty: boolean): string;
export declare function decodeItem(text: string): SavedItem;
