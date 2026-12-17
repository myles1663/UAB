/**
 * UAB Service - singleton service managing the Universal App Bridge lifecycle.
 *
 * Framework-agnostic: import this module from any host runtime that needs
 * desktop app control.
 *
 * Production hardening modules:
 *   - Connection Manager with health monitoring & auto-reconnect
 *   - Smart Element Cache with TTL & invalidation
 *   - Permission/Safety model for destructive actions
 *   - Retry with exponential backoff on transient errors
 *   - Action Chain executor for multi-step workflows
 *
 * Usage:
 *   import { uab } from './uab/service.js';
 *   await uab.start();                          // Initialize UAB
 *   const apps = await uab.detect();            // Scan for apps
 *   await uab.connect(apps[0]);                 // Connect to an app
 *   const buttons = await uab.query(pid, { type: 'button' });
 *   await uab.act(pid, buttons[0].id, 'click');
 *   await uab.stop();                           // Cleanup
 */
import { ExtensionWSServer } from './plugins/chrome-ext/ws-server.js';
import { PermissionManager, type PermissionOptions } from './permissions.js';
import { type ChainDefinition, type ChainResult } from './chains.js';
import { type CompositeOptions, type CompositeResult } from './composite.js';
import type { SpatialElement } from './spatial.js';
import type { DetectedApp, UIElement, ElementSelector, ActionType, ActionParams, ActionResult, AppState } from './types.js';
export declare class UABService {
    private detector;
    private pluginManager;
    private router;
    private _running;
    private connectionMgr;
    private cache;
    readonly permissions: PermissionManager;
    readonly extensionServer: ExtensionWSServer;
    private chainExecutor;
    private _composite;
    constructor(options?: PermissionOptions);
    get running(): boolean;
    /**
     * Initialize UAB — register all available plugins & start monitoring.
     */
    start(): Promise<void>;
    /**
     * Stop UAB — disconnect all apps, stop monitoring, clean up.
     */
    stop(): Promise<void>;
    /** Scan all running processes for controllable apps */
    detect(): Promise<DetectedApp[]>;
    /** Quick-scan for Electron apps only */
    detectElectron(): Promise<DetectedApp[]>;
    /** Deep-inspect a specific PID */
    detectByPid(pid: number): Promise<DetectedApp | null>;
    /** Find apps by name (fuzzy) */
    findByName(name: string): Promise<DetectedApp[]>;
    /** Connect to an app — auto-selects the best control method */
    connect(app: DetectedApp): Promise<{
        method: string;
        pid: number;
    }>;
    /** Disconnect from an app */
    disconnect(pid: number): Promise<void>;
    /** Disconnect all apps */
    disconnectAll(): Promise<void>;
    /** Check if connected to a PID */
    isConnected(pid: number): boolean;
    /** Get all active connections */
    getConnections(): Array<{
        pid: number;
        name: string;
        framework: string;
        method: string;
    }>;
    /** Get the full UI element tree for a connected app */
    enumerate(pid: number): Promise<UIElement[]>;
    /** Search for UI elements matching a selector */
    query(pid: number, selector: ElementSelector): Promise<UIElement[]>;
    /** Perform an action on a UI element (with permission check + cache invalidation) */
    act(pid: number, elementId: string, action: ActionType, params?: ActionParams): Promise<ActionResult>;
    /** Get current app state */
    state(pid: number): Promise<AppState>;
    /** Send a single keypress to a connected app */
    keypress(pid: number, key: string, params?: ActionParams): Promise<ActionResult>;
    /** Send a hotkey combination to a connected app (e.g., ['ctrl', 's']) */
    hotkey(pid: number, keys: string[], params?: ActionParams): Promise<ActionResult>;
    /** Minimize a window */
    minimize(pid: number, params?: ActionParams): Promise<ActionResult>;
    /** Maximize a window */
    maximize(pid: number, params?: ActionParams): Promise<ActionResult>;
    /** Restore a window from min/max */
    restore(pid: number, params?: ActionParams): Promise<ActionResult>;
    /** Close a window gracefully */
    closeWindow(pid: number, params?: ActionParams): Promise<ActionResult>;
    /** Move a window to (x, y) */
    moveWindow(pid: number, x: number, y: number, params?: ActionParams): Promise<ActionResult>;
    /** Resize a window to (width, height) */
    resizeWindow(pid: number, width: number, height: number, params?: ActionParams): Promise<ActionResult>;
    /** Capture a screenshot of a connected app's window */
    screenshot(pid: number, outputPath?: string, params?: ActionParams): Promise<ActionResult>;
    /** Execute a multi-step action chain */
    executeChain(chain: ChainDefinition): Promise<ChainResult>;
    /** Get connection health summary */
    getHealthSummary(): Array<{
        pid: number;
        name: string;
        healthy: boolean;
        uptimeMs: number;
        failures: number;
        method: string;
    }>;
    /** Get cache statistics */
    getCacheStats(): {
        hitRate: number;
        treeCacheSize: number;
        queryCacheSize: number;
        stateCacheSize: number;
        totalHits: number;
        totalMisses: number;
        invalidations: number;
    };
    /** Get recent audit log */
    getAuditLog(limit?: number): import("./permissions.js").AuditEntry[];
    /** Trigger a manual health check on all connections */
    checkHealth(): Promise<void>;
    /** Lazy-init composite engine (depends on this service being started). */
    private get composite();
    /** Get a full spatial map with text enrichment for a connected app. */
    spatialMap(pid: number, options?: CompositeOptions): Promise<CompositeResult>;
    /** Generate a text-based UI map for AI consumption (replaces screenshots). */
    textMap(pid: number, format?: 'detailed' | 'compact' | 'json'): Promise<{
        text: string;
        timing: number;
    }>;
    /** Find UI elements by natural language description using spatial map. */
    findByDescription(pid: number, description: string): Promise<SpatialElement[]>;
    /** Connect by name — finds the app and connects in one step */
    connectByName(name: string): Promise<{
        method: string;
        pid: number;
        app: DetectedApp;
    }>;
    /** Count all UI elements recursively */
    countElements(elements: UIElement[]): number;
    /** Flatten UI tree to a simple list (for display) */
    flattenTree(elements: UIElement[], maxDepth?: number, depth?: number): Array<{
        depth: number;
        element: UIElement;
    }>;
}
/** Singleton UAB service instance */
export declare const uab: UABService;
//# sourceMappingURL=service.d.ts.map