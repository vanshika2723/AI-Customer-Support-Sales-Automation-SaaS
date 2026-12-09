
import { useEffect, useState } from "react";
import {
  Bot,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Palette,
  MessageSquare,
  Power,
  Code,
  Copy,
  Check,
  Globe,
  Upload,
  ImagePlus,
  Link2,
  Plus,
  X,
} from "lucide-react";
import API from "../services/api";

function ChatbotSettings() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isWorkspaceOwner, setIsWorkspaceOwner] = useState(false);
const [savingUsage, setSavingUsage] = useState(false);

const [usageLimits, setUsageLimits] = useState({
  monthlyRequests: 1000,
  monthlyTokens: 100000,
  warningThreshold: 80,
  enabled: true,
});

  const [settings, setSettings] = useState({
    botName: "VIRELEO Assistant",
    welcomeMessage: "Hi! How can I help you today?",
    primaryColor: "#7c3aed",
    position: "bottom-right",
    isEnabled: true,
    placeholder: "Type your message...",
    offlineMessage: "Our team is currently unavailable.",
    avatarUrl: "",
    suggestedQuestions: [],
  });

  const serverUrl = (
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  ).replace(/\/api\/?$/, "");

  const embedCode = workspaceId
    ? `<script
  src="${serverUrl}/embed.js"
  data-workspace-id="${workspaceId}"
  data-position="${settings.position}"
  async
></script>`
    : "";

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const workspaceResponse = await API.get("/workspaces");
      const workspaces = workspaceResponse.data.workspaces || [];

      if (!workspaces.length) {
        setError("No workspace found. Please create a workspace first.");
        return;
      }

    const firstWorkspace = workspaces[0];
const workspace =
  firstWorkspace.workspace ||
  firstWorkspace.workspaceId ||
  firstWorkspace;

const id = workspace?._id;

setIsWorkspaceOwner(
  (firstWorkspace.role || workspace.role) === "Owner"
);

setUsageLimits({
  monthlyRequests: workspace.usageLimits?.monthlyRequests ?? 1000,
  monthlyTokens: workspace.usageLimits?.monthlyTokens ?? 100000,
  warningThreshold: workspace.usageLimits?.warningThreshold ?? 80,
  enabled: workspace.usageLimits?.enabled ?? true,
});

      if (!id) {
        setError("Unable to identify your workspace.");
        return;
      }

      setWorkspaceId(id);

      const response = await API.get(`/chatbot-config/${id}`);
      const config = response.data.config || response.data.chatbotConfig;

      if (config) {
        setSettings((previous) => ({
          ...previous,
          ...config,
          suggestedQuestions: config.suggestedQuestions || [],
          avatarUrl: config.avatarUrl || "",
        }));
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load chatbot settings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // UPLOAD AVATAR
  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Avatar image must be smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    try {
      setUploadingAvatar(true);

      const formData = new FormData();
      formData.append("avatar", file);

      const response = await API.post(
        `/chatbot-config/${workspaceId}/avatar`,
        formData
      );

      const uploadedUrl =
        response.data.avatarUrl || response.data.config?.avatarUrl;

      if (!uploadedUrl) {
        throw new Error("Avatar URL was not returned by the server.");
      }

      setSettings((previous) => ({
        ...previous,
        avatarUrl: uploadedUrl,
      }));

      setSuccess("Avatar uploaded successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to upload avatar."
      );
    } finally {
      setUploadingAvatar(false);
      event.target.value = "";
    }
  };

  // SUGGESTED QUESTIONS
  const handleQuestionChange = (index, value) => {
    setSettings((previous) => ({
      ...previous,
      suggestedQuestions: previous.suggestedQuestions.map(
        (question, questionIndex) =>
          questionIndex === index ? value : question
      ),
    }));
  };

  const addSuggestedQuestion = () => {
    if (settings.suggestedQuestions.length >= 5) return;

    setSettings((previous) => ({
      ...previous,
      suggestedQuestions: [
        ...previous.suggestedQuestions,
        "",
      ],
    }));
  };

  const removeSuggestedQuestion = (index) => {
    setSettings((previous) => ({
      ...previous,
      suggestedQuestions: previous.suggestedQuestions.filter(
        (_, questionIndex) => questionIndex !== index
      ),
    }));
  };
const handleSaveUsageLimits = async (event) => {
  event.preventDefault();

  if (!isWorkspaceOwner) {
    setError("Only the workspace owner can update AI usage limits.");
    return;
  }

  try {
    setSavingUsage(true);
    setError("");
    setSuccess("");

    await API.put(
      `/workspaces/${workspaceId}/usage-limits`,
      usageLimits
    );

    setSuccess("AI usage limits updated successfully!");
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to update AI usage limits."
    );
  } finally {
    setSavingUsage(false);
  }
};
  const handleSave = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const cleanedSettings = {
        ...settings,
        suggestedQuestions: settings.suggestedQuestions
          .map((question) => question.trim())
          .filter(Boolean),
      };

      await API.put(
        `/chatbot-config/${workspaceId}`,
        cleanedSettings
      );

      setSettings(cleanedSettings);
      setSuccess("Chatbot settings saved successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save chatbot settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyEmbedCode = async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopied(true);
      setSuccess("Website embed code copied successfully!");

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setError("Unable to copy code. Please copy it manually.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-violet-600" size={32} />
      </div>
    );
  }

  if (error && !workspaceId) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-3 text-red-700">
          <AlertCircle size={22} />
          <p>{error}</p>
        </div>

        <button
          onClick={fetchSettings}
          className="mt-4 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-medium text-violet-600">
          Customize Your Assistant
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Chatbot Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure your customer-facing AI chatbot.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 gap-6 xl:grid-cols-3"
      >
        <div className="space-y-6 xl:col-span-2">
{/* AI USAGE LIMITS */}
<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <div className="mb-6 flex items-center gap-3">
    <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
      <Bot size={22} />
    </div>

    <div>
      <h2 className="font-bold text-slate-900">
        AI Usage & Limits
      </h2>
      <p className="text-sm text-slate-500">
        Manage monthly AI requests and token consumption.
      </p>
    </div>
  </div>

  <div className="mb-5 flex items-center justify-between rounded-xl bg-slate-50 p-4">
    <div>
      <p className="font-semibold text-slate-800">
        AI Usage Limits
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Control monthly AI usage for this workspace.
      </p>
    </div>

    <input
      type="checkbox"
      checked={usageLimits.enabled}
      disabled={!isWorkspaceOwner}
      onChange={(event) =>
        setUsageLimits((previous) => ({
          ...previous,
          enabled: event.target.checked,
        }))
      }
      className="h-5 w-5 accent-violet-600 disabled:cursor-not-allowed"
    />
  </div>

  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        Monthly Request Limit
      </label>

      <input
        type="number"
        min="0"
        step="1"
        value={usageLimits.monthlyRequests}
        disabled={!isWorkspaceOwner || !usageLimits.enabled}
        onChange={(event) =>
          setUsageLimits((previous) => ({
            ...previous,
            monthlyRequests: event.target.value,
          }))
        }
        className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 disabled:bg-slate-100"
      />

      <p className="mt-1 text-xs text-slate-400">
        0 means unlimited requests.
      </p>
    </div>

    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        Monthly Token Limit
      </label>

      <input
        type="number"
        min="0"
        step="1"
        value={usageLimits.monthlyTokens}
        disabled={!isWorkspaceOwner || !usageLimits.enabled}
        onChange={(event) =>
          setUsageLimits((previous) => ({
            ...previous,
            monthlyTokens: event.target.value,
          }))
        }
        className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 disabled:bg-slate-100"
      />

      <p className="mt-1 text-xs text-slate-400">
        0 means unlimited tokens.
      </p>
    </div>
  </div>

  <div className="mt-5">
    <div className="mb-3 flex items-center justify-between">
      <label className="text-sm font-semibold text-slate-700">
        Usage Warning Threshold
      </label>

      <span className="rounded-lg bg-violet-50 px-3 py-1 text-sm font-bold text-violet-700">
        {usageLimits.warningThreshold}%
      </span>
    </div>

    <input
      type="range"
      min="1"
      max="100"
      value={usageLimits.warningThreshold}
      disabled={!isWorkspaceOwner || !usageLimits.enabled}
      onChange={(event) =>
        setUsageLimits((previous) => ({
          ...previous,
          warningThreshold: Number(event.target.value),
        }))
      }
      className="w-full cursor-pointer accent-violet-600 disabled:cursor-not-allowed"
    />

    <div className="flex justify-between text-xs text-slate-400">
      <span>1%</span>
      <span>50%</span>
      <span>100%</span>
    </div>

    <p className="mt-2 text-xs text-slate-500">
      A warning will appear when request or token usage reaches this percentage.
    </p>
  </div>

  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
    <div className="flex items-start gap-2">
      <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
      <p className="text-sm leading-6 text-amber-800">
        When a configured monthly limit is reached, new AI-generated
        replies will be restricted. Human support handoff remains available.
      </p>
    </div>
  </div>

  {!isWorkspaceOwner && (
    <p className="mt-4 text-sm text-slate-500">
      Only the Workspace Owner can change AI usage limits.
    </p>
  )}

  <button
    type="button"
    onClick={handleSaveUsageLimits}
    disabled={
      !isWorkspaceOwner ||
      savingUsage ||
      !workspaceId
    }
    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {savingUsage ? (
      <Loader2 size={18} className="animate-spin" />
    ) : (
      <Save size={18} />
    )}

    {savingUsage ? "Saving Limits..." : "Save AI Usage Limits"}
  </button>
</div>
          {/* GENERAL SETTINGS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                <Bot size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  General Settings
                </h2>
                <p className="text-sm text-slate-500">
                  Set your chatbot identity and welcome message.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Chatbot Name
                </label>
                <input
                  name="botName"
                  value={settings.botName}
                  onChange={handleChange}
                  required
                  maxLength={60}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Welcome Message
                </label>
                <textarea
                  name="welcomeMessage"
                  value={settings.welcomeMessage}
                  onChange={handleChange}
                  required
                  maxLength={500}
                  rows={3}
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Message Placeholder
                </label>
                <input
                  name="placeholder"
                  value={settings.placeholder}
                  onChange={handleChange}
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Offline Message
                </label>
                <textarea
                  name="offlineMessage"
                  value={settings.offlineMessage}
                  onChange={handleChange}
                  maxLength={500}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </div>

          {/* AVATAR SETTINGS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-sky-100 p-3 text-sky-700">
                <ImagePlus size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Chatbot Avatar
                </h2>
                <p className="text-sm text-slate-500">
                  Upload an image or provide an image URL.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-violet-100 shadow">
                {settings.avatarUrl ? (
                  <img
                    src={settings.avatarUrl}
                    alt="Chatbot avatar preview"
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <Bot size={42} className="text-violet-600" />
                )}
              </div>

              <div className="text-center">
                <p className="font-semibold text-slate-800">
                  Avatar Preview
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  JPG, PNG or WEBP · Maximum 2 MB
                </p>
              </div>

              <label className={`flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 ${
                uploadingAvatar ? "pointer-events-none opacity-60" : ""
              }`}>
                {uploadingAvatar ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Upload size={18} />
                )}
                {uploadingAvatar ? "Uploading..." : "Upload from Computer"}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar || !workspaceId}
                  className="hidden"
                />
              </label>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-semibold text-slate-400">
                OR USE IMAGE URL
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Avatar Image URL
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-violet-500">
              <Link2 size={18} className="shrink-0 text-slate-400" />
              <input
                type="url"
                name="avatarUrl"
                value={settings.avatarUrl}
                onChange={handleChange}
                maxLength={1000}
                placeholder="https://example.com/avatar.png"
                className="w-full py-3 text-sm outline-none"
              />
            </div>

            {settings.avatarUrl && (
              <button
                type="button"
                onClick={() =>
                  setSettings((previous) => ({
                    ...previous,
                    avatarUrl: "",
                  }))
                }
                className="mt-3 flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700"
              >
                <X size={16} />
                Remove Avatar
              </button>
            )}
          </div>

          {/* SUGGESTED QUESTIONS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-amber-100 p-3 text-amber-700">
                <MessageSquare size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Suggested Questions
                </h2>
                <p className="text-sm text-slate-500">
                  Add quick questions visitors can ask your chatbot.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {settings.suggestedQuestions.map((question, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={question}
                    onChange={(event) =>
                      handleQuestionChange(index, event.target.value)
                    }
                    maxLength={150}
                    placeholder={`Suggested question ${index + 1}`}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />

                  <button
                    type="button"
                    onClick={() => removeSuggestedQuestion(index)}
                    className="rounded-xl border border-red-200 p-3 text-red-600 hover:bg-red-50"
                    aria-label="Remove suggested question"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}

              {settings.suggestedQuestions.length === 0 && (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No suggested questions added yet.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={addSuggestedQuestion}
              disabled={settings.suggestedQuestions.length >= 5}
              className="mt-4 flex items-center gap-2 rounded-xl border border-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add Suggested Question
            </button>

            <p className="mt-2 text-xs text-slate-400">
              Maximum 5 questions. Each question can contain up to 150 characters.
            </p>
          </div>

          {/* APPEARANCE */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-pink-100 p-3 text-pink-700">
                <Palette size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Appearance</h2>
                <p className="text-sm text-slate-500">
                  Customize the chatbot look and position.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Primary Color
                </label>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">
                  <input
                    type="color"
                    name="primaryColor"
                    value={settings.primaryColor}
                    onChange={handleChange}
                    className="h-10 w-12 cursor-pointer rounded"
                  />
                  <span className="text-sm font-medium text-slate-600">
                    {settings.primaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Widget Position
                </label>
                <select
                  name="position"
                  value={settings.position}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-violet-500"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>
          </div>

          {/* CHATBOT STATUS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
                <Power size={22} />
              </div>
              <div className="flex-1">
                <h2 className="font-bold text-slate-900">
                  Chatbot Status
                </h2>
                <p className="text-sm text-slate-500">
                  Enable or disable your customer-facing chatbot.
                </p>
              </div>

              <input
                type="checkbox"
                name="isEnabled"
                checked={settings.isEnabled}
                onChange={handleChange}
                className="h-5 w-5 cursor-pointer accent-violet-600"
              />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              Current status:{" "}
              <span
                className={`font-semibold ${
                  settings.isEnabled
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {settings.isEnabled ? "Enabled" : "Disabled"}
              </span>
            </p>
          </div>

          {/* WEBSITE EMBED CODE */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                <Code size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Website Integration
                </h2>
                <p className="text-sm text-slate-500">
                  Add your AI assistant to your business website.
                </p>
              </div>
            </div>

            <div className="mb-4 flex items-start gap-3 rounded-xl bg-violet-50 p-4">
              <Globe className="mt-0.5 shrink-0 text-violet-600" size={20} />
              <p className="text-sm leading-6 text-violet-900">
                Copy the code below and paste it before the closing{" "}
                <code>&lt;/body&gt;</code> tag in your website HTML.
              </p>
            </div>

            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Your Unique Embed Code
            </label>

            <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs leading-6 text-violet-200">
              {embedCode || "Workspace ID unavailable"}
            </pre>

            <button
              type="button"
              onClick={handleCopyEmbedCode}
              disabled={!workspaceId}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              {copied ? "Copied Successfully!" : "Copy Embed Code"}
            </button>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              The embed code identifies which chatbot should load on your website.
            </p>
          </div>
        </div>

        {/* LIVE PREVIEW */}
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <MessageSquare className="text-violet-600" size={21} />
            <h2 className="font-bold text-slate-900">Live Preview</h2>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <div
              className="p-4 text-white"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-white/20">
                  {settings.avatarUrl ? (
                    <img
                      src={settings.avatarUrl}
                      alt="Chatbot"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Bot size={22} />
                  )}
                </div>
                <div>
                  <p className="font-bold">
                    {settings.botName || "Assistant"}
                  </p>
                  <p className="text-xs text-white/80">
                    {settings.isEnabled ? "Online" : "Offline"}
                  </p>
                </div>
              </div>
            </div>

            <div className="min-h-52 space-y-4 p-4">
              <div className="max-w-[90%] rounded-xl rounded-tl-sm bg-white p-3 text-sm text-slate-700 shadow-sm">
                {settings.welcomeMessage || "Welcome message preview"}
              </div>

              {settings.suggestedQuestions.filter((q) => q.trim()).length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Suggested questions
                  </p>
                  {settings.suggestedQuestions
                    .filter((q) => q.trim())
                    .map((question, index) => (
                      <div
                        key={index}
                        className="w-fit max-w-full rounded-full border border-violet-200 bg-white px-3 py-2 text-xs text-violet-700"
                      >
                        {question}
                      </div>
                    ))}
                </div>
              )}

              <div className="flex justify-end">
                <div
                  className="rounded-xl rounded-tr-sm px-3 py-2 text-sm text-white"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  Hello!
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white p-3">
              <div className="rounded-xl border border-slate-200 px-3 py-3 text-xs text-slate-400">
                {settings.placeholder || "Type your message..."}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || uploadingAvatar || !workspaceId}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Save size={18} />
            )}
            {saving ? "Saving..." : "Save Settings"}
          </button>

          <p className="mt-3 text-center text-xs text-slate-400">
            Changes are saved to your workspace.
          </p>
        </div>
      </form>
    </div>
  );
}

export default ChatbotSettings;
