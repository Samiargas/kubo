import { ExecutionResultSchema } from "@/lib/contracts";
import type {
  LanguageRunner,
  RunnerExecutionContext,
  RunnerExecutionOutput,
} from "../types";

/**
 * Honest runner for `logic_only` packs (pseudocode/conceptual reasoning):
 * makes explicit that no programming runtime executes user code.
 */
export class LogicOnlyRunner implements LanguageRunner {
  readonly runnerKind = "logic_only" as const;

  private readonly now: () => number;

  constructor(options: { now?: () => number } = {}) {
    this.now = options.now ?? (() => Date.now());
  }

  async execute(context: RunnerExecutionContext): Promise<RunnerExecutionOutput> {
    const nowMs = this.now();
    const notice = context.pack.honest_metadata.notice;

    return {
      result: ExecutionResultSchema.parse({
        status: "passed",
        stdout: "",
        stderr: `${notice.es} / ${notice.en}`,
        exitCode: 0,
        durationMs: 0,
        truncated: false,
        testResults: [],
        passedTests: 0,
        totalTests: context.testCases.length,
        executedAt: new Date(nowMs).toISOString(),
      }),
      cacheable: false,
      honestNotice: notice,
    };
  }
}
