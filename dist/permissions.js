/**
 * UAB Permissions - daemon-local action safety model.
 *
 * Keep data/action-risk.json aligned with the Lancelot Python
 * bridge. The Python bridge is the governance-facing classifier; this layer
 * provides the daemon's local confirmation and audit guardrails.
 */
import { dataDirectory } from './package-info.js';
import { readFileSync } from 'fs';
import { createLogger } from './logger.js';
import { validateUABAuthorityGrant, } from './governance/grants.js';
const log = createLogger('uab-perms');
function loadActionRiskManifest() {
    const manifestUrl = new URL('action-risk.json', dataDirectory);
    const manifest = JSON.parse(readFileSync(manifestUrl, 'utf-8'));
    for (const key of ['read_only', 'mutating', 'destructive', 'sensitive_app_patterns']) {
        if (!Array.isArray(manifest[key])) {
            throw new Error(`UAB action risk manifest missing array: ${key}`);
        }
    }
    return manifest;
}
const ACTION_RISK_MANIFEST = loadActionRiskManifest();
const DESTRUCTIVE_ACTIONS = new Set(ACTION_RISK_MANIFEST.destructive);
const MODIFYING_ACTIONS = new Set(ACTION_RISK_MANIFEST.mutating);
const SAFE_ACTIONS = new Set(ACTION_RISK_MANIFEST.read_only);
export const RISK_LEVELS = ['safe', 'moderate', 'destructive'];
const ACTION_RISK_CATEGORY_TO_LEVEL = {
    read_only: 'safe',
    mutating: 'moderate',
    destructive: 'destructive',
};
export const RISK_TERMINOLOGY = {
    safe: { toolFabric: 'low', governance: 'T0/T1' },
    moderate: { toolFabric: 'medium', governance: 'T1/T2' },
    destructive: { toolFabric: 'high', governance: 'T3' },
};
function assertRiskLevel(value) {
    if (!RISK_LEVELS.includes(value)) {
        throw new Error(`Unknown UAB risk label: ${value}`);
    }
}
export function validateRiskTerminology(terminology = RISK_TERMINOLOGY, manifest = ACTION_RISK_MANIFEST) {
    const expectedTerminology = {
        safe: { toolFabric: 'low', governance: 'T0/T1' },
        moderate: { toolFabric: 'medium', governance: 'T1/T2' },
        destructive: { toolFabric: 'high', governance: 'T3' },
    };
    const labels = Object.keys(terminology).sort();
    const expectedLabels = [...RISK_LEVELS].sort();
    if (labels.join('|') !== expectedLabels.join('|')) {
        throw new Error(`UAB risk terminology labels drifted: ${labels.join(',')}`);
    }
    for (const label of RISK_LEVELS) {
        const entry = terminology[label];
        const expected = expectedTerminology[label];
        if (!entry || entry.toolFabric !== expected.toolFabric || entry.governance !== expected.governance) {
            throw new Error(`UAB risk terminology mapping drifted for ${label}`);
        }
    }
    const requiredManifestKeys = new Set([
        ...Object.keys(ACTION_RISK_CATEGORY_TO_LEVEL),
        'sensitive_app_patterns',
    ]);
    const actualManifestKeys = Object.keys(manifest);
    const missing = [...requiredManifestKeys].filter(key => !(key in manifest));
    const extra = actualManifestKeys.filter(key => !requiredManifestKeys.has(key));
    if (missing.length > 0) {
        throw new Error(`UAB action risk manifest missing keys: ${missing.join(',')}`);
    }
    if (extra.length > 0) {
        throw new Error(`UAB action risk manifest has unknown keys: ${extra.join(',')}`);
    }
    const seen = new Map();
    for (const [category, riskLevel] of Object.entries(ACTION_RISK_CATEGORY_TO_LEVEL)) {
        assertRiskLevel(riskLevel);
        const actions = manifest[category];
        if (!Array.isArray(actions) || actions.some(action => typeof action !== 'string')) {
            throw new Error(`UAB action risk manifest category must be a string array: ${category}`);
        }
        for (const action of actions) {
            const prior = seen.get(action);
            if (prior) {
                throw new Error(`UAB action ${action} appears in both ${prior} and ${category}`);
            }
            seen.set(action, category);
        }
    }
    const sensitivePatterns = manifest.sensitive_app_patterns;
    if (!Array.isArray(sensitivePatterns) || sensitivePatterns.some(pattern => typeof pattern !== 'string')) {
        throw new Error('UAB action risk manifest sensitive_app_patterns must be a string array');
    }
}
validateRiskTerminology();
// Lancelot uses method names for dedicated RPCs and action names for act().
const RPC_ACTIONS = {
    close: 'closeWindow', move: 'moveWindow', resize: 'resizeWindow', invoke: 'smartInvoke',
};
export class PermissionManager {
    options;
    rateLimits = new Map();
    auditLog = [];
    allowedPids = new Set(); // PIDs confirmed for destructive actions
    usedAuthorityGrantNonces = new Set();
    constructor(options) {
        this.options = {
            blockDestructive: options?.blockDestructive ?? false,
            rateLimit: options?.rateLimit ?? 100,
            rateLimitWindow: options?.rateLimitWindow ?? 60_000,
            maxAuditEntries: options?.maxAuditEntries ?? 1000,
            exemptPids: options?.exemptPids ?? new Set(),
            authoritySecret: options?.authoritySecret ?? process.env.UAB_AUTHORITY_GRANT_SECRET,
        };
    }
    /** Standalone callers retain local policy until an authority key is configured. */
    get governed() {
        return this.options.authoritySecret !== undefined;
    }
    /** Check if an action is permitted */
    check(pid, action, app, params, selectorScope) {
        const riskLevel = this.getRiskLevel(action);
        const grantRequired = this.governed && this.requiresAuthorityGrant(action);
        if (params?.uabAuthorityGrant !== undefined && params.uabAuthorityGrant !== null) {
            const grantContext = {
                appName: app?.name,
                appPid: pid,
                action: RPC_ACTIONS[action] === params.uabAuthorityGrant.action
                    ? params.uabAuthorityGrant.action : action,
                selectorScope: selectorScope ?? params.selectorScope,
                expectedFlags: this.expectedGrantFlags(action, riskLevel),
            };
            const grantValidation = validateUABAuthorityGrant(params.uabAuthorityGrant, this.options.authoritySecret, grantContext);
            if (!grantValidation.valid) {
                return {
                    allowed: false,
                    riskLevel,
                    reasonCode: grantValidation.reasonCode,
                    reason: `UAB authority grant rejected: ${grantValidation.reasonCode}`,
                };
            }
            if (params.uabAuthorityGrant.uab_risk !== riskLevel) {
                return { allowed: false, riskLevel, reasonCode: 'risk_mismatch', reason: 'UAB authority grant risk mismatch' };
            }
            const nonce = params.uabAuthorityGrant.nonce;
            if (this.usedAuthorityGrantNonces.has(nonce)) {
                return {
                    allowed: false,
                    riskLevel,
                    reasonCode: 'replayed_nonce',
                    reason: 'UAB authority grant rejected: replayed_nonce',
                };
            }
            this.usedAuthorityGrantNonces.add(nonce);
        }
        else if (grantRequired) {
            return {
                allowed: false,
                riskLevel,
                reasonCode: 'missing_authority_grant',
                reason: `UAB authority grant required for governed action "${action}"`,
            };
        }
        // Rate limit check
        if (!this.options.exemptPids.has(pid)) {
            if (this.isRateLimited(pid)) {
                return {
                    allowed: false,
                    riskLevel,
                    reasonCode: 'rate_limited',
                    reason: `Rate limited: too many actions on PID ${pid} (max ${this.options.rateLimit}/min)`,
                };
            }
        }
        // Destructive action check
        if (riskLevel === 'destructive' && this.options.blockDestructive) {
            if (!this.allowedPids.has(pid)) {
                return {
                    allowed: false,
                    riskLevel,
                    reasonCode: 'destructive_confirmation_required',
                    reason: `Destructive action "${action}" requires confirmation for PID ${pid}` +
                        (app ? ` (${app.name})` : ''),
                };
            }
        }
        return { allowed: true, riskLevel };
    }
    /** Record an action in the rate limiter and audit log */
    record(pid, action, elementId, app, allowed, reason) {
        // Update rate limiter
        this.incrementRateLimit(pid);
        // Audit log
        const entry = {
            timestamp: Date.now(),
            pid,
            appName: app.name,
            action,
            elementId,
            riskLevel: this.getRiskLevel(action),
            allowed,
            reason,
        };
        this.auditLog.push(entry);
        // Trim audit log if over limit
        if (this.auditLog.length > this.options.maxAuditEntries) {
            this.auditLog = this.auditLog.slice(-Math.floor(this.options.maxAuditEntries * 0.8));
        }
        if (entry.riskLevel !== 'safe') {
            log.info('Action recorded', {
                pid,
                app: app.name,
                action,
                risk: entry.riskLevel,
                allowed,
            });
        }
    }
    /** Confirm a PID for destructive actions (after user approval) */
    confirmDestructive(pid) {
        this.allowedPids.add(pid);
        log.info('Destructive actions confirmed', { pid });
    }
    /** Revoke destructive action permission for a PID */
    revokeDestructive(pid) {
        this.allowedPids.delete(pid);
    }
    /** Get the risk level of an action */
    getRiskLevel(action) {
        if (DESTRUCTIVE_ACTIONS.has(action))
            return 'destructive';
        if (MODIFYING_ACTIONS.has(action))
            return 'moderate';
        if (SAFE_ACTIONS.has(action))
            return 'safe';
        log.warn('Unknown UAB action risk classification; defaulting to destructive', { action });
        return 'destructive';
    }
    requiresAuthorityGrant(action) {
        const riskLevel = this.getRiskLevel(action);
        return (riskLevel !== 'safe'
            || this.isSensitiveReadAction(action)
            || action === 'sendEmail'
            || this.isCredentialSensitiveAction(action));
    }
    expectedGrantFlags(action, riskLevel) {
        return {
            mutating: riskLevel !== 'safe',
            destructive: riskLevel === 'destructive',
            sensitive_read: this.isSensitiveReadAction(action),
            external_submission: action === 'sendEmail',
            credential_sensitive: this.isCredentialSensitiveAction(action),
        };
    }
    isSensitiveReadAction(action) {
        return [
            'screenshot',
            'readDocument',
            'readCell',
            'readRange',
            'readFormula',
            'readSlides',
            'readSlideText',
            'readEmails',
            'getCookies',
            'getLocalStorage',
            'getSessionStorage',
        ].includes(action);
    }
    isCredentialSensitiveAction(action) {
        return [
            'getCookies',
            'setCookie',
            'deleteCookie',
            'clearCookies',
            'getLocalStorage',
            'setLocalStorage',
            'deleteLocalStorage',
            'clearLocalStorage',
            'getSessionStorage',
            'setSessionStorage',
            'deleteSessionStorage',
            'clearSessionStorage',
            'executeScript',
        ].includes(action);
    }
    /** Get recent audit log entries */
    getAuditLog(limit = 50) {
        return this.auditLog.slice(-limit);
    }
    /** Get audit log for a specific PID */
    getAuditForPid(pid, limit = 50) {
        return this.auditLog
            .filter(e => e.pid === pid)
            .slice(-limit);
    }
    /** Get rate limit status for a PID */
    getRateLimitStatus(pid) {
        const entry = this.rateLimits.get(pid);
        const now = Date.now();
        if (!entry || now - entry.windowStart > this.options.rateLimitWindow) {
            return {
                count: 0,
                remaining: this.options.rateLimit,
                resetMs: 0,
            };
        }
        return {
            count: entry.count,
            remaining: Math.max(0, this.options.rateLimit - entry.count),
            resetMs: this.options.rateLimitWindow - (now - entry.windowStart),
        };
    }
    /** Clear rate limits and audit log */
    clear() {
        this.rateLimits.clear();
        this.auditLog = [];
        this.allowedPids.clear();
    }
    // ─── Internal ────────────────────────────────────────────────
    isRateLimited(pid) {
        const entry = this.rateLimits.get(pid);
        if (!entry)
            return false;
        const now = Date.now();
        if (now - entry.windowStart > this.options.rateLimitWindow) {
            // Window expired, reset
            this.rateLimits.delete(pid);
            return false;
        }
        return entry.count >= this.options.rateLimit;
    }
    incrementRateLimit(pid) {
        const now = Date.now();
        const entry = this.rateLimits.get(pid);
        if (!entry || now - entry.windowStart > this.options.rateLimitWindow) {
            this.rateLimits.set(pid, { count: 1, windowStart: now });
        }
        else {
            entry.count++;
        }
    }
}
//# sourceMappingURL=permissions.js.map