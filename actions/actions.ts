"use server"

import { Ranking } from "@/interfaces/Ranking"
import { LlmModelsListResponse } from "@/interfaces/Response"
import connectMongo from "@/mongo"
import { LlmModel } from "@/mongo/models/llmModel"
import { RankingModel } from "@/mongo/models/Ranking"

export async function getRankingsByKeyword({
  typeKeyword,
}: {
  typeKeyword: string
}) {
  if (!typeKeyword) {
    throw new Error("Type keyword is required to fetch rankings")
  }

  const cleanType = typeKeyword.trim().toLowerCase()
  const escapedType = cleanType.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

  try {
    console.log(`fetching latest ranking for: ${cleanType}...`)

    await connectMongo()

    const latestRanking = await RankingModel.findOne({
      type: new RegExp(`^${escapedType}$`, "i"),
    })
      .sort({ createdAt: -1 })
      .populate({
        path: "ranks.model",
        select:
          "name slug author authorDisplayName releaseDate image description contextLength",
      })
      .lean<Ranking>()
      .exec()

    if (!latestRanking) {
      console.log(`empty: No rankings found for type "${cleanType}"`)
      return null
    }

    const ranking: Ranking = {
      name: latestRanking?.name || "",
      description: latestRanking?.description || "",
      lastUpdated: latestRanking?.lastUpdated || new Date(),
      // A ranking can outlive a model document (a deleted or merged model).
      // Mongoose populate leaves those entries null, and rendering one throws —
      // which is how a data problem turns into a 500 on 66 boards. Drop them
      // here and renumber, so a board degrades to fewer rows instead of failing.
      ranks: (latestRanking?.ranks || [])
        .filter((rank) => Boolean(rank?.model))
        .map((rank, index) => ({ ...rank, position: index + 1 })),
      type: cleanType,
      // Provenance written by the ranking pipeline: the page uses it to say how
      // the board was actually built and whether it fell back.
      source: latestRanking?.source,
      methodology: latestRanking?.methodology,
    }

    return JSON.stringify(ranking)
  } catch (error) {
    console.error(`Error fetching latest ${cleanType} ranking:`, error)
    throw new Error(`Could not retrieve the latest ranking for ${cleanType}`)
  }
}

export async function getLlmModelsList({
  limit = 20,
  page = 1,
}: {
  page: number
  limit: number
}) {
  const skip = (page - 1) * limit
  const excludedDescriptionPattern =
    /that always resolves to the latest Instant chat/i

  try {
    console.log(`fetching Llm models...`)

    await connectMongo()

    const models = await LlmModel.find({
      description: { $not: excludedDescriptionPattern },
    })
      .sort({ releaseDate: -1 })
      .skip(skip)
      .limit(limit)
      .exec()

    const totalModels = await LlmModel.countDocuments({
      description: { $not: excludedDescriptionPattern },
    })

    const response: LlmModelsListResponse = {
      data: models,
      pagination: {
        total: totalModels,
        currentPage: page,
        totalPages: Math.ceil(totalModels / limit),
        hasNextPage: page * limit < totalModels,
        hasPrevPage: page > 1,
      },
    }

    return JSON.stringify(response)
  } catch (error) {
    console.error("Error fetching paginated models:", error)
    throw error
  }
}
