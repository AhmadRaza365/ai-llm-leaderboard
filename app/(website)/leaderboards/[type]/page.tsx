import { getRankingsByKeyword } from "@/actions/actions"
import LeaderBoard from "@/components/rankings/LeaderBoard"
import RelatedLeaderboards from "@/components/rankings/RelatedLeaderboards"
import RankingMethodology from "@/components/rankings/RankingMethodology"
import NewsletterCta from "@/components/newsletter/NewsletterCta"
import JsonLd from "@/components/JsonLd"
import {
  CATEGORIES,
  NATURAL_LANGUAGES,
  PROGRAMMING_LANGUAGES,
} from "@/data/Categories"
import { SITE_DATA } from "@/data/SiteData"
import { Ranking } from "@/interfaces/Ranking"
import { getMetaDataForPageBySlug } from "@/lib/getMetaDataForSubPages"
import { safeDecode, toCanonicalSlug } from "@/lib/leaderboardSlug"
import { getLeaderboardType } from "@/lib/mappedLeaderboardType"
import { getLeaderboardSocialImage } from "@/lib/socialImage"
import {
  breadcrumbSchema,
  graph,
  leaderboardItemListSchema,
  webPageSchema,
} from "@/lib/schema"
import { Metadata } from "next"
import { permanentRedirect } from "next/navigation"

type Props = {
  params: Promise<{ type: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const type = (await params).type

  const canonicalSlug = toCanonicalSlug(type)
  const { meta } = getMetaDataForPageBySlug(canonicalSlug)
  const { title, description } = meta

  const socialImage = getLeaderboardSocialImage(canonicalSlug)
  const url = `${SITE_DATA.siteURL}/leaderboards/${canonicalSlug}`

  return {
    title: title,
    // Without this the page inherits the site-wide description from the root
    // layout, so all 92 boards shipped one identical <meta name="description">.
    // Google then had nothing board-specific to show, which is why boards
    // ranking at position 5-9 were earning under 1% CTR.
    description: description,
    robots: "index, follow",
    // Every spelling of a board points search engines at the one canonical URL.
    alternates: {
      canonical: `/leaderboards/${canonicalSlug}`,
    },
    openGraph: {
      images: socialImage,
      type: "website",
      title: title,
      siteName: SITE_DATA.name,
      locale: "en_US",
      description: description,
      url,
    },
    twitter: {
      card: "summary",
      creator: SITE_DATA.author,
      title: title,
      description: description,
      creatorId: SITE_DATA.socialHandle,
      images: socialImage,
      site: SITE_DATA.name,
    },
  }
}

async function UseCaseLeaderBoard({
  params,
}: {
  params: Promise<{ type: string }>
}) {
  const { type } = await params
  const decodedType = safeDecode(type)
  const canonicalSlug = toCanonicalSlug(decodedType)

  // `/leaderboards/C++`, `/leaderboards/Arabic` and friends all resolve to one
  // URL instead of serving the same board under several addresses.
  if (decodedType !== canonicalSlug) {
    permanentRedirect(`/leaderboards/${canonicalSlug}`)
  }

  const { keyword, boardType, optionName } = getLeaderboardType(canonicalSlug)
  const { meta, heading } = getMetaDataForPageBySlug(canonicalSlug)
  const { title, description } = meta

  const rankingsRes = await getRankingsByKeyword({
    typeKeyword: keyword,
  })

  const ranking: Ranking = JSON.parse(rankingsRes || "{}")

  const path = `/leaderboards/${canonicalSlug}`
  const boardName = heading || title
  const dateModified = ranking.lastUpdated
    ? new Date(ranking.lastUpdated).toISOString()
    : undefined

  const leaderboardJsonLd = graph(
    webPageSchema({
      path,
      name: title,
      description,
      dateModified,
    }),
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Leaderboards", path: "/leaderboards" },
      { name: boardName, path },
    ]),
    leaderboardItemListSchema({ ranking, path })
  )

  return (
    <main className="mt-20 min-h-svh px-5 py-10 lg:py-16">
      <JsonLd data={leaderboardJsonLd} />
      <LeaderBoard
        ranking={ranking}
        preSelectedOption={optionName}
        selectionOptions={
          boardType === "natural-languages"
            ? NATURAL_LANGUAGES
            : boardType === "programming-languages"
              ? PROGRAMMING_LANGUAGES
              : CATEGORIES
        }
        hideOptions={boardType === "top-usage"}
        title={title}
        description={description}
        lastUpdated={ranking.lastUpdated}
      />

      <RelatedLeaderboards currentSlug={decodedType} />
      <RankingMethodology />
      <NewsletterCta />
    </main>
  )
}

export default UseCaseLeaderBoard
