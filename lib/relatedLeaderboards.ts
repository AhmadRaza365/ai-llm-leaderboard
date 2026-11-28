import {
  CATEGORIES,
  NATURAL_LANGUAGES,
  PROGRAMMING_LANGUAGES,
} from "@/data/Categories"
import { toCanonicalSlug } from "@/lib/leaderboardSlug"

export type LeaderboardGroup =
  | "use-case"
  | "programming-language"
  | "natural-language"

export type LeaderboardLink = {
  name: string
  slug: string
  group: LeaderboardGroup
}

const GROUPS: {
  group: LeaderboardGroup
  label: string
  options: { name: string; slug: string }[]
}[] = [
  { group: "use-case", label: "use cases", options: CATEGORIES },
  {
    group: "programming-language",
    label: "programming languages",
    options: PROGRAMMING_LANGUAGES,
  },
  {
    group: "natural-language",
    label: "languages",
    options: NATURAL_LANGUAGES,
  },
]

export const getLeaderboardGroup = (slug: string): LeaderboardGroup | null => {
  const key = toCanonicalSlug(slug)

  for (const { group, options } of GROUPS) {
    if (options.some((option) => toCanonicalSlug(option.slug) === key)) {
      return group
    }
  }

  return null
}

export const getGroupLabel = (group: LeaderboardGroup) =>
  GROUPS.find((entry) => entry.group === group)?.label ?? ""

/**
 * Siblings of the current board, rotated to start just after it. Without the
 * rotation every page in a group would link to the same handful of siblings and
 * the rest of the group would stay orphaned.
 */
const linksForGroup = (
  group: LeaderboardGroup,
  currentSlug: string
): LeaderboardLink[] => {
  const options = GROUPS.find((entry) => entry.group === group)?.options ?? []
  const key = toCanonicalSlug(currentSlug)
  const currentIndex = options.findIndex(
    (option) => toCanonicalSlug(option.slug) === key
  )

  const ordered =
    currentIndex >= 0
      ? [...options.slice(currentIndex + 1), ...options.slice(0, currentIndex)]
      : options

  return ordered
    .filter((option) => toCanonicalSlug(option.slug) !== key)
    .map((option) => ({
      name: option.name,
      slug: toCanonicalSlug(option.slug),
      group,
    }))
}

/** Round-robins the groups so a mixed list does not start with 8 use cases. */
const interleave = (lists: LeaderboardLink[][]): LeaderboardLink[] => {
  const out: LeaderboardLink[] = []
  const longest = Math.max(0, ...lists.map((list) => list.length))

  for (let index = 0; index < longest; index += 1) {
    for (const list of lists) {
      if (list[index]) out.push(list[index])
    }
  }

  return out
}

/**
 * Boards a visitor is most likely to want next. Siblings from the same group
 * come first, then the list is topped up across groups so every board links
 * somewhere genuinely new.
 *
 * Slugs are canonical, so these links never rely on a redirect.
 */
export const getRelatedLeaderboards = (
  currentSlug: string,
  { limit = 8 }: { limit?: number } = {}
): LeaderboardLink[] => {
  const group = getLeaderboardGroup(currentSlug)

  if (!group) {
    // Group index pages (use-cases, top-usage, …) have no siblings to show.
    return interleave(
      GROUPS.map((entry) => linksForGroup(entry.group, currentSlug))
    ).slice(0, limit)
  }

  const siblings = linksForGroup(group, currentSlug)
  if (siblings.length >= limit) return siblings.slice(0, limit)

  const others = GROUPS.filter((entry) => entry.group !== group).flatMap(
    (entry) => linksForGroup(entry.group, currentSlug)
  )

  return [...siblings, ...others].slice(0, limit)
}
