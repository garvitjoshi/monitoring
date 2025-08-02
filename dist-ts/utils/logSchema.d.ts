/**
 * Standardize a log entry to match the unified schema
 * Removes any duplicate/legacy fields and ensures consistent structure
 */
export function standardizeLogEntry(logEntry: any): {
    id: any;
    timestamp: any;
    instanceId: any;
    method: any;
    url: any;
    path: any;
    query: any;
    statusCode: any;
    responseTime: any;
    size: any;
    ip: any;
    userAgent: any;
    headers: any;
    requestBody: any;
    responseBody: any;
    level: any;
    error: any;
    persistent: any;
};
/**
 * Convert standardized log entry to database format
 */
export function convertToDatabase(logEntry: any, databaseType?: string): {};
/**
 * Convert database format back to standardized format
 */
export function convertFromDatabase(dbEntry: any, databaseType?: string): {
    id: any;
    timestamp: any;
    instanceId: any;
    method: any;
    url: any;
    path: any;
    query: any;
    statusCode: any;
    responseTime: any;
    size: any;
    ip: any;
    userAgent: any;
    headers: any;
    requestBody: any;
    responseBody: any;
    level: any;
    error: any;
    persistent: any;
};
export namespace LOG_SCHEMA {
    let id: string;
    let timestamp: string;
    let instanceId: string;
    let method: string;
    let url: string;
    let path: string;
    let query: string;
    let statusCode: string;
    let responseTime: string;
    let size: string;
    let ip: string;
    let userAgent: string;
    let headers: string;
    let requestBody: string;
    let responseBody: string;
    let level: string;
    let error: string;
    let persistent: string;
}
export namespace DATABASE_FIELD_MAPPING {
    namespace mongodb {
        let id_1: string;
        export { id_1 as id };
        let timestamp_1: string;
        export { timestamp_1 as timestamp };
        let instanceId_1: string;
        export { instanceId_1 as instanceId };
        let method_1: string;
        export { method_1 as method };
        let url_1: string;
        export { url_1 as url };
        let path_1: string;
        export { path_1 as path };
        let statusCode_1: string;
        export { statusCode_1 as statusCode };
        let responseTime_1: string;
        export { responseTime_1 as responseTime };
        let ip_1: string;
        export { ip_1 as ip };
        let userAgent_1: string;
        export { userAgent_1 as userAgent };
        let level_1: string;
        export { level_1 as level };
    }
    namespace postgresql {
        let id_2: string;
        export { id_2 as id };
        let timestamp_2: string;
        export { timestamp_2 as timestamp };
        let instanceId_2: string;
        export { instanceId_2 as instanceId };
        let method_2: string;
        export { method_2 as method };
        let url_2: string;
        export { url_2 as url };
        let path_2: string;
        export { path_2 as path };
        let statusCode_2: string;
        export { statusCode_2 as statusCode };
        let responseTime_2: string;
        export { responseTime_2 as responseTime };
        let ip_2: string;
        export { ip_2 as ip };
        let userAgent_2: string;
        export { userAgent_2 as userAgent };
        let level_2: string;
        export { level_2 as level };
    }
    namespace sqlite {
        let id_3: string;
        export { id_3 as id };
        let timestamp_3: string;
        export { timestamp_3 as timestamp };
        let instanceId_3: string;
        export { instanceId_3 as instanceId };
        let method_3: string;
        export { method_3 as method };
        let url_3: string;
        export { url_3 as url };
        let path_3: string;
        export { path_3 as path };
        let statusCode_3: string;
        export { statusCode_3 as statusCode };
        let responseTime_3: string;
        export { responseTime_3 as responseTime };
        let ip_3: string;
        export { ip_3 as ip };
        let userAgent_3: string;
        export { userAgent_3 as userAgent };
        let level_3: string;
        export { level_3 as level };
    }
}
declare namespace _default {
    export { LOG_SCHEMA };
    export { standardizeLogEntry };
    export { DATABASE_FIELD_MAPPING };
    export { convertToDatabase };
    export { convertFromDatabase };
}
export default _default;
//# sourceMappingURL=logSchema.d.ts.map