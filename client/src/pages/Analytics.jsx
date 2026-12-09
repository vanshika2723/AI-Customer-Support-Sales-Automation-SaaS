
import { useEffect, useState } from "react";
import {
  BarChart3,
  MessageSquare,
  CheckCircle2,
  Users,
  BookOpen,
  TrendingUp,
  Loader2,
  AlertCircle,
  RefreshCw,
  Target,
  UserCheck,
  XCircle,
  Bot,
  Zap,
  Coins,
  Activity,
  AlertTriangle,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import API from "../services/api";

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const workspaceResponse = await API.get("/workspaces");
      const workspaces = workspaceResponse.data.workspaces || [];

      if (!workspaces.length) {
        setAnalytics(null);
        setError("No workspace found. Please create a workspace first.");
        return;
      }

      const firstWorkspace = workspaces[0];

      const workspace =
        firstWorkspace.workspace ||
        firstWorkspace.workspaceId ||
        firstWorkspace;

      const workspaceId = workspace?._id;

      if (!workspaceId) {
        setAnalytics(null);
        setError("Unable to identify your workspace.");
        return;
      }

      const response = await API.get(`/analytics/${workspaceId}`);

      const data = response.data.analytics || response.data;

      const conversations = data.conversations || {};
      const leads = data.leads || {};
      const aiUsage = data.aiUsage || {};
      const fallback = data.fallback || {};

      setAnalytics({
        totalConversations: conversations.total ?? 0,
        openConversations: conversations.open ?? 0,
        resolvedConversations: conversations.resolved ?? 0,

        totalLeads: leads.total ?? 0,
        newLeads: leads.new ?? 0,
        contactedLeads: leads.contacted ?? 0,
        qualifiedLeads: leads.qualified ?? 0,
        convertedLeads: leads.converted ?? 0,
        lostLeads: leads.lost ?? 0,

        conversionRate:
          leads.conversionRate ??
          leads.conversionSummary?.conversionRate ??
          0,

        totalMessages: data.totalMessages ?? 0,
        totalKnowledgeItems: data.totalKnowledgeItems ?? 0,

        // AI Usage Analytics
        totalAIRequests: aiUsage.totalRequests ?? 0,
        successfulAIRequests: aiUsage.successfulRequests ?? 0,
        failedAIRequests: aiUsage.failedRequests ?? 0,
        inputTokens: aiUsage.inputTokens ?? 0,
        outputTokens: aiUsage.outputTokens ?? 0,
        totalAITokens: aiUsage.totalTokens ?? 0,

        // AI Fallback Analytics
        totalAIResponses: fallback.totalAIResponses ?? data.totalAIResponses ?? 0,
        fallbackResponses:
          fallback.fallbackResponses ?? data.fallbackResponses ?? 0,
        fallbackRate:
          fallback.fallbackRate ?? data.fallbackRate ?? 0,
      });
    } catch (err) {
      setAnalytics(null);
      setError(
        err.response?.data?.message ||
          "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const stats = [
    {
      title: "Total Conversations",
      value: analytics?.totalConversations ?? 0,
      icon: MessageSquare,
      color: "bg-violet-100 text-violet-700",
    },
    {
      title: "Open Conversations",
      value: analytics?.openConversations ?? 0,
      icon: TrendingUp,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Resolved Conversations",
      value: analytics?.resolvedConversations ?? 0,
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Total Leads",
      value: analytics?.totalLeads ?? 0,
      icon: Users,
      color: "bg-amber-100 text-amber-700",
    },
    {
      title: "New Leads",
      value: analytics?.newLeads ?? 0,
      icon: BarChart3,
      color: "bg-pink-100 text-pink-700",
    },
    {
      title: "Contacted Leads",
      value: analytics?.contactedLeads ?? 0,
      icon: UserCheck,
      color: "bg-sky-100 text-sky-700",
    },
    {
      title: "Qualified Leads",
      value: analytics?.qualifiedLeads ?? 0,
      icon: TrendingUp,
      color: "bg-indigo-100 text-indigo-700",
    },
    {
      title: "Converted Leads",
      value: analytics?.convertedLeads ?? 0,
      icon: CheckCircle2,
      color: "bg-green-100 text-green-700",
    },
    {
      title: "Lost Leads",
      value: analytics?.lostLeads ?? 0,
      icon: XCircle,
      color: "bg-red-100 text-red-700",
    },
    {
      title: "Knowledge Articles",
      value: analytics?.totalKnowledgeItems ?? 0,
      icon: BookOpen,
      color: "bg-cyan-100 text-cyan-700",
    },
  ];

  const aiStats = [
    {
      title: "Total AI Requests",
      value: analytics?.totalAIRequests ?? 0,
      description: "AI requests recorded",
      icon: Bot,
      color: "bg-violet-100 text-violet-700",
    },
    {
      title: "Successful Requests",
      value: analytics?.successfulAIRequests ?? 0,
      description: "Successfully processed",
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Failed Requests",
      value: analytics?.failedAIRequests ?? 0,
      description: "Unsuccessful AI requests",
      icon: AlertTriangle,
      color: "bg-red-100 text-red-700",
    },
    {
      title: "Total AI Tokens",
      value: (analytics?.totalAITokens ?? 0).toLocaleString(),
      description: "Input + output tokens",
      icon: Coins,
      color: "bg-amber-100 text-amber-700",
    },
  ];

  const conversationChartData = [
    {
      name: "Conversations",
      Open: analytics?.openConversations ?? 0,
      Resolved: analytics?.resolvedConversations ?? 0,
    },
  ];

  const leadChartData = [
    {
      name: "Lead Pipeline",
      New: analytics?.newLeads ?? 0,
      Contacted: analytics?.contactedLeads ?? 0,
      Qualified: analytics?.qualifiedLeads ?? 0,
      Converted: analytics?.convertedLeads ?? 0,
      Lost: analytics?.lostLeads ?? 0,
    },
  ];

  const conversionRate = analytics?.conversionRate ?? 0;
  const fallbackRate = analytics?.fallbackRate ?? 0;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-violet-600" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-3 text-red-700">
          <AlertCircle size={22} />
          <p className="font-medium">{error}</p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="mt-4 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-violet-600">
            Performance Overview
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Analytics
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Track conversations, leads, AI usage and knowledge base activity.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* General Statistics */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Business Overview
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                >
                  <Icon size={21} />
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <h2 className="mt-1 text-3xl font-bold text-slate-900">
                  {stat.value}
                </h2>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Usage & Performance */}
      <section className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <Zap size={22} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              AI Usage & Performance
            </h2>

            <p className="text-sm text-slate-500">
              Monitor AI requests, token consumption and response reliability.
            </p>
          </div>
        </div>

        {/* AI Statistics */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {aiStats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                >
                  <Icon size={21} />
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <h3 className="mt-1 text-3xl font-bold text-slate-900">
                  {stat.value}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Token Breakdown */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <Activity size={20} />
              </div>

              <p className="font-semibold text-slate-700">
                Input Tokens
              </p>
            </div>

            <p className="mt-5 text-2xl font-bold text-slate-900">
              {(analytics?.inputTokens ?? 0).toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Tokens sent to the AI model
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Bot size={20} />
              </div>

              <p className="font-semibold text-slate-700">
                Output Tokens
              </p>
            </div>

            <p className="mt-5 text-2xl font-bold text-slate-900">
              {(analytics?.outputTokens ?? 0).toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Tokens generated by the AI model
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Coins size={20} />
              </div>

              <p className="font-semibold text-slate-700">
                Combined Tokens
              </p>
            </div>

            <p className="mt-5 text-2xl font-bold text-slate-900">
              {(analytics?.totalAITokens ?? 0).toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Total recorded AI token consumption
            </p>
          </div>
        </div>

        {/* Fallback Performance */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <AlertCircle size={22} />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">
                  AI Fallback Responses
                </h3>

                <p className="text-xs text-slate-500">
                  Responses where AI could not provide a normal answer
                </p>
              </div>
            </div>

            <p className="mt-6 text-3xl font-bold text-slate-900">
              {(analytics?.fallbackResponses ?? 0).toLocaleString()}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Out of {(analytics?.totalAIResponses ?? 0).toLocaleString()} AI responses
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                <TrendingUp size={22} />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">
                  Fallback Rate
                </h3>

                <p className="text-xs text-slate-500">
                  Percentage of AI responses marked as fallback
                </p>
              </div>
            </div>

            <p className="mt-6 text-3xl font-bold text-slate-900">
              {fallbackRate}%
            </p>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-orange-500 transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.max(0, fallbackRate))}%`,
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Lead Conversion Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-emerald-700">
                Sales Performance
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Lead Conversion Summary
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Overview of leads successfully converted into customers.
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Target size={24} />
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Total Leads</p>

              <p className="mt-2 text-3xl font-bold text-slate-900">
                {analytics?.totalLeads ?? 0}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">
                Converted Leads
              </p>

              <p className="mt-2 text-3xl font-bold text-emerald-700">
                {analytics?.convertedLeads ?? 0}
              </p>
            </div>

            <div className="rounded-xl bg-violet-50 p-4">
              <p className="text-sm text-violet-700">
                Conversion Rate
              </p>

              <p className="mt-2 text-3xl font-bold text-violet-700">
                {conversionRate}%
              </p>
            </div>
          </div>
        </div>

        {/* Conversion Rate Indicator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <TrendingUp size={22} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Conversion Rate
              </h3>

              <p className="text-xs text-slate-500">
                Converted / Total Leads
              </p>
            </div>
          </div>

          <div className="mt-7 flex items-end justify-between">
            <p className="text-4xl font-bold text-slate-900">
              {conversionRate}%
            </p>

            <p className="text-sm font-medium text-slate-500">
              {analytics?.convertedLeads ?? 0} of{" "}
              {analytics?.totalLeads ?? 0}
            </p>
          </div>

          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-600 transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, conversionRate))}%`,
              }}
            />
          </div>

          <p className="mt-3 text-xs text-slate-500">
            {analytics?.totalLeads
              ? "Percentage of total leads that have been converted."
              : "No leads available to calculate conversion rate yet."}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Conversations Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Open and resolved conversations
          </p>

          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conversationChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />

                <Bar
                  dataKey="Open"
                  fill="#8b5cf6"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="Resolved"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Lead Pipeline
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Complete lead distribution by status
          </p>

          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />

                <Bar
                  dataKey="New"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="Contacted"
                  fill="#0ea5e9"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="Qualified"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="Converted"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="Lost"
                  fill="#ef4444"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Activity Summary
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">
              Total Messages
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {analytics?.totalMessages ?? 0}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">
              Knowledge Articles
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {analytics?.totalKnowledgeItems ?? 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Analytics;
