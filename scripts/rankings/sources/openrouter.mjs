/**
 * OpenRouter model directory — free, keyless, and the widest catalogue of models
 * that are actually callable today. It is the spine of the whole pipeline:
 * every board is built over these models, and the benchmark sources are joined
 * onto them.
 *
 * OpenRouter is a usage catalogue, not a performance one. Nothing here is used
 * as a score; it supplies identity, context window, pricing and release date.
 */
import { fetchJson } from "../lib/http.mjs"
import { lower, normalizeVendor } from "../lib/text.mjs"

const MODELS_URL = "https://openrouter.ai/api/v1/models"

export const slugFromId = (id) => id.replace(/\//g, "-").replace(/[^a-z0-9.-]+/gi, "-").replace(/-+/g, "-").toLowerCase()

export async function loadOpenRouter() {
  const payload = await fetchJson(MODELS_URL, { label: "openrouter models" })
  const raw = payload?.data

  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("openrouter models: empty catalogue")
  }

  const models = raw.map((entry) => {
    const [vendorRaw, ...rest] = String(entry.id).split("/")
    const vendor = normalizeVendor(vendorRaw)
    const displayName = String(entry.name ?? entry.id)

    return {
      source: "openrouter",
      externalId: entry.id,
      vendor,
      // "Anthropic: Claude Opus 4.6" -> "Claude Opus 4.6"
      name: displayName.includes(":") ? displayName.split(":").slice(1).join(":").trim() : displayName,
      author: lower(vendorRaw),
      authorDisplayName: displayName.includes(":")
        ? displayName.split(":")[0].trim()
        : vendorRaw.replace(/[-_]/g, " "),
      slug: slugFromId(entry.id),
      contextLength: Number(entry.context_length ?? 0) || 0,
      description: String(entry.description ?? "").replace(/\s+/g, " ").trim(),
      releaseDate: entry.created ? new Date(entry.created * 1000) : new Date(),
      inputModalities: entry.architecture?.input_modalities ?? ["text"],
      outputModalities: entry.architecture?.output_modalities ?? ["text"],
      promptPrice: Number(entry.pricing?.prompt ?? 0) || 0,
      completionPrice: Number(entry.pricing?.completion ?? 0) || 0,
      isFree: String(entry.pricing?.prompt ?? "0") === "0" && String(entry.pricing?.completion ?? "0") === "0",
      huggingFaceId: entry.hugging_face_id ?? null,
      rest,
    }
  })

  return models
}
