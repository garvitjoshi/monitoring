export function tryCatch(fn: Function, operationName?: string, options?: Object, monitoring?: Object): Function;
export function withErrorHandling(fn: Function, operationName?: string, options?: Object, monitoring?: Object): Function;
export function withSyncErrorHandling(fn: Function, operationName?: string, options?: Object, monitoring?: Object): Function;
export function withRequestErrorHandling(handler: Function, operationName?: string, monitoring?: Object): Function;
export function withMethodErrorHandling(operationName?: string, options?: Object, monitoring?: Object): Function;
export function createContext(operation: string, additionalContext?: Object): Object;
export namespace ErrorTypes {
    let VALIDATION: string;
    let DATABASE: string;
    let CACHE: string;
    let NETWORK: string;
    let AUTH: string;
    let BUSINESS: string;
}
/**
 * Enhanced error with type and context
 */
export class EnhancedError extends Error {
    constructor(message: any, type?: string, context?: {});
    type: string;
    context: {};
    timestamp: string;
}
//# sourceMappingURL=tryCatch.d.ts.map