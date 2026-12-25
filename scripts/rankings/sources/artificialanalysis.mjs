/**
 * Artificial Analysis — independent benchmark evaluations.
 *
 * Uses the documented Data API (not page scraping), and only the Free-tier
 * endpoint, which is licensed for this use with attribution:
 *   GET https://artificialanalysis.ai/api/v2/language/models/free
 *
 * Free tier returns the headline indices: the Intelligence Index plus the six
 * Capability Indexes, which is exactly what the professional boards (legal,
 * finance, health, engineering) have never had — they were previously usage
 * rankings wearing a category title.
 *
 * Set `AA_API_KEY` to enable this source. Attribution is required:
 * https://artificialanalysis.ai/ is credited in the site footer and in
 * docs/ranking-methodology.md. Without a key the boards fall back to the
 * documented fallback weights instead of failing.
 */
import { fetchJson } from "../lib/http.mjs"

const BASE = "https://artificialanalysis.ai/api/v2"

/** API field -> signal name used by the scoring matrix. */
export const AA_SIGNALS = {
  artificial_analysis_intelligence_index: "aa_intelligence",
  artificial_analysis_legal_index: "aa_legal",
  artificial_analysis_finance_and_accounting_index: "aa_finance",
  artificial_analysis_healthcare_and_medical_index: "aa_health",
  artificial_analysis_engineering_index: "aa_engineering",
  artificial_analysis_strategy_and_ops_index: "aa_strategy",
  artificial_analysis_economics_index: "aa_economics",
}

export async function loadArtificialAnalysis({ apiKey = process.env.AA_API_KEY } = {}) {
  if (!apiKey) throw new Error("artificialanalysis: AA_API_KEY is not set")

  const models = []
  let page = 1
  let totalPages = 1

  do {
    const payload = await fetchJson(`${BASE}/language/models/free?page=${page}`, {
      headers: { "x-api-key": apiKey },
      label: `artificialanalysis page ${page}`,
    })

    const rows = payload?.data ?? []
    models.push(...rows)

    totalPages = Number(payload?.pagination?.total_pages ?? 1) || 1
    page += 1

    // The Free tier allows 100 requests per 24h window; keep well inside it.
    if (page > 10) break
  } while (page <= totalPages)

  if (models.length === 0) throw new Error("artificialanalysis: empty response")

  return models.map((entry) => {
    const signals = {}
    for (const [field, signal] of Object.entries(AA_SIGNALS)) {
      const value = entry.evaluations?.[field]
      if (typeof value === "number" && Number.isFinite(value)) signals[signal] = value
    }

    return {
      source: "artificialanalysis",
      externalId: entry.id,
      name: String(entry.name ?? ""),
      slug: String(entry.slug ?? ""),
      creator: String(entry.model_creator?.name ?? ""),
      releaseDate: entry.release_date ? new Date(entry.release_date) : null,
      signals,
    }
  })
}
