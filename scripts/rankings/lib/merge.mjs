/**
 * Joins the benchmark sources onto the OpenRouter catalogue.
 *
 * Every join is recorded (`matchedBy`, `similarity`) and written into the run
 * report, because the failure mode that matters here is not "no data" — it is a
 * confident join onto the wrong model. Matching is therefore exact-key only,
 * plus manual aliases: a fuzzy pass happily maps "claude-opus-4-6" onto
 * "claude-opus-5-6" because one digit in twenty characters looks like a typo.
 */
import { coreKey, familyOf } from "./text.mjs"

/** Suffixes that describe how a model is served, not which model it is. */
const SAFE_SUFFIX = new Set(["auto", "xhigh", "max", "thinking", "nothinking", "default", "latest"])

/** Strip trailing "64k"-style context markers from LiveBench ids. */
const tidyKey = (key) => key.replace(/(^|-)\d+k$/g, "").replace(/-+$/, "")

function buildIndex(rows, keyOf) {
  const index = new Map()

  for (const row of rows) {
    // Every source is keyed through the same normaliser, otherwise the lookup
    // key and the index key are computed differently and nothing matches.
    const key = tidyKey(coreKey(keyOf(row)))
    if (!key) continue

    if (!index.has(key)) index.set(key, [])
    index.get(key).push(row)
  }

  return index
}

/**
 * Finds the row in `index` that describes the same model as `model`.
 *
 * Order: manual alias, exact core key, then a suffix-only match. Nothing
 * fuzzier than that — see the note at the top of this file.
 */
function pick(model, key, index, aliases, sourceName) {
  const alias = aliases?.[sourceName]?.[model.externalId]
  if (alias) {
    const aliased = [...index.entries()].find(([, rows]) => rows.some((row) => row.externalId === alias))
    if (aliased) {
      return {
        row: aliased[1].find((candidate) => candidate.externalId === alias),
        score: 1,
        matchedBy: "alias",
      }
    }
  }

  const exact = index.get(key)
  if (exact?.length) return { row: exact[0], score: 1, matchedBy: exact.length > 1 ? "exact-ambiguous" : "exact" }

  const family = familyOf(key)
  let best = null

  for (const [candidateKey, rows] of index) {
    if (familyOf(candidateKey) !== family) continue

    // The only tolerated difference is a trailing serving-mode marker. Version
    // digits are identity: "claude-opus-4-6" and "claude-opus-5-6" are one edit
    // apart and completely different models, which is why there is no
    // edit-distance pass here at all.
    const suffix = candidateKey.startsWith(`${key}-`)
      ? candidateKey.slice(key.length + 1)
      : key.startsWith(`${candidateKey}-`)
        ? key.slice(candidateKey.length + 1)
        : null

    if (!suffix) continue
    if (!suffix.split("-").every((token) => SAFE_SUFFIX.has(token) || /^\d+k$/.test(token))) continue

    if (!best) best = { row: rows[0], score: 0.9, matchedBy: "suffix" }
  }

  return best
}

export function joinSources({ registry, artificialanalysis = [], livebench = [], aider = [], aliases = {} }) {
  const indexes = {
    artificialanalysis: buildIndex(artificialanalysis, (row) => row.slug || row.name),
    livebench: buildIndex(livebench, (row) => row.externalId),
    aider: buildIndex(aider, (row) => row.name),
  }

  const matched = { artificialanalysis: 0, livebench: 0, aider: 0 }
  const unmatched = { artificialanalysis: [], livebench: [], aider: [] }
  const used = { artificialanalysis: new Set(), livebench: new Set(), aider: new Set() }

  const models = registry.map((model) => {
    const key = coreKey(model.name)
    const signals = {}
    const provenance = {}

    for (const [sourceName, index] of Object.entries(indexes)) {
      const hit = pick(model, key, index, aliases, sourceName)

      if (!hit) {
        continue
      }

      Object.assign(signals, hit.row.signals ?? (hit.row.passRate != null ? { aider_polyglot: hit.row.passRate } : {}))
      provenance[sourceName] = {
        id: hit.row.externalId,
        matchedBy: hit.matchedBy,
        similarity: Number(hit.score.toFixed(3)),
      }
      matched[sourceName] += 1
      used[sourceName].add(hit.row.externalId)
    }

    const signalCount = Object.keys(signals).length

    return { ...model, key, signals, provenance, signalCount }
  })

  // Report what the sources offered but nobody claimed, so a new benchmark
  // model is visible in the run log instead of silently missing.
  for (const [sourceName, rows] of Object.entries({ artificialanalysis, livebench, aider })) {
    for (const row of rows) {
      if (!used[sourceName].has(row.externalId)) unmatched[sourceName].push(row.externalId)
    }
  }

  return { models, report: { matched, unmatched } }
}
