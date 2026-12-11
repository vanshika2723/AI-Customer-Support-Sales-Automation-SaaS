
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDB = require("./config/db");

// ROUTES
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const workspaceRoutes = require("./routes/workspaceRoutes");
const workspaceMemberRoutes = require("./routes/workspaceMemberRoutes");
const knowledgeRoutes = require("./routes/knowledgeRoutes");
const knowledgeChunkRoutes = require("./routes/knowledgeChunkRoutes");
const chatbotRoutes = require("./routes/chatbotRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const leadRoutes = require("./routes/leadRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const chatbotConfigRoutes = require("./routes/chatbotConfigRoutes");

// ERROR MIDDLEWARE
const {
  notFound,
  errorHandler,
} = require("./middleware/errorMiddleware");

const app = express();

// TRUST PROXY (Render)
app.set("trust proxy", 1);

// SECURITY HEADERS
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:5173",
  "https://ai-customer-support-sales-automatio.vercel.app",
  process.env.CLIENT_URL,
]
  .filter(Boolean)
  .map((url) => url.trim().replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      console.error("Blocked CORS origin:", origin);

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
    optionsSuccessStatus: 204,
  })
);

// BODY PARSING
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

// ROOT HEALTH CHECK
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "VIRELEO Assist API is running!",
  });
});

// PUBLIC CHATBOT EMBED SCRIPT
app.get("/embed.js", (req, res) => {
  const clientUrl = (
    process.env.CLIENT_URL || "http://localhost:5173"
  ).replace(/\/$/, "");

  const safeClientUrl = JSON.stringify(clientUrl);

  const embedScript = `
(function () {
  const script = document.currentScript;

  if (!script) {
    console.error("VIRELEO Assist: Embed script could not initialize.");
    return;
  }

  const workspaceId = script.getAttribute("data-workspace-id");

  if (!workspaceId || !/^[0-9a-fA-F]{24}$/.test(workspaceId)) {
    console.error("VIRELEO Assist: Invalid or missing Workspace ID.");
    return;
  }

  if (document.getElementById("vireleo-assist-frame")) {
    return;
  }

  const positionValue = script.getAttribute("data-position");

  const position = positionValue === "bottom-left"
    ? "bottom-left"
    : "bottom-right";

  const iframe = document.createElement("iframe");

  const clientUrl = ${safeClientUrl};

  const embedUrl = new URL("/embed", clientUrl);

  embedUrl.searchParams.set("workspaceId", workspaceId);

  iframe.id = "vireleo-assist-frame";
  iframe.src = embedUrl.toString();
  iframe.title = "VIRELEO Assist Customer Support Chat";

  iframe.setAttribute("allow", "clipboard-write");
  iframe.setAttribute("loading", "lazy");

  Object.assign(iframe.style, {
    position: "fixed",
    bottom: "20px",
    [position === "bottom-left" ? "left" : "right"]: "20px",
    width: "64px",
    height: "64px",
    maxWidth: "calc(100vw - 20px)",
    maxHeight: "calc(100vh - 20px)",
    border: "none",
    borderRadius: "16px",
    background: "transparent",
    zIndex: "999999",
  });

  document.body.appendChild(iframe);

  window.addEventListener("message", function (event) {
    if (event.source !== iframe.contentWindow) return;

    const data = event.data;

    if (!data || data.type !== "VIRELEO_WIDGET_RESIZE") {
      return;
    }

    const width = Number(data.width);
    const height = Number(data.height);

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width < 64 ||
      width > 380 ||
      height < 64 ||
      height > 600
    ) {
      return;
    }

    iframe.style.width = width + "px";
    iframe.style.height = height + "px";
  });

  if (!document.getElementById("vireleo-assist-mobile-style")) {
    const style = document.createElement("style");

    style.id = "vireleo-assist-mobile-style";

    style.textContent = \`
      @media (max-width: 480px) {
        #vireleo-assist-frame {
          bottom: 10px !important;
          width: calc(100vw - 20px) !important;
          height: min(600px, calc(100vh - 20px)) !important;
        }
      }
    \`;

    document.head.appendChild(style);
  }
})();
`;
res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader(
    "Content-Type",
    "application/javascript; charset=utf-8"
  );

  res.setHeader("Cache-Control", "no-cache");

  return res.status(200).send(embedScript);
});

// API ROUTES
app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);

app.use("/api/workspaces", workspaceRoutes);

app.use("/api/workspace-members", workspaceMemberRoutes);

app.use("/api/knowledge", knowledgeRoutes);

app.use("/api/knowledge-chunks", knowledgeChunkRoutes);

app.use("/api/chatbot", chatbotRoutes);

app.use("/api/conversations", conversationRoutes);

app.use("/api/leads", leadRoutes);

app.use("/api/analytics", analyticsRoutes);

app.use("/api/chatbot-config", chatbotConfigRoutes);

// 404 NOT FOUND
app.use(notFound);

// CENTRALIZED ERROR HANDLER
app.use(errorHandler);

// START SERVER
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log("----------------------------------");
      console.log("VIRELEO Assist Backend Started");
      console.log(`Port: ${PORT}`);
      console.log("MongoDB: Connected");
      console.log("Allowed Origins:", allowedOrigins);
      console.log("----------------------------------");
    });

    server.on("error", (error) => {
      console.error("HTTP Server Error:", error);
    });

  } catch (error) {
    console.error("Server startup failed:", error);

    process.exit(1);
  }
};

startServer();
