import Link from "next/link"
import { cn } from "@/lib/utils"
import { leaderboardHref } from "@/lib/leaderboardSlug"

/**
 * The boards that already earn organic traffic, surfaced on the landing screen
 * so a visitor can reach a ranking without scrolling or guessing a URL.
 */
const QUICK_PICKS = [
  { label: "C++", slug: "C++" },
  { label: "Rust", slug: "Rust" },
  { label: "Python", slug: "Python" },
  { label: "JavaScript", slug: "JavaScript" },
  { label: "Legal", slug: "legal" },
  { label: "Science", slug: "science" },
  { label: "Finance", slug: "finance" },
  { label: "Arabic", slug: "Arabic" },
]

export default function QuickPicks({ className }: { className?: string }) {
  return (
    <nav aria-label="Popular leaderboards" className={cn(className)}>
      <p className="text-sm text-foreground/60">Jump straight to a ranking</p>
      <ul className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {QUICK_PICKS.map((pick) => (
          <li key={pick.slug}>
            <Link
              href={leaderboardHref(pick.slug)}
              className="inline-flex items-center rounded-full border border-border/70 bg-background/40 px-4 py-1.5 text-sm text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              {pick.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
