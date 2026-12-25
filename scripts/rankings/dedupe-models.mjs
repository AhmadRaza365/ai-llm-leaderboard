#!/usr/bin/env node
/**
 * Removes duplicate model documents from the directory.
 *
 * The first automated refresh inserted a second copy of every model because the
 * existing documents used the old scraper's naming ("Anthropic: Claude Opus
 * 4.6" / "anthropic-claude-opus-4-6") and the match was exact. Identity matching
 * is fixed, but the copies are already in the database — this cleans them up.
 *
 *   node scripts/rankings/dedupe-models.mjs            # report only
 *   node scripts/rankings/dedupe-models.mjs --apply    # delete the extras
 *
 * The keeper is the document a ranking actually points at (so board pages keep
 * rendering), falling back to the oldest copy — the one the old scraper created
 * and the one that carries the CDN image.
 */
import process from "node:process"
import { MongoClient, ObjectId } from "mongodb"
import { strictKey } from "./lib/text.mjs"

const MODELS = "llmmodels"
const RANKINGS = "rankings"

const args = new Map(
  process.argv
    .slice(2)
    .filter((arg) => arg.startsWith("--"))
    .map((arg) => {
      const [key, ...rest] = arg.replace(/^--/, "").split("=")
      return [key, rest.length ? rest.join("=") : "true"]
    })
)

const apply = args.get("apply") === "true"
const uri = args.get("db") ?? process.env.NEXT_MONGO_URI
const dbName = args.get("db-name") ?? process.env.NEXT_MONGO_DB_NAME

if (!uri) {
  console.error("NEXT_MONGO_URI is not set")
  process.exit(1)
}

const client = await MongoClient.connect(uri, { serverSelectionTimeoutMS: 15_000 })
const db = client.db(dbName)

try {
  const models = await db
    .collection(MODELS)
    .find({}, { projection: { name: 1, slug: 1, author: 1, createdAt: 1, image: 1, sources: 1 } })
    .toArray()

  // Every model id the *live* ranking points at must survive, or the board
  // renders a card with no model behind it. Only the newest document per type
  // counts: older ranking documents reference model ids that were replaced, and
  // treating those as "referenced" made the keeper a legacy row whose id no
  // live board uses — deleting the record the site actually needs.
  const liveRankings = new Map()

  for (const ranking of await db
    .collection(RANKINGS)
    .find({}, { projection: { type: 1, ranks: 1, createdAt: 1 } })
    .toArray()) {
    const key = String(ranking.type ?? "").toLowerCase()
    const current = liveRankings.get(key)
    if (!current || new Date(ranking.createdAt ?? 0) > new Date(current.createdAt ?? 0)) {
      liveRankings.set(key, ranking)
    }
  }

  const referenced = new Set()
  for (const ranking of liveRankings.values()) {
    for (const rank of ranking.ranks ?? []) {
      if (rank?.model) referenced.add(String(rank.model))
    }
  }

  const groups = new Map()

  for (const model of models) {
    const key = `${strictKey(model.name)}|${String(model.author ?? "").toLowerCase()}`
    if (!key || key === "|") continue
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(model)
  }

  const pickKeeper = (docs) =>
    docs.find((doc) => referenced.has(String(doc._id))) ??
    // Prefer the record the pipeline manages (it carries the catalogue slug,
    // name and description) over the old scraper's copy, whose CDN image is
    // moved across below.
    docs.find((doc) => doc.sources?.openrouter) ??
    [...docs].sort((a, b) => new Date(a.createdAt ?? 0) - new Date(b.createdAt ?? 0))[0]

  const duplicates = [...groups.entries()].filter(([, docs]) => docs.length > 1)
  let toDelete = 0

  for (const [key, docs] of duplicates) {
    const keeper = pickKeeper(docs)

    const extras = docs.filter((doc) => String(doc._id) !== String(keeper._id))
    toDelete += extras.length

    if (duplicates.length <= 20) {
      console.log(`${key}: keep ${keeper.name} (${keeper._id}), drop ${extras.map((doc) => doc._id).join(", ")}`)
    }
  }

  console.log(
    `models=${models.length} groups=${groups.size} duplicateGroups=${duplicates.length} extras=${toDelete} referenced=${referenced.size}`
  )

  if (!apply) {
    console.log("report only — re-run with --apply to delete the extras")
  } else if (toDelete > 0) {
    const ids = []

    for (const [, docs] of duplicates) {
      const keeper = pickKeeper(docs)

      const extras = docs.filter((doc) => String(doc._id) !== String(keeper._id))

      // The old scraper's record carries the CDN image; the copy the refresh
      // created does not. Move it across before dropping the old record, or the
      // card silently falls back to the placeholder icon.
      if (!keeper.image) {
        const withImage = extras.find((doc) => doc.image)
        if (withImage) {
          await db.collection(MODELS).updateOne({ _id: keeper._id }, { $set: { image: withImage.image } })
        }
      }

      ids.push(...extras.map((doc) => new ObjectId(doc._id)))
    }

    const result = await db.collection(MODELS).deleteMany({ _id: { $in: ids } })
    console.log(`deleted ${result.deletedCount} duplicate model documents`)
  }
} finally {
  await client.close()
}
