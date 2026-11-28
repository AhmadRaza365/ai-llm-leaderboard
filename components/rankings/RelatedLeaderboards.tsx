import Link from "next/link"
import SectionShell from "@/components/shared/SectionShell"
import { leaderboardHref } from "@/lib/leaderboardSlug"
import {
  getGroupLabel,
  getLeaderboardGroup,
  getRelatedLeaderboards,
} from "@/lib/relatedLeaderboards"

/**
 * Internal links out of a board. Most pages on this site were only reachable
 * from the navbar or the footer, which is a lot of crawlable pages with almost
 * no internal links pointing at them.
 */
export default function RelatedLeaderboards({
  currentSlug,
  className,
}: {
  currentSlug: string
  className?: string
}) {
  const related = getRelatedLeaderboards(currentSlug)
  if (related.length === 0) return null

  const group = getLeaderboardGroup(currentSlug)
  const heading = group
    ? `More ${getGroupLabel(group)}`
    : "Browse other leaderboards"

  return (
    <SectionShell className={className}>
      <nav aria-labelledby="related-leaderboards">
        <h2
          id="related-leaderboards"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          {heading}
        </h2>
        <ul className="mt-6 flex flex-wrap gap-2">
          {related.map((link) => (
            <li key={link.slug}>
              <Link
                href={leaderboardHref(link.slug)}
                className="inline-flex items-center rounded-full border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
              >
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </SectionShell>
  )
}
