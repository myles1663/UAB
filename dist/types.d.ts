/**
 * Universal App Bridge — Unified API Type Definitions
 *
 * Every framework plugin maps its native UI tree into these types,
 * giving agents a single consistent interface to any desktop app.
 *
 * This module is framework-agnostic — it can be imported by
 * Kai, Lancelot, or any other AI agent runtime.
 */
export interface UIElement {
    id: string;
    type: ElementType;
    label: string;
    properties: Record<string, unknown>;
    bounds: Bounds;
    children: UIElement[];
    actions: ActionType[];
    visible: boolean;
    enabled: boolean;
    meta?: Record<string, unknown>;
}
export interface Bounds {
    x: number;
    y: number;
    width: number;
    height: number;
}
export type ElementType = 'window' | 'button' | 'textfield' | 'textarea' | 'checkbox' | 'radio' | 'select' | 'menu' | 'menuitem' | 'list' | 'listitem' | 'table' | 'tablerow' | 'tablecell' | 'tab' | 'tabpanel' | 'tree' | 'treeitem' | 'slider' | 'progressbar' | 'scrollbar' | 'toolbar' | 'statusbar' | 'dialog' | 'tooltip' | 'image' | 'link' | 'label' | 'heading' | 'separator' | 'container' | 'unknown';
export type ActionType = 'click' | 'doubleclick' | 'rightclick' | 'drag' | 'type' | 'clear' | 'select' | 'scroll' | 'focus' | 'hover' | 'expand' | 'collapse' | 'invoke' | 'check' | 'uncheck' | 'toggle' | 'keypress' | 'hotkey' | 'minimize' | 'maximize' | 'restore' | 'close' | 'move' | 'resize' | 'screenshot' | 'contextmenu' | 'readDocument' | 'readCell' | 'writeCell' | 'readRange' | 'writeRange' | 'getSheets' | 'readFormula' | 'createPivotTable' | 'createChart' | 'applyConditionalFormatting' | 'readSlides' | 'readSlideText' | 'readEmails' | 'composeEmail' | 'sendEmail' | 'getCookies' | 'setCookie' | 'deleteCookie' | 'clearCookies' | 'getLocalStorage' | 'setLocalStorage' | 'deleteLocalStorage' | 'clearLocalStorage' | 'getSessionStorage' | 'setSessionStorage' | 'deleteSessionStorage' | 'clearSessionStorage' | 'navigate' | 'goBack' | 'goForward' | 'reload' | 'getTabs' | 'switchTab' | 'closeTab' | 'newTab' | 'executeScript';
export interface ElementSelector {
    type?: ElementType;
    label?: string;
    labelExact?: string;
    labelRegex?: string;
    properties?: Record<string, unknown>;
    visible?: boolean;
    enabled?: boolean;
    maxDepth?: number;
    limit?: number;
}
export interface ActionParams {
    /** Signed central-authority grant for governed UAB action requests. */
    uabAuthorityGrant?: import('./governance/grants.js').UABAuthorityGrant;
    /** Runtime selector scope used to bind authority grants to the acted element. */
    selectorScope?: string;
    text?: string;
    value?: string;
    direction?: 'up' | 'down' | 'left' | 'right';
    amount?: number;
    method?: string;
    args?: unknown[];
    modifiers?: ('ctrl' | 'shift' | 'alt' | 'meta')[];
    key?: string;
    keys?: string[];
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    outputPath?: string;
    row?: number;
    col?: number;
    sheet?: string;
    cellRange?: string;
    formula?: string;
    values?: string[][];
    sourceRange?: string;
    destinationSheet?: string;
    destinationCell?: string;
    rowFields?: string[];
    columnFields?: string[];
    dataField?: string;
    aggregation?: 'sum' | 'count' | 'average' | 'min' | 'max';
    chartType?: 'bar' | 'line' | 'pie' | 'column' | 'area';
    chartTitle?: string;
    targetRange?: string;
    formatType?: 'colorScale' | 'dataBar' | 'iconSet';
    to?: string;
    subject?: string;
    body?: string;
    cc?: string;
    folder?: string;
    count?: number;
    slideIndex?: number;
    url?: string;
    domain?: string;
    path?: string;
    cookieName?: string;
    cookieValue?: string;
    secure?: boolean;
    httpOnly?: boolean;
    sameSite?: 'Strict' | 'Lax' | 'None';
    expires?: number;
    storageKey?: string;
    storageValue?: string;
    tabId?: string;
    script?: string;
    toX?: number;
    toY?: number;
    dragPath?: Array<{
        x: number;
        y: number;
    }>;
    stepDelay?: number;
    button?: 'left' | 'middle' | 'right';
}
export interface ActionResult {
    success: boolean;
    result?: unknown;
    stateChanges?: UIElement[];
    error?: string;
}
export interface AppState {
    window: {
        title: string;
        size: {
            width: number;
            height: number;
        };
        position: {
            x: number;
            y: number;
        };
        focused: boolean;
    };
    activeElement?: UIElement;
    modals: UIElement[];
    menus: UIElement[];
    clipboard?: string;
}
export interface FocusedElementInfo {
    pid: number;
    name: string;
    type: string;
    automationId: string;
    bounds: Bounds;
    center: {
        x: number;
        y: number;
    };
    patterns: string[];
    className: string;
    /** UIA tree path from window root → focused element */
    path: string[];
    timestamp: number;
}
export interface PathSelector {
    /** Tree path: ["Menu Bar", "File", "Save As..."] */
    path?: string[];
    /** Parent name context: find "Close" inside parent "Dialog" */
    name?: string;
    parent?: string;
    /** Type filter for disambiguation */
    type?: ElementType;
    /** Match occurrence: 'first', 'last', or numeric index */
    occurrence?: 'first' | 'last' | number;
}
export interface StateChangeEvent {
    type: 'focus' | 'structureChanged' | 'propertyChanged' | 'windowOpened' | 'windowClosed' | 'menuOpened' | 'menuClosed';
    timestamp: number;
    pid: number;
    element?: {
        name: string;
        type: string;
        automationId: string;
        bounds: Bounds;
    };
    details?: Record<string, unknown>;
}
export type StateChangeCallback = (event: StateChangeEvent) => void;
export interface AtomicStep {
    action: 'hotkey' | 'keypress' | 'click' | 'type' | 'wait';
    /** Optional governed action params, including a scoped UAB authority grant. */
    params?: ActionParams;
    /** Key name for keypress */
    key?: string;
    /** Key combo for hotkey: ["alt", "m"] */
    keys?: string[];
    /** Coordinates for click */
    x?: number;
    y?: number;
    /** Text for type action */
    text?: string;
    /** Milliseconds for wait action */
    ms?: number;
}
export interface AtomicChainDef {
    pid: number;
    steps: AtomicStep[];
    /** Label for logging */
    label?: string;
}
export interface AtomicChainResult {
    success: boolean;
    stepsCompleted: number;
    totalSteps: number;
    durationMs: number;
    error?: string;
}
export interface SmartResolveResult {
    success: boolean;
    method: 'invoke' | 'focus-enter' | 'parent-invoke' | 'click-coordinates' | 'expand' | 'toggle';
    element: {
        name: string;
        type: string;
        bounds: Bounds;
    };
    error?: string;
}
export type UABEventType = 'elementChanged' | 'treeChanged' | 'stateChanged' | 'dataChanged';
export interface UABEvent {
    type: UABEventType;
    timestamp: number;
    element?: UIElement;
    changes?: Record<string, {
        old: unknown;
        new: unknown;
    }>;
}
export type UABEventCallback = (event: UABEvent) => void;
export interface Subscription {
    id: string;
    event: UABEventType;
    unsubscribe: () => void;
}
export type FrameworkType = 'electron' | 'browser' | 'qt5' | 'qt6' | 'gtk3' | 'gtk4' | 'macos-native' | 'wpf' | 'winui' | 'dotnet' | 'flutter' | 'java-swing' | 'javafx' | 'office' | 'unknown';
export interface DetectedApp {
    pid: number;
    name: string;
    path: string;
    framework: FrameworkType;
    confidence: number;
    connectionInfo?: Record<string, unknown>;
    windowTitle?: string;
}
export type HookControlMethod = 'chrome-extension' | 'browser-cdp' | 'electron-cdp' | 'office-com+uia' | 'qt-uia' | 'gtk-uia' | 'java-jab-uia' | 'flutter-uia' | 'win-uia';
export interface FrameworkHookDescriptor {
    id: HookControlMethod;
    name: string;
    frameworks: FrameworkType[];
    integration: 'native' | 'bridge' | 'fallback';
    protocol: string;
    discoverySignals: string[];
}
export interface DirectApiConfig {
    baseUrl: string;
    headers?: Record<string, string>;
    endpoints?: Partial<{
        enumerate: string;
        query: string;
        act: string;
        state: string;
    }>;
}
export interface FrameworkPlugin {
    readonly framework: FrameworkType;
    readonly name: string;
    readonly controlMethod: ControlMethod;
    canHandle(app: DetectedApp): boolean;
    connect(app: DetectedApp): Promise<PluginConnection>;
}
export interface PluginConnection {
    readonly app: DetectedApp;
    readonly connected: boolean;
    enumerate(): Promise<UIElement[]>;
    query(selector: ElementSelector): Promise<UIElement[]>;
    act(elementId: string, action: ActionType, params?: ActionParams): Promise<ActionResult>;
    state(): Promise<AppState>;
    subscribe(event: UABEventType, callback: UABEventCallback): Promise<Subscription>;
    disconnect(): Promise<void>;
}
export type ControlMethod = HookControlMethod | 'direct-api' | 'vision';
export type ConcertoMethod = ControlMethod | 'keyboard-native' | 'os-input-injection' | 'vision-analysis';
export interface ConcertoMethodDescriptor {
    id: ConcertoMethod;
    name: string;
    role: 'connection' | 'action' | 'verification';
    speed: 'fastest' | 'fast' | 'moderate' | 'slow';
    outcome: 'perfect' | 'high' | 'good' | 'variable';
    control: 'precise' | 'broad' | 'spatial';
    cost: 'free' | 'api';
}
export interface OperationPlanScore {
    method: ConcertoMethod;
    score: number;
    role: ConcertoMethodDescriptor['role'];
    dimensions: Pick<ConcertoMethodDescriptor, 'speed' | 'outcome' | 'control' | 'cost'>;
    notes: string[];
}
export interface OperationPlanRuntimeContext {
    mode?: 'desktop' | 'server' | 'container';
    hasDesktop?: boolean;
    needsBridge?: boolean;
    platform?: NodeJS.Platform;
    framework?: FrameworkType;
    frameworkConfidence?: number;
    activeMethod?: ConcertoMethod;
    preferredMethodOrder?: ConcertoMethod[];
    availableMethods?: ConcertoMethod[];
    directApiAvailable?: boolean;
    visionAvailable?: boolean;
    connectionHealthy?: boolean;
    healthFailures?: number;
    reconnectAttempts?: number;
}
export interface OperationPlanContext {
    weights?: Partial<Record<'speed' | 'outcome' | 'control' | 'cost' | 'role' | 'affinity', number>>;
    preferredRole?: ConcertoMethodDescriptor['role'];
    preferredControl?: ConcertoMethodDescriptor['control'];
    candidateMethods?: ConcertoMethod[];
    excludedMethods?: ConcertoMethod[];
    boosts?: Partial<Record<ConcertoMethod, number>>;
    penalties?: Partial<Record<ConcertoMethod, number>>;
    runtime?: OperationPlanRuntimeContext;
    note?: string;
}
export interface OperationPlan {
    action: ActionType | 'describe';
    primaryMethod: ConcertoMethod;
    fallbackMethods: ConcertoMethod[];
    rationale: string;
    scoringTrace: OperationPlanScore[];
    runtimeEvidence: string[];
}
export interface ControlRoute {
    app: DetectedApp;
    method: ControlMethod;
    connection: PluginConnection;
    fallbacks: ControlMethod[];
}
//# sourceMappingURL=types.d.ts.map