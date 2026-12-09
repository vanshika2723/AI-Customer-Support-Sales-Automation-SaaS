
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  RefreshCw,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import API from "../services/api";

const OnboardingChecklist = ({ workspaceId }) => {
  const [progress, setProgress] = useState({
    workspace: false,
    knowledge: false,
    team: false,
    chatbot: false,
    test: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const checkProgress = async () => {
    if (!workspaceId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [
        knowledgeResponse,
        membersResponse,
        chatbotResponse,
        conversationsResponse,
      ] = await Promise.all([
        API.get(`/knowledge/${workspaceId}`),
        API.get(`/workspace-members/${workspaceId}`),
        API.get(`/chatbot-config/${workspaceId}`),
        API.get(`/conversations/${workspaceId}`),
      ]);

    const knowledgeItems =
  knowledgeResponse.data.knowledge ||
  knowledgeResponse.data.knowledgeItems ||
  knowledgeResponse.data.items ||
  [];

      const members = membersResponse.data.members || [];

      const config =
        chatbotResponse.data.config ||
        chatbotResponse.data.chatbotConfig ||
        chatbotResponse.data;

      const conversations =
        conversationsResponse.data.conversations || [];

      const hasKnowledge = knowledgeItems.some(
        (item) => item.active === true
      );

      const hasActiveAgent = members.some(
        (member) =>
          member.role === "Support Agent" &&
          member.status === "Active"
      );

      const hasSavedChatbot = config?.isConfigured === true;

      const conversationIds = conversations.map(
        (conversation) => conversation._id
      );

      let hasSuccessfulAITest = false;

      if (conversationIds.length > 0) {
        const messageResponses = await Promise.all(
          conversationIds.map((id) =>
            API.get(`/conversations/${id}/messages`)
          )
        );

        hasSuccessfulAITest = messageResponses.some(
          (response) =>
            (response.data.messages || []).some(
              (message) =>
                message.senderType === "ai" &&
                message.isFallback === false &&
                Array.isArray(message.sources) &&
                message.sources.length > 0
            )
        );
      }

      setProgress({
        workspace: true,
        knowledge: hasKnowledge,
        team: hasActiveAgent,
        chatbot: hasSavedChatbot,
        test: hasSuccessfulAITest,
      });
    } catch (err) {
      console.error("Onboarding checklist error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to refresh onboarding progress."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkProgress();
  }, [workspaceId]);

  const steps = [
    {
      key: "workspace",
      title: "Create your workspace",
      description: "Set up your business profile and workspace details.",
      link: "/workspace",
      action: "Manage Workspace",
    },
    {
      key: "knowledge",
      title: "Add business knowledge",
      description: "Add at least one active FAQ or knowledge article.",
      link: "/knowledge",
      action: "Add Knowledge",
    },
    {
      key: "team",
      title: "Invite a support agent",
      description: "Have at least one active Support Agent in your team.",
      link: "/team-members",
      action: "Manage Team",
    },
    {
      key: "chatbot",
      title: "Configure your chatbot",
      description: "Save your chatbot name, welcome message and settings.",
      link: "/chatbot-settings",
      action: "Configure Chatbot",
    },
    {
      key: "test",
      title: "Test your AI chatbot",
      description: "Get a knowledge-based AI response in a conversation.",
      link: "/chatbot-settings",
      action: "Test Chatbot",
    },
  ];

  const completedCount = Object.values(progress).filter(Boolean).length;
  const percentage = Math.round((completedCount / steps.length) * 100);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
            <ClipboardCheck size={23} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Getting Started
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete these steps to set up VIRELEO Assist.
            </p>
          </div>
        </div>

        <div className="sm:text-right">
          <p className="text-2xl font-bold text-violet-700">
            {completedCount}/{steps.length}
          </p>
          <p className="text-xs text-slate-500">Steps completed</p>
        </div>
      </div>

      <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-violet-600 transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-2 flex justify-between text-xs text-slate-500">
        <span>Setup progress</span>
        <span>{percentage}%</span>
      </div>

      {error && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
          <span>{error}</span>
          <button
            onClick={checkProgress}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
          <RefreshCw size={18} className="animate-spin" />
          Checking setup progress...
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {steps.map((step, index) => {
            const completed = progress[step.key];

            return (
              <div
                key={step.key}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                  completed
                    ? "border-emerald-100 bg-emerald-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {completed ? (
                      <CheckCircle2
                        size={22}
                        className="text-emerald-600"
                      />
                    ) : (
                      <Circle size={22} className="text-slate-300" />
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {index + 1}. {step.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {step.description}
                    </p>
                    {completed && (
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 size={13} />
                        Completed
                      </span>
                    )}
                  </div>
                </div>

                {!completed && (
                  <Link
                    to={step.link}
                    className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 sm:self-center"
                  >
                    {step.action}
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {completedCount === steps.length && !loading && (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-violet-50 p-4">
          <Sparkles className="shrink-0 text-violet-600" size={22} />
          <div>
            <p className="font-semibold text-violet-900">
              Workspace setup complete!
            </p>
            <p className="mt-1 text-sm text-violet-700">
              Your VIRELEO Assist workspace is ready to use.
            </p>
          </div>
        </div>
      )}

      <button
        onClick={checkProgress}
        disabled={loading}
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:text-violet-900 disabled:opacity-50"
      >
        <RefreshCw
          size={15}
          className={loading ? "animate-spin" : ""}
        />
        Refresh checklist
      </button>
    </section>
  );
};

export default OnboardingChecklist;
