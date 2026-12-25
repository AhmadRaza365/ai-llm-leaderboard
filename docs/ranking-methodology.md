# How the rankings are built

Every board on this site is recomputed from **measured benchmark performance**
by a scripted pipeline (`scripts/rankings/`), run daily by
`.github/workflows/refresh-rankings.yml`. Nothing is ranked by token volume,
request count or popularity.

The previous version of the site ranked models by OpenRouter usage. That
answered "what are people calling", which is not the question a leaderboard
claims to answer — a cheap model with a free tier can top a usage chart while
being worse than its neighbours on every evaluation. This pipeline replaced
that with benchmark scores and, just as importantly, made every position
traceable to a named source.

## Sources

| Source | What it supplies | Access | Required |
| --- | --- | --- | --- |
| [OpenRouter Models API](https://openrouter.ai/api/v1/models) | The model catalogue: name, provider, context window, pricing, release date, modalities | Keyless | Yes |
| [LiveBench](https://livebench.ai) | Per-suite scores: reasoning, coding, agentic coding, mathematics, data analysis, language, instruction following, plus per-language coding columns | Keyless static CSVs per release | Yes |
| [Aider Polyglot](https://aider.chat/docs/leaderboards/) | Agentic code editing pass rate across six languages | Keyless YAML in the Aider repo | Optional |
| [Artificial Analysis Data API](https://artificialanalysis.ai/data-api) | Intelligence Index and the six Capability Indexes (legal, finance & accounting, healthcare & medical, engineering, economics, strategy & ops) | Free API key (`AA_API_KEY`), Free tier endpoint only | Optional |

OpenRouter is a usage catalogue, so it is used for identity, context and price —
never as a score.

## Attribution

Artificial Analysis data is used with attribution under their terms. The site
footer credits [Artificial Analysis](https://artificialanalysis.ai/), and it
must stay there while the Free-tier API feeds these boards. LiveBench
([paper](https://arxiv.org/abs/2406.19314)) and the Aider polyglot leaderboard
are also credited on the methodology page.

## Joining models across sources

The same model has three different names:

```
OpenRouter   Anthropic: Claude Opus 4.5
AA           Claude Opus 4.5
LiveBench    claude-opus-4-5-20251101-thinking-64k-high-effort
```

`lib/text.mjs` reduces each name to a core key — vendor prefix, dates, version
separators (`4.5` → `4-5`) and deployment-flavour words (`free`, `preview`,
`thinking`, `high effort`, `64k`) removed — and `lib/merge.mjs` joins on it:

1. explicit alias from `data/model-aliases.json` (keyed by OpenRouter model id,
   highest priority when present);
2. exact core key;
3. a trailing serving-mode marker only (`-max`, `-xhigh`, `-64k`, `-auto`).

There is deliberately **no fuzzy matching**. An edit-distance pass scored
`claude-opus-4-6` against `claude-opus-5-6` at 0.93 and joined them — version
digits are identity, not typos. Anything that does not match exactly is
**dropped and reported**; the run log prints how many rows each source
contributed and which rows nobody claimed, and a genuine mismatch is fixed once
in the alias file rather than guessed at every night.

## Scoring

Raw scores are not comparable across sources: an Arena Elo, a 92% on a
knowledge benchmark and a 61 on a composite index have no shared scale. So each
signal is converted to a **percentile within the measured pool**, and a board
score is the weighted mean of those percentiles over the signals that model
actually has:

```
score = Σ(weight × percentile) / Σ(weight)
```

Two rules stop thin data from producing a fake champion:

- **Coverage:** a model must carry at least 50% of the board's designed weight,
  and at least two signals, or it is not ranked on that board.
- **Fallback:** a board has a documented fallback weight set, used only when its
  dedicated source is unavailable. The ranking document records
  `methodology.usedFallback`, and the page swaps its description to say it is
  running on a weaker signal. A legal board never claims a legal benchmark it
  is not using.

Ties break deterministically (Intelligence Index percentile, then name), so two
consecutive runs never flip places.

## Board weights

`scripts/rankings/lib/boards.mjs` is the single source of truth; the table below
is generated from the same definitions.

| Board | Primary signals |
| --- | --- |
| Overall | AA Intelligence 0.40, LiveBench overall 0.25, reasoning 0.10, coding 0.10, language 0.075, instruction-following 0.075 |
| Programming | agentic coding 0.30, Aider polyglot 0.25, LiveBench coding 0.25, reasoning 0.10, AA Intelligence 0.10 |
| Legal | AA Legal Index 0.55, AA Intelligence 0.25, reasoning 0.10, language 0.10 |
| Finance | AA Finance & Accounting 0.50, AA Intelligence 0.25, data analysis 0.15, mathematics 0.10 |
| Health | AA Healthcare & Medical 0.55, AA Intelligence 0.25, reasoning 0.20 |
| Science | AA Engineering 0.30, mathematics 0.25, reasoning 0.25, AA Intelligence 0.20 |
| Technology | AA Engineering 0.35, AA Intelligence 0.25, reasoning 0.20, coding 0.20 |
| Marketing | AA Strategy & Ops 0.30, AA Intelligence 0.30, language 0.20, instruction following 0.10, reasoning 0.10 |
| SEO | AA Strategy & Ops 0.30, AA Intelligence 0.30, data analysis 0.20, language 0.20 |
| Translation | language 0.40, AA Intelligence 0.30, instruction following 0.15, reasoning 0.15 |
| Academia | AA Intelligence 0.40, reasoning 0.25, mathematics 0.20, instruction following 0.15 |
| Trivia | AA Intelligence 0.40, reasoning 0.30, data analysis 0.15, language 0.15 |
| Roleplay | AA Intelligence 0.35, language 0.30, instruction following 0.20, reasoning 0.15 |
| Python / JavaScript / TypeScript | LiveBench per-language suite 0.50, agentic coding 0.20, Aider 0.20, coding 0.10 |
| Natural languages (58) | AA Intelligence 0.50, language 0.30, instruction following 0.20 |

## What this pipeline does **not** know

Being explicit about this is the point of the rewrite — the old site's rankings
were confident about everything and informed about nothing.

- **Natural-language boards are a multilingual composite.** There is no public
  per-model, per-language score for, say, Awadhi or Limburgish. Those boards
  rank knowledge + language + instruction-following and are labelled
  `multilingual-proxy`. Where a real published benchmark exists, add its scores
  to `data/language-benchmarks.json` (keyed by OpenRouter model id); the board
  automatically switches to a language-weighted mix and loses the proxy label.
- **Programming-language boards for anything but Python, JavaScript and
  TypeScript** are the agentic-coding composite, labelled `coding-proxy`. Aider
  runs exercises in Go, Rust, C++, Java and PHP but only publishes the aggregate
  pass rate.
- **Roleplay** has no public dedicated benchmark on the Free tier. Personality
  benchmarks exist behind Artificial Analysis Pro; until then the board is a
  language/instruction-following proxy.
- **Coverage is limited by the benchmark pool, not the catalogue.** The site
  lists ~490 models; a board only ranks the models that a source has actually
  measured. Without `AA_API_KEY`, that pool is LiveBench's ~70 models, so
  recently released models can be missing from every board. Set the key.

## Running it

```bash
# compute and print, no database writes
npm run rankings:dry

# write to the database in NEXT_MONGO_URI / NEXT_MONGO_DB_NAME
npm run rankings:refresh

# one board, ten models, against a scratch database
node scripts/rankings/refresh.mjs --only=programming --limit=10 \
  --db=mongodb://127.0.0.1:27101 --db-name=alb_test
```

Flags: `--dry-run`, `--only=a,b`, `--limit=N`, `--db=`, `--db-name=`,
`--no-aa`, `--livebench-release=YYYY-MM-DD`.

Every run writes `data/rankings-history/YYYY-MM-DD.json`: the top ten of each
board, the weights used, the sources that answered and the join counts. That
file is the audit trail, and it is committed by the workflow.

## Adding a source

1. Add `scripts/rankings/sources/<name>.mjs` exporting a loader that returns rows
   of `{ source, externalId, name, signals }`, where `signals` uses the names in
   `lib/boards.mjs`.
2. Register it in `scripts/rankings/refresh.mjs` (`trySource`) and in
   `joinSources` so it is joined and reported.
3. Reference the new signal names in the boards that should use it, with a
   fallback, and document it in the table above.
