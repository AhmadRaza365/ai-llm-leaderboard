import test from "node:test"
import assert from "node:assert/strict"

import { joinSources } from "../lib/merge.mjs"

/**
 * Fixtures are synthetic on purpose: these tests assert join and scoring logic,
 * never real benchmark numbers.
 */
const registry = [
  {
    source: "openrouter",
    externalId: "anthropic/claude-opus-4.5",
    vendor: "anthropic",
    name: "Claude Opus 4.5",
    author: "anthropic",
    authorDisplayName: "Anthropic",
    slug: "anthropic-claude-opus-4.5",
    contextLength: 200000,
    description: "",
    releaseDate: new Date("2025-11-24"),
    inputModalities: ["text"],
    outputModalities: ["text"],
    promptPrice: 0.000005,
    completionPrice: 0.000025,
  },
  {
    source: "openrouter",
    externalId: "z-ai/glm-5.3",
    vendor: "zai",
    name: "GLM-5.3",
    author: "z-ai",
    authorDisplayName: "Z.ai",
    slug: "z-ai-glm-5.3",
    contextLength: 200000,
    description: "",
    releaseDate: new Date("2026-08-18"),
    inputModalities: ["text"],
    outputModalities: ["text"],
    promptPrice: 0.000001,
    completionPrice: 0.000004,
  },
]

const livebench = [
  {
    source: "livebench",
    externalId: "claude-opus-4-5-20251101-thinking-64k-high-effort",
    name: "claude-opus-4-5-20251101-thinking-64k-high-effort",
    signals: { lb_coding: 70.5, lb_reasoning: 65.2 },
  },
  {
    source: "livebench",
    externalId: "glm-5-3-thinking",
    name: "glm-5-3-thinking",
    signals: { lb_coding: 60.1, lb_reasoning: 58.9 },
  },
]

const aider = [{ source: "aider", externalId: "claude-opus-4-5-20251101", name: "claude-opus-4-5-20251101", passRate: 52.4 }]

test("joins benchmark rows onto the catalogue by normalised key", () => {
  const { models, report } = joinSources({ registry, livebench, aider })

  assert.equal(report.matched.livebench, 2)
  assert.equal(models[0].signals.lb_coding, 70.5)
  assert.equal(models[0].signals.aider_polyglot, 52.4)
  assert.equal(models[1].signals.lb_reasoning, 58.9)
})

test("unmatched benchmark rows are reported, not silently dropped", () => {
  const { report } = joinSources({
    registry,
    livebench: [{ source: "livebench", externalId: "some-unreleased-model", name: "some-unreleased-model", signals: { lb_coding: 1 } }],
  })

  assert.deepEqual(report.unmatched.livebench, ["some-unreleased-model"])
  assert.equal(report.matched.livebench, 0)
})

test("manual alias overrides the automatic join", () => {
  const { models } = joinSources({
    registry,
    livebench,
    aliases: { livebench: { "anthropic/claude-opus-4.5": "glm-5-3-thinking" } },
  })

  const claude = models.find((model) => model.name === "Claude Opus 4.5")
  assert.equal(claude.provenance.livebench.matchedBy, "alias")
  assert.equal(claude.signals.lb_coding, 60.1)
})
