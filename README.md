# AI LLM Leaderboard

**Real-time LLM rankings for every use case.**

Find the best AI model for **Coding**, **Arabic**, **Legal**, **Science**, **Marketing**, **Python**, **JavaScript**, and 50+ specialized categories.

---

## 🌟 Features

- **Real-time Leaderboards** – Updated daily with fresh benchmarks
- **Use Case Rankings** – Programming, Legal, Marketing, Science, SEO, Finance, Health, Roleplay & more
- **Multilingual Leaderboards** – Arabic, English, Hindi, Chinese, French, Spanish, Bengali & 40+ languages
- **Programming Language Rankings** – Python, JavaScript, TypeScript, Rust, Go, Java, C++, SQL & more
- **Model Directory** – Browse 500+ LLMs
- **Mobile Responsive** – Beautiful light and dark UI

---

## 🚀 Live Website

[Visit ai-llm-leaderboard.com](https://ai-llm-leaderboard.com)

---

## 📸 Screenshots

![Homepage](https://d2ii6cpxd47zvc.cloudfront.net/portfolio/project-images/ai-llm-leaderboard/ai-llm-leaderboard-1.webp)
![Programming Leaderboard](https://d2ii6cpxd47zvc.cloudfront.net/portfolio/project-images/ai-llm-leaderboard/ai-llm-leaderboard-2.webp)
![Arabic Leaderboard](https://d2ii6cpxd47zvc.cloudfront.net/portfolio/project-images/ai-llm-leaderboard/ai-llm-leaderboard-3.webp)

---

## 🛠️ Tech Stack

**Frontend:**

- Next.js 16 (App Router)
- React
- Tailwind CSS
- TypeScript
- ShadCN UI

**Backend:**

- Node.js + Express
- TypeScript
- MongoDB

---

## 🧑‍💻 Getting Started

### Prerequisites

- Node.js 20+
- npm / yarn / pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/ai-llm-leaderboard.git
cd ai-llm-leaderboard

# Install dependencies
npm install
```

### Run development server

```bash
npm run dev
```

### Run production server

```bash
npm run build
```

---

## 📊 How the rankings are updated

Every board is rebuilt from **measured benchmark performance** — not token
volume — by `scripts/rankings/`, scheduled daily in
`.github/workflows/refresh-rankings.yml`. Sources: OpenRouter (catalogue),
LiveBench (per-suite scores), Aider Polyglot (agentic code editing) and
Artificial Analysis (Intelligence Index + capability indexes; needs a free
`AA_API_KEY`).

```bash
npm run rankings:test      # unit tests for the join + scoring logic
npm run rankings:dry       # compute every board and print it, no DB writes
npm run rankings:refresh   # write to NEXT_MONGO_URI / NEXT_MONGO_DB_NAME
```

Each run stores `data/rankings-history/YYYY-MM-DD.json` (top ten per board, the
weights used, which sources answered) and stamps the ranking documents with the
date shown on the page.

Full method, weights and known limitations:
[docs/ranking-methodology.md](docs/ranking-methodology.md), published at
[/methodology](https://ai-llm-leaderboard.com/methodology).

Required GitHub secrets for the scheduled refresh: `NEXT_MONGO_URI`,
`NEXT_MONGO_DB_NAME`; optional `AA_API_KEY` and `NEXT_SLACK_WEBHOOK_URL`.

---

Made with ❤️ for the AI community