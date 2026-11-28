import { SITE_DATA } from "@/data/SiteData"
import { Ranking } from "@/interfaces/Ranking"

/**
 * schema.org JSON-LD shared across the site.
 *
 * Entities use stable `@id` values so search engines and AI agents can join
 * them across pages instead of treating every page as a separate island. The
 * Person `@id` intentionally matches the one published on ahmadraza365.com so
 * both domains resolve to the same author entity.
 */
export const SITE_URL = (
  SITE_DATA.siteURL ?? "https://ai-llm-leaderboard.com"
).replace(/\/$/, "")

export const ids = {
  website: `${SITE_URL}/#website`,
  organization: `${SITE_URL}/#organization`,
  person: "https://ahmadraza365.com/#person",
}

export const absoluteUrl = (pathOrUrl: string) => {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`
}

export function personSchema() {
  return {
    "@type": "Person",
    "@id": ids.person,
    name: "Ahmad Raza",
    url: "https://ahmadraza365.com",
    jobTitle: "Full Stack Engineer",
    sameAs: [
      "https://github.com/AhmadRaza365",
      "https://www.linkedin.com/in/ahmadraza365",
    ],
  }
}

export function organizationSchema() {
  return {
    "@type": "Organization",
    "@id": ids.organization,
    name: SITE_DATA.name,
    url: SITE_URL,
    description: SITE_DATA.shortDescription,
    email: `mailto:${SITE_DATA.siteEmail}`,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/web-app-manifest-512x512.png"),
      width: 512,
      height: 512,
    },
    founder: { "@id": ids.person },
    publishingPrinciples: absoluteUrl("/privacy-policy"),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: SITE_DATA.siteEmail,
      url: absoluteUrl("/contact"),
      availableLanguage: "English",
    },
  }
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: SITE_URL,
    name: SITE_DATA.name,
    alternateName: "AI LLM Rankings",
    description: SITE_DATA.description,
    inLanguage: "en",
    publisher: { "@id": ids.organization },
    author: { "@id": ids.person },
  }
}

export function webPageSchema({
  path,
  name,
  description,
  type = "WebPage",
  dateModified,
}: {
  path: string
  name: string
  description?: string
  type?: "WebPage" | "CollectionPage" | "ContactPage" | "AboutPage"
  dateModified?: string
}) {
  const url = absoluteUrl(path)
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    ...(description ? { description } : {}),
    ...(dateModified ? { dateModified } : {}),
    isPartOf: { "@id": ids.website },
    inLanguage: "en",
    publisher: { "@id": ids.organization },
  }
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  const lastPath = items[items.length - 1]?.path ?? "/"
  return {
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(lastPath)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function itemListSchema({
  id,
  name,
  description,
  items,
}: {
  id: string
  name: string
  description?: string
  items: { name: string; description?: string; author?: string }[]
}) {
  return {
    "@type": "ItemList",
    "@id": id,
    name,
    ...(description ? { description } : {}),
    numberOfItems: items.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareApplication",
        name: item.name,
        ...(item.description ? { description: item.description } : {}),
        ...(item.author
          ? { author: { "@type": "Organization", name: item.author } }
          : {}),
      },
    })),
  }
}

/** Turns a leaderboard's ranked models into a machine readable ItemList. */
export function leaderboardItemListSchema({
  ranking,
  path,
}: {
  ranking: Ranking
  path: string
}) {
  const ranks = ranking.ranks ?? []

  return {
    "@type": "ItemList",
    "@id": `${absoluteUrl(path)}#ranking`,
    name: ranking.name || "LLM ranking",
    ...(ranking.description ? { description: ranking.description } : {}),
    numberOfItems: ranks.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: ranks.map((rank, index) => ({
      "@type": "ListItem",
      position: rank.position ?? index + 1,
      item: {
        "@type": "SoftwareApplication",
        name: rank.model?.name ?? "",
        ...(rank.model?.description
          ? { description: rank.model.description }
          : {}),
        ...(rank.model?.authorDisplayName
          ? {
              author: {
                "@type": "Organization",
                name: rank.model.authorDisplayName,
              },
            }
          : {}),
      },
    })),
  }
}

/** Wraps nodes in a single `@graph` document. */
export function graph(...nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes }
}
