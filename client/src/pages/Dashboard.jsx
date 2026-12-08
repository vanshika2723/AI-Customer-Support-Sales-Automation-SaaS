
import { useEffect, useState } from "react";
import {
  MessageSquare,
  MessageCircle,
  CheckCircle2,
  Users,
  BookOpen,
  RefreshCw,
  AlertCircle,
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
import ChatWidget from "../components/ChatWidget";

const Dashboard = () => {
  const [workspaceId, setWorkspaceId] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const workspaceResponse = await API.get("/workspaces");
        const workspaces = workspaceResponse.data.workspaces || [];

        if (workspaces.length === 0) {
          setError("No workspace found. Please create a workspace first.");
          return;
        }

        const selectedWorkspace = workspaces[0].workspace || workspaces[0];
        const id = selectedWorkspace._id;

        if (!id) {
          throw new Error("Workspace ID not found.");
        }

        setWorkspaceId(id);

        const analyticsResponse = await API.get(`/analytics/${id}`);
        setAnalytics(analyticsResponse.data.analytics);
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
  }, []);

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
        { name: "Qualified", leads: analytics.leads.qualified },
        { name: "Converted", leads: analytics.leads.converted },
      ]
    : [];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className="animate-spin text-violet-600" size={30} />
      </div>
    );
  }

  if (error) {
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
                      {stat.value}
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

        <div className="grid gap-5 xl:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Lead Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Current lead pipeline by status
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
              Current support activity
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
                        {item.value}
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
                  {analytics.conversations.total}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Chatbot Widget */}
      <ChatWidget workspaceId={workspaceId} />
    </>
  );
};

export default Dashboard;
