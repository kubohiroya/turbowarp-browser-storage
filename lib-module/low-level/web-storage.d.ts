export type WebArea = 'localStorage' | 'sessionStorage';
export declare function webArea(name: string): Storage;
export declare function webKeys(area: Storage, prefix: string): string[];
export declare function webClear(area: Storage, prefix: string): void;
