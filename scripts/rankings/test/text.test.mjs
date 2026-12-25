import test from "node:test"
import assert from "node:assert/strict"

import { coreKey, familyOf, normalizeVendor, parseBoardsFile, similarity, strictKey } from "../lib/text.mjs"

test("coreKey strips vendor, dates and deployment flavours", () => {
  const cases = [
    ["Anthropic: Claude Opus 4.6", "claude-opus-4-6"],
    ["Claude Opus 4.5", "claude-opus-4-5"],
    ["claude-opus-4-5-20251101-thinking-64k-high-effort", "claude-opus-4-5-64k"],
    ["Gemini 3.1 Pro Preview", "gemini-3-1-pro"],
    ["z-ai/glm-5.3", "glm-5-3"],
    ["DeepSeek V4 Flash (free)", "deepseek-v4-flash"],
  ]

  for (const [input, expected] of cases) {
    assert.equal(coreKey(input), expected, `${input} -> ${coreKey(input)}`)
  }
})

test("coreKey keeps version numbers that look like repeated digits", () => {
  // "GPT-5.5" collapsing to "gpt-5" would make every 5.x model the same model.
  assert.equal(coreKey("OpenAI: GPT-5.5"), "gpt-5-5")
  assert.notEqual(coreKey("Claude Opus 5.5"), coreKey("Claude Opus 5.6"))
})

test("familyOf and similarity separate neighbouring models", () => {
  assert.equal(familyOf("claude-opus-4-5"), "claude")
  assert.ok(similarity("claude-opus-4-5", "claude-opus-4-5-64k") >= 0.75)
  assert.ok(similarity("claude-opus-4-5", "claude-sonnet-4-5") < 0.9)
})

test("vendor aliases collapse spellings of the same lab", () => {
  assert.equal(normalizeVendor("x-ai"), "xai")
  assert.equal(normalizeVendor("z-ai"), "zai")
  assert.equal(normalizeVendor("meta-llama"), "meta")
})

test("strictKey keeps variants apart that coreKey merges", () => {
  // coreKey() drops "free"/"batch" so benchmark rows can be joined; identity
  // must not, or the dedupe tool would delete a real endpoint.
  assert.equal(strictKey("Anthropic: Claude Opus 4.6"), strictKey("Claude Opus 4.6"))
  assert.notEqual(strictKey("GLM 5.3 (free)"), strictKey("GLM 5.3"))
  assert.notEqual(strictKey("Claude Opus 5.6 (batch)"), strictKey("Claude Opus 5.6"))
  assert.notEqual(strictKey("Command A+"), strictKey("Command A"))
  assert.equal(coreKey("GLM 5.3 (free)"), coreKey("GLM 5.3"))
})

test("board parsing reads every declared board from Categories.ts", async () => {
  const { readFile } = await import("node:fs/promises")
  const source = await readFile(new URL("../../../data/Categories.ts", import.meta.url), "utf8")
  const boards = parseBoardsFile(source)

  const counts = boards.reduce((acc, board) => {
    acc[board.section] = (acc[board.section] ?? 0) + 1
    return acc
  }, {})

  assert.ok(counts.CATEGORIES >= 10, "categories parsed")
  assert.ok(counts.NATURAL_LANGUAGES >= 40, "languages parsed")
  assert.ok(counts.PROGRAMMING_LANGUAGES >= 10, "programming languages parsed")
  assert.ok(boards.some((board) => board.slug === "C%23"), "C%23 slug preserved")
})
