export interface PromptText {
    message: string;
    proceed: string;
    cancel: string;
}
/**
 * Pickers and permission requests need a recent click, which a running script often
 * does not have. In that case a dialog supplies the click.
 */
export declare class UserPrompt {
    private readonly pending;
    private tail;
    run<T>(text: PromptText, action: () => Promise<T>): Promise<T>;
    cancelAll(): void;
    private attempt;
    private withDialog;
}
