
import { useEffect, useState, useCallback } from "react";
import {
  MessageSquare,
  MessageCircle,
  CheckCircle2,
  Users,
  BookOpen,
  RefreshCw,
  AlertCircle,
  PlusCircle,
  Building2,
  Bot,
  Zap,
  Coins,
  TrendingUp,
  AlertTriangle,
  CalendarDays,
  Filter,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";

import { Link } from "react-router-dom";
import API from "../services/api";
import ChatWidget from "../components/ChatWidget";
import OnboardingChecklist from "../components/OnboardingChecklist";

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const getPercentage = (value, limit) => {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.max(0, (value / limit) * 100));
};

// Format local date without UTC conversion issues.
const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDateRange = (preset) => {
  const today = new Date();
  const end = formatLocalDate(today);
  const startDate = new Date(today);

  if (preset === "today") {
    return { startDate: end, endDate: end };
  }

  if (preset === "7days") {
    startDate.setDate(startDate.getDate() - 6);
    return {
      startDate: formatLocalDate(startDate),
      endDate: end,
    };
  }

  if (preset === "30days") {
    startDate.setDate(startDate.getDate() - 29);
    return {
      startDate: formatLocalDate(startDate),
      endDate: end,
    };
  }

  return { startDate: "", endDate: "" };
};

const Dashboard = () => {
  const [workspaceId, setWorkspaceId] = useState("");
  const [hasWorkspace, setHasWorkspace] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState("");

  const [datePreset, setDatePreset] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedRange, setAppliedRange] = useState({
    startDate: "",
    endDate: "",
  });

  const fetchAnalytics = useCallback(async (id, range = {}) => {
    const params = {};

    if (range.startDate) params.startDate = range.startDate;
    if (range.endDate) params.endDate = range.endDate;

    const response = await API.get(`/analytics/${id}`, { params });
    setAnalytics(response.data.analytics);
  }, []);

  // Load workspace once.
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const workspaceResponse = await API.get("/workspaces");
        const workspaces = workspaceResponse.data.workspaces || [];

        if (workspaces.length === 0) {
          setHasWorkspace(false);
          setWorkspaceId("");
          setAnalytics(null);
          return;
        }

        setHasWorkspace(true);

        const selectedWorkspace =
          workspaces[0].workspace ||
          workspaces[0].workspaceId ||
          workspaces[0];

        const id = selectedWorkspace?._id;

        if (!id) {
          throw new Error("Workspace ID not found.");
        }

        setWorkspaceId(id);
        await fetchAnalytics(id, {});
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [fetchAnalytics]);

  const applyDateFilter = async (range) => {
    if (!workspaceId) return;

    if (
      range.startDate &&
      range.endDate &&
      range.startDate > range.endDate
    ) {
      setError("Start date cannot be after end date.");
      return;
    }

    try {
      setFilterLoading(true);
      setError("");

      await fetchAnalytics(workspaceId, range);
      setAppliedRange(range);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to apply date filter."
      );
    } finally {
      setFilterLoading(false);
    }
  };

  const handlePresetChange = async (preset) => {
    setDatePreset(preset);

    if (preset === "custom") return;

    const range =
      preset === "all"
        ? { startDate: "", endDate: "" }
        : getDateRange(preset);

    setStartDate(range.startDate);
    setEndDate(range.endDate);

    await applyDateFilter(range);
  };

  const handleCustomFilter = async () => {
    if (!startDate || !endDate) {
      setError("Please select both start date and end date.");
      return;
    }

    await applyDateFilter({ startDate, endDate });
  };

  const stats = analytics
    ? [
        {
          label: "Total Conversations",
          value: analytics.conversations.total,
          icon: MessageSquare,
          color: "bg-violet-100 text-violet-700",
        },
        {
          label: "Open Conversations",
          value: analytics.conversations.open,
          icon: MessageCircle,
          color: "bg-blue-100 text-blue-700",
        },
        {
          label: "Resolved Conversations",
          value: analytics.conversations.resolved,
          icon: CheckCircle2,
          color: "bg-emerald-100 text-emerald-700",
        },
        {
          label: "Total Leads",
          value: analytics.leads.total,
          icon: Users,
          color: "bg-amber-100 text-amber-700",
        },
        {
          label: "Total Messages",
          value: analytics.totalMessages,
          icon: MessageCircle,
          color: "bg-pink-100 text-pink-700",
        },
        {
          label: "Knowledge Items",
          value: analytics.totalKnowledgeItems,
          icon: BookOpen,
          color: "bg-indigo-100 text-indigo-700",
        },
      ]
    : [];

  const chartData = analytics
    ? [
        { name: "New", leads: analytics.leads.new },
        { name: "Contacted", leads: analytics.leads.contacted },
        { name: "Qualified", leads: analytics.leads.qualified },
        { name: "Converted", leads: analytics.leads.converted },
        { name: "Lost", leads: analytics.leads.lost },
      ]
    : [];

  const monthlyAI = analytics?.monthlyAIUsage;
  const aiHistory = analytics?.aiUsageHistory || [];

  const requestUsage = monthlyAI?.usage?.requests || 0;
  const tokenUsage = monthlyAI?.usage?.tokens || 0;

  const requestLimit = monthlyAI?.limits?.requests || 0;
  const tokenLimit = monthlyAI?.limits?.tokens || 0;

  const requestRemaining = monthlyAI?.remaining?.requests ?? 0;
  const tokenRemaining = monthlyAI?.remaining?.tokens ?? 0;

  const requestPercentage = getPercentage(requestUsage, requestLimit);
  const tokenPercentage = getPercentage(tokenUsage, tokenLimit);

  const isAILimitReached = monthlyAI?.limitReached === true;
  const isAIWarning = monthlyAI?.warning === true;
  const isAILimitsDisabled = monthlyAI?.enabled === false;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className="animate-spin text-violet-600" size={30} />
      </div>
    );
  }

  if (!hasWorkspace && !error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Set up your business workspace to get started.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <Building2 size={32} />
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Create your first workspace
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Set up your business profile, add your knowledge base,
            configure your AI chatbot and manage customer conversations
            from one place.
          </p>

          <Link
            to="/workspace"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <PlusCircle size={18} />
            Create Workspace
          </Link>
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-white p-8">
        <AlertCircle className="mb-3 text-amber-600" size={30} />
        <h2 className="text-lg font-bold text-slate-900">
          Dashboard unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <p className="mt-3 text-xs text-slate-500">
          Workspace ID: {workspaceId || "Not available"}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Monitor your customer support performance.
            </p>
          </div>

          <span className="w-fit rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            Live database statistics
          </span>
        </div>

        <OnboardingChecklist workspaceId={workspaceId} />

        {/* DATE RANGE ANALYTICS FILTER */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="text-violet-600" size={21} />
            <div>
              <h2 className="font-bold text-slate-900">
                Date-Range Analytics
              </h2>
              <p className="text-xs text-slate-500">
                Filter conversations, leads and messages by date.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: "All Time", value: "all" },
              { label: "Today", value: "today" },
              { label: "Last 7 Days", value: "7days" },
              { label: "Last 30 Days", value: "30days" },
              { label: "Custom Range", value: "custom" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handlePresetChange(option.value)}
                disabled={filterLoading}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
                  datePreset === option.value
                    ? "border-violet-600 bg-violet-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {datePreset === "custom" && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  max={endDate || formatLocalDate(new Date())}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  max={formatLocalDate(new Date())}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <button
                type="button"
                onClick={handleCustomFilter}
                disabled={filterLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                {filterLoading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Filter size={16} />
                )}
                Apply Filter
              </button>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">
              {appliedRange.startDate
                ? `Showing: ${appliedRange.startDate} to ${appliedRange.endDate}`
                : "Showing all available records"}
            </p>
            {filterLoading && (
              <span className="flex items-center gap-2 text-xs font-medium text-violet-600">
                <RefreshCw size={13} className="animate-spin" />
                Updating analytics...
              </span>
            )}
          </div>

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}
        </section>

        {/* EXISTING STATISTICS */}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {stat.label}
                    </p>
                    <h2 className="mt-3 text-3xl font-bold text-slate-900">
                      {formatNumber(stat.value)}
                    </h2>
                  </div>
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={23} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FALLBACK ANALYTICS */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              AI Fallback Responses
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {formatNumber(analytics.fallback?.fallbackResponses)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {analytics.fallback?.fallbackRate || 0}% fallback rate
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Lead Conversion Rate
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">
              {analytics.leads.conversionRate || 0}%
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Converted leads / Total leads
            </p>
          </div>
        </div>

        {/* AI USAGE OVERVIEW */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Bot className="text-violet-600" size={23} />
                <h2 className="text-xl font-bold text-slate-900">
                  AI Usage Overview
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Monitor your workspace's monthly AI consumption.
              </p>
            </div>

            <Link
              to="/settings"
              className="w-fit rounded-xl border border-violet-200 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
            >
              Manage AI Limits
            </Link>
          </div>

          {monthlyAI ? (
            <>
              <div
                className={`flex items-start gap-3 rounded-xl border p-4 ${
                  isAILimitReached
                    ? "border-red-200 bg-red-50"
                    : isAIWarning
                    ? "border-amber-200 bg-amber-50"
                    : isAILimitsDisabled
                    ? "border-slate-200 bg-slate-50"
                    : "border-emerald-200 bg-emerald-50"
                }`}
              >
                {isAILimitReached ? (
                  <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                ) : isAIWarning ? (
                  <AlertTriangle className="mt-0.5 shrink-0 text-amber-600" size={20} />
                ) : (
                  <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={20} />
                )}

                <div>
                  <p
                    className={`text-sm font-bold ${
                      isAILimitReached
                        ? "text-red-800"
                        : isAIWarning
                        ? "text-amber-800"
                        : isAILimitsDisabled
                        ? "text-slate-700"
                        : "text-emerald-800"
                    }`}
                  >
                    {monthlyAI.message ||
                      (isAILimitReached
                        ? "AI usage limit reached"
                        : isAIWarning
                        ? "AI usage warning"
                        : isAILimitsDisabled
                        ? "AI usage limits are disabled"
                        : "AI usage is within limits")}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {monthlyAI.period?.start
                      ? `Usage period started: ${new Date(
                          monthlyAI.period.start
                        ).toLocaleDateString("en-IN")}`
                      : "Current monthly usage"}
                  </p>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        Monthly AI Requests
                      </p>
                      <h3 className="mt-2 text-3xl font-bold text-slate-900">
                        {formatNumber(requestUsage)}
                      </h3>
                    </div>
                    <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                      <Zap size={23} />
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="text-slate-500">
                        {requestLimit > 0
                          ? `${formatNumber(requestUsage)} / ${formatNumber(requestLimit)}`
                          : "Unlimited"}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {requestLimit > 0
                          ? `${requestPercentage.toFixed(1)}%`
                          : "No limit"}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          requestPercentage >= 100
                            ? "bg-red-500"
                            : requestPercentage >= (monthlyAI.warningThreshold || 80)
                            ? "bg-amber-500"
                            : "bg-violet-600"
                        }`}
                        style={{ width: `${requestPercentage}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Remaining:{" "}
                    <span className="font-semibold text-slate-700">
                      {requestLimit > 0
                        ? formatNumber(requestRemaining)
                        : "Unlimited"}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        Monthly Tokens
                      </p>
                      <h3 className="mt-2 text-3xl font-bold text-slate-900">
                        {formatNumber(tokenUsage)}
                      </h3>
                    </div>
                    <div className="rounded-xl bg-sky-100 p-3 text-sky-700">
                      <Coins size={23} />
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="text-slate-500">
                        {tokenLimit > 0
                          ? `${formatNumber(tokenUsage)} / ${formatNumber(tokenLimit)}`
                          : "Unlimited"}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {tokenLimit > 0
                          ? `${tokenPercentage.toFixed(1)}%`
                          : "No limit"}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          tokenPercentage >= 100
                            ? "bg-red-500"
                            : tokenPercentage >= (monthlyAI.warningThreshold || 80)
                            ? "bg-amber-500"
                            : "bg-sky-600"
                        }`}
                        style={{ width: `${tokenPercentage}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Remaining:{" "}
                    <span className="font-semibold text-slate-700">
                      {tokenLimit > 0
                        ? formatNumber(tokenRemaining)
                        : "Unlimited"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Successful AI Requests
                  </p>
                  <p className="mt-2 text-2xl font-bold text-emerald-600">
                    {formatNumber(analytics.aiUsage.successfulRequests)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Failed AI Requests
                  </p>
                  <p className="mt-2 text-2xl font-bold text-red-600">
                    {formatNumber(analytics.aiUsage.failedRequests)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total Tokens
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatNumber(tokenUsage)}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              Monthly AI quota data is unavailable. Check the analytics controller.
            </div>
          )}

          {/* SIX MONTHS AI USAGE CHART */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <TrendingUp className="text-violet-600" size={21} />
              <div>
                <h3 className="font-bold text-slate-900">
                  AI Usage History
                </h3>
                <p className="text-sm text-slate-500">
                  Monthly requests and token consumption over the last six months.
                </p>
              </div>
            </div>

            {aiHistory.length > 0 ? (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={aiHistory}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis yAxisId="requests" allowDecimals={false} />
                    <YAxis
                      yAxisId="tokens"
                      orientation="right"
                      allowDecimals={false}
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        formatNumber(value),
                        name,
                      ]}
                    />
                    <Legend />
                    <Line
                      yAxisId="requests"
                      type="monotone"
                      dataKey="requests"
                      name="AI Requests"
                      stroke="#7C3AED"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                    <Line
                      yAxisId="tokens"
                      type="monotone"
                      dataKey="totalTokens"
                      name="Total Tokens"
                      stroke="#0891B2"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-60 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
                No AI usage history available yet.
              </div>
            )}
          </div>
        </section>

        {/* LEAD OVERVIEW AND CONVERSATION SUMMARY */}
        <div className="grid gap-5 xl:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Lead Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Lead pipeline for the selected date range
            </p>
            <div className="mt-6 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="leads"
                    fill="#7C3AED"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Conversation Summary
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Support activity for the selected date range
            </p>

            <div className="mt-6 space-y-6">
              {[
                {
                  label: "Open",
                  value: analytics.conversations.open,
                  color: "bg-blue-500",
                },
                {
                  label: "Resolved",
                  value: analytics.conversations.resolved,
                  color: "bg-emerald-500",
                },
              ].map((item) => {
                const total = analytics.conversations.total;
                const percentage =
                  total > 0 ? (item.value / total) * 100 : 0;

                return (
                  <div key={item.label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-medium text-slate-700">
                        {item.label}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatNumber(item.value)}
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="rounded-xl bg-violet-50 p-4">
                <p className="text-sm text-violet-700">
                  Total Conversations
                </p>
                <p className="mt-1 text-2xl font-bold text-violet-900">
                  {formatNumber(analytics.conversations.total)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ChatWidget workspaceId={workspaceId} />
    </>
  );
};

export default Dashboard;
