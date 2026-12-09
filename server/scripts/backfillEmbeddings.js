
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const KnowledgeChunk = require("../models/KnowledgeChunk");
const KnowledgeItem = require("../models/KnowledgeItem");
const { generateEmbedding } = require("../utils/gemini");

const backfillEmbeddings = async () => {
  let processed = 0;
  let skipped = 0;
  let failed = 0;

  try {
    await connectDB();

    const chunks = await KnowledgeChunk.find({
      $or: [
        { embedding: { $exists: false } },
        { embedding: { $size: 0 } },
      ],
    })
      .populate({
        path: "knowledgeItemId",
        match: { active: true },
        select: "title active",
      })
      .lean();

    console.log(`Found ${chunks.length} chunks needing embeddings.`);

    for (const chunk of chunks) {
      if (!chunk.knowledgeItemId) {
        skipped++;
        continue;
      }

      try {
        const embedding = await generateEmbedding(
          chunk.chunkText,
          "RETRIEVAL_DOCUMENT",
          chunk.knowledgeItemId.title
        );

        const result = await KnowledgeChunk.updateOne(
          {
            _id: chunk._id,
            workspaceId: chunk.workspaceId,
            $or: [
              { embedding: { $exists: false } },
              { embedding: { $size: 0 } },
            ],
          },
          {
            $set: { embedding },
          }
        );

        if (result.modifiedCount > 0) {
          processed++;
          console.log(
            `Processed ${processed}: ${chunk.metadata?.sourceTitle || "Knowledge chunk"}`
          );
        } else {
          skipped++;
        }
      } catch (error) {
        failed++;
        console.error(
          `Failed chunk ${chunk._id}:`,
          error.message
        );
      }
    }

    console.log("\nEmbedding backfill completed.");
    console.log(`Successfully processed: ${processed}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Failed: ${failed}`);
  } catch (error) {
    console.error("Backfill Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

backfillEmbeddings();
