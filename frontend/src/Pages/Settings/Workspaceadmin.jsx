import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BriefcaseBusiness, CalendarDays, CircleUserRound, Mail, Plus, Shield, Users } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getPendingInvitations, getWorkspaceMembers, getWorkspaces, removeWorkspaceMember, revokeInvitation } from "../../api/workspaces";
import InviteMembersModal from "../../components/modals/InviteMembersModal";
import { useAuth } from "../../context/AuthContext";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";

const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition";
const displayName = (person) => [person?.firstName, person?.lastName].filter(Boolean).join(" ") || person?.email || "Unknown user";
const formattedDate = (value) => value ? new Date(value).toLocaleDateString() : "—";
const workspaceStatus = (workspace) => (workspace.subscriptionStatus || "active").replaceAll("_", " ");

const WorkspaceCard = ({ workspace, mode, onClick, userId }) => {
  const ownerId = workspace.owner?._id || workspace.owner?.id || workspace.owner;
  const isCurrentUserOwner = Boolean(ownerId && userId && String(ownerId) === String(userId));
  const ownerLabel = `Owner · ${isCurrentUserOwner ? displayName(workspace.ownerInfo) : displayName(workspace.ownerInfo)}`;

  return (
    <button type="button" onClick={onClick} className="group w-full rounded-2xl border border-border bg-white p-5 text-left shadow-sm transition hover:border-primary/40 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary"><BriefcaseBusiness size={22} /></span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-text group-hover:text-primary">{workspace.name || "Untitled workspace"}</h2>
            <div className="mt-1 flex min-w-0 items-center gap-2 text-sm text-text-secondary">
              {!isCurrentUserOwner && workspace.ownerInfo?.avatar && <img src={workspace.ownerInfo.avatar} alt="" className="h-5 w-5 rounded-full object-cover" />}
              <span className="truncate">{ownerLabel}</span>
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-background px-3 py-1 text-xs capitalize text-text-secondary">{workspaceStatus(workspace)}</span>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-muted">
        <span className="inline-flex items-center gap-2"><Users size={16} />{workspace.memberCount ?? 0} members</span>
        {mode === "member" && <span className="inline-flex items-center gap-2"><Shield size={16} />Your role: {workspace.role || "member"}</span>}
        {mode === "owned" && <span className="inline-flex items-center gap-2"><CalendarDays size={16} />Created {formattedDate(workspace.createdAt)}</span>}
      </div>
    </button>
  );
};

export default function WorkspaceAdmin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setActiveWorkspaceId, refresh: refreshContext } = useWorkspace();
  const tab = searchParams.get("tab") === "member" ? "member" : "owned";
  const selectedWorkspaceId = searchParams.get("workspace");
  const [workspaces, setWorkspaces] = useState([]);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [revision, setRevision] = useState(0);

  const loadWorkspaces = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getWorkspaces(undefined, tab === "owned" ? "owned" : "member");
      setWorkspaces(data || []);
    } catch (loadError) {
      setError(loadError.response?.data?.message || "Could not load workspaces.");
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  // This effect starts the workspace request, whose state updates happen in its async completion handlers.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadWorkspaces(); }, [loadWorkspaces, revision]);

  const selectedWorkspace = useMemo(
    () => workspaces.find((workspace) => String(workspace._id) === selectedWorkspaceId),
    [workspaces, selectedWorkspaceId]
  );

  useEffect(() => {
    if (!selectedWorkspaceId) {
      return undefined;
    }
    let cancelled = false;
    // Mark the detail pane busy while its selected workspace requests resolve.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDetailLoading(true);
    setDetailError("");
    Promise.all([
      getWorkspaceMembers(selectedWorkspaceId),
      selectedWorkspace?.role === "owner" || selectedWorkspace?.role === "admin"
        ? getPendingInvitations(selectedWorkspaceId)
        : Promise.resolve([]),
    ]).then(([memberData, invitationData]) => {
      if (cancelled) return;
      setMembers(memberData || []);
      setInvitations(invitationData || []);
    }).catch((loadError) => {
      if (!cancelled) setDetailError(loadError.response?.data?.message || "Could not load workspace members.");
    }).finally(() => { if (!cancelled) setDetailLoading(false); });
    return () => { cancelled = true; };
  }, [selectedWorkspaceId, selectedWorkspace?.role, revision]);

  const setTab = (nextTab) => setSearchParams({ tab: nextTab });
  const openDetails = (workspace) => {
    setMembers([]);
    setInvitations([]);
    setDetailError("");
    setSearchParams({ tab, workspace: workspace._id });
  };
  const backToList = () => setSearchParams({ tab });
  const openWorkspace = (workspace) => {
    setActiveWorkspaceId(workspace._id);
    navigate("/dashboard/shared");
  };

  const handleRemove = async (member) => {
    const memberName = displayName(member.user);
    if (!window.confirm(`Remove ${memberName} from ${selectedWorkspace?.name || "this workspace"}?`)) return;
    setBusyId(String(member.user?._id));
    setDetailError("");
    try {
      await removeWorkspaceMember(selectedWorkspaceId, member.user._id);
      setRevision((value) => value + 1);
      refreshContext();
    } catch (removeError) {
      setDetailError(removeError.response?.data?.message || "Could not remove this member.");
    } finally { setBusyId(""); }
  };

  const handleRevoke = async (invitation) => {
    if (!window.confirm(`Cancel the invitation for ${invitation.email}?`)) return;
    setBusyId(String(invitation._id));
    setDetailError("");
    try {
      await revokeInvitation(selectedWorkspaceId, invitation._id);
      setRevision((value) => value + 1);
    } catch (revokeError) {
      setDetailError(revokeError.response?.data?.message || "Could not cancel this invitation.");
    } finally { setBusyId(""); }
  };

  const isOwnerTab = tab === "owned";
  const canManage = selectedWorkspace?.role === "owner" || selectedWorkspace?.role === "admin";

  return (
    <div className="min-h-[70vh] bg-white font-sans text-slate-800 antialiased">
      <div className="mx-auto max-w-screen-xl px-4 py-5 sm:px-6 lg:px-8">
        {selectedWorkspaceId ? (
          <>
            <button type="button" onClick={backToList} className={`${buttonClass} -ml-3 text-text-secondary hover:bg-background hover:text-text`}><ArrowLeft size={17} />Back to {isOwnerTab ? "My Workspaces" : "Workspaces I’m In"}</button>
            {!selectedWorkspace ? <div className="mt-8 rounded-2xl border border-border p-6 text-sm text-text-secondary">{loading ? "Loading workspace…" : "This workspace is not available in this list."}</div> : <>
              <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                <div>
                  <p className="text-sm font-medium text-primary">{isOwnerTab ? "My Workspaces" : "Workspaces I’m In"}</p>
                  <h1 className="mt-1 text-3xl font-semibold tracking-tight text-text">{selectedWorkspace.name || "Untitled workspace"}</h1>
                  <p className="mt-2 text-sm text-text-secondary">Owner: {displayName(selectedWorkspace.ownerInfo)} · {selectedWorkspace.memberCount ?? 0} members</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => openWorkspace(selectedWorkspace)} className={`${buttonClass} border border-border text-text hover:bg-background`}>Open workspace</button>
                  {canManage && <button type="button" onClick={() => setInviteOpen(true)} className={`${buttonClass} bg-primary text-white hover:bg-primary-hover`}><Plus size={17} />Invite member</button>}
                </div>
              </div>

              {detailError && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{detailError}</p>}
              {detailLoading ? <p className="py-12 text-center text-sm text-text-muted">Loading members…</p> : <>
                <section className="mt-7">
                  <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold text-text">Members</h2><span className="text-sm text-text-muted">{members.length} active</span></div>
                  {members.length ? <div className="overflow-hidden rounded-2xl border border-border bg-white">
                    {members.map((member) => {
                      const isMemberOwner = member.role === "owner";
                      const isSelf = String(member.user?._id) === String(user?._id || user?.id);
                      return <div key={member.membershipId} className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 last:border-0 sm:px-5">
                        <div className="flex min-w-0 items-center gap-3">
                          {member.user?.avatar ? <img src={member.user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light text-primary"><CircleUserRound size={21} /></span>}
                          <div className="min-w-0"><p className="truncate font-medium text-text">{displayName(member.user)}{isSelf && <span className="ml-2 text-xs text-text-muted">You</span>}</p><p className="truncate text-sm text-text-muted">{member.user?.email} · {isMemberOwner ? "Workspace owner" : member.role === "admin" ? "Can invite and remove members" : "Can create and edit shared surveys"}</p></div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${isMemberOwner ? "bg-primary-light text-primary" : "bg-background text-text-secondary"}`}>{member.role}{isMemberOwner ? " · owner" : ""}</span>
                          <span className="hidden text-xs text-text-muted sm:inline">Joined {formattedDate(member.joinedAt)}</span>
                          {canManage && !isMemberOwner && !isSelf && <button type="button" onClick={() => handleRemove(member)} disabled={busyId === String(member.user?._id)} className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">{busyId === String(member.user?._id) ? "Removing…" : "Remove"}</button>}
                        </div>
                      </div>;
                    })}
                  </div> : <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-text-muted">No active members found.</p>}
                </section>

                {canManage && <section className="mt-8">
                  <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-text">Pending invitations</h2><p className="mt-1 text-sm text-text-muted">Invitations that have not been accepted yet.</p></div><span className="text-sm text-text-muted">{invitations.length} pending</span></div>
                  {invitations.length ? <div className="overflow-hidden rounded-2xl border border-border bg-white">
                    {invitations.map((invitation) => <div key={invitation._id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 last:border-0 sm:px-5">
                      <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-text-muted"><Mail size={18} /></span><div><p className="font-medium text-text">{invitation.email}</p><p className="text-sm capitalize text-text-muted">{invitation.role} · expires {formattedDate(invitation.expiresAt)}</p></div></div>
                      <div className="flex items-center gap-3"><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">Pending</span><button type="button" onClick={() => handleRevoke(invitation)} disabled={busyId === String(invitation._id)} className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">{busyId === String(invitation._id) ? "Cancelling…" : "Cancel invitation"}</button></div>
                    </div>)}
                  </div> : <p className="rounded-2xl border border-dashed border-border py-8 text-center text-sm text-text-muted">No pending invitations.</p>}
                </section>}
              </>}
            </>}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
              <div><p className="text-sm font-medium text-primary">Workspace management</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-text">All Members</h1><p className="mt-2 text-sm text-text-secondary">Browse your workspaces and manage their members.</p></div>
              <div role="tablist" aria-label="Workspace lists" className="inline-flex rounded-xl border border-border bg-background p-1">
                {[{ id: "member", label: "Workspaces I’m In" }, { id: "owned", label: "My Workspaces" }].map(({ id, label }) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${tab === id ? "bg-white text-primary shadow-sm" : "text-text-secondary hover:text-text"}`}>{label}</button>)}
              </div>
            </div>
            {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {loading ? <div aria-busy="true" className="mt-6 space-y-3">{[0, 1, 2].map((index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-background" />)}</div> : workspaces.length ? <div className="mt-6 grid gap-4 md:grid-cols-2">{workspaces.map((workspace) => <WorkspaceCard key={workspace._id} workspace={workspace} mode={tab} userId={user?._id || user?.id} onClick={() => tab === "owned" ? openDetails(workspace) : openWorkspace(workspace)} />)}</div> : <div className="mt-6 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary"><BriefcaseBusiness size={22} /></span><p className="mt-4 font-medium text-text">{tab === "owned" ? "You don’t own any workspaces yet" : "You’re not a member of any other workspaces"}</p><p className="mt-1 max-w-md text-sm text-text-muted">{tab === "owned" ? "Workspaces you create will appear here." : "When someone invites you to a workspace and you accept, it will appear here."}</p></div>}
          </>
        )}
      </div>
      <InviteMembersModal open={inviteOpen} onClose={() => { setInviteOpen(false); setRevision((value) => value + 1); }} workspaceId={selectedWorkspaceId} workspaceName={selectedWorkspace?.name} />
    </div>
  );
}
