
import { useEffect, useState } from "react";
import {
  MessageCircle,
  X,
  Send,
  Bot,
  Loader2,
  Minimize2,
} from "lucide-react";
import API from "../services/api";

function ChatWidget({ workspaceId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [message, setMessage] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [error, setError] = useState("");

  const isEmbedded = window.self !== window.top;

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

  // Notify parent embed script about widget size
  useEffect(() => {
    if (!isEmbedded) return;

    window.parent.postMessage(
      {
        type: "VIRELEO_WIDGET_RESIZE",
        isOpen,
        width: isOpen ? 380 : 64,
        height: isOpen ? 600 : 64,
      },
      "*"
    );
  }, [isOpen, isEmbedded]);

  const sendMessage = async (event) => {
    event.preventDefault();

    const messageText = message.trim();

    if (!messageText || loading || !workspaceId) return;

    if (!customerName.trim()) {
      setError("Please enter your name.");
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
          message: messageText,
        });

        setConversationId(response.data.conversation._id);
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

      const aiMessage = response.data.aiMessage;

      setMessages((previous) => [
        ...previous,
        {
          senderType: "ai",
          message: aiMessage.message,
          sources: aiMessage.sources || [],
        },
      ]);
    } catch (err) {
      console.error("Chat Message Error:", err);

      setError(
        err.response?.data?.message ||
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
    } finally {
      setLoading(false);
    }
  };

  const primaryColor = config?.primaryColor || "#7C3AED";

  if (config?.isEnabled === false) return null;

  return (
    <div
      className={`fixed z-50 font-sans ${
        isEmbedded
          ? "bottom-0 right-0"
          : "bottom-5 right-5"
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
                  Online · AI Support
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
                          : "rounded-bl-sm border border-slate-200 bg-white text-slate-700"
                      }`}
                      style={
                        item.senderType === "customer"
                          ? { backgroundColor: primaryColor }
                          : {}
                      }
                    >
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
                      AI is typing...
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="border-t border-slate-200 bg-white p-4">
            {!conversationId && (
              <div className="mb-3 grid grid-cols-2 gap-2">
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your name *"
                  className="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
                />

                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
                />
              </div>
            )}

            {error && (
              <p className="mb-2 text-xs text-red-600">{error}</p>
            )}

            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  config?.placeholder || "Type your message..."
                }
                maxLength={5000}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                disabled={loading || configLoading}
              />

              <button
                type="submit"
                disabled={loading || !message.trim() || configLoading}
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

            <p className="mt-2 text-center text-[10px] text-slate-400">
              Powered by VIRELEO Assist
            </p>
          </div>
        </div>
      )}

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
