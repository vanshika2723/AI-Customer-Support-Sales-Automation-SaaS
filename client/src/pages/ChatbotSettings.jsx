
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
} from "lucide-react";
import API from "../services/api";

function ChatbotSettings() {
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [settings, setSettings] = useState({
    botName: "VIRELEO Assistant",
    welcomeMessage: "Hi! How can I help you today?",
    primaryColor: "#7c3aed",
    position: "bottom-right",
    isEnabled: true,
    placeholder: "Type your message...",
    offlineMessage: "Our team is currently unavailable.",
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

  const handleSave = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await API.put(`/chatbot-config/${workspaceId}`, settings);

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
                  maxLength={80}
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
                Copy the code below and paste it before the closing
                {" "}
                <code>&lt;/body&gt;</code>
                {" "}
                tag in your website HTML.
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
              Keep your embed code private to your workspace. The code
              identifies which chatbot should load on your website.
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
                <div className="rounded-full bg-white/20 p-2">
                  <Bot size={22} />
                </div>
                <div>
                  <p className="font-bold">
                    {settings.botName || "Assistant"}
                  </p>
                  <p className="text-xs text-white/80">Online</p>
                </div>
              </div>
            </div>

            <div className="min-h-52 space-y-4 p-4">
              <div className="max-w-[90%] rounded-xl rounded-tl-sm bg-white p-3 text-sm text-slate-700 shadow-sm">
                {settings.welcomeMessage || "Welcome message preview"}
              </div>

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
            disabled={saving || !workspaceId}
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
