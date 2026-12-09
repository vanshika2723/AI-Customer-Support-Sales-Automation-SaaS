
const KnowledgeChunk = require("../models/KnowledgeChunk");
const { generateEmbedding } = require("./gemini");

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "and",
  "or", "to", "of", "in", "on", "for", "with", "what",
  "how", "when", "where", "why", "can", "could", "do",
  "does", "i", "we", "you", "my", "your", "me", "our",
  "company", "companies", "please", "tell", "about",
  "yourself", "their", "this", "that", "have", "has"
]);

const tokenize = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
};

const cosineSimilarity = (vectorA, vectorB) => {
  if (
    !Array.isArray(vectorA) ||
    !Array.isArray(vectorB) ||
    vectorA.length !== vectorB.length ||
    vectorA.length === 0
  ) {
    return 0;
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    const a = vectorA[i];
    const b = vectorB[i];

    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      return 0;
    }

    dotProduct += a * b;
    magnitudeA += a * a;
    magnitudeB += b * b;
  }

  const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (denominator === 0) return 0;

  return dotProduct / denominator;
};

const retrieveKnowledge = async (workspaceId, question) => {
  if (
    !workspaceId ||
    typeof question !== "string" ||
    !question.trim()
  ) {
    return [];
  }

  const questionWords = [...new Set(tokenize(question))];

  if (!questionWords.length) return [];

  const chunks = await KnowledgeChunk.find({ workspaceId })
    .populate({
      path: "knowledgeItemId",
      match: { active: true },
      select: "title sourceType active",
    })
    .lean();

  const activeChunks = chunks.filter(
    (chunk) => chunk.knowledgeItemId
  );

  if (!activeChunks.length) return [];

  let questionEmbedding = null;

  try {
    questionEmbedding = await generateEmbedding(
      question.trim(),
      "RETRIEVAL_QUERY"
    );
  } catch (error) {
    console.error(
      "Question embedding failed. Using keyword fallback:",
      error.message
    );
  }

  const results = activeChunks.map((chunk) => {
    const chunkWords = tokenize(chunk.chunkText);

    const matches = questionWords.filter((word) =>
      chunkWords.includes(word)
    );

    const keywordScore =
      matches.length / questionWords.length;

    const hasValidEmbedding =
      Array.isArray(chunk.embedding) &&
      chunk.embedding.length === 768;

    let semanticScore = 0;

    if (questionEmbedding && hasValidEmbedding) {
      semanticScore = cosineSimilarity(
        questionEmbedding,
        chunk.embedding
      );
    }

    // Give keyword matching higher priority.
    const finalScore =
      questionEmbedding && hasValidEmbedding
        ? keywordScore * 0.65 + semanticScore * 0.35
        : keywordScore * 0.8;

    return {
      chunkText: chunk.chunkText,
      sourceTitle:
        chunk.metadata?.sourceTitle ||
        chunk.knowledgeItemId.title,
      sourceType:
        chunk.metadata?.sourceType ||
        chunk.knowledgeItemId.sourceType ||
        "faq",
      score: finalScore,
      semanticScore,
      keywordScore,
      matchedWords: matches,
    };
  });

  return results
    .filter((item) => {
      // Require at least one meaningful keyword match.
      // Semantic similarity alone cannot qualify a source.
      return (
        item.keywordScore >= 0.20 &&
        item.score >= 0.30
      );
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
};

module.exports = {
  retrieveKnowledge,
  cosineSimilarity,
};
