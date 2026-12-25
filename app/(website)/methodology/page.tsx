import Link from "next/link"
import type { Metadata } from "next"
import JsonLd from "@/components/JsonLd"
import { SITE_DATA } from "@/data/SiteData"
import { breadcrumbSchema, graph, webPageSchema } from "@/lib/schema"

export const metadata: Metadata = {
  title: "Ranking Methodology | How These LLM Rankings Are Built",
  description:
    "Every ranking on this site is rebuilt daily from published benchmarks: Artificial Analysis indices, LiveBench suites and the Aider polyglot leaderboard. Here are the sources, the weights and the rules.",
  alternates: { canonical: "/methodology" },
}

const methodologyJsonLd = graph(
  webPageSchema({
    path: "/methodology",
    name: "Ranking Methodology",
    description: `How ${SITE_DATA.name} ranks language models.`,
  }),
  breadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Methodology", path: "/methodology" },
  ])
)

const WEIGHTS: { board: string; weights: string }[] = [
  { board: "Overall", weights: "Intelligence 0.40 · LiveBench overall 0.25 · reasoning 0.10 · coding 0.10 · language 0.075 · instruction following 0.075" },
  { board: "Programming", weights: "Agentic coding 0.30 · Aider polyglot 0.25 · LiveBench coding 0.25 · reasoning 0.10 · Intelligence 0.10" },
  { board: "Legal", weights: "Legal Index 0.55 · Intelligence 0.25 · reasoning 0.10 · language 0.10" },
  { board: "Finance", weights: "Finance & Accounting Index 0.50 · Intelligence 0.25 · data analysis 0.15 · mathematics 0.10" },
  { board: "Health", weights: "Healthcare & Medical Index 0.55 · Intelligence 0.25 · reasoning 0.20" },
  { board: "Science", weights: "Engineering Index 0.30 · mathematics 0.25 · reasoning 0.25 · Intelligence 0.20" },
  { board: "Technology", weights: "Engineering Index 0.35 · Intelligence 0.25 · reasoning 0.20 · coding 0.20" },
  { board: "Marketing", weights: "Strategy & Ops Index 0.30 · Intelligence 0.30 · language 0.20 · instruction following 0.10 · reasoning 0.10" },
  { board: "SEO", weights: "Strategy & Ops Index 0.30 · Intelligence 0.30 · data analysis 0.20 · language 0.20" },
  { board: "Translation", weights: "Language 0.40 · Intelligence 0.30 · instruction following 0.15 · reasoning 0.15" },
  { board: "Academia", weights: "Intelligence 0.40 · reasoning 0.25 · mathematics 0.20 · instruction following 0.15" },
  { board: "Trivia", weights: "Intelligence 0.40 · reasoning 0.30 · data analysis 0.15 · language 0.15" },
  { board: "Roleplay", weights: "Intelligence 0.35 · language 0.30 · instruction following 0.20 · reasoning 0.15" },
  { board: "Python / JavaScript / TypeScript", weights: "LiveBench per-language suite 0.50 · agentic coding 0.20 · Aider 0.20 · coding 0.10" },
  { board: "Other programming languages", weights: "Agentic coding 0.35 · coding 0.30 · Aider 0.20 · reasoning 0.15 (labelled coding-proxy)" },
  { board: "Natural languages", weights: "Intelligence 0.50 · language 0.30 · instruction following 0.20 (labelled multilingual-proxy unless a dedicated benchmark is available)" },
]

function MethodologyPage() {
  return (
    <main className="container mx-auto max-w-4xl px-5 py-24 lg:px-6">
      <JsonLd data={methodologyJsonLd} />
      <article className="prose prose-slate lg:prose-lg prose-headings:text-foreground prose-p:text-foreground prose-a:text-primary prose-li:text-foreground prose-table:text-foreground">
        <h1>Ranking methodology</h1>
        <p className="text-lg">
          Every board on this site is rebuilt from published benchmark results
          by an automated pipeline that runs daily. Nothing is ordered by how
          popular a model is: token volume, request counts and provider
          marketing play no part in a position.
        </p>

        <h2>Where the numbers come from</h2>
        <ul>
          <li>
            <strong>Artificial Analysis</strong> — the Intelligence Index and the
            six Capability Indexes (legal, finance &amp; accounting, healthcare
            &amp; medical, engineering, economics, strategy &amp; ops), pulled
            from their documented Data API.
          </li>
          <li>
            <strong>LiveBench</strong> — per-suite scores for reasoning, coding,
            agentic coding, mathematics, data analysis, language and instruction
            following.
          </li>
          <li>
            <strong>Aider Polyglot</strong> — agentic code-editing pass rate on
            real tasks across six languages.
          </li>
          <li>
            <strong>OpenRouter</strong> — the model catalogue: names, providers,
            context windows, pricing and release dates. Used for identity only,
            never as a score.
          </li>
        </ul>

        <h2>How a score is calculated</h2>
        <p>
          Benchmarks are not on a shared scale — a percentage, a composite index
          and an Elo cannot be averaged as they are. So each measurement is first
          converted to a <strong>percentile</strong> across every model that
          source has measured. A board score is then the weighted mean of those
          percentiles:
        </p>
        <p>
          <code>score = Σ(weight × percentile) ÷ Σ(weight)</code>
        </p>
        <p>
          The score printed next to a model is that value out of 100. It is a
          relative measure: 100 means the best measured model on that board, not
          a perfect model.
        </p>

        <h2>Rules that stop thin data winning</h2>
        <ul>
          <li>
            <strong>Coverage.</strong> A model must have at least half of a
            board&apos;s benchmark set, and at least two measurements, to appear
            on that board. Otherwise a single strong result on one benchmark
            would put it ahead of models with a complete record.
          </li>
          <li>
            <strong>Named fallbacks.</strong> If a board&apos;s dedicated
            benchmark is unavailable, the board says so in its own description
            and falls back to general performance. It never claims a legal or
            medical evaluation it is not using.
          </li>
          <li>
            <strong>Labelled proxies.</strong> Boards without a dedicated
            public benchmark (most natural languages, most programming
            languages, roleplay) are marked as proxies on the page.
          </li>
        </ul>

        <h2>Weights per board</h2>
        <p>
          Weights are fixed and versioned in the pipeline; every ranking stores
          the weights it used, so a position can be reproduced later.
        </p>
        <table>
          <thead>
            <tr>
              <th>Board</th>
              <th>Weights</th>
            </tr>
          </thead>
          <tbody>
            {WEIGHTS.map((row) => (
              <tr key={row.board}>
                <td>{row.board}</td>
                <td>{row.weights}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Freshness</h2>
        <p>
          The pipeline runs every day. The date shown on each board comes from
          the ranking data itself, and each run keeps a dated snapshot, so a
          change in position can be traced to the day and the source that caused
          it.
        </p>

        <h2>Attribution</h2>
        <p>
          Benchmark data is published by{" "}
          <Link href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">
            Artificial Analysis
          </Link>
          ,{" "}
          <Link href="https://livebench.ai" target="_blank" rel="noopener noreferrer">
            LiveBench
          </Link>{" "}
          and{" "}
          <Link href="https://aider.chat/docs/leaderboards/" target="_blank" rel="noopener noreferrer">
            Aider
          </Link>
          ; the model catalogue comes from{" "}
          <Link href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer">
            OpenRouter
          </Link>
          . Errors in the join between a benchmark entry and a model are ours, not
          theirs —{" "}
          <Link href="/contact">tell us</Link> and we will fix the data.
        </p>
      </article>
    </main>
  )
}

export default MethodologyPage
