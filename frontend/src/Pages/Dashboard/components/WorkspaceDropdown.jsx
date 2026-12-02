import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Check, Briefcase, User, Plus, Users } from "lucide-react";
import { useWorkspace } from "../../../context/WorkspaceContext.jsx";
import { createWorkspace, getWorkspaceMembers } from "../../../api/workspaces";
import { PLAN_LABELS } from "../../../config/plans.js";
import { DEFAULT_FOLDER } from "../../../config/folders.js";

const WorkspaceDropdown = () => {
  const { workspaces, activeWorkspaceId, setActiveWorkspaceId, activeWorkspace, refresh } = useWorkspace();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newWorkspacePlan, setNewWorkspacePlan] = useState("premium");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createdNotice, setCreatedNotice] = useState("");
  const [expandedWorkspaceId, setExpandedWorkspaceId] = useState(null);
  const [membersByWorkspace, setMembersByWorkspace] = useState({});
  const [membersLoadingByWorkspace, setMembersLoadingByWorkspace] = useState({});
  const [membersErrorsByWorkspace, setMembersErrorsByWorkspace] = useState({});

  const currentLabel = activeWorkspace ? activeWorkspace.name || "Untitled workspace" : "Personal";

  const toggleWorkspaceMembers = async (workspaceId) => {
    if (expandedWorkspaceId === workspaceId) {
      setExpandedWorkspaceId(null);
      return;
    }

    setExpandedWorkspaceId(workspaceId);
    if (membersByWorkspace[workspaceId]) return;

    setMembersLoadingByWorkspace((current) => ({ ...current, [workspaceId]: true }));
    setMembersErrorsByWorkspace((current) => ({ ...current, [workspaceId]: "" }));
    try {
      const members = await getWorkspaceMembers(workspaceId);
      setMembersByWorkspace((current) => ({ ...current, [workspaceId]: members }));
    } catch (error) {
      setMembersErrorsByWorkspace((current) => ({
        ...current,
        [workspaceId]: error.response?.data?.message || "Could not load workspace members.",
      }));
    } finally {
      setMembersLoadingByWorkspace((current) => ({ ...current, [workspaceId]: false }));
    }
  };

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setCreating(true);
    setCreateError("");
    try {
      const workspace = await createWorkspace({ name: newWorkspaceName.trim(), plan: newWorkspacePlan });
      refresh();
      setActiveWorkspaceId(workspace._id);
      setNewWorkspaceName("");
      setShowNewModal(false);
      setCreatedNotice(
        "Workspace created. It is pending activation — no payment provider is connected yet, so an operator must activate its subscription before you can invite members or publish Shared surveys."
      );
    } catch (error) {
      setCreateError(error.response?.data?.message || "Could not create the workspace.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2 text-lg font-medium text-text transition hover:opacity-80"
      >
        <span>{currentLabel}</span>
        <ChevronDown size={18} className={`text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-10 z-50 w-72 rounded-2xl border border-border bg-white p-3 shadow-xl">
          <div className="mb-2 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
            Switch workspace
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setActiveWorkspaceId(null);
                setIsOpen(false);
                navigate(`/dashboard/${DEFAULT_FOLDER}`);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm transition ${
                !activeWorkspaceId ? "bg-primary-light font-semibold text-primary" : "text-text hover:bg-background"
              }`}
            >
              <div className="flex items-center gap-3">
                <User size={16} />
                <span>Personal</span>
              </div>
              {!activeWorkspaceId && <Check size={16} />}
            </button>

            {workspaces.map((workspace) => {
              const expanded = expandedWorkspaceId === workspace._id;
              return (
                <div key={workspace._id} className="rounded-xl">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveWorkspaceId(workspace._id);
                        setIsOpen(false);
                        navigate("/dashboard/shared");
                      }}
                      className={`flex min-w-0 flex-1 items-center justify-between rounded-xl px-3 py-3 text-sm transition ${
                        activeWorkspaceId === workspace._id
                          ? "bg-primary-light font-semibold text-primary"
                          : "text-text hover:bg-background"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Briefcase size={16} className="shrink-0" />
                        <span className="truncate">{workspace.name || "Untitled workspace"}</span>
                        <span className="shrink-0 text-xs text-text-muted">{PLAN_LABELS[workspace.plan]}</span>
                      </div>
                      {activeWorkspaceId === workspace._id && <Check size={16} className="shrink-0" />}
                    </button>
                    <button
                      type="button"
                      aria-label={`${expanded ? "Hide" : "Show"} members of ${workspace.name || "workspace"}`}
                      aria-expanded={expanded}
                      onClick={() => toggleWorkspaceMembers(workspace._id)}
                      className="rounded-lg p-2 text-text-muted hover:bg-background hover:text-text"
                    >
                      <ChevronRight size={16} className={`transition-transform ${expanded ? "rotate-90" : ""}`} />
                    </button>
                  </div>
                  {expanded && (
                    <div className="mb-2 ml-4 border-l border-border py-1 pl-3">
                      <p className="mb-2 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
                        <Users size={13} /> Members
                      </p>
                      {membersLoadingByWorkspace[workspace._id] ? (
                        <p className="px-2 py-2 text-xs text-text-muted">Loading members…</p>
                      ) : membersErrorsByWorkspace[workspace._id] ? (
                        <p role="alert" className="px-2 py-2 text-xs text-red-600">{membersErrorsByWorkspace[workspace._id]}</p>
                      ) : (
                        <ul className="space-y-1">
                          {(membersByWorkspace[workspace._id] || []).map((member) => {
                            const name = `${member.user?.firstName || ""} ${member.user?.lastName || ""}`.trim() || member.user?.email || "Workspace member";
                            return (
                              <li key={member.membershipId} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs text-text-secondary">
                                <span className="min-w-0 truncate">{name}</span>
                                {member.role === "owner" ? (
                                  <span className="shrink-0 rounded bg-primary-light px-1.5 py-0.5 font-semibold text-primary">Owner</span>
                                ) : (
                                  <span className="shrink-0 capitalize text-text-muted">{member.role}</span>
                                )}
                              </li>
                            );
                          })}
                          {membersByWorkspace[workspace._id]?.length === 0 && (
                            <li className="px-2 py-2 text-xs text-text-muted">No members found.</li>
                          )}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-3 border-t border-border pt-2">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setShowNewModal(true);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-primary transition hover:bg-primary-light/50"
            >
              <Plus size={16} />
              <span>Create team workspace</span>
            </button>
          </div>
        </div>
      )}

      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <h3 className="mb-4 text-xl font-semibold text-text">Create team workspace</h3>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Workspace name (optional)</label>
                <input
                  type="text"
                  placeholder="e.g., Acme Research"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-text-secondary">Plan</label>
                <select
                  value={newWorkspacePlan}
                  onChange={(e) => setNewWorkspacePlan(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
                >
                  <option value="premium">Premium — 10 active surveys, 5 invited members</option>
                  <option value="ultra">Ultra — unlimited active surveys, 20 invited members</option>
                </select>
              </div>
              {createError && <p className="text-sm text-red-600">{createError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-text transition hover:bg-background"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
                >
                  {creating ? "Creating…" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createdNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onClick={() => setCreatedNotice("")}>
          <div
            className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="mb-3 text-lg font-semibold text-text">Workspace created</h3>
            <p className="text-sm text-text-secondary">{createdNotice}</p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setCreatedNotice("")}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspaceDropdown;
