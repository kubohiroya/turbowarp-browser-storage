export type Bytes = Uint8Array<ArrayBuffer>;
export declare function toBase64(bytes: Bytes): string;
export declare function fromBase64(text: string): Bytes;
export declare function parseDataUrl(url: string): Bytes;
export declare function compressionAvailable(): boolean;
export declare function gzip(text: string): Promise<Bytes>;
export declare function gunzip(bytes: Bytes): Promise<string>;
export declare function isGzip(bytes: Bytes): boolean;
