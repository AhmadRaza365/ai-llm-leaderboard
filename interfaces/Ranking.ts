import { LlmModel } from "./LlmModel"

export interface Ranking {
  name: string
  type: string
  description: string
  lastUpdated: Date
  ranks: {
    position: number
    model: LlmModel
    /** Weighted percentile (0-100) across the benchmarks this board is built on. */
    score?: number
    /** Share of the board's designed weight this model actually had data for. */
    coverage?: number
    /** Per-signal percentiles, kept for auditability. */
    signals?: Record<string, number>
  }[]
  /** Which sources fed this board, e.g. "openrouter+livebench+aider". */
  source?: string
  methodology?: {
    weights: Record<string, number>
    usedFallback: boolean
    coverage: number
    method: string
    modelsConsidered: number
  }
}
