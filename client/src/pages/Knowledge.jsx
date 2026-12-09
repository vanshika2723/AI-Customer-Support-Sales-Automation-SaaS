
import { useEffect, useState } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Trash2,
  FileText,
  RefreshCw,
  AlertCircle,
  X,
  Pencil,
  Power,
  CheckCircle2,
  Eye,
  Upload,
  Globe,
  Link2,
} from "lucide-react";
import API from "../services/api";

const initialForm = {
  title: "",
  content: "",
  sourceType: "faq",
};

const Knowledge = () => {
  const [workspaceId, setWorkspaceId] = useState("");
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  // File upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileTitle, setFileTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Website import state
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [websiteTitle, setWebsiteTitle] = useState("");
  const [importing, setImporting] = useState(false);

  // Fetch knowledge items
  const fetchKnowledge = async () => {
    try {
      setLoading(true);
      setError("");

      let id = workspaceId;

      if (!id) {
        const workspaceResponse = await API.get("/workspaces");
        const workspaces = workspaceResponse.data.workspaces || [];

        const firstWorkspace =
          workspaces[0]?.workspace ||
          workspaces[0]?.workspaceId ||
          workspaces[0];

        id = firstWorkspace?._id;

        if (!id) {
          throw new Error(
            "No workspace found. Please create a workspace first."
          );
        }

        setWorkspaceId(id);
      }

      const response = await API.get(`/knowledge/${id}`);

      const data =
        response.data.knowledgeItems ||
        response.data.items ||
        response.data.knowledge ||
        [];

      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load knowledge base."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledge();
  }, []);

  // Form input handler
  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Open create form
  const openCreateForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (item) => {
    setEditingId(item._id);

    setForm({
      title: item.title || "",
      content: item.content || "",
      sourceType: item.sourceType || "faq",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Create or update knowledge
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        sourceType: form.sourceType,
      };

      if (editingId) {
        await API.put(`/knowledge/${editingId}`, payload);
        setSuccess(
          "Knowledge updated successfully. AI chunks have been refreshed."
        );
      } else {
        await API.post("/knowledge", {
          workspaceId,
          ...payload,
        });

        setSuccess(
          "Knowledge created successfully. AI chunks generated automatically."
        );
      }

      setForm(initialForm);
      setEditingId(null);
      setShowForm(false);

      await fetchKnowledge();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save knowledge item."
      );
    } finally {
      setSaving(false);
    }
  };

  // Upload PDF or TXT file
  const handleFileUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setError("Please select a PDF or TXT file.");
      return;
    }

    const extension = selectedFile.name.split(".").pop().toLowerCase();

    if (!["pdf", "txt"].includes(extension)) {
      setError("Only PDF and TXT files are supported.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File size must not exceed 5 MB.");
      return;
    }

    if (!workspaceId) {
      setError("Workspace not found. Please refresh the page.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("workspaceId", workspaceId);

      if (fileTitle.trim()) {
        formData.append("title", fileTitle.trim());
      }

      formData.append("file", selectedFile);

      const response = await API.post(
        "/knowledge/upload",
        formData
      );

      setSuccess(
        response.data.message ||
          "File uploaded successfully. AI knowledge chunks generated."
      );

      setSelectedFile(null);
      setFileTitle("");
      setFileInputKey((prev) => prev + 1);

      await fetchKnowledge();
    } catch (err) {
  console.error("UPLOAD ERROR:", err);
  console.error("STATUS:", err.response?.status);
  console.error("RESPONSE:", err.response?.data);

  alert(
    err.response?.data?.message ||
    "Unable to upload file. Please try again."
  );
} finally {
      setUploading(false);
    }
  };

  // Import website URL
  const handleWebsiteImport = async (e) => {
    e.preventDefault();

    if (!websiteUrl.trim()) {
      setError("Please enter a website URL.");
      return;
    }

    try {
      setImporting(true);
      setError("");
      setSuccess("");

      const payload = {
        workspaceId,
        websiteUrl: websiteUrl.trim(),
      };

      if (websiteTitle.trim()) {
        payload.title = websiteTitle.trim();
      }

      const response = await API.post(
        "/knowledge/import-website",
        payload
      );

      setSuccess(
        response.data.message ||
          "Website imported successfully. AI knowledge chunks generated."
      );

      setWebsiteUrl("");
      setWebsiteTitle("");

      await fetchKnowledge();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to import website. Please check the URL."
      );
    } finally {
      setImporting(false);
    }
  };

  // Delete knowledge
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this knowledge item? Its AI chunks will also be deleted."
    );

    if (!confirmed) return;

    try {
      setActionId(id);
      setError("");
      setSuccess("");

      await API.delete(`/knowledge/${id}`);

      setItems((prev) => prev.filter((item) => item._id !== id));

      setSuccess(
        "Knowledge item and associated AI chunks deleted successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete knowledge item."
      );
    } finally {
      setActionId("");
    }
  };

  // Activate / deactivate knowledge
  const handleToggleStatus = async (item) => {
    const nextStatus = !item.active;

    try {
      setActionId(item._id);
      setError("");
      setSuccess("");

      await API.put(`/knowledge/${item._id}`, {
        active: nextStatus,
      });

      setItems((prev) =>
        prev.map((current) =>
          current._id === item._id
            ? { ...current, active: nextStatus }
            : current
        )
      );

      setSuccess(
        nextStatus
          ? "Knowledge activated successfully."
          : "Knowledge deactivated successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update knowledge status."
      );
    } finally {
      setActionId("");
    }
  };

  // Search and filters
  const filteredItems = items.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      (item.title || "").toLowerCase().includes(query) ||
      (item.content || "").toLowerCase().includes(query);

    const matchesType =
      typeFilter === "all" || item.sourceType === typeFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.active) ||
      (statusFilter === "inactive" && !item.active);

    return matchesSearch && matchesType && matchesStatus;
  });

  const getTypeLabel = (type) => {
    const labels = {
      faq: "FAQ",
      article: "Article",
      file: "File",
      website: "Website",
    };

    return labels[type] || type;
  };

  const activeCount = items.filter((item) => item.active).length;
  const inactiveCount = items.filter((item) => !item.active).length;
  const faqCount = items.filter(
    (item) => item.sourceType === "faq"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the information your AI assistant uses to answer customers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchKnowledge}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"
          >
            <Plus size={17} />
            Add Knowledge
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{success}</span>
          <button
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Import tools */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* PDF / TXT Upload */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Upload size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">
                Upload Documents
              </h2>
              <p className="text-xs text-slate-500">
                Add PDF or TXT files to your AI knowledge base.
              </p>
            </div>
          </div>

          <form onSubmit={handleFileUpload} className="mt-5 space-y-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Document Title
                <span className="font-normal text-slate-400"> (optional)</span>
              </label>
              <input
                type="text"
                value={fileTitle}
                onChange={(e) => setFileTitle(e.target.value)}
                maxLength={200}
                placeholder="e.g. Company Refund Policy"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Select Document
              </label>
            <input
  key={fileInputKey}
  id="knowledge-file"
  name="file"
  type="file"
  accept=".pdf,.txt,application/pdf,text/plain"
  onChange={(e) => {
    const file = e.target.files?.[0] || null;

    setSelectedFile(file);
    setError("");
    setSuccess("");

    console.log("Selected file:", file);
    console.log("File name:", file?.name);
    console.log("File type:", file?.type);
  }}
  className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600 file:mr-4 file:border-0 file:bg-violet-50 file:px-4 file:py-3 file:font-semibold file:text-violet-700 hover:file:bg-violet-100"
/>
              <p className="mt-2 text-xs text-slate-400">
                PDF or TXT · Maximum file size 5 MB
              </p>
            </div>

            {selectedFile && (
              <div className="flex items-center gap-2 rounded-lg bg-violet-50 p-3 text-xs text-violet-700">
                <FileText size={16} />
                <span className="min-w-0 flex-1 truncate">
                  {selectedFile.name}
                </span>
                <span>
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Uploading and Processing...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Upload Document
                </>
              )}
            </button>
          </form>
        </div>

        {/* Website Import */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <Globe size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">
                Import Website
              </h2>
              <p className="text-xs text-slate-500">
                Extract public webpage content for your AI assistant.
              </p>
            </div>
          </div>

          <form onSubmit={handleWebsiteImport} className="mt-5 space-y-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Website URL
              </label>
              <div className="relative">
                <Link2
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  required
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Knowledge Title
                <span className="font-normal text-slate-400"> (optional)</span>
              </label>
              <input
                type="text"
                value={websiteTitle}
                onChange={(e) => setWebsiteTitle(e.target.value)}
                maxLength={200}
                placeholder="e.g. Company Website Information"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-blue-700">
              <Globe size={15} className="mr-1 inline" />
              Only public HTTP/HTTPS webpages are supported. The page text
              will be extracted and converted into AI knowledge chunks.
            </div>

            <button
              type="submit"
              disabled={importing || !websiteUrl.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importing ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Importing Website...
                </>
              ) : (
                <>
                  <Globe size={16} />
                  Import Website
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <BookOpen size={22} />
          </div>
          <p className="mt-4 text-sm text-slate-500">
            Total Knowledge Items
          </p>
          <h2 className="mt-1 text-3xl font-bold text-slate-900">
            {items.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <FileText size={22} />
          </div>
          <p className="mt-4 text-sm text-slate-500">FAQs</p>
          <h2 className="mt-1 text-3xl font-bold text-slate-900">
            {faqCount}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={22} />
          </div>
          <p className="mt-4 text-sm text-slate-500">Active Knowledge</p>
          <h2 className="mt-1 text-3xl font-bold text-slate-900">
            {activeCount}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Eye size={22} />
          </div>
          <p className="mt-4 text-sm text-slate-500">Inactive Knowledge</p>
          <h2 className="mt-1 text-3xl font-bold text-slate-900">
            {inactiveCount}
          </h2>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search knowledge..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
          >
            <option value="all">All Types</option>
            <option value="faq">FAQ</option>
            <option value="article">Article</option>
            <option value="website">Website</option>
            <option value="file">File</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Knowledge list */}
        {loading ? (
          <div className="flex justify-center py-16">
            <RefreshCw
              className="animate-spin text-violet-600"
              size={26}
            />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-16 text-center">
            <BookOpen
              size={38}
              className="mx-auto text-slate-300"
            />
            <h3 className="mt-4 font-bold text-slate-800">
              No knowledge items found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Add your first FAQ, upload a document, or import a website.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {filteredItems.map((item) => (
              <div
                key={item._id}
                className={`rounded-xl border p-5 transition hover:shadow-sm ${
                  item.active
                    ? "border-slate-200 hover:border-violet-200"
                    : "border-amber-200 bg-amber-50/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                      <FileText size={19} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-slate-800">
                        {item.title}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-violet-600">
                          {getTypeLabel(item.sourceType)}
                        </span>

                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {item.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => openEditForm(item)}
                    title="Edit knowledge item"
                    className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-violet-50 hover:text-violet-600"
                  >
                    <Pencil size={17} />
                  </button>
                </div>

                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">
                  {item.content}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-400">
                    {item.createdAt
                      ? `Added ${new Date(item.createdAt).toLocaleDateString("en-IN")}`
                      : "Knowledge item"}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleToggleStatus(item)}
                      disabled={actionId === item._id}
                      title={item.active ? "Deactivate" : "Activate"}
                      className={`rounded-lg p-2 disabled:opacity-50 ${
                        item.active
                          ? "text-amber-600 hover:bg-amber-50"
                          : "text-emerald-600 hover:bg-emerald-50"
                      }`}
                    >
                      <Power size={17} />
                    </button>

                    <button
                      onClick={() => handleDelete(item._id)}
                      disabled={actionId === item._id}
                      title="Delete knowledge item"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Knowledge Item" : "Add Knowledge Item"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {editingId
                    ? "Update information used by your AI assistant."
                    : "Add information for your AI assistant."}
                </p>
              </div>

              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setForm(initialForm);
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Title
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g. Refund Policy"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Content
                </label>
                <textarea
                  name="content"
                  value={form.content}
                  onChange={handleChange}
                  required
                  maxLength={100000}
                  rows={6}
                  placeholder="Write the answer or information here..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Content Type
                </label>
                <select
                  name="sourceType"
                  value={form.sourceType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400"
                >
                  <option value="faq">FAQ</option>
                  <option value="article">Article</option>
                  <option value="website">Website</option>
                  <option value="file">File</option>
                </select>
              </div>

              <div className="rounded-xl bg-violet-50 p-3 text-xs leading-relaxed text-violet-700">
                <CheckCircle2 size={15} className="mr-1 inline" />
                AI knowledge chunks will be generated or refreshed automatically when you save.
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setForm(initialForm);
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Knowledge"
                      : "Save Knowledge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Knowledge;
