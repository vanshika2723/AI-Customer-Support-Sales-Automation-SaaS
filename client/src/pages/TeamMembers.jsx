
import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Mail,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  ShieldCheck,
  X,
} from "lucide-react";

import API from "../services/api";

const TeamMembers = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);

  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [acceptingId, setAcceptingId] = useState("");
  const [removingId, setRemovingId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  // NORMALIZE WORKSPACE RESPONSE
  const normalizeWorkspace = (item) => {
    const workspace =
      item.workspace ||
      item.workspaceId ||
      item;

    return {
      ...workspace,
      role: item.role || workspace.role || "Member",
    };
  };

  // FETCH WORKSPACES
  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/workspaces");

      const workspaceList = (
        response.data.workspaces || []
      ).map(normalizeWorkspace);

      setWorkspaces(workspaceList);

      if (workspaceList.length > 0) {
        setWorkspaceId((current) => {
          const exists = workspaceList.some(
            (item) => item._id === current
          );

          return exists ? current : workspaceList[0]._id;
        });
      } else {
        setWorkspaceId("");
        setMembers([]);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load workspaces"
      );
    } finally {
      setLoading(false);
    }
  };

  // FETCH WORKSPACE MEMBERS
  const fetchMembers = async (id = workspaceId) => {
    if (!id) {
      setMembers([]);
      return;
    }

    try {
      setMembersLoading(true);
      setError("");

      const response = await API.get(
        `/workspace-members/${id}`
      );

      setMembers(response.data.members || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load team members"
      );

      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  };

  // FETCH MY PENDING INVITATIONS
  const fetchInvitations = async () => {
    try {
      const response = await API.get(
        "/workspace-members/invitations/me"
      );

      setInvitations(response.data.invitations || []);
    } catch (err) {
      console.error(
        "Failed to load invitations:",
        err.response?.data?.message || err.message
      );
    }
  };

  // REFRESH ALL TEAM DATA
  const refreshTeam = async () => {
    setSuccess("");
    setError("");

    await Promise.all([
      fetchMembers(workspaceId),
      fetchInvitations(),
    ]);
  };

  // ACCEPT INVITATION
  const handleAcceptInvitation = async (invitation) => {
    const id = invitation.workspaceId?._id;

    if (!id) {
      setError("Unable to identify invitation workspace.");
      return;
    }

    try {
      setAcceptingId(id);
      setError("");
      setSuccess("");

      const response = await API.patch(
        `/workspace-members/${id}/accept`
      );

      setSuccess(
        response.data.message ||
          "Invitation accepted successfully"
      );

      await fetchInvitations();
      await fetchWorkspaces();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to accept invitation"
      );
    } finally {
      setAcceptingId("");
    }
  };

  // INITIAL LOAD
  useEffect(() => {
    fetchWorkspaces();
    fetchInvitations();
  }, []);

  // LOAD MEMBERS WHEN WORKSPACE CHANGES
  useEffect(() => {
    if (workspaceId) {
      fetchMembers(workspaceId);
    } else {
      setMembers([]);
    }
  }, [workspaceId]);

  // INVITE MEMBER
  const handleInvite = async (e) => {
    e.preventDefault();

    if (!email.trim() || !workspaceId) {
      setError(
        "Please enter an email and select a workspace"
      );
      return;
    }

    try {
      setInviting(true);
      setError("");
      setSuccess("");

      const response = await API.post(
        "/workspace-members/invite",
        {
          workspaceId,
          email: email.trim().toLowerCase(),
          role: "Support Agent",
        }
      );

      setSuccess(
        response.data.message ||
          "Invitation sent successfully"
      );

      setEmail("");
      setShowInvite(false);

      await fetchMembers(workspaceId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to invite team member"
      );
    } finally {
      setInviting(false);
    }
  };

  // REMOVE MEMBER
  const handleRemove = async (member) => {
    const memberName =
      member.userId?.fullName || "this team member";

    const confirmed = window.confirm(
      `Are you sure you want to remove ${memberName}?\n\nTheir assigned leads and conversations will become unassigned.`
    );

    if (!confirmed) return;

    try {
      setRemovingId(member._id);
      setError("");
      setSuccess("");

      const response = await API.delete(
        `/workspace-members/${workspaceId}/${member._id}`
      );

      setSuccess(
        response.data.message ||
          "Member removed successfully"
      );

      await fetchMembers(workspaceId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to remove team member"
      );
    } finally {
      setRemovingId("");
    }
  };

  // COUNTS
  const activeCount = members.filter(
    (member) => member.status === "Active"
  ).length;

  const pendingCount = members.filter(
    (member) => member.status === "Pending"
  ).length;

  const selectedWorkspace = workspaces.find(
    (workspace) => workspace._id === workspaceId
  );

  const isOwner = selectedWorkspace?.role === "Owner";

  // INITIAL LOADING
  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <RefreshCw
          className="animate-spin text-violet-600"
          size={28}
        />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
            <Users size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Team Members
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage your workspace team and invitations
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refreshTeam}
            disabled={membersLoading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={membersLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {isOwner && (
            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowInvite(true);
              }}
              disabled={!workspaceId}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UserPlus size={18} />
              Invite Member
            </button>
          )}
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {/* PENDING INVITATIONS */}
      {invitations.length > 0 && (
        <div className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Pending Invitations
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                You have been invited to join these workspaces.
              </p>
            </div>

            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
              {invitations.length} Pending
            </span>
          </div>

          <div className="space-y-3">
            {invitations.map((invitation) => {
              const id = invitation.workspaceId?._id;

              return (
                <div
                  key={invitation._id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {invitation.workspaceId?.name || "Workspace"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {invitation.workspaceId?.industry ||
                        "Industry not specified"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Invited by:{" "}
                      {invitation.invitedBy?.fullName ||
                        "Workspace Owner"}
                    </p>

                    <span className="mt-2 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      Pending
                    </span>
                  </div>

                  <button
                    onClick={() =>
                      handleAcceptInvitation(invitation)
                    }
                    disabled={!id || acceptingId === id}
                    className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    {acceptingId === id ? (
                      <RefreshCw
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <CheckCircle size={16} />
                    )}

                    {acceptingId === id
                      ? "Accepting..."
                      : "Accept Invitation"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WORKSPACE SELECTOR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Select Workspace
        </label>

        <select
          value={workspaceId}
          onChange={(e) => {
            setWorkspaceId(e.target.value);
            setError("");
            setSuccess("");
          }}
          className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        >
          {workspaces.length === 0 && (
            <option value="">No workspace available</option>
          )}

          {workspaces.map((workspace) => (
            <option key={workspace._id} value={workspace._id}>
              {workspace.name} ({workspace.role || "Member"})
            </option>
          ))}
        </select>

        {workspaceId && (
          <p className="mt-3 text-xs text-slate-500">
            Your role:{" "}
            <span className="font-semibold text-violet-700">
              {selectedWorkspace?.role || "Member"}
            </span>
          </p>
        )}
      </div>

      {/* EMPTY WORKSPACE */}
      {!workspaceId ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Users
            className="mx-auto mb-4 text-slate-400"
            size={42}
          />

          <h3 className="text-lg font-semibold text-slate-800">
            No workspace found
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Create a workspace before inviting team members.
          </p>
        </div>
      ) : (
        <>
          {/* STATISTICS */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Total Members
                </p>
                <Users className="text-violet-600" size={21} />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {members.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Active Members
                </p>
                <CheckCircle
                  className="text-emerald-600"
                  size={21}
                />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {activeCount}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Pending Invitations
                </p>
                <Clock className="text-amber-600" size={21} />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {pendingCount}
              </p>
            </div>
          </div>

          {/* MEMBERS TABLE */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-bold text-slate-900">
                  Workspace Team
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Members and their invitation status
                </p>
              </div>
            </div>

            {membersLoading ? (
              <div className="flex justify-center py-14">
                <RefreshCw
                  className="animate-spin text-violet-600"
                  size={25}
                />
              </div>
            ) : members.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <Users
                  className="mx-auto mb-3 text-slate-300"
                  size={42}
                />

                <h3 className="font-semibold text-slate-800">
                  No team members yet
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Invite a Support Agent to collaborate with your team.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">
                        Member
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Role
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Status
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Invited By
                      </th>

                      <th className="px-6 py-4 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {members.map((member) => (
                      <tr
                        key={member._id}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700">
                              {member.userId?.fullName
                                ?.charAt(0)
                                ?.toUpperCase() || "U"}
                            </div>

                            <div>
                              <p className="font-semibold text-slate-800">
                                {member.userId?.fullName ||
                                  "Unknown User"}
                              </p>

                              <p className="text-xs text-slate-500">
                                {member.userId?.email ||
                                  "Email unavailable"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <ShieldCheck size={16} />
                            {member.role}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                              member.status === "Active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {member.status === "Active" ? (
                              <CheckCircle size={13} />
                            ) : (
                              <Clock size={13} />
                            )}

                            {member.status}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-600">
                          {member.invitedBy?.fullName ||
                            "Workspace Owner"}
                        </td>

                        <td className="px-6 py-4 text-right">
                          {isOwner &&
                            member.role === "Support Agent" && (
                              <button
                                onClick={() => handleRemove(member)}
                                disabled={
                                  removingId === member._id
                                }
                                title="Remove member"
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                              >
                                {removingId === member._id ? (
                                  <RefreshCw
                                    size={17}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Trash2 size={17} />
                                )}
                              </button>
                            )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* INVITE MODAL */}
      {showInvite && isOwner && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Invite Team Member
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Invite a registered user as Support Agent
                </p>
              </div>

              <button
                onClick={() => setShowInvite(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close invite modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleInvite} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="agent@example.com"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-violet-50 p-4">
                <p className="text-sm font-semibold text-violet-900">
                  Assigned Role
                </p>

                <p className="mt-1 text-sm text-violet-700">
                  Support Agent
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={inviting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {inviting ? (
                    <RefreshCw
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <UserPlus size={17} />
                  )}

                  {inviting ? "Sending..." : "Send Invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamMembers;
