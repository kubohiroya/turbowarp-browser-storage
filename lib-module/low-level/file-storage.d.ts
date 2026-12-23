import type { IndexedDbAccess } from './indexed-db.js';
import type { PromptText, UserPrompt } from './user-prompt.js';
export declare const PRIVATE_ROOT = "opfs";
export type FileBody = string | Uint8Array<ArrayBuffer>;
export interface FilePrompts {
    chooseFolder(root: string): PromptText;
    chooseFile(root: string): PromptText;
    permission(root: string): PromptText;
}
/** OPFS and folders chosen by the user, addressed the same way: a root name and a path. */
export declare class FileStorage {
    private readonly database;
    private readonly prompt;
    private readonly text;
    private readonly roots;
    private readonly queue;
    constructor(database: IndexedDbAccess, prompt: UserPrompt, text: FilePrompts);
    static pickersAvailable(): boolean;
    isOpen(root: string): boolean;
    isSingleFile(root: string): boolean;
    closeAll(): void;
    chooseFolder(root: string): Promise<void>;
    chooseFile(root: string, mode: string, suggestedName: string): Promise<void>;
    remember(root: string): Promise<void>;
    restore(root: string): Promise<void>;
    forget(root: string): Promise<void>;
    write(root: string, path: string, body: FileBody): Promise<void>;
    append(root: string, path: string, body: string): Promise<void>;
    /** Waits for writes to the same path that started earlier. Returns undefined when missing. */
    read(root: string, path: string): Promise<File | undefined>;
    exists(root: string, path: string): Promise<boolean>;
    list(root: string, path: string): Promise<string[]>;
    createFolder(root: string, path: string): Promise<void>;
    /** Never recursive: ROOT may be a real folder of the user. A missing entry is not an error. */
    delete(root: string, path: string): Promise<void>;
    private exclusive;
    private writeUnlocked;
    private fileHandle;
    private folder;
    private base;
    private chosen;
    private ensurePermission;
}
export declare function privateStorageAvailable(): boolean;
export declare function parsePath(path: string): string[];
