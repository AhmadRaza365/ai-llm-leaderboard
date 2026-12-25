/**
 * Board definitions: which measured signals make up each ranking.
 *
 * Rules this file encodes:
 * - A board only uses a dedicated benchmark when one exists for that domain.
 *   "Legal" is the Artificial Analysis Legal Index, not a general chat score
 *   with a legal label on it.
 * - Every board has a documented fallback for when its dedicated source is
 *   unavailable, so the site degrades to a weaker-but-honest ranking instead of
 *   showing a usage list or an empty page.
 * - Weights sum to 1; scoring renormalises over whatever the model actually has
 *   and records the coverage, so a model with thin data cannot win by default.
 */

/** Percentile-weighted category boards. */
export const CATEGORY_BOARDS = {
  programming: {
    signals: [["lb_agentic_coding", 0.3], ["aider_polyglot", 0.25], ["lb_coding", 0.25], ["lb_reasoning", 0.1], ["aa_intelligence", 0.1]],
    fallback: [["lb_coding", 0.4], ["lb_reasoning", 0.3], ["aa_intelligence", 0.3]],
  },
  roleplay: {
    signals: [["aa_intelligence", 0.35], ["lb_language", 0.3], ["lb_if", 0.2], ["lb_reasoning", 0.15]],
    fallback: [["lb_language", 0.4], ["aa_intelligence", 0.6]],
  },
  marketing: {
    signals: [["aa_strategy", 0.3], ["aa_intelligence", 0.3], ["lb_language", 0.2], ["lb_if", 0.1], ["lb_reasoning", 0.1]],
    fallback: [["aa_intelligence", 0.45], ["lb_language", 0.35], ["lb_if", 0.2]],
  },
  seo: {
    signals: [["aa_strategy", 0.3], ["aa_intelligence", 0.3], ["lb_data", 0.2], ["lb_language", 0.2]],
    fallback: [["aa_intelligence", 0.45], ["lb_data", 0.3], ["lb_language", 0.25]],
  },
  technology: {
    signals: [["aa_engineering", 0.35], ["aa_intelligence", 0.25], ["lb_reasoning", 0.2], ["lb_coding", 0.2]],
    fallback: [["lb_reasoning", 0.4], ["lb_coding", 0.3], ["aa_intelligence", 0.3]],
  },
  science: {
    signals: [["aa_engineering", 0.3], ["lb_math", 0.25], ["lb_reasoning", 0.25], ["aa_intelligence", 0.2]],
    fallback: [["lb_math", 0.4], ["lb_reasoning", 0.35], ["aa_intelligence", 0.25]],
  },
  translation: {
    signals: [["lb_language", 0.4], ["aa_intelligence", 0.3], ["lb_if", 0.15], ["lb_reasoning", 0.15]],
    fallback: [["lb_language", 0.6], ["lb_if", 0.4]],
  },
  legal: {
    signals: [["aa_legal", 0.55], ["aa_intelligence", 0.25], ["lb_reasoning", 0.1], ["lb_language", 0.1]],
    fallback: [["aa_intelligence", 0.45], ["lb_reasoning", 0.3], ["lb_language", 0.25]],
  },
  finance: {
    signals: [["aa_finance", 0.5], ["aa_intelligence", 0.25], ["lb_data", 0.15], ["lb_math", 0.1]],
    fallback: [["aa_intelligence", 0.4], ["lb_data", 0.3], ["lb_math", 0.3]],
  },
  health: {
    signals: [["aa_health", 0.55], ["aa_intelligence", 0.25], ["lb_reasoning", 0.2]],
    fallback: [["aa_intelligence", 0.45], ["lb_reasoning", 0.35], ["lb_language", 0.2]],
  },
  trivia: {
    signals: [["aa_intelligence", 0.4], ["lb_reasoning", 0.3], ["lb_data", 0.15], ["lb_language", 0.15]],
    fallback: [["lb_reasoning", 0.45], ["aa_intelligence", 0.55]],
  },
  academia: {
    signals: [["aa_intelligence", 0.4], ["lb_reasoning", 0.25], ["lb_math", 0.2], ["lb_if", 0.15]],
    fallback: [["lb_math", 0.35], ["lb_reasoning", 0.35], ["aa_intelligence", 0.3]],
  },
}

/** "Best overall" board — the honest replacement for a usage ranking. */
export const OVERALL_BOARD = {
  signals: [
    ["aa_intelligence", 0.5],
    ["lb_overall", 0.2],
    ["lb_reasoning", 0.1],
    ["lb_coding", 0.1],
    ["lb_language", 0.05],
    ["lb_if", 0.05],
  ],
  fallback: [["lb_overall", 0.5], ["lb_reasoning", 0.3], ["lb_coding", 0.2]],
  /**
   * One signal is enough here. The Intelligence Index is itself a composite of
   * many evaluations, and requiring two signals silently limited this board to
   * the ~58 models LiveBench has measured — the newest models, which only
   * Artificial Analysis covers, were missing from the flagship board while
   * appearing on the domain boards.
   */
  minSignals: 1,
}

/**
 * Programming-language boards. Only Python, JavaScript and TypeScript have
 * per-language LiveBench columns, so the rest use the agentic-coding composite
 * and say so in the methodology page.
 */
export const PROGRAMMING_SUITE = {
  python: {
    signals: [["lb_python", 0.5], ["lb_agentic_coding", 0.2], ["aider_polyglot", 0.2], ["lb_coding", 0.1]],
    fallback: [["lb_agentic_coding", 0.5], ["aider_polyglot", 0.3], ["lb_coding", 0.2]],
  },
  javascript: {
    signals: [["lb_javascript", 0.5], ["lb_agentic_coding", 0.2], ["aider_polyglot", 0.2], ["lb_coding", 0.1]],
    fallback: [["lb_agentic_coding", 0.5], ["aider_polyglot", 0.3], ["lb_coding", 0.2]],
  },
  typescript: {
    signals: [["lb_typescript", 0.5], ["lb_agentic_coding", 0.2], ["aider_polyglot", 0.2], ["lb_coding", 0.1]],
    fallback: [["lb_agentic_coding", 0.5], ["aider_polyglot", 0.3], ["lb_coding", 0.2]],
  },
}

export const PROGRAMMING_FALLBACK = {
  signals: [["lb_agentic_coding", 0.35], ["lb_coding", 0.3], ["aider_polyglot", 0.2], ["lb_reasoning", 0.15]],
  fallback: [["lb_coding", 0.45], ["lb_reasoning", 0.35], ["aa_intelligence", 0.2]],
}

/**
 * Natural-language boards. No public per-model, per-language score exists for
 * most of these languages, so the base is a multilingual composite
 * (knowledge + language suite + instruction following) and any language with
 * published benchmark scores layered on from `data/language-benchmarks.json`.
 */
export const LANGUAGE_BOARD = {
  signals: [["aa_intelligence", 0.5], ["lb_language", 0.3], ["lb_if", 0.2]],
  fallback: [["lb_language", 0.6], ["lb_if", 0.4]],
}

/** Languages with a published dedicated benchmark, used to override the default. */
export const LANGUAGE_OVERRIDES = {
  arabic: [["lang_arabic", 0.45], ["aa_intelligence", 0.3], ["lb_language", 0.25]],
  "chinese (simplified)": [["lang_chinese", 0.45], ["aa_intelligence", 0.3], ["lb_language", 0.25]],
  "chinese (traditional)": [["lang_chinese-traditional", 0.45], ["aa_intelligence", 0.3], ["lb_language", 0.25]],
  cantonese: [["lang_cantonese", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  japanese: [["lang_japanese", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  korean: [["lang_korean", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  hindi: [["lang_hindi", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  bengali: [["lang_bengali", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  tamil: [["lang_tamil", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  thai: [["lang_thai", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  vietnamese: [["lang_vietnamese", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  indonesian: [["lang_indonesian", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  malay: [["lang_malay", 0.4], ["aa_intelligence", 0.35], ["lb_language", 0.25]],
  spanish: [["lang_spanish", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  french: [["lang_french", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  german: [["lang_german", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  italian: [["lang_italian", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  portuguese: [["lang_portuguese", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  dutch: [["lang_dutch", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  polish: [["lang_polish", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  russian: [["lang_russian", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  ukrainian: [["lang_ukrainian", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  czech: [["lang_czech", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  turkish: [["lang_turkish", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  hebrew: [["lang_hebrew", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
  swedish: [["lang_swedish", 0.35], ["aa_intelligence", 0.4], ["lb_language", 0.25]],
}

/** Board descriptions shown on the page and stored with the ranking. */
export const BOARD_DESCRIPTIONS = {
  programming:
    "Ranked on agentic code editing (Aider polyglot), LiveBench coding and agentic-coding suites, plus reasoning. Usage volume plays no part.",
  legal:
    "Ranked on the Artificial Analysis Legal Index — task-level legal evaluation — blended with general reasoning.",
  finance:
    "Ranked on the Artificial Analysis Finance & Accounting Index, blended with data analysis and quantitative reasoning.",
  health:
    "Ranked on the Artificial Analysis Healthcare & Medical Index, blended with general reasoning.",
  science:
    "Ranked on engineering and scientific-reasoning evaluations: LiveBench mathematics and reasoning with the Artificial Analysis Engineering Index.",
  default:
    "Ranked on measured benchmark performance from LiveBench, Aider and Artificial Analysis. Token usage and popularity play no part in the order.",
}

/**
 * What a board says when its dedicated benchmark is unavailable. The page must
 * not claim a legal benchmark it is not using — that is the same failure as the
 * old usage ranking, just with better manners.
 */
export const BOARD_FALLBACK_DESCRIPTIONS = {
  legal:
    "Domain benchmark currently unavailable, so this board ranks general reasoning and language performance. It is a weaker signal than a legal evaluation and is labelled as such.",
  finance:
    "Finance benchmark currently unavailable, so this board ranks general reasoning, data analysis and quantitative reasoning.",
  health:
    "Medical benchmark currently unavailable, so this board ranks general reasoning and language performance.",
  science:
    "Engineering index currently unavailable, so this board ranks LiveBench mathematics and reasoning.",
  technology:
    "Engineering index currently unavailable, so this board ranks LiveBench reasoning and coding.",
  marketing:
    "Strategy index currently unavailable, so this board ranks general reasoning, language and instruction following.",
  seo: "Strategy index currently unavailable, so this board ranks general reasoning, data analysis and language.",
  default:
    "Dedicated benchmark currently unavailable: this board ranks general benchmark performance (reasoning, coding, language).",
}
