/**
 * Model names are the hardest part of this pipeline. The same model is
 * "Anthropic: Claude Opus 4.5" on OpenRouter, "Claude Opus 4.5" on Artificial
 * Analysis and "claude-opus-4-5-20251101-thinking-64k-high-effort" on
 * LiveBench. Matching has to be deterministic and auditable, because a wrong
 * join silently ranks the wrong model.
 */

/** Words that describe a deployment flavour, not a different model. */
const NOISE_TOKENS = new Set([
  "free",
  "preview",
  "latest",
  "beta",
  "experimental",
  "exp",
  "instruct",
  "chat",
  "thinking",
  "reasoning",
  "high",
  "low",
  "medium",
  "effort",
  "extended",
  "max",
  "turbo",
  "nc",
  "it",
  // Reasoning / serving modes, not models.
  "auto",
  "xhigh",
  "nothinking",
  "nonthinking",
  "nostream",
  "default",
  "balanced",
])

const VENDOR_ALIASES = {
  anthropic: "anthropic",
  openai: "openai",
  google: "google",
  googlegemini: "google",
  deepseek: "deepseek",
  "deepseekai": "deepseek",
  meta: "meta",
  "meta-llama": "meta",
  metallama: "meta",
  "x-ai": "xai",
  xai: "xai",
  "x.ai": "xai",
  mistralai: "mistral",
  mistral: "mistral",
  qwen: "qwen",
  alibaba: "qwen",
  moonshotai: "moonshot",
  moonshot: "moonshot",
  "z-ai": "zai",
  zai: "zai",
  zhipu: "zai",
  tencent: "tencent",
  nvidia: "nvidia",
  cohere: "cohere",
  microsoft: "microsoft",
  xiaomi: "xiaomi",
  amazon: "amazon",
  minimax: "minimax",
  baidu: "baidu",
  bytedance: "bytedance",
  nvidia_nim: "nvidia",
}

export const lower = (value) => (value ?? "").toString().trim().toLowerCase()

export const normalizeVendor = (value) => {
  const key = lower(value).replace(/\s+/g, "")
  return VENDOR_ALIASES[key] ?? key
}

/**
 * Reduce a display name to a comparable key:
 * vendor stripped, dots/slashes/dashes unified, dates and flavour words gone.
 */
export function coreKey(name) {
  if (!name) return ""

  let value = lower(name)

  // "Anthropic: Claude Opus 4.5" / "anthropic/claude-opus-4.5" -> drop vendor
  value = value.replace(/^[a-z0-9 ._-]+[:\/]/, " ")

  // Dates: 20251101, 2025-11-01, 11-2025
  value = value.replace(/\b(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})\b/g, " ")
  value = value.replace(/\b(20\d{2})[-_.](\d{2})\b/g, " ")
  value = value.replace(/\b\d{2}[-_.](20\d{2})\b/g, " ")

  // Version separators: 4.5 and 4-5 and 4_5 are the same model generation
  value = value.replace(/(\d)[._](\d)/g, "$1-$2")

  value = value.replace(/[^a-z0-9\-]+/g, "-")

  const tokens = value
    .split("-")
    .filter(Boolean)
    .filter((token) => !NOISE_TOKENS.has(token))
    .filter((token) => !/^\d{8}$/.test(token))

  // Collapse a repeated word ("qwen-qwen3" -> "qwen-3", "deepseek-deepseek-v4"
  // -> "deepseek-v4"). Numbers are never collapsed: "gpt-5-5" is 5.5, not 5.
  const deduped = tokens.filter(
    (token, index) => !(index > 0 && token === tokens[index - 1] && !/^\d+$/.test(token))
  )

  return deduped.join("-")
}

/** Leading family token, used to stop "opus" from matching "sonnet". */
export const familyOf = (key) => key.split("-")[0] ?? ""

/**
 * Conservative identity key: vendor prefix and punctuation removed, everything
 * else kept.
 *
 * `coreKey()` is deliberately aggressive — it drops "free", "preview", "batch"
 * and dates so benchmark rows can be joined to catalogue entries. That is wrong
 * for deciding whether two *catalogue* documents are the same model: "GLM 5.3
 * (free)" and "GLM 5.3" are two different endpoints and must not be merged.
 */
export function strictKey(name) {
  if (!name) return ""

  return lower(name)
    .replace(/^[a-z0-9 ._-]+[:\/]/, " ")
    // Symbols that distinguish models must survive: "Command A" and
    // "Command A+" are different models, and so are C++ and C.
    .replace(/\+/g, "plus")
    .replace(/#/g, "sharp")
    .replace(/[^a-z0-9]+/g, "")
}

export function levenshtein(a, b) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)

  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost)
    }
    previous = current
  }

  return previous[b.length]
}

export const similarity = (a, b) => {
  const longest = Math.max(a.length, b.length)
  if (!longest) return 0
  return 1 - levenshtein(a, b) / longest
}

/**
 * `data/Categories.ts` is the single source of truth for which boards exist.
 * The scripts are plain ESM so they cannot import it; parsing the literal keeps
 * one list instead of a second one that drifts. A shape change fails loudly
 * here rather than silently publishing fewer boards.
 */
export function parseBoardsFile(source) {
  const sections = {
    CATEGORIES: 0,
    NATURAL_LANGUAGES: 0,
    PROGRAMMING_LANGUAGES: 0,
  }

  const boards = []

  for (const match of source.matchAll(/export const (CATEGORIES|NATURAL_LANGUAGES|PROGRAMMING_LANGUAGES)\s*=\s*\[([\s\S]*?)\n\]/g)) {
    const [, section, body] = match

    for (const pair of body.matchAll(/name:\s*"([^"]+)"\s*,\s*slug:\s*"([^"]+)"/g)) {
      boards.push({ section, name: pair[1], slug: pair[2] })
      sections[section] += 1
    }
  }

  // Hard floor: if the file is restructured, this fails instead of quietly
  // producing a smaller board set.
  if (sections.CATEGORIES < 10 || sections.NATURAL_LANGUAGES < 40 || sections.PROGRAMMING_LANGUAGES < 10) {
    throw new Error(
      `Unable to parse boards from data/Categories.ts (categories=${sections.CATEGORIES}, languages=${sections.NATURAL_LANGUAGES}, programming=${sections.PROGRAMMING_LANGUAGES})`
    )
  }

  return boards
}
