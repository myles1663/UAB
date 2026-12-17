/**
 * UAB Permissions - daemon-local action safety model.
 *
 * Keep data/action-risk.json aligned with the Lancelot Python
 * bridge. The Python bridge is the governance-facing classifier; this layer
 * provides the daemon's local confirmation and audit guardrails.
 */
import type { ActionType, ActionParams, DetectedApp } from './types.js';
export type RiskLevel = 'safe' | 'moderate' | 'destructive';
export declare const RISK_LEVELS: readonly RiskLevel[];
export declare const RISK_TERMINOLOGY: Record<RiskLevel, {
    toolFabric: 'low' | 'medium' | 'high';
    governance: 'T0/T1' | 'T1/T2' | 'T3';
}>;
export declare function validateRiskTerminology(terminology?: Record<string, {
    toolFabric: string;
    governance: string;
}>, manifest?: Record<string, unknown>): void;
export interface PermissionCheck {
    allowed: boolean;
    riskLevel: RiskLevel;
    reasonCode?: string;
    reason?: string;
}
export interface RateLimitEntry {
    count: number;
    windowStart: number;
}
export interface AuditEntry {
    timestamp: number;
    pid: number;
    appName: string;
    action: ActionType;
    elementId: string;
    riskLevel: RiskLevel;
    allowed: boolean;
    reason?: string;
}
export interface PermissionOptions {
    /** Whether to block destructive actions (default: false — just log them) */
    blockDestructive?: boolean;
    /** Rate limit: max actions per PID per window (default: 100) */
    rateLimit?: number;
    /** Rate limit window in ms (default: 60000 = 1 minute) */
    rateLimitWindow?: number;
    /** Max audit log entries to keep in memory (default: 1000) */
    maxAuditEntries?: number;
    /** PIDs that are exempt from rate limiting */
    exemptPids?: Set<number>;
    /** HMAC key used to verify supplied central-authority UAB grants. */
    authoritySecret?: string | Buffer;
}
export declare class PermissionManager {
    private options;
    private rateLimits;
    private auditLog;
    private allowedPids;
    private usedAuthorityGrantNonces;
    constructor(options?: PermissionOptions);
    /** Standalone callers retain local policy until an authority key is configured. */
    get governed(): boolean;
    /** Check if an action is permitted */
    check(pid: number, action: ActionType, app?: DetectedApp, params?: ActionParams, selectorScope?: string): PermissionCheck;
    /** Record an action in the rate limiter and audit log */
    record(pid: number, action: ActionType, elementId: string, app: DetectedApp, allowed: boolean, reason?: string): void;
    /** Confirm a PID for destructive actions (after user approval) */
    confirmDestructive(pid: number): void;
    /** Revoke destructive action permission for a PID */
    revokeDestructive(pid: number): void;
    /** Get the risk level of an action */
    getRiskLevel(action: ActionType): RiskLevel;
    requiresAuthorityGrant(action: ActionType): boolean;
    private expectedGrantFlags;
    private isSensitiveReadAction;
    private isCredentialSensitiveAction;
    /** Get recent audit log entries */
    getAuditLog(limit?: number): AuditEntry[];
    /** Get audit log for a specific PID */
    getAuditForPid(pid: number, limit?: number): AuditEntry[];
    /** Get rate limit status for a PID */
    getRateLimitStatus(pid: number): {
        count: number;
        remaining: number;
        resetMs: number;
    };
    /** Clear rate limits and audit log */
    clear(): void;
    private isRateLimited;
    private incrementRateLimit;
}
//# sourceMappingURL=permissions.d.ts.map