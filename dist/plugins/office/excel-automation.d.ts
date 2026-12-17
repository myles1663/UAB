/**
 * Excel COM automation helpers for the Office plugin.
 */
import type { ActionParams } from '../../types.js';
export interface ExcelWorkbookBenchmarkOptions {
    rowCount?: number;
    outputPath?: string;
    manifestPath?: string;
    visible?: boolean;
    keepOpen?: boolean;
    dataSheetName?: string;
    summarySheetName?: string;
}
export interface ExcelWorkbookBenchmarkResult {
    success: boolean;
    elapsedMs: number;
    rowCount: number;
    workbookPath?: string;
    manifestPath?: string;
    workbookSha256?: string;
    sheetNames?: string[];
    pivotTableCount?: number;
    chartCount?: number;
    formatConditionCount?: number;
    keptOpen?: boolean;
    stage?: string;
    probe?: ExcelAutomationProbeResult;
    artifact?: {
        verified: boolean;
        fileSizeBytes?: number;
        sheetNames?: string[];
        pivotTableCount?: number;
        chartCount?: number;
        formatConditionCount?: number;
        error?: string;
    };
    error?: string;
}
export interface ExcelAutomationProbeResult {
    available: boolean;
    error?: string;
}
export interface ExcelWorkbookBenchmarkPaths {
    outputPath: string;
    manifestPath: string;
}
export interface ExcelWorkbookBenchmarkManifest {
    version: 1;
    generatedAt: string;
    host: {
        hostname: string;
        platform: string;
        release: string;
        arch: string;
        node: string;
    };
    probe: ExcelAutomationProbeResult;
    result: ExcelWorkbookBenchmarkResult;
}
export declare function resolveExcelWorkbookBenchmarkPaths(options?: ExcelWorkbookBenchmarkOptions): ExcelWorkbookBenchmarkPaths;
export declare function probeExcelAutomation(timeoutMs?: number): ExcelAutomationProbeResult;
export declare function buildExcelWorkbookBenchmarkScript(options?: ExcelWorkbookBenchmarkOptions): string;
export declare function runExcelWorkbookBenchmark(options?: ExcelWorkbookBenchmarkOptions): ExcelWorkbookBenchmarkResult;
export declare function buildExcelPivotTableScript(pid: number, params?: ActionParams): string;
export declare function buildExcelChartScript(pid: number, params?: ActionParams): string;
export declare function buildExcelConditionalFormattingScript(pid: number, params?: ActionParams): string;
//# sourceMappingURL=excel-automation.d.ts.map