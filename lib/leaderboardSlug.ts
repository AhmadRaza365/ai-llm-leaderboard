/**
 * The site grew two spellings for the same board: a URL-safe form used by the
 * sitemap and page metadata (`cpp`, `chinese-simplified`) and a display form
 * held in the model data (`C++`, `Chinese (Simplified)`).
 *
 * Only the canonical form is a real URL. Everything else redirects to it, so a
 * board has exactly one address and link equity is not split between two.
 */
const CANONICAL_ALIASES: Record<string, string> = {
  "c++": "cpp",
  "c#": "csharp",
  "chinese (simplified)": "chinese-simplified",
  "chinese (traditional)": "chinese-traditional",
}

/** `decodeURIComponent` throws on malformed escapes; a slug is not worth it. */
export const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value ?? "")
  } catch {
    return value ?? ""
  }
}

/** Any spelling of a board → its one canonical URL slug. */
export const toCanonicalSlug = (slug: string) => {
  const decoded = safeDecode(slug).trim().toLowerCase()

  const alias = CANONICAL_ALIASES[decoded]
  if (alias) return alias

  return decoded.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}

/**
 * The `type` a ranking is stored under. Rankings are keyed by the decoded,
 * lowercased display name, so `C++` is stored as `c++` and `C%23` as `c#`.
 * Lookups are case-insensitive, but normalising here keeps it explicit.
 */
export const toRankingKeyword = (categorySlug: string) =>
  safeDecode(categorySlug).trim().toLowerCase()

export const leaderboardHref = (slug: string) =>
  `/leaderboards/${toCanonicalSlug(slug)}`
