import Link from "next/link"
import SectionShell from "@/components/shared/SectionShell"

/**
 * States how the boards are assembled. Every claim here is checkable from the
 * site itself: the model directory powers the cards, positions come from the
 * stored ranking, and the freshness date comes from the ranking data.
 */
const METHODOLOGY = [
  {
    title: "One directory behind every board",
    body: "Model names, providers, release dates and context windows all come from the same model directory, so a model looks identical on every board it appears on.",
  },
  {
    title: "Positions, not opinions",
    body: "Each board is ordered from position 1 downwards. Rank 1 is the top pick for that category, and the same ordering is used everywhere, so a rank means the same thing whichever board you open.",
  },
  {
    title: "Freshness you can verify",
    body: "Every board shows when its ranking was last recalculated. That date comes from the ranking data itself, not from when the page was built or deployed.",
  },
  {
    title: "Corrections reach a human",
    body: "If a model is missing or a position looks wrong, the contact form goes straight to us. We fix the data rather than quietly reordering the list.",
  },
]

export default function RankingMethodology({
  className,
}: {
  className?: string
}) {
  return (
    <SectionShell className={className}>
      <section className="max-w-3xl">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          How these rankings are built
        </h2>
        <p className="mt-3.5 text-base text-pretty text-muted-foreground">
          No black box. Here is exactly what a position on this site means and
          how you can check it yourself.
        </p>
      </section>

      <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {METHODOLOGY.map((item) => (
          <div key={item.title}>
            <dt className="font-medium">{item.title}</dt>
            <dd className="mt-1.5 text-sm text-pretty text-muted-foreground">
              {item.body}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-8 text-sm text-muted-foreground">
        Spotted something that does not look right?{" "}
        <Link href="/contact" className="text-primary hover:underline">
          Tell us about it
        </Link>{" "}
        and we will correct it.
      </p>
    </SectionShell>
  )
}
