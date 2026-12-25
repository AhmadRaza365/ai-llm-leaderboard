import { Ranking } from "@/interfaces/Ranking"

/**
 * Says how the board in front of you was actually built.
 *
 * This exists because the failure mode of a leaderboard is not a missing score,
 * it is a confident label over the wrong benchmark. The ranking document records
 * which sources answered and whether a fallback ran, so the page can state that
 * instead of implying a domain evaluation it is not using.
 */
const SIGNAL_LABELS: Record<string, string> = {
  aa_intelligence: "Intelligence Index",
  aa_legal: "Legal Index",
  aa_finance: "Finance Index",
  aa_health: "Medical Index",
  aa_engineering: "Engineering Index",
  aa_strategy: "Strategy Index",
  aa_economics: "Economics Index",
  lb_reasoning: "reasoning",
  lb_coding: "coding",
  lb_agentic_coding: "agentic coding",
  lb_math: "mathematics",
  lb_data: "data analysis",
  lb_language: "language",
  lb_if: "instruction following",
  lb_overall: "LiveBench overall",
  lb_python: "Python coding",
  lb_javascript: "JavaScript coding",
  lb_typescript: "TypeScript coding",
  aider_polyglot: "Aider code editing",
}

export default function BoardMethodBadge({
  ranking,
  className,
}: {
  ranking: Ranking
  className?: string
}) {
  const methodology = ranking.methodology

  if (!methodology) return null

  const weights = Object.entries(methodology.weights ?? {}).sort((a, b) => b[1] - a[1])
  const primary = weights.slice(0, 3).map(([signal]) => SIGNAL_LABELS[signal] ?? signal.replace(/^lang_/, ""))

  const isProxy = methodology.method?.includes("proxy")
  const summary = primary.length > 0 ? primary.join(" · ") : "general performance"

  const text = methodology.usedFallback
    ? `Dedicated benchmark unavailable — this board currently ranks on ${summary}.`
    : isProxy
      ? `Proxy ranking — no dedicated public benchmark for this board yet, so it ranks on ${summary}.`
      : `Ranked on ${summary}.`

  return (
    <p className={className}>
      <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground">
        {text}
      </span>
    </p>
  )
}
