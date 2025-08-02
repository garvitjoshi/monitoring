export default consoleCapture;
declare const consoleCapture: ConsoleCapture;
declare class ConsoleCapture extends EventEmitter<[never]> {
    constructor();
    logs: any[];
    maxLogs: number;
    originalConsole: {
        log: {
            (...data: any[]): void;
            (message?: any, ...optionalParams: any[]): void;
        };
        error: {
            (...data: any[]): void;
            (message?: any, ...optionalParams: any[]): void;
        };
        warn: {
            (...data: any[]): void;
            (message?: any, ...optionalParams: any[]): void;
        };
        info: {
            (...data: any[]): void;
            (message?: any, ...optionalParams: any[]): void;
        };
        debug: {
            (...data: any[]): void;
            (message?: any, ...optionalParams: any[]): void;
        };
    };
    isCapturing: boolean;
    start(): void;
    stop(): void;
    captureLog(level: any, args: any): void;
    getLogs(limit?: number): any[];
    clearLogs(): void;
    captureProcessEvents(): void;
}
import { EventEmitter } from 'events';
//# sourceMappingURL=consoleCapture.d.ts.map