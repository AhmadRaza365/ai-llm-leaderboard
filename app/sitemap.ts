import { getRankingsByKeyword } from "@/actions/actions"
import {
  CATEGORIES,
  NATURAL_LANGUAGES,
  PROGRAMMING_LANGUAGES,
} from "@/data/Categories"
import { Ranking } from "@/interfaces/Ranking"
import { formatDate } from "@/lib/date"
import { toCanonicalSlug } from "@/lib/leaderboardSlug"
import { MetadataRoute } from "next"

export const dynamic = "force-dynamic"
export const fetchCache = "force-no-store"

/** Landing boards that have no entry in `data/Categories.ts`. */
const GROUP_BOARDS = [
  "use-cases",
  "natural-languages",
  "programming-languages",
  "top-usage",
  "general",
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteURL = process.env.NEXT_PUBLIC_DOMAIN_URL

  // Built from the board list rather than the metadata keys, so boards that
  // only exist in data/Categories.ts are not silently left out of the sitemap.
  const leaderboards = [
    ...new Set([
      ...[...CATEGORIES, ...NATURAL_LANGUAGES, ...PROGRAMMING_LANGUAGES].map(
        (board) => toCanonicalSlug(board.slug)
      ),
      ...GROUP_BOARDS,
    ]),
  ]

  const firstRankingRes = await getRankingsByKeyword({
    typeKeyword: "academia",
  })

  const firstRanking: Ranking = JSON.parse(firstRankingRes || "{}")

  const lastUpadted = formatDate({
    format: "YYYY-MM-DD",
    unformatedDate: firstRanking.lastUpdated,
  })

  return [
    {
      url: siteURL ?? "",
      priority: 1,
      lastModified: lastUpadted,
    },
    {
      url: `${siteURL}/models`,
      priority: 1,
      lastModified: lastUpadted,
    },
    {
      url: `${siteURL}/leaderboards`,
      priority: 1,
      lastModified: lastUpadted,
    },
    {
      url: `${siteURL}/contact`,
      priority: 0.5,
      lastModified: lastUpadted,
    },
    {
      url: `${siteURL}/methodology`,
      priority: 0.8,
      lastModified: lastUpadted,
    },
    ...leaderboards.map((category) => ({
      url: `${siteURL}/leaderboards/${category}`,
      priority: 1,
      lastModified: lastUpadted,
    })),
  ]
}
