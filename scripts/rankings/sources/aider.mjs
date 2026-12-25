/**
 * Aider polyglot — agentic code editing across six languages, published as a
 * YAML file in the Aider repository. It is the closest public signal to "can
 * this model do real work in a repository", which is what the coding boards
 * claim to measure.
 *
 * The file is a YAML list, but every entry we need is a flat `key: value` pair,
 * so it is parsed directly instead of adding a YAML dependency.
 */
import { fetchText } from "../lib/http.mjs"
import { lower } from "../lib/text.mjs"

const URL =
  "https://raw.githubusercontent.com/Aider-AI/aider/main/aider/website/_data/polyglot_leaderboard.yml"

export async function loadAider() {
  const text = await fetchText(URL, { label: "aider polyglot" })

  const entries = []
  let current = null

  for (const line of text.split("\n")) {
    const start = line.match(/^- dirname:\s*(.+)$/)
    if (start) {
      if (current) entries.push(current)
      current = { dirname: start[1].trim() }
      continue
    }

    if (!current) continue

    const pair = line.match(/^\s{2}(\w+):\s*(.*)$/)
    if (pair) current[pair[1]] = pair[2].trim()
  }

  if (current) entries.push(current)
  if (entries.length === 0) throw new Error("aider polyglot: no entries parsed")

  // One model can appear several times (re-runs, edit formats); keep the best
  // pass rate, which is what the leaderboard itself reports.
  const best = new Map()

  for (const entry of entries) {
    const model = lower(entry.model)
    const passRate = Number.parseFloat(entry.pass_rate_2)
    if (!model || !Number.isFinite(passRate)) continue

    const existing = best.get(model)
    if (!existing || passRate > existing.passRate) {
      best.set(model, {
        source: "aider",
        externalId: entry.model,
        name: entry.model,
        passRate,
        date: entry.date ?? null,
      })
    }
  }

  if (best.size === 0) throw new Error("aider polyglot: no usable pass rates")

  return [...best.values()]
}
