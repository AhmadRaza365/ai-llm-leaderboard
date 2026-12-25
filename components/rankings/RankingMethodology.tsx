import Link from "next/link"
import SectionShell from "@/components/shared/SectionShell"

/**
 * States how the boards are assembled. Every claim here is checkable from the
 * site itself: the model directory powers the cards, positions come from the
 * stored ranking, and the freshness date comes from the ranking data.
 */
const METHODOLOGY = [
  {
    title: "Ranked on measurements, not popularity",
    body: "Every position comes from published benchmark results: Artificial Analysis indices, LiveBench suites and the Aider polyglot leaderboard. How many tokens a model serves has no effect on its rank.",
  },
  {
    title: "One score, one meaning",
    body: "Each benchmark is converted to a percentile across every measured model, then weighted per board. The score shown next to a model is that weighted percentile: 100 is the best measured model on the board, 0 the weakest.",
  },
  {
    title: "Thin data does not win",
    body: "A model must have at least half of a board's benchmark set to appear on it. When a board's dedicated benchmark is unavailable the page says so instead of ranking on a substitute and calling it the real thing.",
  },
  {
    title: "Freshness you can verify",
    body: "The pipeline rebuilds every board from source data every day. The date on each board comes from the ranking itself, not from when the page was built, and each run stores a snapshot you can diff against the last.",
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
        Benchmark data from{" "}
        <Link
          href="https://artificialanalysis.ai/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          Artificial Analysis
        </Link>
        ,{" "}
        <Link
          href="https://livebench.ai"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          LiveBench
        </Link>{" "}
        and{" "}
        <Link
          href="https://aider.chat/docs/leaderboards/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          Aider
        </Link>
        . Full weights, coverage rules and their history are on the{" "}
        <Link href="/methodology" className="text-primary hover:underline">
          methodology page
        </Link>
        , and every ranking stores the weights it used.
      </p>

      <p className="mt-3 text-sm text-muted-foreground">
        Spotted something that does not look right?{" "}
        <Link href="/contact" className="text-primary hover:underline">
          Tell us about it
        </Link>{" "}
        and we will correct it.
      </p>
    </SectionShell>
  )
}
