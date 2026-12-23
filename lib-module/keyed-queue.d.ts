/** Runs operations that share a key one after another, and unrelated keys independently. */
export declare class KeyedQueue {
    private readonly tails;
    run<T>(key: string, operation: () => Promise<T>): Promise<T>;
}
