
import { useEffect, useState } from "react";
import {
  Bot,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Palette,
    Trash2,
  Clock,
  MessageSquare,
  Power,
  Activity,
ChevronLeft,
ChevronRight,
Filter,
  Code,
  Copy,
  Check,
   Download,
  FileJson,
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
const [deletionReason, setDeletionReason] = useState("");
const [deletionRequests, setDeletionRequests] = useState([]);
const [loadingDeletion, setLoadingDeletion] = useState(false);
const [submittingDeletion, setSubmittingDeletion] = useState(false);
const [cancellingDeletionId, setCancellingDeletionId] = useState("");
// AUDIT LOGS
const [auditLogs, setAuditLogs] = useState([]);
const [loadingAuditLogs, setLoadingAuditLogs] = useState(false);
const [auditActionFilter, setAuditActionFilter] = useState("");
const [auditPage, setAuditPage] = useState(1);

const [auditPagination, setAuditPagination] = useState({
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
});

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
// LOAD WORKSPACE DELETION REQUESTS
const loadDeletionRequests = async (id) => {
  try {
    setLoadingDeletion(true);

    const response = await API.get(
      `/workspaces/${id}/deletion-requests`
    );

    setDeletionRequests(response.data.requests || []);
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to load deletion requests."
    );
  } finally {
    setLoadingDeletion(false);
  }
};
// LOAD AUDIT LOGS
const loadAuditLogs = async (
  id,
  page = 1,
  action = ""
) => {
  if (!id) return;

  try {
    setLoadingAuditLogs(true);

    const response = await API.get(
      `/workspaces/${id}/audit-logs`,
      {
        params: {
          page,
          limit: 20,
          ...(action ? { action } : {}),
        },
      }
    );

    const logs =
      response.data.logs ||
      response.data.auditLogs ||
      [];

    const pagination = response.data.pagination || {};

    setAuditLogs(logs);

    setAuditPage(page);

    setAuditPagination({
      total:
        pagination.total ??
        pagination.totalLogs ??
        logs.length,
      totalPages:
        pagination.totalPages ?? 1,
      hasNextPage:
        pagination.hasNextPage ?? page < (pagination.totalPages || 1),
      hasPrevPage:
        pagination.hasPrevPage ?? page > 1,
    });
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to load audit logs."
    );
  } finally {
    setLoadingAuditLogs(false);
  }
};
// SUBMIT DELETION REQUEST
const handleSubmitDeletionRequest = async () => {
  if (!workspaceId || !isWorkspaceOwner) {
    setError("Only the workspace owner can request deletion.");
    return;
  }

  if (!deletionReason.trim()) {
    setError("Please enter a reason for deletion.");
    return;
  }

  if (deletionReason.trim().length > 1000) {
    setError("Reason cannot exceed 1000 characters.");
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to submit a workspace deletion request? This will not delete your data immediately."
  );

  if (!confirmed) return;

  try {
    setSubmittingDeletion(true);
    setError("");
    setSuccess("");

    const response = await API.post(
      `/workspaces/${workspaceId}/deletion-requests`,
      { reason: deletionReason.trim() }
    );

    setDeletionRequests((previous) => [
      response.data.request,
      ...previous,
    ]);

    setDeletionReason("");
    setSuccess("Workspace deletion request submitted successfully.");
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to submit deletion request."
    );
  } finally {
    setSubmittingDeletion(false);
  }
};

// CANCEL DELETION REQUEST
const handleCancelDeletionRequest = async (requestId) => {
  const confirmed = window.confirm(
    "Are you sure you want to cancel this deletion request?"
  );

  if (!confirmed) return;

  try {
    setCancellingDeletionId(requestId);
    setError("");
    setSuccess("");

    await API.patch(
      `/workspaces/${workspaceId}/deletion-requests/${requestId}/cancel`
    );

    await loadDeletionRequests(workspaceId);

    setSuccess("Deletion request cancelled successfully.");
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to cancel deletion request."
    );
  } finally {
    setCancellingDeletionId("");
  }
};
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

await loadAuditLogs(id, 1, "");

if ((firstWorkspace.role || workspace.role) === "Owner") {
  await loadDeletionRequests(id);
}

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

const [exporting, setExporting] = useState(false);

const handleExportWorkspace = async () => {
  if (!workspaceId) {
    setError("Workspace not found.");
    return;
  }

  if (!isWorkspaceOwner) {
    setError("Only the workspace owner can export workspace data.");
    return;
  }

  try {
    setExporting(true);
    setError("");
    setSuccess("");

    const response = await API.get(
      `/workspaces/${workspaceId}/export`,
      { responseType: "blob" }
    );

    const blob = new Blob([response.data], {
      type: "application/json",
    });

    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = `VIRELEO_Workspace_Export_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(downloadUrl);

    setSuccess("Workspace data exported successfully!");
  } catch (err) {
    setError(
      err.response?.data?.message ||
        "Unable to export workspace data."
    );
  } finally {
    setExporting(false);
  }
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

{/* WORKSPACE DATA EXPORT */}
<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <div className="mb-5 flex items-center gap-3">
    <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
      <FileJson size={22} />
    </div>

    <div>
      <h2 className="font-bold text-slate-900">
        Workspace Data Export
      </h2>
      <p className="text-sm text-slate-500">
        Download a backup of your workspace information.
      </p>
    </div>
  </div>

  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
    <p className="mb-3 text-sm font-semibold text-slate-800">
      Your export includes:
    </p>

    <ul className="space-y-2 text-sm text-slate-600">
      {[
        "Workspace profile and team members",
        "Knowledge base and documents",
        "Conversations and messages",
        "Customer leads",
        "Chatbot configuration",
        "AI usage history",
      ].map((item) => (
        <li key={item} className="flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-600" />
          {item}
        </li>
      ))}
    </ul>
  </div>

  {!isWorkspaceOwner && (
    <p className="mt-4 text-sm text-amber-700">
      Only the Workspace Owner can export workspace data.
    </p>
  )}

  <button
    type="button"
    onClick={handleExportWorkspace}
    disabled={!isWorkspaceOwner || exporting || !workspaceId}
    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {exporting ? (
      <Loader2 size={18} className="animate-spin" />
    ) : (
      <Download size={18} />
    )}

    {exporting ? "Preparing Export..." : "Download Workspace Data"}
  </button>

  <p className="mt-3 text-xs leading-5 text-slate-400">
    Your workspace data will be downloaded as a JSON file.
  </p>
</div>
{/* WORKSPACE DATA DELETION */}
<div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
  <div className="mb-5 flex items-center gap-3">
    <div className="rounded-xl bg-red-100 p-3 text-red-700">
      <Trash2 size={22} />
    </div>

    <div>
      <h2 className="font-bold text-slate-900">
        Workspace Data Deletion
      </h2>
      <p className="text-sm text-slate-500">
        Request deletion of your workspace and associated data.
      </p>
    </div>
  </div>

  <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
    <div className="flex items-start gap-2">
      <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
      <p className="text-sm leading-6 text-amber-800">
        Submitting a request does not immediately delete your workspace.
        Your request will remain pending until reviewed and processed.
      </p>
    </div>
  </div>

  {!isWorkspaceOwner ? (
    <p className="text-sm text-slate-500">
      Only the Workspace Owner can submit deletion requests.
    </p>
  ) : (
    <>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        Reason for deletion
      </label>

      <textarea
        value={deletionReason}
        onChange={(event) => setDeletionReason(event.target.value)}
        rows={4}
        maxLength={1000}
        placeholder="Please explain why you want to delete this workspace..."
        className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-red-400"
      />

      <p className="mt-1 text-right text-xs text-slate-400">
        {deletionReason.length}/1000
      </p>

      <button
        type="button"
        onClick={handleSubmitDeletionRequest}
        disabled={
          submittingDeletion ||
          !deletionReason.trim() ||
          deletionRequests.some((request) => request.status === "Pending")
        }
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submittingDeletion ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Trash2 size={18} />
        )}

        {submittingDeletion
          ? "Submitting Request..."
          : "Submit Deletion Request"}
      </button>
    </>
  )}

  <div className="mt-7 border-t border-slate-200 pt-5">
    <h3 className="mb-4 font-bold text-slate-900">
      Deletion Request History
    </h3>

    {loadingDeletion ? (
      <div className="flex justify-center py-6">
        <Loader2 className="animate-spin text-violet-600" size={24} />
      </div>
    ) : deletionRequests.length === 0 ? (
      <div className="rounded-xl bg-slate-50 p-5 text-center">
        <Clock className="mx-auto mb-2 text-slate-400" size={24} />
        <p className="text-sm text-slate-500">
          No deletion requests found.
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        {deletionRequests.map((request) => (
          <div
            key={request._id}
            className="rounded-xl border border-slate-200 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-800">
                Deletion Request
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  request.status === "Pending"
                    ? "bg-amber-100 text-amber-700"
                    : request.status === "Approved"
                    ? "bg-blue-100 text-blue-700"
                    : request.status === "Completed"
                    ? "bg-emerald-100 text-emerald-700"
                    : request.status === "Rejected"
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {request.status}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-600">
              <span className="font-semibold">Reason:</span>{" "}
              {request.reason}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Submitted:{" "}
              {new Date(request.createdAt).toLocaleString()}
            </p>

            {request.reviewNote && (
              <p className="mt-2 text-sm text-slate-600">
                <span className="font-semibold">Review note:</span>{" "}
                {request.reviewNote}
              </p>
            )}

            {request.status === "Pending" && isWorkspaceOwner && (
              <button
                type="button"
                onClick={() => handleCancelDeletionRequest(request._id)}
                disabled={cancellingDeletionId === request._id}
                className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {cancellingDeletionId === request._id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <X size={16} />
                )}

                Cancel Request
              </button>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
</div>
{/* AUDIT LOGS */}
<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-3">
      <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
        <Activity size={22} />
      </div>

      <div>
        <h2 className="font-bold text-slate-900">
          Audit Logs
        </h2>
        <p className="text-sm text-slate-500">
          Track workspace activities and team actions.
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={() =>
        loadAuditLogs(
          workspaceId,
          auditPage,
          auditActionFilter
        )
      }
      disabled={loadingAuditLogs}
      className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      <RefreshCw
        size={16}
        className={loadingAuditLogs ? "animate-spin" : ""}
      />
      Refresh
    </button>
  </div>

  {/* FILTER */}
  <div className="mb-5 flex flex-col gap-3 sm:flex-row">
    <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3">
      <Filter size={17} className="shrink-0 text-slate-400" />

      <select
        value={auditActionFilter}
        onChange={(event) => {
          const action = event.target.value;
          setAuditActionFilter(action);
          loadAuditLogs(workspaceId, 1, action);
        }}
        className="w-full bg-transparent py-3 text-sm text-slate-700 outline-none"
      >
        <option value="">All Activities</option>
        <option value="WORKSPACE_CREATED">Workspace Created</option>
        <option value="WORKSPACE_UPDATED">Workspace Updated</option>
        <option value="AI_USAGE_LIMITS_UPDATED">AI Limits Updated</option>
        <option value="TEAM_MEMBER_INVITED">Team Member Invited</option>
        <option value="TEAM_INVITATION_ACCEPTED">Invitation Accepted</option>
        <option value="TEAM_MEMBER_REMOVED">Team Member Removed</option>
        <option value="KNOWLEDGE_CREATED">Knowledge Created</option>
        <option value="KNOWLEDGE_FILE_UPLOADED">File Uploaded</option>
        <option value="KNOWLEDGE_WEBSITE_IMPORTED">Website Imported</option>
        <option value="KNOWLEDGE_UPDATED">Knowledge Updated</option>
        <option value="KNOWLEDGE_DELETED">Knowledge Deleted</option>
        <option value="CHATBOT_CONFIG_CREATED">Chatbot Created</option>
        <option value="CHATBOT_CONFIG_UPDATED">Chatbot Updated</option>
        <option value="CHATBOT_AVATAR_UPLOADED">Avatar Uploaded</option>
        <option value="WORKSPACE_DELETION_REQUESTED">Deletion Requested</option>
        <option value="WORKSPACE_DELETION_REQUEST_CANCELLED">Deletion Cancelled</option>
      </select>
    </div>

    <div className="flex items-center rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
      <span className="font-semibold text-slate-900">
        {auditPagination.total}
      </span>
      <span className="ml-2">Total Activities</span>
    </div>
  </div>

  {/* LOG LIST */}
  {loadingAuditLogs ? (
    <div className="flex justify-center py-12">
      <Loader2
        size={28}
        className="animate-spin text-violet-600"
      />
    </div>
  ) : auditLogs.length === 0 ? (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
      <Activity
        size={32}
        className="mx-auto mb-3 text-slate-400"
      />

      <p className="font-semibold text-slate-700">
        No audit activities found
      </p>

      <p className="mt-1 text-sm text-slate-500">
        Workspace activities will appear here when recorded.
      </p>
    </div>
  ) : (
    <div className="space-y-3">
      {auditLogs.map((log) => {
        const actor =
          log.actorId?.fullName ||
          log.actorId?.email ||
          "System";

        const actionLabel = (log.action || "")
          .replaceAll("_", " ")
          .toLowerCase()
          .replace(/\b\w/g, (char) => char.toUpperCase());

        return (
          <div
            key={log._id}
            className="rounded-xl border border-slate-200 p-4 transition hover:border-violet-200 hover:bg-violet-50/30"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="rounded-xl bg-violet-100 p-2.5 text-violet-700">
                  <Activity size={18} />
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-800">
                    {actionLabel}
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {log.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span>
                      User:{" "}
                      <strong className="font-semibold text-slate-700">
                        {actor}
                      </strong>
                    </span>

                    {log.actorId?.email && (
                      <span>{log.actorId.email}</span>
                    )}

                    <span>
                      Resource:{" "}
                      <strong className="text-slate-700">
                        {log.resource || "General"}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <span className="shrink-0 text-xs text-slate-400">
                {log.createdAt
                  ? new Date(log.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "Date unavailable"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  )}

  {/* PAGINATION */}
  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
    <p className="text-sm text-slate-500">
      Page {auditPage} of {auditPagination.totalPages}
    </p>

    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() =>
          loadAuditLogs(
            workspaceId,
            auditPage - 1,
            auditActionFilter
          )
        }
        disabled={
          loadingAuditLogs ||
          !auditPagination.hasPrevPage
        }
        className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft size={16} />
        Previous
      </button>

      <button
        type="button"
        onClick={() =>
          loadAuditLogs(
            workspaceId,
            auditPage + 1,
            auditActionFilter
          )
        }
        disabled={
          loadingAuditLogs ||
          !auditPagination.hasNextPage
        }
        className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
        <ChevronRight size={16} />
      </button>
    </div>
  </div>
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
