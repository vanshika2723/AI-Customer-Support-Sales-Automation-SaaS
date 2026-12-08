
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
        setError("Unable to identify your workspace.");
        return;
      }

      const response = await API.get(`/analytics/${workspaceId}`);

      setAnalytics(response.data.analytics || response.data);
    } catch (err) {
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
      title: "Knowledge Articles",
      value: analytics?.totalKnowledgeItems ?? 0,
      icon: BookOpen,
      color: "bg-cyan-100 text-cyan-700",
    },
  ];

  const chartData = [
    {
      name: "Conversations",
      Open: analytics?.openConversations ?? 0,
      Resolved: analytics?.resolvedConversations ?? 0,
    },
    {
      name: "Leads",
      New: analytics?.newLeads ?? 0,
      Qualified: analytics?.qualifiedLeads ?? 0,
      Converted: analytics?.convertedLeads ?? 0,
    },
  ];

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-violet-600">
            Performance Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track conversations, leads and knowledge base activity.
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

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                >
                  <Icon size={21} />
                </div>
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
              <BarChart data={chartData.slice(0, 1)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="Open" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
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
            Leads Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Lead pipeline by status
          </p>

          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.slice(1)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="New" fill="#f59e0b" radius={[6, 6, 0, 0]} />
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
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Activity Summary
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Total Messages</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {analytics?.totalMessages ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Knowledge Articles</p>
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
