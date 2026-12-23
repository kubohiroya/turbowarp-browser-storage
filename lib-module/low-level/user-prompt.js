import { StorageError, errorName, unavailable } from '../errors.js';
/**
 * Pickers and permission requests need a recent click, which a running script often
 * does not have. In that case a dialog supplies the click.
 */
export class UserPrompt {
    constructor() {
        this.pending = new Set();
        this.tail = Promise.resolve();
    }
    run(text, action) {
        // Only one picker can be open at a time.
        const result = this.tail.then(() => this.attempt(text, action));
        this.tail = result.catch(() => undefined);
        return result;
    }
    cancelAll() {
        for (const cancel of [...this.pending])
            cancel();
    }
    async attempt(text, action) {
        if (globalThis.navigator?.userActivation?.isActive) {
            try {
                return await action();
            }
            catch (error) {
                if (errorName(error) !== 'SecurityError')
                    throw error;
            }
        }
        return this.withDialog(text, action);
    }
    withDialog(text, action) {
        if (typeof document === 'undefined')
            throw unavailable('A dialog');
        return new Promise((resolve, reject) => {
            const dialog = document.createElement('dialog');
            dialog.style.cssText = 'max-width:22rem;padding:1.25rem;border:0;border-radius:.75rem;font:16px system-ui,sans-serif;color:#1d2b33;background:#fff;box-shadow:0 8px 40px #0006';
            const message = document.createElement('p');
            message.textContent = text.message;
            message.style.margin = '0 0 1rem';
            const buttons = document.createElement('div');
            buttons.style.cssText = 'display:flex;gap:.5rem;justify-content:flex-end';
            const button = (label, style) => {
                const element = document.createElement('button');
                element.type = 'button';
                element.textContent = label;
                element.style.cssText = `font:inherit;padding:.5rem 1rem;border-radius:.5rem;cursor:pointer;${style}`;
                buttons.append(element);
                return element;
            };
            const cancelButton = button(text.cancel, 'border:1px solid #7a8a93;background:#fff;color:#1d2b33');
            const proceedButton = button(text.proceed, 'border:1px solid #24586f;background:#24586f;color:#fff');
            dialog.append(message, buttons);
            const close = () => {
                this.pending.delete(cancel);
                dialog.remove();
            };
            const cancel = () => {
                close();
                reject(new StorageError('CANCELLED', 'The user cancelled the request.'));
            };
            this.pending.add(cancel);
            cancelButton.addEventListener('click', cancel);
            dialog.addEventListener('cancel', event => {
                event.preventDefault();
                cancel();
            });
            proceedButton.addEventListener('click', () => {
                close();
                action().then(resolve, reject);
            });
            // The stage listens for keys on the document; typing here must not control the project.
            for (const type of ['keydown', 'keyup'])
                dialog.addEventListener(type, event => event.stopPropagation());
            document.body.append(dialog);
            dialog.showModal();
            proceedButton.focus();
        });
    }
}
