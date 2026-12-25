/**
 * LiveBench — contamination-resistant benchmark with published per-suite scores.
 *
 * LiveBench ships its results as static files per release:
 *   https://livebench.ai/v1/table_<release>.csv        one row per model
 *   https://livebench.ai/v1/categories_<release>.json  suite -> columns
 *
 * A release is immutable, so pulling a specific release is reproducible; the
 * release id is discovered from the site bundle instead of being hardcoded,
 * because hardcoding turns into a silently stale source after each release.
 */
import { fetchJson, fetchText } from "../lib/http.mjs"

const SITE = "https://livebench.ai"

/** Suite name in categories.json -> signal name used by the scoring matrix. */
const SUITE_SIGNALS = {
  Reasoning: "lb_reasoning",
  Coding: "lb_coding",
  "Agentic Coding": "lb_agentic_coding",
  Mathematics: "lb_math",
  "Data Analysis": "lb_data",
  Language: "lb_language",
  IF: "lb_if",
}

/** Single-column suites LiveBench publishes per programming language. */
const COLUMN_SIGNALS = {
  python: "lb_python",
  javascript: "lb_javascript",
  typescript: "lb_typescript",
}

const parseCsv = (text) => {
  const rows = []
  let row = []
  let field = ""
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
      continue
    }

    if (char === '"') quoted = true
    else if (char === ",") {
      row.push(field)
      field = ""
    } else if (char === "\n") {
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else if (char !== "\r") field += char
  }

  if (field.length || row.length) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""))
}

/** The newest release id, read from the site bundle. */
export async function discoverRelease() {
  const html = await fetchText(SITE, { label: "livebench html" })
  const scriptPath = html.match(/src="\.\/(static\/js\/main\.[a-z0-9]+\.js)"/i)?.[1]
  if (!scriptPath) throw new Error("livebench: could not find the bundle path")

  const bundle = await fetchText(`${SITE}/${scriptPath}`, { label: "livebench bundle", timeoutMs: 60_000 })
  const releases = [...bundle.matchAll(/release\/(20\d{2}-\d{2}-\d{2})/g)].map((m) => m[1])

  if (releases.length === 0) throw new Error("livebench: no release ids in the bundle")

  return releases.sort().at(-1)
}

export async function loadLiveBench({ release } = {}) {
  const resolved = release ?? (await discoverRelease())
  const key = resolved.replaceAll("-", "_")

  const [csv, categories] = await Promise.all([
    fetchText(`${SITE}/v1/table_${key}.csv`, { label: `livebench table ${resolved}` }),
    fetchJson(`${SITE}/v1/categories_${key}.json`, { label: `livebench categories ${resolved}` }),
  ])

  const rows = parseCsv(csv)
  const header = rows[0].map((cell) => cell.trim())
  const modelColumn = header.findIndex((cell) => /^model$/i.test(cell))

  if (modelColumn === -1) throw new Error("livebench: table has no model column")

  // Suite averages ignore missing cells rather than treating them as zero,
  // otherwise a model measured on 2 of 4 columns looks like a weak model.
  const models = rows.slice(1).map((cells) => {
    const values = {}
    header.forEach((column, index) => {
      if (index === modelColumn) return
      const value = Number.parseFloat(cells[index])
      if (Number.isFinite(value)) values[column] = value
    })

    const signals = {}

    for (const [suite, signal] of Object.entries(SUITE_SIGNALS)) {
      const columns = categories?.[suite]
      if (!Array.isArray(columns) || columns.length === 0) continue

      const present = columns.map((column) => values[column]).filter((value) => Number.isFinite(value))
      if (present.length === 0) continue

      // Never score a suite the model was barely measured on.
      if (present.length < Math.ceil(columns.length / 2)) continue

      signals[signal] = present.reduce((sum, value) => sum + value, 0) / present.length
    }

    for (const [column, signal] of Object.entries(COLUMN_SIGNALS)) {
      const value = values[column]
      if (Number.isFinite(value)) signals[signal] = value
    }

    const all = Object.values(values)
    if (all.length) signals.lb_overall = all.reduce((sum, value) => sum + value, 0) / all.length

    return {
      source: "livebench",
      externalId: String(cells[modelColumn]).trim(),
      name: String(cells[modelColumn]).trim(),
      release: resolved,
      signals,
    }
  })

  if (models.length === 0) throw new Error("livebench: empty table")

  return models
}
