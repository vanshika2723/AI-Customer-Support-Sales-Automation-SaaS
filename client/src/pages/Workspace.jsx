
import { useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Globe,
  Mail,
  BriefcaseBusiness,
  Clock,
  Loader2,
  RefreshCw,
  AlertCircle,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import API from "../services/api";

const initialForm = {
  name: "",
  industry: "",
  websiteUrl: "",
  supportEmail: "",
  timezone: "Asia/Kolkata",
};

const Workspace = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState(null);
  const [deleteWorkspace, setDeleteWorkspace] = useState(null);
  const [form, setForm] = useState(initialForm);

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/workspaces");
      setWorkspaces(response.data.workspaces || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load workspaces."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const openCreateModal = () => {
    setEditingWorkspace(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const openEditModal = (workspace) => {
    setEditingWorkspace(workspace);
    setForm({
      name: workspace.name || "",
      industry: workspace.industry || "",
      websiteUrl: workspace.websiteUrl || "",
      supportEmail: workspace.supportEmail || "",
      timezone: workspace.timezone || "Asia/Kolkata",
    });
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditingWorkspace(null);
    setForm(initialForm);
    setError("");
  };

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.industry.trim()) {
      setError("Workspace name and industry are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        industry: form.industry.trim(),
        websiteUrl: form.websiteUrl.trim(),
        supportEmail: form.supportEmail.trim(),
        timezone: form.timezone,
      };

      if (editingWorkspace) {
        await API.put(
          `/workspaces/${editingWorkspace._id}`,
          payload
        );
        setSuccess("Workspace updated successfully.");
      } else {
        await API.post("/workspaces", payload);
        setSuccess("Workspace created successfully.");
      }

      setShowModal(false);
      setEditingWorkspace(null);
      setForm(initialForm);
      await fetchWorkspaces();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save workspace. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE WORKSPACE
  const handleDeleteWorkspace = async () => {
    if (!deleteWorkspace || deleting) return;

    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await API.delete(`/workspaces/${deleteWorkspace._id}`);

      const deletedName = deleteWorkspace.name;

      setDeleteWorkspace(null);
      setSuccess(`"${deletedName}" workspace deleted successfully.`);

      await fetchWorkspaces();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete workspace. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Workspace Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage your customer support workspaces.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          <Plus size={18} />
          Create Workspace
        </button>
      </div>

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">Total Workspaces</p>
            <h2 className="mt-1 text-3xl font-bold text-slate-800">
              {workspaces.length}
            </h2>
          </div>

          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <Building2 size={25} />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">
          Your Workspaces
        </h2>

        <button
          onClick={fetchWorkspaces}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-12">
          <Loader2 className="animate-spin text-violet-600" size={28} />
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Building2 className="mx-auto text-slate-400" size={42} />
          <h3 className="mt-4 text-lg font-semibold text-slate-800">
            No workspaces yet
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Create your first workspace to get started.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Create Your First Workspace
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {workspaces.map((workspace) => (
            <div
              key={workspace._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                  <Building2 size={23} />
                </div>

                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                  {workspace.role || "Workspace"}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-800">
                {workspace.name}
              </h3>

              <div className="mt-4 space-y-3 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <BriefcaseBusiness size={16} />
                  <span>
                    {workspace.industry || "Industry not specified"}
                  </span>
                </div>

                <div className="flex items-center gap-2 break-all">
                  <Globe size={16} />
                  <span>
                    {workspace.websiteUrl || "No website added"}
                  </span>
                </div>

                <div className="flex items-center gap-2 break-all">
                  <Mail size={16} />
                  <span>
                    {workspace.supportEmail || "No support email"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Clock size={16} />
                  <span>
                    {workspace.timezone || "Asia/Kolkata"}
                  </span>
                </div>
              </div>

              {workspace.role === "Owner" && (
                <div className="mt-5 flex gap-2">
                  <button
                    onClick={() => openEditModal(workspace)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-violet-200 px-3 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setDeleteWorkspace(workspace);
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingWorkspace
                    ? "Edit Workspace"
                    : "Create Workspace"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your workspace details.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Workspace Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. VIRELEO Support"
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Industry *
                </label>
                <input
                  name="industry"
                  value={form.industry}
                  onChange={handleChange}
                  placeholder="e.g. Technology"
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Website URL
                </label>
                <input
                  name="websiteUrl"
                  type="url"
                  value={form.websiteUrl}
                  onChange={handleChange}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Support Email
                </label>
                <input
                  name="supportEmail"
                  type="email"
                  value={form.supportEmail}
                  onChange={handleChange}
                  placeholder="support@example.com"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Timezone
                </label>
                <select
                  name="timezone"
                  value={form.timezone}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">
                    America/New_York
                  </option>
                  <option value="Europe/London">Europe/London</option>
                </select>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 size={17} className="animate-spin" />
                  )}
                  {saving
                    ? "Saving..."
                    : editingWorkspace
                      ? "Update Workspace"
                      : "Create Workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteWorkspace && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-red-50 p-3 text-red-600">
                <AlertTriangle size={24} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Delete Workspace?
                </h2>
                <p className="text-sm text-slate-500">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-6 text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                {deleteWorkspace.name}
              </span>
              ? Its workspace membership records will also be deleted.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteWorkspace(null)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteWorkspace}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Delete Workspace
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Workspace;
