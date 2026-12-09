
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { GoogleGenAI } = require("@google/genai");

const AIUsage = require("../models/AIUsage");
const Workspace = require("../models/Workspace");

const CHAT_MODEL = "gemini-3.5-flash-lite";
const EMBEDDING_MODEL = "gemini-embedding-001";
const MAX_OUTPUT_TOKENS = 1024;

// Get current UTC monthly window
const getMonthlyPeriod = () => {
  const now = new Date();

  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );

  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  const monthKey = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;

  return { start, end, monthKey };
};

// Get Gemini chat model
const getGeminiModel = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  return genAI.getGenerativeModel({
    model: CHAT_MODEL,
    generationConfig: {
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  });
};

// Get Gemini embedding client
const getEmbeddingClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
  }

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });
};

// Initialize monthly counters from existing usage records.
// Conditional update prevents concurrent initializations from overwriting
// an already initialized monthly counter.
const ensureMonthlyCounter = async (workspaceId) => {
  const { start, monthKey } = getMonthlyPeriod();

  const workspace = await Workspace.findById(workspaceId)
    .select("aiUsageCounter")
    .lean();

  if (!workspace) {
    throw new Error("Workspace not found");
  }

  if (workspace.aiUsageCounter?.monthKey === monthKey) {
    return;
  }

  const records = await AIUsage.aggregate([
    {
      $match: {
        workspaceId: workspace._id,
        requestType: "chat",
        createdAt: { $gte: start },
      },
    },
    {
      $group: {
        _id: null,
        requests: { $sum: 1 },
        tokens: { $sum: "$totalTokens" },
      },
    },
  ]);

  const existingUsage = records[0] || {
    requests: 0,
    tokens: 0,
  };

  await Workspace.updateOne(
    {
      _id: workspaceId,
      "aiUsageCounter.monthKey": { $ne: monthKey },
    },
    {
      $set: {
        "aiUsageCounter.monthKey": monthKey,
        "aiUsageCounter.requests": existingUsage.requests || 0,
        "aiUsageCounter.reservedTokens": existingUsage.tokens || 0,
      },
    }
  );
};

// Get current monthly AI usage status
const getAIUsageStatus = async (workspaceId) => {
  if (!workspaceId) {
    return {
      enabled: false,
      status: "unavailable",
      message: "Workspace ID is required",
    };
  }

  let workspace = await Workspace.findById(workspaceId)
    .select("usageLimits aiUsageCounter")
    .lean();

  if (!workspace) {
    throw new Error("Workspace not found");
  }

  const limits = workspace.usageLimits || {};

  const requestLimit = Math.max(
    0,
    Number(limits.monthlyRequests ?? 1000)
  );

  const tokenLimit = Math.max(
    0,
    Number(limits.monthlyTokens ?? 100000)
  );

  const warningThreshold = Math.min(
    100,
    Math.max(1, Number(limits.warningThreshold ?? 80))
  );

  if (limits.enabled === false) {
    return {
      enabled: false,
      status: "disabled",
      message: "AI usage limits are disabled",
      warning: false,
      limitReached: false,
      warningThreshold,
      usage: {
        requests: 0,
        tokens: 0,
      },
      limits: {
        requests: requestLimit,
        tokens: tokenLimit,
      },
      percentages: {
        requests: 0,
        tokens: 0,
      },
      remaining: {
        requests: null,
        tokens: null,
      },
    };
  }

  await ensureMonthlyCounter(workspaceId);

  workspace = await Workspace.findById(workspaceId)
    .select("usageLimits aiUsageCounter")
    .lean();

  const { start, end } = getMonthlyPeriod();

  const requests =
    Number(workspace.aiUsageCounter?.requests) || 0;

  const tokens =
    Number(workspace.aiUsageCounter?.reservedTokens) || 0;

  const requestPercentage =
    requestLimit > 0
      ? Math.round((requests / requestLimit) * 100)
      : 0;

  const tokenPercentage =
    tokenLimit > 0
      ? Math.round((tokens / tokenLimit) * 100)
      : 0;

  const requestLimitReached =
    requestLimit > 0 && requests >= requestLimit;

  const tokenLimitReached =
    tokenLimit > 0 && tokens >= tokenLimit;

  const limitReached =
    requestLimitReached || tokenLimitReached;

  const warning =
    !limitReached &&
    (
      (requestLimit > 0 && requestPercentage >= warningThreshold) ||
      (tokenLimit > 0 && tokenPercentage >= warningThreshold)
    );

  let status = "normal";
  let message = "AI usage is within the allowed limits";

  if (limitReached) {
    status = "limit_reached";
    message = "Monthly AI usage limit has been reached";
  } else if (warning) {
    status = "warning";
    message = `AI usage has reached ${warningThreshold}% of the monthly limit`;
  }

  return {
    enabled: true,
    status,
    message,
    warning,
    limitReached,
    warningThreshold,

    usage: {
      requests,
      tokens,
    },

    limits: {
      requests: requestLimit,
      tokens: tokenLimit,
    },

    percentages: {
      requests: requestPercentage,
      tokens: tokenPercentage,
    },

    remaining: {
      requests:
        requestLimit > 0
          ? Math.max(0, requestLimit - requests)
          : null,

      tokens:
        tokenLimit > 0
          ? Math.max(0, tokenLimit - tokens)
          : null,
    },

    period: {
      start,
      end,
    },
  };
};

// Check existing monthly limits
const checkAIUsageLimit = async (workspaceId) => {
  if (!workspaceId) return null;

  const usageStatus = await getAIUsageStatus(workspaceId);

  if (usageStatus.limitReached) {
    const requestLimitReached =
      usageStatus.limits.requests > 0 &&
      usageStatus.usage.requests >= usageStatus.limits.requests;

    const tokenLimitReached =
      usageStatus.limits.tokens > 0 &&
      usageStatus.usage.tokens >= usageStatus.limits.tokens;

    const error = new Error("Monthly AI usage limit exceeded");

    error.code = "AI_USAGE_LIMIT_EXCEEDED";

    error.limitType =
      requestLimitReached && tokenLimitReached
        ? "both"
        : requestLimitReached
          ? "requests"
          : "tokens";

    error.usageStatus = usageStatus;

    throw error;
  }

  return usageStatus;
};

// Atomically reserve one request and its estimated token budget
const reserveAIUsage = async (workspaceId, estimatedTokens) => {
  if (!workspaceId) {
    return {
      reserved: false,
      reservedTokens: 0,
    };
  }

  let workspace = await Workspace.findById(workspaceId)
    .select("usageLimits")
    .lean();

  if (!workspace) {
    throw new Error("Workspace not found");
  }

  if (workspace.usageLimits?.enabled === false) {
    return {
      reserved: false,
      reservedTokens: 0,
    };
  }

  await ensureMonthlyCounter(workspaceId);

  const { monthKey } = getMonthlyPeriod();

  // Atomic conditional update: only one request can claim the
  // remaining request/token capacity at a time.
  const reservedWorkspace = await Workspace.findOneAndUpdate(
    {
      _id: workspaceId,
      "aiUsageCounter.monthKey": monthKey,

      $expr: {
        $and: [
          {
            $or: [
              {
                $eq: [
                  { $ifNull: ["$usageLimits.monthlyRequests", 1000] },
                  0,
                ],
              },
              {
                $lt: [
                  { $ifNull: ["$aiUsageCounter.requests", 0] },
                  { $ifNull: ["$usageLimits.monthlyRequests", 1000] },
                ],
              },
            ],
          },
          {
            $or: [
              {
                $eq: [
                  { $ifNull: ["$usageLimits.monthlyTokens", 100000] },
                  0,
                ],
              },
              {
                $lte: [
                  {
                    $add: [
                      { $ifNull: ["$aiUsageCounter.reservedTokens", 0] },
                      estimatedTokens,
                    ],
                  },
                  { $ifNull: ["$usageLimits.monthlyTokens", 100000] },
                ],
              },
            ],
          },
        ],
      },
    },
    {
      $inc: {
        "aiUsageCounter.requests": 1,
        "aiUsageCounter.reservedTokens": estimatedTokens,
      },
    },
    {
      new: true,
    }
  ).lean();

  if (!reservedWorkspace) {
    const usageStatus = await getAIUsageStatus(workspaceId);

    const requestLimitReached =
      usageStatus.limits.requests > 0 &&
      usageStatus.usage.requests >= usageStatus.limits.requests;

    const error = new Error(
      requestLimitReached
        ? "Monthly AI request limit has been reached"
        : "Insufficient monthly AI token budget for this request"
    );

    error.code = "AI_USAGE_LIMIT_EXCEEDED";
    error.limitType = requestLimitReached ? "requests" : "tokens";

    error.usageStatus = {
      ...usageStatus,
      status: "limit_reached",
      limitReached: true,
      warning: false,
      message: error.message,
    };

    throw error;
  }

  return {
    reserved: true,
    reservedTokens: estimatedTokens,
    monthKey,
  };
};

// Finalize or release a token reservation
const finalizeAIUsageReservation = async (
  workspaceId,
  reservation,
  actualTokens = 0
) => {
  if (!workspaceId || !reservation?.reserved) return;

  const tokenDifference =
    Math.max(0, Number(actualTokens) || 0) -
    reservation.reservedTokens;

  await Workspace.updateOne(
    {
      _id: workspaceId,
      "aiUsageCounter.monthKey": reservation.monthKey,
    },
    {
      $inc: {
        "aiUsageCounter.reservedTokens": tokenDifference,
      },
    }
  );
};

// Save AI usage without interrupting chatbot if logging fails
const saveAIUsage = async (data) => {
  try {
    if (!data.workspaceId) return;

    await AIUsage.create(data);
  } catch (error) {
    console.error("AI Usage Logging Error:", error.message);
  }
};

// Generate AI response with atomic quota reservation
const generateAIResponse = async (
  prompt,
  { workspaceId = null, conversationId = null } = {}
) => {
  let reservation = null;
  let reservationFinalized = false;

  try {
    const model = getGeminiModel();

    let estimatedInputTokens = 0;

    if (workspaceId) {
      const countResult = await model.countTokens(prompt);

      estimatedInputTokens =
        Number(countResult.totalTokens) || 0;
    }

    const estimatedTokens =
      estimatedInputTokens + MAX_OUTPUT_TOKENS;

    reservation = await reserveAIUsage(
      workspaceId,
      estimatedTokens
    );

    const result = await model.generateContent(prompt);

    const answer = result.response.text();
    const usage = result.response.usageMetadata || {};

    const actualTokens =
      Number(usage.totalTokenCount) ||
      estimatedTokens;

    await finalizeAIUsageReservation(
      workspaceId,
      reservation,
      actualTokens
    );

    reservationFinalized = true;

    await saveAIUsage({
      workspaceId,
      conversationId,
      requestType: "chat",
      model: CHAT_MODEL,

      inputTokens:
        Number(usage.promptTokenCount) ||
        estimatedInputTokens,

      outputTokens:
        Number(usage.candidatesTokenCount) || 0,

      totalTokens: actualTokens,

      status: "Success",
    });

    return answer;
  } catch (error) {
    // Release reserved tokens when generation fails.
    // The request counter remains incremented for attempted requests.
    if (reservation?.reserved && !reservationFinalized) {
      try {
        await finalizeAIUsageReservation(
          workspaceId,
          reservation,
          0
        );
      } catch (releaseError) {
        console.error(
          "AI Usage Reservation Release Error:",
          releaseError.message
        );
      }
    }

    if (error.code === "AI_USAGE_LIMIT_EXCEEDED") {
      throw error;
    }

    await saveAIUsage({
      workspaceId,
      conversationId,
      requestType: "chat",
      model: CHAT_MODEL,
      status: "Failed",
      errorMessage: String(
        error.message || "AI request failed"
      ).slice(0, 500),
    });

    console.error("Gemini AI Error:", error.message);

    const wrappedError = new Error(
      "Unable to generate AI response"
    );

    wrappedError.code = error.code;

    throw wrappedError;
  }
};

// Generate embeddings for knowledge documents and customer queries
const generateEmbedding = async (
  text,
  taskType = "RETRIEVAL_DOCUMENT",
  title = undefined
) => {
  try {
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("Valid text is required for embedding");
    }

    const allowedTasks = [
      "RETRIEVAL_DOCUMENT",
      "RETRIEVAL_QUERY",
    ];

    if (!allowedTasks.includes(taskType)) {
      throw new Error("Invalid embedding task type");
    }

    const client = getEmbeddingClient();

    const response = await client.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text.trim(),

      config: {
        taskType,
        outputDimensionality: 768,

        ...(taskType === "RETRIEVAL_DOCUMENT" && title
          ? { title }
          : {}),
      },
    });

    const embedding = response.embeddings?.[0]?.values;

    if (!Array.isArray(embedding) || embedding.length !== 768) {
      throw new Error(
        "Invalid embedding response received from Gemini"
      );
    }

    return embedding;
  } catch (error) {
    console.error(
      "Gemini Embedding Error:",
      error.message
    );

    throw new Error("Unable to generate text embedding");
  }
};

module.exports = {
  generateAIResponse,
  generateEmbedding,
  getAIUsageStatus,
  checkAIUsageLimit,
};
