#!/usr/bin/env node
/**
 * UAB daemon - JSON-RPC compatibility bridge for Lancelot.
 *
 * Lancelot's Python provider still speaks JSON-RPC over port 7900.
 * The standalone UAB runtime has moved toward connector/server APIs,
 * so this daemon keeps the old transport contract while exposing the
 * newer connector-backed capabilities behind it.
 */
import { type ConnectionInfo } from './connector.js';
import type { AppProfile } from './registry.js';
import { type ChainDefinition } from './chains.js';
import type { SpatialElement } from './spatial.js';
import type { ActionParams, ActionResult, ActionType, AppState, AtomicChainDef, AtomicChainResult, ElementSelector, FocusedElementInfo, PathSelector, UIElement } from './types.js';
export interface RpcRequest {
    jsonrpc: string;
    method: string;
    params?: Record<string, unknown>;
    id: number | string | null;
}
export interface LegacyServiceLike {
    executeChain(chain: ChainDefinition): Promise<unknown>;
}
export interface ConnectorLike {
    running: boolean;
    start(): Promise<void>;
    stop(): Promise<void>;
    scan(electronOnly?: boolean): Promise<AppProfile[]>;
    apps(): AppProfile[];
    find(query: string): Promise<AppProfile[]>;
    inspectPid(pid: number): Promise<AppProfile | null>;
    connect(target: number | string): Promise<ConnectionInfo>;
    disconnect(pid: number): Promise<void>;
    disconnectAll(): Promise<void>;
    isConnected(pid: number): boolean;
    getConnections(): ConnectionInfo[];
    enumerate(pid: number): Promise<UIElement[]>;
    query(pid: number, selector: ElementSelector): Promise<UIElement[]>;
    act(pid: number, elementId: string, action: ActionType, params?: ActionParams): Promise<ActionResult>;
    state(pid: number): Promise<AppState>;
    keypress(pid: number, key: string, params?: ActionParams): Promise<ActionResult>;
    hotkey(pid: number, keys: string | string[], params?: ActionParams): Promise<ActionResult>;
    window(pid: number, action: string, params?: ActionParams): Promise<ActionResult>;
    screenshot(pid: number, outputPath?: string, params?: ActionParams): Promise<ActionResult>;
    cacheStats(): unknown;
    auditLog(limit?: number): unknown;
    healthSummary(): unknown;
    runHealthChecks(): Promise<void>;
    spatialMap(pid: number, options?: Record<string, unknown>): Promise<unknown>;
    textMap(pid: number, format?: 'detailed' | 'compact' | 'json'): Promise<string>;
    findByDescription(pid: number, description: string): Promise<SpatialElement[]>;
    focused(pid: number): Promise<FocusedElementInfo>;
    findByPath(pid: number, selector: PathSelector): Promise<Array<{
        name: string;
        type: string;
        automationId: string;
        bounds: {
            x: number;
            y: number;
            w: number;
            h: number;
        };
        patterns: string;
    }>>;
    watchChanges(pid: number, durationMs?: number, pollMs?: number): Promise<unknown[]>;
    atomicChain(chain: AtomicChainDef): Promise<AtomicChainResult>;
    smartInvoke(pid: number, name: string, options?: {
        parent?: string;
        type?: string;
        occurrence?: 'first' | 'last' | number;
    }, params?: ActionParams): Promise<unknown>;
}
export interface DaemonDependencies {
    connector: ConnectorLike;
    legacyService: LegacyServiceLike;
}
export declare function createRpcDispatcher(deps: DaemonDependencies): (method: string, params: Record<string, unknown>) => Promise<unknown>;
//# sourceMappingURL=daemon.d.ts.map