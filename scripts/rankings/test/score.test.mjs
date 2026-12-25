import test from "node:test"
import assert from "node:assert/strict"

import { buildPercentileIndex, rankBoard, resolveWeights, MIN_COVERAGE } from "../lib/score.mjs"

const model = (name, signals) => ({ name, slug: name.toLowerCase().replace(/\s+/g, "-"), externalId: name, signals })

const pool = [
  model("Alpha", { lb_coding: 90, lb_reasoning: 80, lb_language: 70 }),
  model("Beta", { lb_coding: 70, lb_reasoning: 60, lb_language: 50 }),
  model("Gamma", { lb_coding: 50, lb_reasoning: 40, lb_language: 30 }),
  // One lone signal: must not be rankable on a two-signal board.
  model("Delta", { lb_coding: 99 }),
  // No data at all.
  model("Epsilon", {}),
]

const board = { signals: [["lb_coding", 0.6], ["lb_reasoning", 0.4]] }
const percentileIndex = buildPercentileIndex(pool, ["lb_coding", "lb_reasoning", "lb_language"])

test("ranks by weighted percentile, best first, positions are contiguous", () => {
  const { entries } = rankBoard({ models: pool, board, percentileIndex })

  assert.deepEqual(
    entries.map((entry) => entry.model.name),
    ["Alpha", "Beta", "Gamma"]
  )
  assert.deepEqual(
    entries.map((entry) => entry.position),
    [1, 2, 3]
  )
})

test("a model with too little coverage is not ranked", () => {
  const { entries } = rankBoard({ models: pool, board, percentileIndex })
  const names = entries.map((entry) => entry.model.name)

  assert.ok(!names.includes("Delta"), "single-signal model excluded")
  assert.ok(!names.includes("Epsilon"), "empty model excluded")
})

test("coverage is recorded per model so thin data is visible", () => {
  const { entries } = rankBoard({ models: pool, board, percentileIndex })
  assert.ok(entries.every((entry) => entry.coverage >= MIN_COVERAGE))
})

test("scores are stable and ties break deterministically", () => {
  const twins = [model("Twin A", { lb_coding: 60, lb_reasoning: 60 }), model("Twin B", { lb_coding: 60, lb_reasoning: 60 })]
  const twinIndex = buildPercentileIndex(twins, ["lb_coding", "lb_reasoning"])

  const first = rankBoard({ models: twins, board, percentileIndex: twinIndex }).entries.map((entry) => entry.model.name)
  const second = rankBoard({ models: twins, board, percentileIndex: twinIndex }).entries.map((entry) => entry.model.name)

  assert.deepEqual(first, second)
  assert.equal(first[0], "Twin A")
})

test("a missing primary source falls back instead of publishing nothing", () => {
  const aaBoard = {
    signals: [["aa_legal", 0.6], ["lb_reasoning", 0.4]],
    fallback: [["lb_reasoning", 0.6], ["lb_coding", 0.4]],
  }

  const resolved = resolveWeights(aaBoard, percentileIndex)
  assert.equal(resolved.usedFallback, true)
  assert.deepEqual(
    resolved.weights.map(([signal]) => signal),
    ["lb_reasoning", "lb_coding"]
  )

  const { entries } = rankBoard({ models: pool, board: aaBoard, percentileIndex })
  assert.equal(entries[0].model.name, "Alpha")
})

test("the primary design is used when its source is present", () => {
  const withAA = buildPercentileIndex([...pool, model("Zeta", { aa_legal: 44, lb_reasoning: 55 })], [
    "aa_legal",
    "lb_reasoning",
    "lb_coding",
  ])

  const resolved = resolveWeights({ signals: [["aa_legal", 0.6], ["lb_reasoning", 0.4]] }, withAA)
  assert.equal(resolved.usedFallback, false)
  assert.equal(resolved.coverage, 1)
})

test("limit trims the board without reordering", () => {
  const { entries, considered } = rankBoard({ models: pool, board, percentileIndex, limit: 2 })
  assert.equal(entries.length, 2)
  assert.equal(considered, 3)
})

test("a board can opt into ranking single-signal models", () => {
  // The overall board allows one signal (the Intelligence Index is itself a
  // composite), otherwise models only Artificial Analysis has measured are
  // missing from it while appearing on the domain boards.
  const single = { signals: [["lb_coding", 0.6], ["lb_reasoning", 0.4]], minSignals: 1 }
  const { entries } = rankBoard({ models: pool, board: single, percentileIndex })

  assert.ok(entries.some((entry) => entry.model.name === "Delta"), "single-signal model included")
  assert.ok(!entries.some((entry) => entry.model.name === "Epsilon"), "model with no data still excluded")
})
