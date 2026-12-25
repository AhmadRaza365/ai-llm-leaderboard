#!/usr/bin/env node
/**
 * Refresh every leaderboard on ai-llm-leaderboard.com from measured benchmark
 * performance.
 *
 *   node scripts/rankings/refresh.mjs                  # write to the configured DB
 *   node scripts/rankings/refresh.mjs --dry-run        # compute and report, no writes
 *   node scripts/rankings/refresh.mjs --only=legal,programming --limit=10
 *
 * Load-bearing sources are OpenRouter (the model catalogue) and LiveBench (the
 * per-suite scores). If either is missing the run fails: publishing boards with
 * no performance data is worse than publishing yesterday's. Artificial Analysis
 * is optional (it needs a key) and boards degrade to their documented fallback.
 */
import { readFile } from "node:fs/promises"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import process from "node:process"

import { trySource } from "./lib/http.mjs"
import { parseBoardsFile } from "./lib/text.mjs"
import { joinSources } from "./lib/merge.mjs"
import { allSignalNames, buildPercentileIndex, rankBoard } from "./lib/score.mjs"
import {
  CATEGORY_BOARDS,
  OVERALL_BOARD,
  PROGRAMMING_FALLBACK,
  PROGRAMMING_SUITE,
  LANGUAGE_BOARD,
  LANGUAGE_OVERRIDES,
  BOARD_DESCRIPTIONS,
  BOARD_FALLBACK_DESCRIPTIONS,
} from "./lib/boards.mjs"
import { loadOpenRouter } from "./sources/openrouter.mjs"
import { loadArtificialAnalysis } from "./sources/artificialanalysis.mjs"
import { loadLiveBench } from "./sources/livebench.mjs"
import { loadAider } from "./sources/aider.mjs"
import { connect, publishModels, publishRankings, staleBoards } from "./lib/publish.mjs"

const ROOT = path.resolve(import.meta.dirname, "../..")

const args = new Map(
  process.argv
    .slice(2)
    .filter((arg) => arg.startsWith("--"))
    .map((arg) => {
      const [key, ...rest] = arg.replace(/^--/, "").split("=")
      return [key, rest.length ? rest.join("=") : "true"]
    })
)

const dryRun = args.get("dry-run") === "true"
const limit = Number.parseInt(args.get("limit") ?? "25", 10)
const only = args.get("only") ? new Set(args.get("only").split(",").map((value) => value.trim())) : null
const useAA = args.get("no-aa") !== "true"

const log = (...parts) => console.log(...parts)

const readJsonIfExists = async (file) => {
  try {
    return JSON.parse(await readFile(path.join(ROOT, file), "utf8"))
  } catch {
    return null
  }
}

/**
 * `data/language-benchmarks.json` carries published per-language scores
 * (ArabicMMLU, CMMLU, JGLUE...) as a plain map of OpenRouter id -> score. It is
 * data, not code, so scores can be added without touching the pipeline.
 */
async function languageSignals() {
  const file = await readJsonIfExists("data/language-benchmarks.json")
  const signalsByModel = new Map()

  for (const [language, entry] of Object.entries(file?.languages ?? {})) {
    for (const [modelId, score] of Object.entries(entry?.scores ?? {})) {
      if (!Number.isFinite(score)) continue
      const current = signalsByModel.get(modelId) ?? {}
      current[`lang_${language}`] = score
      signalsByModel.set(modelId, current)
    }
  }

  return signalsByModel
}

async function main() {
  const startedAt = new Date()
  log(`[rankings] refresh started ${startedAt.toISOString()}${dryRun ? " (dry run)" : ""}`)

  const sources = await Promise.all([
    trySource("openrouter", () => loadOpenRouter()),
    trySource("livebench", () => loadLiveBench({ release: args.get("livebench-release") })),
    trySource("aider", () => loadAider()),
    useAA ? trySource("artificialanalysis", () => loadArtificialAnalysis()) : Promise.resolve({ ok: true, name: "artificialanalysis", data: [] }),
  ])

  const sourceStatus = {}

  for (const result of sources) {
    sourceStatus[result.name] = result.ok
      ? { ok: true, rows: result.data.length }
      : { ok: false, error: result.error }

    log(
      result.ok
        ? `[rankings] ${result.name}: ${result.data.length} rows`
        : `[rankings] ${result.name}: FAILED — ${result.error}`
    )
  }

  const bySource = Object.fromEntries(sources.map((result) => [result.name, result.data]))

  const fatal = sources.filter((result) => !result.ok && ["openrouter", "livebench"].includes(result.name))
  if (fatal.length) {
    throw new Error(`load-bearing source unavailable: ${fatal.map((result) => result.name).join(", ")}`)
  }

  const registry = bySource.openrouter
  const artificialanalysis = bySource.artificialanalysis ?? []
  const livebench = bySource.livebench
  const aider = bySource.aider ?? []

  // Two catalogue entries can normalise to the same slug, and `slug` is unique
  // in the directory. Keep the first and say so, rather than letting the second
  // collide at write time.
  const bySlug = new Map()
  const collisions = []

  for (const model of registry) {
    const existing = bySlug.get(model.slug)
    if (existing) {
      collisions.push(`${existing.externalId} / ${model.externalId}`)
      continue
    }
    bySlug.set(model.slug, model)
  }

  const uniqueRegistry = [...bySlug.values()]

  if (collisions.length) {
    log(`[rankings] slug collisions dropped: ${collisions.join(", ")}`)
  }

  const aliases = (await readJsonIfExists("data/model-aliases.json")) ?? {}
  const { models, report } = joinSources({
    registry: uniqueRegistry,
    artificialanalysis,
    livebench,
    aider,
    aliases,
  })

  // Fold in published per-language scores where they exist.
  const languageExtras = await languageSignals()
  for (const model of models) {
    const extra = languageExtras.get(model.externalId)
    if (!extra) continue
    Object.assign(model.signals, extra)
    model.signalCount = Object.keys(model.signals).length
  }

  const withData = models.filter((model) => model.signalCount > 0)
  log(`[rankings] matched: aa=${report.matched.artificialanalysis} livebench=${report.matched.livebench} aider=${report.matched.aider} (${withData.length}/${models.length} models carry scores)`)

  const percentileIndex = buildPercentileIndex(withData, allSignalNames(withData))
  log(`[rankings] signals available: ${[...percentileIndex.keys()].sort().join(", ")}`)

  const categoriesSource = await readFile(path.join(ROOT, "data/Categories.ts"), "utf8")
  const declaredBoards = parseBoardsFile(categoriesSource)

  const lastUpdated = new Date()
  const boards = []

  const pushBoard = ({ type, name, description, board, method, fallbackDescription }) => {
    if (only && !only.has(type)) return

    const ranked = rankBoard({ models: withData, board, percentileIndex, limit })

    if (ranked.entries.length === 0) {
      log(`[rankings] ${type}: no rankable models, skipped`)
      return
    }

    // If the dedicated source for this board is missing the description has to
    // stop claiming it: the page would otherwise say "ranked on the Legal
    // Index" while ranking on general reasoning.
    const effectiveDescription =
      ranked.usedFallback && fallbackDescription ? fallbackDescription : description

    boards.push({
      type,
      name,
      description: effectiveDescription,
      weights: ranked.weights,
      designCoverage: ranked.coverage,
      usedFallback: ranked.usedFallback,
      entries: ranked.entries,
      considered: ranked.considered,
      method,
      lastUpdated,
    })
  }

  pushBoard({
    type: "overall",
    name: "Overall Leaderboard",
    description: BOARD_DESCRIPTIONS.default,
    board: OVERALL_BOARD,
    method: "measured",
  })

  for (const declared of declaredBoards) {
    const type = decodeURIComponent(declared.slug).trim().toLowerCase()

    if (declared.section === "CATEGORIES") {
      const board = CATEGORY_BOARDS[type]
      if (!board) {
        log(`[rankings] ${type}: no weights defined, skipped`)
        continue
      }

      pushBoard({
        type,
        name: `${declared.name} Leaderboard`,
        description: BOARD_DESCRIPTIONS[type] ?? BOARD_DESCRIPTIONS.default,
        fallbackDescription: BOARD_FALLBACK_DESCRIPTIONS[type] ?? BOARD_FALLBACK_DESCRIPTIONS.default,
        board,
        method: "measured",
      })
    }

    if (declared.section === "NATURAL_LANGUAGES") {
      // A language-specific weight set only applies when scores for that
      // language actually exist; otherwise the multilingual composite runs and
      // the board says so.
      const override = LANGUAGE_OVERRIDES[type]
      // Only the language-specific signal counts: the rest of the override's
      // weights (general knowledge, language suite) exist for every model
      // regardless, so they cannot be the test.
      const hasOverrideData = Boolean(
        override?.some(([signal]) => signal.startsWith("lang_") && percentileIndex.has(signal))
      )

      pushBoard({
        type,
        name: `Best LLMs for ${declared.name}`,
        description: `Ranked on multilingual benchmark performance. ${
          hasOverrideData
            ? `Weighted towards the published ${declared.name} benchmark where a model has one.`
            : "No published per-language scores exist for every model in this language, so this board uses the multilingual composite (knowledge, language and instruction-following suites) and is labelled accordingly."
        }`,
        board: { signals: hasOverrideData ? override : LANGUAGE_BOARD.signals, fallback: LANGUAGE_BOARD.fallback },
        method: hasOverrideData ? "measured" : "multilingual-proxy",
      })
    }

    if (declared.section === "PROGRAMMING_LANGUAGES") {
      pushBoard({
        type,
        name: `Best LLMs for ${declared.name}`,
        description: PROGRAMMING_SUITE[type]
          ? `Ranked on the LiveBench ${declared.name} coding suite plus agentic code editing and code generation.`
          : `No published per-model ${declared.name} benchmark exists, so this board ranks the agentic-coding composite (code editing, code generation, reasoning) rather than inventing a language-specific score.`,
        board: PROGRAMMING_SUITE[type] ?? PROGRAMMING_FALLBACK,
        method: PROGRAMMING_SUITE[type] ? "measured" : "coding-proxy",
      })
    }
  }

  log(`[rankings] built ${boards.length} boards`)

  for (const board of boards.slice(0, 200)) {
    const top = board.entries
      .slice(0, 3)
      .map((entry) => `${entry.position}. ${entry.model.name} (${entry.score})`)
      .join(" | ")
    log(`[rankings]   ${board.type.padEnd(20)} ${board.method.padEnd(20)} ${top}`)
  }

  const snapshot = {
    generatedAt: lastUpdated.toISOString(),
    sources: sourceStatus,
    matching: report,
    boards: boards.map((board) => ({
      type: board.type,
      method: board.method,
      usedFallback: board.usedFallback,
      considered: board.considered,
      weights: Object.fromEntries(board.weights),
      top: board.entries.slice(0, 10).map((entry) => ({
        position: entry.position,
        slug: entry.model.slug,
        name: entry.model.name,
        score: entry.score,
        coverage: entry.coverage,
      })),
    })),
  }

  const historyDir = path.join(ROOT, "data/rankings-history")
  const historyFile = path.join(historyDir, `${lastUpdated.toISOString().slice(0, 10)}.json`)

  // A partial run (`--only=`) must not overwrite the day's full snapshot: the
  // snapshot is the audit trail for the whole site, and a one-board file would
  // silently replace it.
  if (only) {
    log(`[rankings] partial run (--only): snapshot not written to ${path.relative(ROOT, historyFile)}`)
  } else {
    await mkdir(historyDir, { recursive: true })
    await writeFile(historyFile, `${JSON.stringify(snapshot, null, 2)}\n`)
    log(`[rankings] snapshot -> ${path.relative(ROOT, historyFile)}`)
  }

  if (dryRun) {
    log("[rankings] dry run: nothing written to MongoDB")
    return
  }

  const uri = args.get("db") ?? process.env.NEXT_MONGO_URI
  const dbName = args.get("db-name") ?? process.env.NEXT_MONGO_DB_NAME

  if (!uri) throw new Error("NEXT_MONGO_URI is not set (use --dry-run to compute without a database)")

  const { client, db } = await connect(uri, dbName)
  const source = Object.entries(sourceStatus)
    .filter(([, status]) => status.ok)
    .map(([name]) => name)
    .join("+")

  try {
    const modelResult = await publishModels(db, models)
    log(
      `[rankings] models: ${modelResult.inserted} inserted, ${modelResult.updated} updated` +
        (modelResult.adopted ? `, ${modelResult.adopted} adopted by slug` : "")
    )

    const rankingResult = await publishRankings(db, boards, modelResult.ids, { source })
    log(`[rankings] boards: ${rankingResult.written} written, ${rankingResult.skipped} rank entries skipped`)
    if (rankingResult.duplicates > 0) {
      log(
        `[rankings] note: ${rankingResult.duplicates} superseded ranking documents per type were left in place (the site reads the newest)`
      )
    }

    const stale = await staleBoards(db, boards.map((board) => board.type))
    if (stale.length) log(`[rankings] not refreshed this run (left untouched): ${stale.join(", ")}`)
  } finally {
    await client.close()
  }

  log(`[rankings] done in ${((Date.now() - startedAt.getTime()) / 1000).toFixed(1)}s`)
}

main().catch((error) => {
  console.error(`[rankings] FAILED: ${error.message}`)
  process.exitCode = 1
})
