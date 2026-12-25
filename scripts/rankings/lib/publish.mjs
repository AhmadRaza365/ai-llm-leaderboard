/**
 * Writes the computed boards into MongoDB.
 *
 * Two collections are touched, both of which the site already reads:
 *   llmmodels  — the model directory (identity, context, pricing, description)
 *   rankings   — one document per board `type`, which is what
 *                `getRankingsByKeyword()` looks up
 *
 * The site orders by `createdAt` and reads `ranks.model`, so the upsert keeps a
 * single live document per board and stamps `lastUpdated` from the run, which is
 * the date the page renders as "Last updated".
 */
import { MongoClient, ObjectId } from "mongodb"
import { strictKey } from "./text.mjs"

const MODELS = "llmmodels"
const RANKINGS = "rankings"

export const slugToKey = (value) => (value ?? "").toString().trim().toLowerCase()

const toDate = (value) => (value instanceof Date ? value : value ? new Date(value) : null)

export function connect(uri, dbName) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15_000 })
  return client.connect().then((connected) => ({ client: connected, db: connected.db(dbName) }))
}

/**
 * Model identity resolution. A model that already exists in the directory is
 * reused, never duplicated.
 *
 * The directory was populated by an earlier scraper whose names and slugs do
 * not match OpenRouter's ("Anthropic: Claude Opus 4.6" vs "Claude Opus 4.6",
 * "anthropic-claude-opus-4-6" vs "anthropic-claude-opus-4.6"), so exact string
 * matching inserted a second copy of 481 models. Keys are normalised through
 * coreKey() for the same reason the benchmark joins are.
 */
async function indexExistingModels(db) {
  const existing = await db.collection(MODELS).find({}, { projection: { name: 1, slug: 1, author: 1 } }).toArray()

  const byKey = new Map()

  const add = (key, model) => {
    if (!key) return
    const current = byKey.get(key)
    // Keep the oldest document when a model is already duplicated, so repeated
    // runs converge on the same record instead of flip-flopping.
    if (!current || (model.createdAt && current.createdAt && model.createdAt < current.createdAt)) {
      byKey.set(key, model)
    }
  }

  for (const model of existing) {
    const author = slugToKey(model.author)
    if (model.name) add(`${strictKey(model.name)}|${author}`, model)
    if (model.slug) add(`${strictKey(model.slug)}|${author}`, model)
    if (model.slug) add(slugToKey(model.slug), model)
  }

  return { byKey }
}

export async function publishModels(db, models) {
  const { byKey } = await indexExistingModels(db)

  let inserted = 0
  let updated = 0
  let adopted = 0
  const ids = new Map()

  for (const model of models) {
    const document = {
      name: model.name,
      slug: model.slug,
      author: model.author,
      authorDisplayName: model.authorDisplayName,
      contextLength: model.contextLength,
      description: model.description,
      releaseDate: toDate(model.releaseDate) ?? new Date(),
      image: model.image ?? undefined,
      inputModalities: model.inputModalities,
      outputModalities: model.outputModalities,
      pricing: {
        promptPerToken: model.promptPrice,
        completionPerToken: model.completionPrice,
      },
      sources: {
        openrouter: model.externalId,
        artificialanalysis: model.provenance?.artificialanalysis?.id ?? null,
        livebench: model.provenance?.livebench?.id ?? null,
        aider: model.provenance?.aider?.id ?? null,
      },
      scores: model.signals,
      updatedAt: new Date(),
    }

    const author = slugToKey(model.author)

    /**
     * `slug` is the unique key in this collection, so the document that owns it
     * is the canonical record and must be the one updated. Matching by name
     * first picked the legacy record instead, and writing the catalogue slug
     * onto it then collided with the duplicate that already held that slug —
     * the E11000 that kept failing the refresh.
     */
    const match =
      byKey.get(slugToKey(model.slug)) ??
      byKey.get(`${strictKey(model.name)}|${author}`) ??
      byKey.get(`${strictKey(model.slug)}|${author}`)

    if (match) {
      // `image` is owned by the CDN upload flow: never clear it from here.
      delete document.image

      try {
        await db.collection(MODELS).updateOne({ _id: match._id }, { $set: document })
        ids.set(model.externalId, match._id)
        updated += 1
      } catch (error) {
        if (error?.code !== 11000) throw error

        // Another document already holds this slug: update that one, which is
        // the record the unique index considers canonical.
        const owner = await db.collection(MODELS).findOne({ slug: document.slug })
        if (!owner) throw error

        await db.collection(MODELS).updateOne({ _id: owner._id }, { $set: document })
        ids.set(model.externalId, owner._id)
        updated += 1
        adopted += 1
      }
    } else {
      try {
        const result = await db.collection(MODELS).insertOne({
          ...document,
          createdAt: new Date(),
        })
        ids.set(model.externalId, result.insertedId)
        inserted += 1
      } catch (error) {
        /**
         * `slug` carries a unique index, and two catalogue entries can normalise
         * to the same slug ("step-3.7-flash" and "step-3.7_flash"). The record
         * with that slug is the same model, so adopt it instead of failing the
         * whole refresh — a duplicate-key error used to abort the run after the
         * models had been written but before any ranking was published.
         */
        if (error?.code !== 11000) throw error

        const existing = await db.collection(MODELS).findOne({ slug: document.slug })
        if (!existing) throw error

        delete document.image
        await db.collection(MODELS).updateOne({ _id: existing._id }, { $set: document })
        ids.set(model.externalId, existing._id)
        updated += 1
        adopted += 1
      }
    }
  }

  return { ids, inserted, updated, adopted }
}

export async function publishRankings(db, boards, ids, { source }) {
  let written = 0
  let skipped = 0
  let duplicates = 0

  for (const board of boards) {
    const ranks = []

    for (const entry of board.entries) {
      const modelId = ids.get(entry.model.externalId)
      if (!modelId) {
        skipped += 1
        continue
      }

      ranks.push({
        position: ranks.length + 1,
        model: modelId instanceof ObjectId ? modelId : new ObjectId(modelId),
        score: entry.score,
        coverage: entry.coverage,
        signals: entry.signals,
      })
    }

    // A board with no rankable models is a source outage, not a result: keep
    // yesterday's document rather than publishing an empty page.
    if (ranks.length === 0) continue

    const document = {
      name: board.name,
      type: board.type,
      description: board.description,
      lastUpdated: board.lastUpdated,
      ranks,
      source,
      methodology: {
        weights: Object.fromEntries(board.weights),
        usedFallback: board.usedFallback,
        coverage: board.designCoverage,
        method: board.method,
        modelsConsidered: board.considered,
      },
    }

    /**
     * `getRankingsByKeyword()` reads the newest document per type
     * (`.sort({ createdAt: -1 })`) with a case-insensitive match, and the
     * collection accumulated several documents per type over the years — some
     * stored as "Python", some as "python". Updating an arbitrary one leaves the
     * page reading a different, older document, which is exactly how a refresh
     * can report success while most boards stay stale. So: update the document
     * the site will actually read.
     */
    const typePattern = new RegExp(`^${board.type.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")

    const existing = await db
      .collection(RANKINGS)
      .find({ type: typePattern }, { projection: { _id: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .toArray()

    if (existing.length === 0) {
      await db.collection(RANKINGS).insertOne({ ...document, createdAt: board.lastUpdated })
    } else {
      await db.collection(RANKINGS).updateOne({ _id: existing[0]._id }, { $set: document })
      duplicates += existing.length - 1
    }

    written += 1
  }

  return { written, skipped, duplicates }
}

/**
 * Boards that used to be published and are not produced by this run.
 * Reported, not deleted: a source being down should not silently remove a page.
 */
export async function staleBoards(db, producedTypes) {
  const published = await db.collection(RANKINGS).distinct("type")
  return published.filter((type) => !producedTypes.includes(type))
}
