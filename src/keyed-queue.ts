/** Runs operations that share a key one after another, and unrelated keys independently. */
export class KeyedQueue {
  private readonly tails = new Map<string, Promise<unknown>>();

  public run<T>(key: string, operation: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const result = previous.then(operation, operation);
    const tail = result.then(() => undefined, () => undefined).then(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    this.tails.set(key, tail);
    return result;
  }
}
