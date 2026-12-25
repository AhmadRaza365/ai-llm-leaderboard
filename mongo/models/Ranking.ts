import { Ranking as IRanking } from "@/interfaces/Ranking"
import mongoose, { Schema, Model } from "mongoose"
import "@/mongo/models/llmModel"
// import { Schema, model } from "mongoose"

const rankingSchema = new Schema<IRanking>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      index: true,
      trim: true,
      lowercase: true,
    },
    description: { type: String, default: "" },
    lastUpdated: { type: Date, default: Date.now },
    ranks: [
      {
        position: { type: Number, required: true },
        model: {
          type: Schema.Types.ObjectId,
          ref: "LlmModel",
          required: true,
        },
        // Written by the automated refresh: the score that produced this
        // position, and how much of the board's benchmark set the model had.
        score: { type: Number, required: false },
        coverage: { type: Number, required: false },
        signals: { type: Schema.Types.Mixed, required: false },
      },
    ],
    // Provenance of the ranking itself, so "where did this position come from"
    // is answerable from the data instead of from a deploy log.
    source: { type: String, required: false },
    methodology: { type: Schema.Types.Mixed, required: false },
  },
  { timestamps: true }
)

// export const Ranking = model<IRanking>("Ranking", rankingSchema)

export const RankingModel: Model<IRanking> =
  mongoose.models.Ranking || mongoose.model<IRanking>("Ranking", rankingSchema)
