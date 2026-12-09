
import { useEffect, useState } from "react";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  Loader2,
  Minimize2,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import API from "../services/api";

function ChatWidget({ workspaceId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState(null);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [message, setMessage] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [error, setError] = useState("");

  const [usageStatus, setUsageStatus] = useState(null);
  const [usageLimitReached, setUsageLimitReached] = useState(false);

  const isEmbedded = window.self !== window.top;

  // Detect human handoff requests on the client.
  const isHumanHandoffMessage = (text) => {
    const value = text.toLowerCase().trim();

    const patterns = [
      /\b(speak|talk|chat|connect|transfer|forward|escalate)\b.{0,70}\b(human|agent|person|representative|support team|customer service)\b/,
      /\b(human|live|real)\s+(support\s+)?(agent|person|representative)\b/,
      /\b(support|customer service)\s+(agent|representative|person)\b/,
      /\b(i want|i need|let me speak|please connect|can i speak|could i speak)\b.{0,70}\b(human|agent|person|representative)\b/,
      /\b(speak to|talk to|speak with|talk with)\s+(a\s+)?(real\s+)?(human|person|agent|representative)\b/,
      /\b(human assistance|human support|live support|live agent)\b/,
      /\b(speak to someone|talk to someone|real person)\b/,
    ];

    return patterns.some((pattern) => pattern.test(value));
  };

  useEffect(() => {
    const fetchConfig = async () => {
      if (!workspaceId) {
        setError("Workspace ID is missing.");
        setConfigLoading(false);
        return;
      }

      try {
        const response = await API.get(
          `/chatbot-config/public/${workspaceId}`
        );

        const chatbotConfig =
          response.data.config || response.data.chatbotConfig;

        setConfig(chatbotConfig || {});

        setMessages([
          {
            senderType: "ai",
            message:
              chatbotConfig?.welcomeMessage ||
              "Hello! Welcome to our support. How can I help you today?",
          },
        ]);
      } catch (err) {
        console.error("Chatbot Config Error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load chatbot configuration."
        );
      } finally {
        setConfigLoading(false);
      }
    };

    fetchConfig();
  }, [workspaceId]);

  // Notify parent embed script about widget size.
  useEffect(() => {
    if (!isEmbedded) return;

    window.parent.postMessage(
      {
        type: "VIRELEO_WIDGET_RESIZE",
        isOpen,
        width: 380,
        height: 600,
      },
      "*"
    );
  }, [isOpen, isEmbedded]);

  // Update usage status from API responses.
  const updateUsageStatus = (status) => {
    if (!status) return;

    setUsageStatus(status);

    if (status.limitReached) {
      setUsageLimitReached(true);
    }
  };

  // SEND CUSTOMER MESSAGE
  const sendMessage = async (event) => {
    event.preventDefault();

    const messageText = message.trim();
    const requestingHuman = isHumanHandoffMessage(messageText);

    if (
      !messageText ||
      loading ||
      !workspaceId
    ) {
      return;
    }

    // AI quota blocks normal AI requests, not human handoff.
    if (usageLimitReached && !requestingHuman) {
      setError(
        "AI support is unavailable. Please request a human support agent."
      );
      return;
    }

    if (!customerName.trim() && !conversationId) {
      setError("Please enter your name.");
      return;
    }

    if (customerName.trim().length > 100) {
      setError("Name cannot exceed 100 characters.");
      return;
    }

    if (customerEmail.trim()) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(customerEmail.trim())) {
        setError("Please enter a valid email address.");
        return;
      }
    }

    if (customerPhone.trim().length > 20) {
      setError("Phone number cannot exceed 20 characters.");
      return;
    }

    if (messageText.length > 5000) {
      setError("Message cannot exceed 5000 characters.");
      return;
    }

    setError("");
    setMessage("");

    setMessages((previous) => [
      ...previous,
      {
        senderType: "customer",
        message: messageText,
      },
    ]);

    setLoading(true);

    try {
      let response;

      if (!conversationId) {
        response = await API.post("/conversations/public", {
          workspaceId,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          message: messageText,
        });

        if (response.data.conversation?._id) {
          setConversationId(response.data.conversation._id);
        }
      } else {
        response = await API.post(
          "/conversations/public/message",
          {
            workspaceId,
            conversationId,
            message: messageText,
          }
        );
      }

      updateUsageStatus(response.data.aiUsage);

      const aiMessage = response.data.aiMessage;

      if (aiMessage) {
        setMessages((previous) => [
          ...previous,
          {
            senderType: "ai",
            message: aiMessage.message,
            sources: aiMessage.sources || [],
          },
        ]);
      } else if (response.data.handoffRequested) {
        setMessages((previous) => [
          ...previous,
          {
            senderType: "ai",
            message:
              "Your request has been forwarded to our support team. A human support agent can follow up with you here.",
          },
        ]);
      }
    } catch (err) {
      console.error("Chat Message Error:", err);

      const responseData = err.response?.data;

      // Handle monthly AI usage limit.
      if (
        err.response?.status === 429 &&
        responseData?.code === "AI_USAGE_LIMIT_EXCEEDED"
      ) {
        setUsageLimitReached(true);
        updateUsageStatus(
          responseData.aiUsage || {
            enabled: true,
            status: "limit_reached",
            warning: false,
            limitReached: true,
            message:
              "Monthly AI usage limit has been reached.",
          }
        );

        if (responseData.conversationId) {
          setConversationId(responseData.conversationId);
        }

        setError(
          "AI replies have reached their monthly limit. You can still request human support."
        );

        setMessages((previous) => [
          ...previous,
          {
            senderType: "ai",
            message:
              "Our AI support service has temporarily reached its monthly usage limit. You can still request a human support agent for assistance.",
            isLimitNotice: true,
          },
        ]);
      } else {
        setError(
          responseData?.message ||
            "Unable to send message. Please try again."
        );

        setMessages((previous) => [
          ...previous,
          {
            senderType: "ai",
            message:
              "Sorry, something went wrong. Please try sending your message again.",
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const primaryColor = config?.primaryColor || "#7C3AED";

  const requestPercentage =
    usageStatus?.percentages?.requests ?? 0;

  const tokenPercentage =
    usageStatus?.percentages?.tokens ?? 0;

  const isUsageWarning =
    usageStatus?.warning === true &&
    !usageLimitReached;

  const warningPercentage = Math.max(
    requestPercentage,
    tokenPercentage
  );

  if (config?.isEnabled === false) return null;

  return (
    <div
      className={`fixed z-50 font-sans ${
        isEmbedded ? "bottom-0 right-0" : "bottom-5 right-5"
      }`}
    >
      {isOpen && (
        <div
          className={`mb-3 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ${
            isEmbedded
              ? "h-[536px] w-[380px] max-h-[calc(100vh-64px)] max-w-[calc(100vw-16px)]"
              : "h-[550px] w-[calc(100vw-40px)] max-w-[380px]"
          }`}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 py-4 text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                <Bot size={23} />
              </div>

              <div>
                <h3 className="font-semibold">
                  {config?.botName || "VIRELEO Assistant"}
                </h3>

                <p className="text-xs text-white/80">
                  {usageLimitReached
                    ? "AI limit reached · Human support available"
                    : "Online · AI Support"}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-2 transition hover:bg-white/20"
              aria-label="Close chatbot"
            >
              <Minimize2 size={20} />
            </button>
          </div>

          {/* AI Usage Warning */}
          {isUsageWarning && (
            <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />

              <div className="min-w-0">
                <p className="font-semibold">
                  AI usage warning
                </p>

                <p className="mt-1">
                  {usageStatus.message ||
                    `AI usage has reached ${usageStatus.warningThreshold || 80}% of its monthly limit.`}
                </p>

                <p className="mt-1 font-medium">
                  Current usage: {warningPercentage}%
                </p>
              </div>
            </div>
          )}

          {/* AI Limit Reached Banner */}
          {usageLimitReached && (
            <div className="flex items-start gap-2 border-b border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />

              <div>
                <p className="font-semibold">
                  Monthly AI limit reached
                </p>

                <p className="mt-1">
                  AI replies are temporarily unavailable. You can still
                  request assistance from a human support agent.
                </p>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
            {configLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="animate-spin text-violet-600" />
              </div>
            ) : (
              <>
                {messages.map((item, index) => (
                  <div
                    key={index}
                    className={`flex ${
                      item.senderType === "customer"
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        item.senderType === "customer"
                          ? "rounded-br-sm text-white"
                          : item.isLimitNotice
                            ? "rounded-bl-sm border border-amber-200 bg-amber-50 text-amber-900"
                            : "rounded-bl-sm border border-slate-200 bg-white text-slate-700"
                      }`}
                      style={
                        item.senderType === "customer"
                          ? { backgroundColor: primaryColor }
                          : {}
                      }
                    >
                      {item.isLimitNotice && (
                        <div className="mb-2 flex items-center gap-2 font-semibold">
                          <AlertCircle size={16} />
                          AI usage limit reached
                        </div>
                      )}

                      <p>{item.message}</p>

                      {item.sources?.length > 0 && (
                        <div className="mt-3 border-t border-slate-200 pt-2">
                          <p className="mb-1 text-xs font-semibold text-slate-500">
                            Sources
                          </p>

                          {item.sources.map((source, sourceIndex) => (
                            <p
                              key={sourceIndex}
                              className="text-xs text-slate-500"
                            >
                              • {source.title}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                      <Loader2 size={16} className="animate-spin" />
                      {usageLimitReached
                        ? "Connecting to support..."
                        : "AI is typing..."}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Customer Details + Input */}
          <div className="border-t border-slate-200 bg-white p-4">
            {!conversationId && (
              <div className="mb-3 space-y-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your name *"
                  maxLength={100}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
                />

                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email (optional)"
                  maxLength={254}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
                />

                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone number (optional)"
                  maxLength={20}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
                />

                <p className="text-[10px] text-slate-400">
                  Share your contact details if you would like our team to follow up.
                </p>
              </div>
            )}

            {error && (
              <p className="mb-2 text-xs text-red-600">
                {error}
              </p>
            )}

            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (error) setError("");
                }}
                placeholder={
                  usageLimitReached
                    ? "Type: I want to speak to a human agent"
                    : config?.placeholder || "Type your message..."
                }
                maxLength={5000}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 disabled:bg-slate-100"
                disabled={loading || configLoading}
              />

              <button
                type="submit"
                disabled={
                  loading ||
                  !message.trim() ||
                  configLoading ||
                  (usageLimitReached &&
                    !isHumanHandoffMessage(message))
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: primaryColor }}
                aria-label="Send message"
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </form>

            {usageLimitReached && (
              <p className="mt-2 text-center text-[10px] text-amber-700">
                Human support remains available.
              </p>
            )}

            <p className="mt-2 text-center text-[10px] text-slate-400">
              Powered by VIRELEO Assist
            </p>
          </div>
        </div>
      )}

      {/* Chat Launcher */}
      <button
        onClick={() => setIsOpen((previous) => !previous)}
        className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105"
        style={{ backgroundColor: primaryColor }}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? <X size={25} /> : <MessageCircle size={26} />}
      </button>
    </div>
  );
}

export default ChatWidget;
