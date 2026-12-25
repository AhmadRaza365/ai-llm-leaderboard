import {
  CATEGORIES,
  NATURAL_LANGUAGES,
  PROGRAMMING_LANGUAGES,
} from "@/data/Categories"
import { toCanonicalSlug, toRankingKeyword } from "@/lib/leaderboardSlug"

type Option = { name: string; slug: string }

const findOption = (options: Option[], canonicalSlug: string) =>
  options.find((option) => toCanonicalSlug(option.slug) === canonicalSlug)

/**
 * Resolves any spelling of a board URL to the ranking it should show.
 *
 * Matching happens on canonical slugs, so `/leaderboards/cpp` and
 * `/leaderboards/C++` resolve to the same board instead of one of them quietly
 * querying a ranking type that does not exist and rendering an empty page.
 */
export const getLeaderboardType = (slug: string) => {
  const canonicalSlug = toCanonicalSlug(slug)

  if (canonicalSlug === "use-cases") {
    return {
      boardType: "use-case",
      keyword: "academia",
      optionName: "Academia",
    }
  }

  if (canonicalSlug === "natural-languages") {
    return {
      boardType: "natural-languages",
      keyword: "english",
      optionName: "English",
    }
  }

  if (canonicalSlug === "programming-languages") {
    return {
      boardType: "programming-languages",
      keyword: "javascript",
      optionName: "Javascript",
    }
  }

  if (canonicalSlug === "top-usage" || canonicalSlug === "general") {
    // These two URLs used to render a usage ranking. Usage data is no longer
    // collected, and a board must not claim a measurement it does not have, so
    // they now show the overall performance board.
    return {
      boardType: "top-usage",
      keyword: "overall",
      optionName: "",
    }
  }

  const categoryOption = findOption(CATEGORIES, canonicalSlug)

  if (categoryOption) {
    return {
      boardType: "use-case",
      keyword: toRankingKeyword(categoryOption.slug),
      optionName: categoryOption.name,
    }
  }

  const naturalLanguage = findOption(NATURAL_LANGUAGES, canonicalSlug)

  if (naturalLanguage) {
    return {
      boardType: "natural-languages",
      keyword: toRankingKeyword(naturalLanguage.slug),
      optionName: naturalLanguage.name,
    }
  }

  const programmingLanguage = findOption(PROGRAMMING_LANGUAGES, canonicalSlug)

  if (programmingLanguage) {
    return {
      boardType: "programming-languages",
      keyword: toRankingKeyword(programmingLanguage.slug),
      optionName: programmingLanguage.name,
    }
  }

  return {
    boardType: "use-case",
    keyword: canonicalSlug,
    optionName: canonicalSlug,
  }
}
