/** Runs operations that share a key one after another, and unrelated keys independently. */
export class KeyedQueue {
    constructor() {
        this.tails = new Map();
    }
    run(key, operation) {
        const previous = this.tails.get(key) ?? Promise.resolve();
        const result = previous.then(operation, operation);
        const tail = result.then(() => undefined, () => undefined).then(() => {
            if (this.tails.get(key) === tail)
                this.tails.delete(key);
        });
        this.tails.set(key, tail);
        return result;
    }
}
