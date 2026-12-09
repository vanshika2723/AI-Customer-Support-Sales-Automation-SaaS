
import { useEffect, useState } from "react";
import {
  Search,
  MessageSquare,
  RefreshCw,
  AlertCircle,
  UserRound,
  Clock3,
  ChevronRight,
  Send,
  Loader2,
  UserCheck,
  UserPlus,
  UserX,
  StickyNote,
  LockKeyhole,
} from "lucide-react";
import API from "../services/api";

const Inbox = () => {
  const [conversations, setConversations] = useState([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [agents, setAgents] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [reply, setReply] = useState("");
  const [internalNote, setInternalNote] = useState("");

  const [selectedAgent, setSelectedAgent] = useState("");
  const [sending, setSending] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchConversations = async () => {
    try {
      setLoading(true);
      setError("");

      let id = workspaceId;

      if (!id) {
        const response = await API.get("/workspaces");
        const workspaces = response.data.workspaces || [];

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

      const response = await API.get(`/conversations/${id}`);
      const data = response.data.conversations || [];

      setConversations(data);

      if (selectedConversation) {
        const updated = data.find(
          (item) => item._id === selectedConversation._id
        );

        if (updated) {
          setSelectedConversation(updated);
          setSelectedAgent(updated.assignedTo?._id || "");
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load conversations."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async (id) => {
    try {
      const response = await API.get(`/workspace-members/${id}`);
      const members = response.data.members || [];

      const activeAgents = members.filter(
        (member) =>
          member.role === "Support Agent" &&
          member.status === "Active" &&
          member.userId
      );

      setAgents(activeAgents);
    } catch (err) {
      setAgents([]);
      setError(
        err.response?.data?.message ||
          "Unable to load support agents."
      );
    }
  };

  const fetchMessages = async (conversation) => {
    try {
      setSelectedConversation(conversation);
      setSelectedAgent(conversation.assignedTo?._id || "");
      setMessages([]);
      setReply("");
      setInternalNote("");
      setSuccess("");
      setError("");
      setMessagesLoading(true);

      const response = await API.get(
        `/conversations/${conversation._id}/messages`
      );

      setMessages(response.data.messages || []);
    } catch (err) {
      setMessages([]);
      setError(
        err.response?.data?.message || "Unable to load messages."
      );
    } finally {
      setMessagesLoading(false);
    }
  };

  const updateStatus = async (status) => {
    if (!selectedConversation) return;

    try {
      setError("");
      setSuccess("");

      await API.patch(
        `/conversations/${selectedConversation._id}/status`,
        { status }
      );

      setSelectedConversation((prev) => ({ ...prev, status }));

      setConversations((prev) =>
        prev.map((item) =>
          item._id === selectedConversation._id
            ? { ...item, status }
            : item
        )
      );

      setSuccess("Conversation status updated.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update conversation status."
      );
    }
  };

  const assignAgent = async () => {
    if (!selectedConversation || assigning) return;

    try {
      setAssigning(true);
      setError("");
      setSuccess("");

      const response = await API.patch(
        `/conversations/${selectedConversation._id}/assign`,
        { assignedTo: selectedAgent || null }
      );

      const updatedConversation = response.data.conversation;

      setSelectedConversation(updatedConversation);

      setConversations((prev) =>
        prev.map((item) =>
          item._id === updatedConversation._id
            ? updatedConversation
            : item
        )
      );

      setSelectedAgent(updatedConversation.assignedTo?._id || "");

      setSuccess(
        updatedConversation.assignedTo
          ? "Conversation assigned successfully!"
          : "Conversation unassigned successfully!"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to assign conversation."
      );
    } finally {
      setAssigning(false);
    }
  };

  // Send customer-visible agent reply
  const sendReply = async (event) => {
    event.preventDefault();

    const messageText = reply.trim();

    if (!messageText || !selectedConversation || sending) return;

    if (
      ["Resolved", "Closed"].includes(selectedConversation.status)
    ) {
      setError("Reopen this conversation before sending a reply.");
      return;
    }

    try {
      setSending(true);
      setError("");
      setSuccess("");

      await API.post(
        `/conversations/${selectedConversation._id}/messages`,
        { message: messageText }
      );

      setReply("");

      const response = await API.get(
        `/conversations/${selectedConversation._id}/messages`
      );

      setMessages(response.data.messages || []);

      const updatedConversation = {
        ...selectedConversation,
        lastMessage: messageText,
        lastMessageAt: new Date().toISOString(),
        status: "Open",
      };

      setSelectedConversation(updatedConversation);

      setConversations((prev) =>
        prev.map((item) =>
          item._id === selectedConversation._id
            ? updatedConversation
            : item
        )
      );

      setSuccess("Reply sent successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send reply. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  // Add private internal note
  const addInternalNote = async (event) => {
    event.preventDefault();

    const noteText = internalNote.trim();

    if (!noteText || !selectedConversation || savingNote) return;

    try {
      setSavingNote(true);
      setError("");
      setSuccess("");

      await API.post(
        `/conversations/${selectedConversation._id}/notes`,
        { message: noteText }
      );

      setInternalNote("");

      const response = await API.get(
        `/conversations/${selectedConversation._id}/messages`
      );

      setMessages(response.data.messages || []);

      setSuccess("Internal note added successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add internal note."
      );
    } finally {
      setSavingNote(false);
    }
  };

  useEffect(() => {
    const initializeInbox = async () => {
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

        await Promise.all([
          fetchAgents(id),
          (async () => {
            const conversationResponse = await API.get(
              `/conversations/${id}`
            );

            setConversations(
              conversationResponse.data.conversations || []
            );
          })(),
        ]);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to initialize Inbox."
        );
      } finally {
        setLoading(false);
      }
    };

    initializeInbox();
  }, []);

  const filteredConversations = conversations.filter((conversation) => {
    const customerName = conversation.customerName || "Guest";

    const matchesSearch = customerName
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || conversation.status === filter;

    return matchesSearch && matchesFilter;
  });

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className="animate-spin text-violet-600" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Support Inbox
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage customer conversations and support requests.
          </p>
        </div>

        <button
          onClick={fetchConversations}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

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

      <div className="grid min-h-[580px] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[360px_1fr]">
        {/* Conversation List */}
        <section className="border-b border-slate-200 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 p-4">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customers..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {["All", "Open", "Pending", "Resolved", "Closed"].map(
                (item) => (
                  <button
                    key={item}
                    onClick={() => setFilter(item)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      filter === item
                        ? "bg-violet-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="max-h-[520px] overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <MessageSquare
                  size={32}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 font-semibold text-slate-700">
                  No conversations found
                </p>

                <p className="mt-1 text-sm text-slate-400">
                  Customer conversations will appear here.
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => (
                <button
                  key={conversation._id}
                  onClick={() => fetchMessages(conversation)}
                  className={`w-full border-b border-slate-100 p-4 text-left transition hover:bg-violet-50 ${
                    selectedConversation?._id === conversation._id
                      ? "bg-violet-50"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                      <UserRound size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-slate-800">
                          {conversation.customerName || "Guest Customer"}
                        </p>

                        <ChevronRight
                          size={16}
                          className="shrink-0 text-slate-400"
                        />
                      </div>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {conversation.lastMessage || "No messages yet"}
                      </p>

                      <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
                        <UserCheck size={12} />
                        <span className="truncate">
                          {conversation.assignedTo?.fullName ||
                            "Unassigned"}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400">
                          {formatDate(conversation.lastMessageAt)}
                        </span>

                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                            conversation.status === "Open"
                              ? "bg-blue-100 text-blue-700"
                              : conversation.status === "Pending"
                              ? "bg-amber-100 text-amber-700"
                              : conversation.status === "Resolved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {conversation.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Conversation Details */}
        <section className="flex min-h-[420px] flex-col">
          {!selectedConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
                <MessageSquare size={30} />
              </div>

              <h2 className="mt-5 text-lg font-bold text-slate-800">
                Select a conversation
              </h2>

              <p className="mt-2 max-w-xs text-sm text-slate-500">
                Choose a customer conversation to view messages and manage
                its status.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-slate-900">
                    {selectedConversation.customerName || "Guest Customer"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {selectedConversation.customerEmail || "No email provided"}
                  </p>
                </div>

                <select
                  value={selectedConversation.status}
                  onChange={(e) => updateStatus(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-violet-400"
                >
                  {["Open", "Pending", "Resolved", "Closed"].map(
                    (status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Agent Assignment */}
              <div className="border-b border-slate-100 bg-white p-5">
                <div className="mb-3 flex items-center gap-2">
                  <UserPlus size={18} className="text-violet-600" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Assign Support Agent
                  </h3>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    value={selectedAgent}
                    onChange={(e) => setSelectedAgent(e.target.value)}
                    disabled={assigning}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
                  >
                    <option value="">Unassigned</option>

                    {agents.map((member) => (
                      <option
                        key={member._id}
                        value={member.userId._id}
                      >
                        {member.userId.fullName} ({member.userId.email})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={assignAgent}
                    disabled={
                      assigning ||
                      selectedAgent ===
                        (selectedConversation.assignedTo?._id || "")
                    }
                    className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {assigning ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : selectedAgent ? (
                      <UserCheck size={17} />
                    ) : (
                      <UserX size={17} />
                    )}

                    {assigning
                      ? "Saving..."
                      : selectedAgent
                      ? "Assign Agent"
                      : "Unassign"}
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  Currently assigned to:{" "}
                  <span className="font-semibold text-slate-700">
                    {selectedConversation.assignedTo?.fullName ||
                      "No agent assigned"}
                  </span>
                </p>

                {agents.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No active Support Agents found in this workspace.
                  </p>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-5">
                {messagesLoading ? (
                  <div className="flex justify-center py-10">
                    <RefreshCw
                      className="animate-spin text-violet-600"
                      size={24}
                    />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-400">
                    No messages in this conversation.
                  </p>
                ) : (
                  messages.map((message) => {
                    const isAgent = message.senderType === "agent";
                    const isAI = message.senderType === "ai";
                    const isSystem = message.senderType === "system";
                    const isInternal =
                      message.isInternal === true ||
                      message.senderType === "internal";

                    return (
                      <div
                        key={message._id}
                        className={`flex ${
                          isAgent ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                            isInternal
                              ? "border border-amber-300 bg-amber-50 text-amber-950"
                              : isAgent
                              ? "bg-violet-600 text-white"
                              : isAI
                              ? "border border-violet-100 bg-violet-50 text-slate-800"
                              : isSystem
                              ? "border border-amber-200 bg-amber-50 text-amber-800"
                              : "border border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide opacity-80">
                            {isInternal ? (
                              <>
                                <LockKeyhole size={12} />
                                Internal Note · Team Only
                              </>
                            ) : isAgent ? (
                              "Support Agent"
                            ) : isAI ? (
                              "AI Assistant"
                            ) : isSystem ? (
                              "System Notification"
                            ) : (
                              "Customer"
                            )}
                          </p>

                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {message.message}
                          </p>

                          <p className="mt-2 flex items-center justify-end gap-1 text-[10px] opacity-60">
                            <Clock3 size={11} />
                            {formatDate(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Internal Note Composer */}
              <form
                onSubmit={addInternalNote}
                className="border-t border-amber-100 bg-amber-50/60 p-4"
              >
                <label className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-900">
                  <StickyNote size={17} />
                  Internal Note
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    TEAM ONLY
                  </span>
                </label>

                <p className="mb-3 text-xs text-amber-800">
                  Private note for workspace team members. This is not a
                  customer reply.
                </p>

                <div className="flex items-end gap-3">
                  <textarea
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                    placeholder="Write a private internal note..."
                    rows={2}
                    maxLength={5000}
                    disabled={savingNote}
                    className="min-h-[52px] flex-1 resize-none rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 disabled:bg-amber-50"
                  />

                  <button
                    type="submit"
                    disabled={
                      !internalNote.trim() ||
                      savingNote ||
                      messagesLoading
                    }
                    className="flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingNote ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <StickyNote size={18} />
                    )}

                    <span className="hidden sm:inline">
                      {savingNote ? "Saving..." : "Add Note"}
                    </span>
                  </button>
                </div>

                <p className="mt-2 text-right text-xs text-amber-700">
                  {internalNote.length}/5000 characters
                </p>
              </form>

              {/* Agent Reply */}
              <form
                onSubmit={sendReply}
                className="border-t border-slate-100 bg-white p-4"
              >
                {["Resolved", "Closed"].includes(
                  selectedConversation.status
                ) ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-700">
                    This conversation is {selectedConversation.status.toLowerCase()}.
                    Reopen it to send a reply.
                  </p>
                ) : (
                  <>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Reply to customer
                    </label>

                    <div className="flex items-end gap-3">
                      <textarea
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        placeholder="Type your reply here..."
                        rows={2}
                        maxLength={5000}
                        disabled={sending}
                        className="min-h-[52px] flex-1 resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50"
                      />

                      <button
                        type="submit"
                        disabled={!reply.trim() || sending || messagesLoading}
                        className="flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sending ? (
                          <Loader2 className="animate-spin" size={18} />
                        ) : (
                          <Send size={18} />
                        )}

                        <span className="hidden sm:inline">
                          {sending ? "Sending..." : "Send"}
                        </span>
                      </button>
                    </div>

                    <p className="mt-2 text-right text-xs text-slate-400">
                      {reply.length}/5000 characters
                    </p>
                  </>
                )}
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Inbox;
