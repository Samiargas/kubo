import type {
  ExecutionLimits,
  ExecutionResult,
  TestCase,
} from "@/lib/contracts";

/**
 * Contract interface reserved for code execution adapters (browser Web Worker,
 * Pyodide/WASM sandbox, etc.) to be implemented in a subsequent phase.
 */
export interface CodeRunner {
  readonly runtime: string;
  execute(params: {
    code: string;
    testCases: TestCase[];
    limits: ExecutionLimits;
  }): Promise<ExecutionResult>;
}
