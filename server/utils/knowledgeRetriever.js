
const KnowledgeChunk = require("../models/KnowledgeChunk");

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "and",
  "or", "to", "of", "in", "on", "for", "with", "what",
  "how", "when", "where", "why", "can", "could", "do",
  "does", "i", "we", "you", "my", "your", "me", "our",
]);

const tokenize = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
};

const retrieveKnowledge = async (workspaceId, question) => {
  if (!workspaceId || !question?.trim()) {
    return [];
  }

  const questionWords = [...new Set(tokenize(question))];

  if (questionWords.length === 0) {
    return [];
  }

  const chunks = await KnowledgeChunk.find({ workspaceId })
    .populate({
      path: "knowledgeItemId",
      match: { active: true },
      select: "title sourceType active",
    })
    .lean();

  const results = chunks
    .filter((chunk) => chunk.knowledgeItemId)
    .map((chunk) => {
      const chunkWords = tokenize(chunk.chunkText);

      const matches = questionWords.filter((word) =>
        chunkWords.includes(word)
      );

      return {
        chunkText: chunk.chunkText,
        sourceTitle:
          chunk.metadata?.sourceTitle ||
          chunk.knowledgeItemId.title,
        sourceType: chunk.metadata?.sourceType || "faq",
        score: matches.length / questionWords.length,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return results;
};

module.exports = { retrieveKnowledge };
