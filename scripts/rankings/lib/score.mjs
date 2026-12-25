/**
 * Scoring.
 *
 * Raw scores are not comparable across sources — an Elo of 1500, 92% on GPQA and
 * 61 on the Intelligence Index mean nothing to each other. So every signal is
 * converted to a percentile inside the measured pool first, and the board score
 * is the weighted mean of those percentiles over the signals a model actually
 * has.
 *
 * Two properties this buys:
 * - A model with half the data cannot win by having a high score on one signal.
 *   Coverage is computed and models below the threshold are not ranked.
 * - The rank order is stable under a source changing its scale, which is exactly
 *   what happened when Artificial Analysis replaced physical-index benchmarks.
 */

/** A model must carry at least this share of a board's designed weight. */
export const MIN_COVERAGE = 0.5
export const MIN_SIGNALS = 2

/** Percentile (0-100) of every value in a list, mid-rank for ties. */
function percentiles(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const n = sorted.length
  const map = new Map()

  // Values are mapped through frequency counts so this stays linear.
  const counts = new Map()
  for (const value of sorted) counts.set(value, (counts.get(value) ?? 0) + 1)

  let below = 0
  for (const [value, count] of [...counts.entries()].sort((a, b) => a[0] - b[0])) {
    map.set(value, n > 1 ? ((below + count / 2) / n) * 100 : 100)
    below += count
  }

  return map
}

/** Build `signal -> Map(rawValue -> percentile)` for the current pool. */
export function buildPercentileIndex(models, signalNames) {
  const index = new Map()

  for (const signal of signalNames) {
    const values = models
      .map((model) => model.signals?.[signal])
      .filter((value) => Number.isFinite(value))
    if (values.length === 0) continue
    index.set(signal, percentiles(values))
  }

  return index
}

export const allSignalNames = (models) => [...new Set(models.flatMap((model) => Object.keys(model.signals ?? {})))]

const sumWeights = (weights) => weights.reduce((total, [, weight]) => total + weight, 0)

/**
 * Picks the weight set for a board.
 *
 * The board's own signals are preferred. When the source behind them is
 * unavailable (no Artificial Analysis key, an outage) the documented fallback
 * takes over, so the board keeps publishing instead of going empty. `coverage`
 * is measured against the weight set that was finally used, and the run report
 * records which boards ran on a fallback so this is never silent.
 */
export function resolveWeights(board, percentileIndex) {
  const has = ([signal]) => percentileIndex.has(signal)

  const primary = board.signals.filter(has)
  const primaryCoverage = sumWeights(primary) / sumWeights(board.signals)

  const fallbackAll = board.fallback ?? []
  const fallback = fallbackAll.filter(has)
  const fallbackCoverage = fallbackAll.length ? sumWeights(fallback) / sumWeights(fallbackAll) : 0

  if (primaryCoverage >= 0.5) {
    return { weights: primary, coverage: primaryCoverage, usedFallback: false }
  }

  if (fallbackCoverage > primaryCoverage) {
    return { weights: fallback, coverage: fallbackCoverage, usedFallback: true }
  }

  return { weights: primary, coverage: primaryCoverage, usedFallback: true }
}

/**
 * Score one model on one board.
 * Returns null when the model has too little of the board's signal set to be
 * ranked on it honestly.
 */
export function scoreModel(model, weights, percentileIndex, minSignals = MIN_SIGNALS) {
  let weighted = 0
  let totalWeight = 0
  let signalCount = 0
  const used = {}

  for (const [signal, weight] of weights) {
    const value = model.signals?.[signal]
    if (!Number.isFinite(value)) continue

    const percentile = percentileIndex.get(signal)?.get(value)
    if (!Number.isFinite(percentile)) continue

    weighted += weight * percentile
    totalWeight += weight
    signalCount += 1
    used[signal] = Number(percentile.toFixed(1))
  }

  if (signalCount < minSignals || totalWeight <= 0) return null

  return {
    score: Number((weighted / totalWeight).toFixed(2)),
    signals: used,
  }
}

/** Rank a board: score every model, sort, trim, stamp positions. */
export function rankBoard({ models, board, percentileIndex, limit = 25 }) {
  const resolved = resolveWeights(board, percentileIndex)

  // Coverage is per model: a model must carry at least MIN_COVERAGE of the
  // weight the board actually uses.
  const boardWeight = sumWeights(resolved.weights)
  const scored = []

  for (const model of models) {
    const result = scoreModel(model, resolved.weights, percentileIndex, board.minSignals)
    if (!result) continue

    const covered = resolved.weights
      .filter(([signal]) => Number.isFinite(result.signals[signal]))
      .reduce((total, [, weight]) => total + weight, 0)

    const coverage = boardWeight > 0 ? covered / boardWeight : 0
    if (coverage < MIN_COVERAGE) continue

    scored.push({ model, score: result.score, coverage, signals: result.signals })
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    // Deterministic tie-break so two runs with equal scores never flip places.
    const aTie = a.signals.aa_intelligence ?? 0
    const bTie = b.signals.aa_intelligence ?? 0
    if (bTie !== aTie) return bTie - aTie
    return a.model.name.localeCompare(b.model.name)
  })

  return {
    weights: resolved.weights,
    coverage: Number(resolved.coverage.toFixed(2)),
    usedFallback: resolved.usedFallback,
    entries: scored.slice(0, limit).map((entry, index) => ({
      position: index + 1,
      model: entry.model,
      score: entry.score,
      coverage: Number(entry.coverage.toFixed(2)),
      signals: entry.signals,
    })),
    considered: scored.length,
  }
}
