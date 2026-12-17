import type { ActionType } from '../types.js';
export type UABRiskLabel = 'safe' | 'moderate' | 'destructive';
export interface UABAuthorityGrant {
    grant_id: string;
    issued_at: string;
    expires_at: string;
    nonce: string;
    risk_tier: string;
    uab_risk: string;
    capability: string;
    app_name: string;
    app_pid?: number | null;
    action: string;
    selector_scope: string;
    sensitive_read: boolean;
    mutating: boolean;
    destructive: boolean;
    external_submission: boolean;
    credential_sensitive: boolean;
    policy_version: string;
    soul_version: string;
    workflow_id: string;
    run_id: string;
    parent_receipt_id?: string | null;
    approval_id?: string | null;
    signature?: string;
}
export type UABGrantReasonCode = 'valid' | 'grant_not_supplied' | 'missing_authority_secret' | 'invalid_grant_payload' | 'missing_required_field' | 'missing_signature' | 'unknown_uab_risk' | 'invalid_nonce' | 'invalid_expiration' | 'grant_expired' | 'invalid_signature' | 'replayed_nonce' | 'wrong_app' | 'wrong_pid' | 'wrong_action' | 'missing_selector_scope' | 'wrong_selector_scope' | 'flag_mismatch';
export interface UABGrantValidationResult {
    valid: boolean;
    reasonCode: UABGrantReasonCode;
    reason: string;
    field?: string;
    expected?: unknown;
    actual?: unknown;
}
export interface UABGrantValidationContext {
    appName?: string;
    appPid?: number;
    action?: ActionType | string;
    selectorScope?: string;
    expectedFlags?: Partial<Pick<UABAuthorityGrant, 'sensitive_read' | 'mutating' | 'destructive' | 'external_submission' | 'credential_sensitive'>>;
    now?: Date;
}
export declare function canonicalGrantPayload(grant: UABAuthorityGrant | Record<string, unknown>): string;
export declare function signUABGrantPayload(payload: string, secret: string | Buffer): string;
export declare function signUABAuthorityGrant(grant: UABAuthorityGrant, secret: string | Buffer): string;
export declare function validateUABAuthorityGrant(grant: unknown, secret: string | Buffer | undefined, context?: UABGrantValidationContext): UABGrantValidationResult;
//# sourceMappingURL=grants.d.ts.map