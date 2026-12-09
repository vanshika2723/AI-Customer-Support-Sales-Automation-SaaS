
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Pencil,
  X,
  AlertCircle,
  Mail,
  Phone,
  Building2,
  Download,
  Filter,
  MessageSquare,
  Clock3,
  Bot,
  UserRound,
  UserCheck,
} from "lucide-react";
import API from "../services/api";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  company: "",
  source: "chatbot",
  status: "New",
  notes: "",
};

const STATUSES = [
  "All",
  "New",
  "Contacted",
  "Qualified",
  "Converted",
  "Lost",
];

const SOURCES = ["All", "chatbot", "website", "manual", "other"];

const statusClasses = {
  New: "bg-blue-100 text-blue-700",
  Contacted: "bg-amber-100 text-amber-700",
  Qualified: "bg-violet-100 text-violet-700",
  Converted: "bg-emerald-100 text-emerald-700",
  Lost: "bg-red-100 text-red-700",
  Open: "bg-blue-100 text-blue-700",
  Pending: "bg-amber-100 text-amber-700",
  Resolved: "bg-emerald-100 text-emerald-700",
  Closed: "bg-slate-100 text-slate-600",
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString();
};

const getMemberUser = (member) => {
  if (!member?.userId) return null;

  return typeof member.userId === "object"
    ? member.userId
    : null;
};

const senderDetails = (senderType) => {
  switch (senderType) {
    case "customer":
      return {
        label: "Customer",
        icon: UserRound,
        style: "bg-blue-50 border-blue-100",
      };
    case "ai":
      return {
        label: "AI Assistant",
        icon: Bot,
        style: "bg-violet-50 border-violet-100",
      };
    case "agent":
      return {
        label: "Support Agent",
        icon: UserRound,
        style: "bg-emerald-50 border-emerald-100",
      };
    case "system":
      return {
        label: "System",
        icon: MessageSquare,
        style: "bg-slate-50 border-slate-200",
      };
    default:
      return {
        label: senderType || "Message",
        icon: MessageSquare,
        style: "bg-slate-50 border-slate-200",
      };
  }
};

const Leads = () => {
  const [workspaceId, setWorkspaceId] = useState("");
  const [leads, setLeads] = useState([]);
  const [members, setMembers] = useState([]);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [assignedFilter, setAssignedFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [memberError, setMemberError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  // Conversation history
  const [conversations, setConversations] = useState([]);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [conversationError, setConversationError] = useState("");

  // Active Support Agents
  const agents = members
    .filter(
      (member) =>
        member.role === "Support Agent" &&
        member.status === "Active" &&
        getMemberUser(member)?._id
    )
    .map((member) => ({
      id: getMemberUser(member)._id,
      name: getMemberUser(member).fullName || "Support Agent",
      email: getMemberUser(member).email || "",
    }));

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // Load workspace
  useEffect(() => {
    const loadWorkspace = async () => {
      try {
        const response = await API.get("/workspaces");
        const workspaces = response.data.workspaces || [];

        const firstWorkspace =
          workspaces[0]?.workspace ||
          workspaces[0]?.workspaceId ||
          workspaces[0];

        const id = firstWorkspace?._id;

        if (!id) {
          throw new Error(
            "No workspace found. Please create a workspace first."
          );
        }

        setWorkspaceId(id);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load workspace."
        );
        setLoading(false);
      }
    };

    loadWorkspace();
  }, []);

  // Fetch workspace members
  const fetchMembers = useCallback(async () => {
    if (!workspaceId) return;

    try {
      setMembersLoading(true);
      setMemberError("");

      const response = await API.get(
        `/workspace-members/${workspaceId}`
      );

      setMembers(response.data.members || []);
    } catch (err) {
      setMemberError(
        err.response?.data?.message ||
          "Unable to load support agents."
      );
    } finally {
      setMembersLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  // Fetch leads
  const fetchLeads = useCallback(async () => {
    if (!workspaceId) return;

    try {
      setLoading(true);
      setError("");

      const params = {
        search: debouncedSearch,
        status: filter,
        source: sourceFilter,
      };

      if (assignedFilter === "unassigned") {
        params.assignedTo = "unassigned";
      } else if (assignedFilter !== "All") {
        params.assignedTo = assignedFilter;
      }

      const response = await API.get(`/leads/${workspaceId}`, {
        params,
      });

      setLeads(response.data.leads || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load leads."
      );
    } finally {
      setLoading(false);
    }
  }, [
    workspaceId,
    debouncedSearch,
    filter,
    sourceFilter,
    assignedFilter,
  ]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Fetch conversation history
  const fetchLeadConversations = async (leadId) => {
    try {
      setConversationLoading(true);
      setConversationError("");
      setConversations([]);

      const response = await API.get(
        `/leads/${leadId}/conversations`
      );

      setConversations(response.data.conversations || []);
    } catch (err) {
      setConversationError(
        err.response?.data?.message ||
          "Unable to load conversation history."
      );
    } finally {
      setConversationLoading(false);
    }
  };

  // Assign or unassign lead
  const handleAssignment = async (leadId, agentId) => {
    try {
      setAssignmentLoading(leadId);
      setError("");
      setSuccess("");

      await API.put(`/leads/${leadId}`, {
        assignedTo: agentId || null,
      });

      setSuccess(
        agentId
          ? "Lead assigned successfully."
          : "Lead unassigned successfully."
      );

      // Reload server data to get populated assignedTo details.
      await fetchLeads();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update lead assignment."
      );
      await fetchLeads();
    } finally {
      setAssignmentLoading("");
    }
  };

  // Open create form
  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setConversations([]);
    setConversationError("");
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (lead) => {
    setEditingId(lead._id);

    setForm({
      name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || "",
      company: lead.company || "",
      source: lead.source || "other",
      status: lead.status || "New",
      notes: lead.notes || "",
    });

    setConversations([]);
    setConversationError("");
    setError("");
    setSuccess("");
    setShowForm(true);

    fetchLeadConversations(lead._id);
  };

  // Close modal
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setConversations([]);
    setConversationError("");
  };

  // Form changes
  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Create or update lead
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim(),
        notes: form.notes.trim(),
      };

      if (editingId) {
        await API.put(`/leads/${editingId}`, payload);
        setSuccess("Lead updated successfully.");
      } else {
        await API.post("/leads", {
          ...payload,
          workspaceId,
        });

        setSuccess("Lead created successfully.");
      }

      closeForm();
      await fetchLeads();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save lead."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete lead
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this lead?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await API.delete(`/leads/${id}`);

      setLeads((prev) =>
        prev.filter((lead) => lead._id !== id)
      );

      setSuccess("Lead deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete lead."
      );
    }
  };

  // Export CSV
  const handleExportCSV = async () => {
    if (!workspaceId) return;

    try {
      setExporting(true);
      setError("");
      setSuccess("");

      const response = await API.get(
        `/leads/${workspaceId}/export`,
        {
          responseType: "blob",
        }
      );

      const blob = new Blob(
        ["\uFEFF", response.data],
        { type: "text/csv;charset=utf-8;" }
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "vireleo-leads.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setSuccess("Leads CSV exported successfully.");
    } catch (err) {
      setError("Unable to export leads. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  // Statistics
  const statusCounts = {
    total: leads.length,
    new: leads.filter((lead) => lead.status === "New").length,
    qualified: leads.filter((lead) => lead.status === "Qualified").length,
    converted: leads.filter((lead) => lead.status === "Converted").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Leads Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track customer leads and manage your sales pipeline.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              fetchLeads();
              fetchMembers();
            }}
            disabled={loading || membersLoading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading || membersLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={handleExportCSV}
            disabled={exporting || !workspaceId}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <Download size={16} />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>

          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
          >
            <Plus size={17} />
            Add Lead
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {memberError && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle size={18} />
          {memberError}
          <button
            onClick={fetchMembers}
            className="ml-auto font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Matching Leads",
            value: statusCounts.total,
            color: "bg-violet-100 text-violet-700",
          },
          {
            label: "New Leads",
            value: statusCounts.new,
            color: "bg-blue-100 text-blue-700",
          },
          {
            label: "Qualified",
            value: statusCounts.qualified,
            color: "bg-amber-100 text-amber-700",
          },
          {
            label: "Converted",
            value: statusCounts.converted,
            color: "bg-emerald-100 text-emerald-700",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}
            >
              <Users size={20} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              {stat.label}
            </p>

            <h2 className="mt-1 text-3xl font-bold text-slate-900">
              {stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Leads Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Search and Filters */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone or company..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-violet-400"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 text-slate-400">
              <Filter size={16} />
              <span className="text-xs font-semibold">Filters</span>
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-violet-400"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === "All" ? "All Statuses" : status}
                </option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-violet-400"
            >
              {SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source === "All"
                    ? "All Sources"
                    : source.charAt(0).toUpperCase() + source.slice(1)}
                </option>
              ))}
            </select>

            <select
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-violet-400"
            >
              <option value="All">All Assignments</option>
              <option value="unassigned">Unassigned</option>

              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading and Table */}
        {loading ? (
          <div className="flex justify-center py-16">
            <RefreshCw
              className="animate-spin text-violet-600"
              size={26}
            />
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 text-center">
            <Users
              size={38}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-4 font-bold text-slate-800">
              No leads found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Add a new lead or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Lead</th>
                  <th className="px-5 py-4 font-semibold">Contact</th>
                  <th className="px-5 py-4 font-semibold">Source</th>
                  <th className="px-5 py-4 font-semibold">Assigned To</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => (
                  <tr
                    key={lead._id}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {lead.name}
                      </p>

                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Building2 size={13} />
                        {lead.company || "No company"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="flex items-center gap-2 text-sm text-slate-700">
                        <Mail size={14} className="text-slate-400" />
                        {lead.email}
                      </p>

                      {lead.phone && (
                        <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <Phone size={13} className="text-slate-400" />
                          {lead.phone}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm capitalize text-slate-600">
                      {lead.source || "other"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="min-w-[190px]">
                        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <UserCheck size={14} />
                          {lead.assignedTo?.fullName || "Unassigned"}
                        </div>

                        <select
                          value={lead.assignedTo?._id || ""}
                          disabled={
                            assignmentLoading === lead._id ||
                            membersLoading
                          }
                          onChange={(e) =>
                            handleAssignment(lead._id, e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 outline-none focus:border-violet-400 disabled:cursor-not-allowed disabled:opacity-60"
                          title="Assign this lead to a support agent"
                        >
                          <option value="">Unassigned</option>

                          {agents.map((agent) => (
                            <option key={agent.id} value={agent.id}>
                              {agent.name}
                            </option>
                          ))}
                        </select>

                        {assignmentLoading === lead._id && (
                          <p className="mt-1 text-[11px] text-violet-600">
                            Updating assignment...
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                          statusClasses[lead.status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditForm(lead)}
                          title="Edit lead and view conversations"
                          className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(lead._id)}
                          title="Delete lead"
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto max-h-[95vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Lead" : "Add New Lead"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Enter customer contact and pipeline details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full Name *
                  </label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    placeholder="Customer name"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email *
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    maxLength={254}
                    placeholder="customer@example.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Phone
                  </label>

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    maxLength={20}
                    placeholder="Phone number"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Company
                  </label>

                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    maxLength={150}
                    placeholder="Company name"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Lead Source
                  </label>

                  <select
                    name="source"
                    value={form.source}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                  >
                    {SOURCES.filter((source) => source !== "All").map(
                      (source) => (
                        <option key={source} value={source}>
                          {source.charAt(0).toUpperCase() + source.slice(1)}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Status
                  </label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                  >
                    {STATUSES.filter((status) => status !== "All").map(
                      (status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={3}
                  maxLength={2000}
                  placeholder="Additional customer details..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              {/* Conversation History */}
              {editingId && (
                <div className="border-t border-slate-200 pt-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="flex items-center gap-2 font-bold text-slate-900">
                        <MessageSquare size={18} className="text-violet-600" />
                        Conversation History
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Chatbot and support conversation records for this lead.
                      </p>
                    </div>

                    <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                      {conversations.length} Conversations
                    </span>
                  </div>

                  {conversationLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-8 text-sm text-slate-500">
                      <RefreshCw size={17} className="animate-spin" />
                      Loading conversation history...
                    </div>
                  ) : conversationError ? (
                    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      <AlertCircle size={17} />
                      {conversationError}
                    </div>
                  ) : conversations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                      <MessageSquare
                        size={28}
                        className="mx-auto text-slate-300"
                      />
                      <p className="mt-3 text-sm font-semibold text-slate-700">
                        No linked conversations
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        No conversations have been linked to this lead yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {conversations.map((conversation) => (
                        <div
                          key={conversation._id}
                          className="overflow-hidden rounded-xl border border-slate-200"
                        >
                          <div className="flex flex-col justify-between gap-2 bg-slate-50 p-4 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold text-slate-800">
                                {conversation.customerName || form.name}
                              </p>
                              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                                <Clock3 size={13} />
                                {formatDate(conversation.createdAt)}
                              </p>
                            </div>

                            <span
                              className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
                                statusClasses[conversation.status] ||
                                "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {conversation.status || "Unknown"}
                            </span>
                          </div>

                          <div className="space-y-3 p-4">
                            {conversation.messages?.length > 0 ? (
                              conversation.messages.map((message) => {
                                const sender = senderDetails(message.senderType);
                                const SenderIcon = sender.icon;

                                return (
                                  <div
                                    key={message._id}
                                    className={`rounded-xl border p-3 ${sender.style}`}
                                  >
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                      <span className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                        <SenderIcon size={14} />
                                        {sender.label}
                                      </span>

                                      <span className="text-[11px] text-slate-500">
                                        {formatDate(message.createdAt)}
                                      </span>
                                    </div>

                                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                                      {message.message}
                                    </p>

                                    {message.isFallback && (
                                      <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700">
                                        AI fallback response
                                      </span>
                                    )}
                                  </div>
                                );
                              })
                            ) : (
                              <p className="py-4 text-center text-xs text-slate-500">
                                No messages found in this conversation.
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Lead"
                    : "Save Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leads;
