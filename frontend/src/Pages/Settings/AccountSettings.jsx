import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronsUpDown,
  UserPlus,
  Search,
  Globe,
  Check,
  Copy,
  KeyRound,
  Pause,
  Play,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
import {
  getWorkspaceMembers,
  removeWorkspaceMember,
  getPendingInvitations,
  revokeInvitation,
  updateWorkspaceMemberStatus,
  createWorkspaceMemberPasswordReset,
  resendInvitation,
} from "../../api/workspaces";
import InviteMembersModal from "../../components/modals/InviteMembersModal.jsx";
import { PLAN_LIMITS, PLAN_LABELS } from "../../config/plans.js";
import { useAuth } from "../../context/AuthContext";


/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

const NAV_ITEMS = [
  { id: "account", label: "Account settings" },
  { id: "billing", label: "Plan & billing" },
];

const PLAN_FEATURES = [
  "Up to 5 active surveys.",
  "100 survey responses per month.",
  "Create up to 100 short links.",
  "Basic link analytics.",
  "QR code generation.",
  "Email support.",
];

const RESET_DATE = "Jul 6, 2026, 13:48 GMT+3";

/* -------------------------------------------------------------------------- */
/*  Primitives                                                                 */
/* -------------------------------------------------------------------------- */

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2";

function PrimaryButton({ children, icon: Icon, ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-2 rounded-lg bg-blue-800 px-2 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-900 ${focusRing}`}
      {...props}
    >
      {Icon && <Icon className="h-4 w-4" strokeWidth={1.75} />}
      {children}
    </button>
  );
}

function Card({ children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white p-2 ${className}`}
    >
      {children}
    </section>
  );
}

function PageHeader({ title, description }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-light tracking-tight text-slate-800">
        {title}
      </h1>
      <p className="mt-1 text-base text-slate-600">{description}</p>
    </header>
  );
}

function Avatar({ size = "md", user }) {
  const dims = size === "lg" ? "h-10 w-10" : "h-8 w-8";
  if (user?.avatar) return <img src={user.avatar} alt="" className={`${dims} flex-shrink-0 rounded-full object-cover`} />;
  return (
    <div
      aria-hidden="true"
      className={`${dims} flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-500`}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full">
        <rect width="40" height="40" fill="#64748b" />
        <path d="M6 40c0-9 6-14 14-14s14 5 14 14z" fill="#1e293b" />
        <circle cx="20" cy="17" r="7.5" fill="#f5c9a0" />
        <path d="M12 15c0-6 4-9 8-9s8 3 8 9c-2-3-5-4-8-4s-6 1-8 4z" fill="#1e293b" />
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shared: Free plan card (used on Account settings + Plan & billing)         */
/* -------------------------------------------------------------------------- */

function FreePlanCard({ showViewPlans = false }) {
  const used = 0;
  const limit = 10;
  const pct = Math.min(100, (used / limit) * 100);

  return (
    <Card>
    <div className="flex items-start justify-between gap-4">
  <div>
    <h2 className="text-base font-semibold text-slate-800">Free</h2>
    <p className="text-sm text-slate-600">
      Discover the free plan features.{" "}
      <Link
        to="/pricing"
        className={`rounded font-medium text-slate-900 underline underline-offset-2 ${focusRing}`}
      >
        View plan features
      </Link>
      .
    </p>
  </div>
  {showViewPlans && (
    <Link to="/pricing" className={`inline-flex items-center rounded-lg border border-blue-100 bg-blue-50 px-3.5 py-2 text-sm text-slate-600 transition-colors hover:bg-blue-100 ${focusRing}`}>
      View Plans
    </Link>
  )}
</div>
      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-800">Responses</span>
          <span className="text-slate-800">
            <span className="font-semibold">{used}</span>
            <span className="text-xs text-slate-500"> / {limit} per month</span>
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={used}
          aria-label="Responses used this month"
          className="mt-3 h-3 w-full overflow-hidden rounded bg-slate-100"
        >
          <div
            className="h-full rounded bg-blue-800"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="mt-2 text-xs text-slate-500">
          Your responses reset on {RESET_DATE}
        </p>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <Link to="/pricing" className="inline-flex items-center gap-2 rounded-lg bg-blue-800 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-900">
          Upgrade
        </Link>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pages                                                                      */
/* -------------------------------------------------------------------------- */

function AccountSettingsPage() {
  const [loadError, setLoadError] = useState("");
  const { user, isLoading, refreshUser } = useAuth();

  useEffect(() => {
    let active = true;
    refreshUser()
      .then(() => { if (active) setLoadError(""); })
      .catch((error) => { if (active) setLoadError(error.response?.data?.message || "Could not load account details."); });
    return () => { active = false; };
  }, [refreshUser]);

  const accountName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email : isLoading ? "Loading account…" : "Account";

  return (
    <>
      <PageHeader
        title="Account settings"
        description="View the account details associated with your sign-in."
      />

      {loadError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}

      <div className="space-y-2">
        <Card>
          <div className="flex items-center gap-3">
            {user?.avatar ? <img src={user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : <Avatar />}
            <div><p className="text-lg text-slate-800">{accountName}</p>{user?.email && <p className="text-sm text-slate-500">{user.email}</p>}</div>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-slate-800">Language</h2>
          <p className="text-sm text-slate-600">Change the website language.</p>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between rounded-lg bg-slate-100 px-4 py-3.5">
              <div className="flex items-center gap-2 text-sm text-slate-800">
                <Globe className="h-4 w-4 text-slate-500" strokeWidth={1.5} />
                <span>English</span>
                <span className="rounded-md border border-blue-300 bg-blue-50 px-2 py-0.5 text-xs text-blue-800">
                  Default
                </span>
              </div>
              <span className="text-xs text-slate-500">Only language available</span>
            </div>
          </div>
        </Card>

        <FreePlanCard />
      </div>
    </>
  );
}

function MembersPage({ workspaceId, activeWorkspace }) {
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(Boolean(workspaceId));
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [shareLink, setShareLink] = useState(null);
  const canManage = activeWorkspace?.role === "owner" || activeWorkspace?.role === "admin";

  useEffect(() => {
    if (!workspaceId) return undefined;
    let cancelled = false;
    Promise.all([
      getWorkspaceMembers(workspaceId),
      canManage ? getPendingInvitations(workspaceId) : Promise.resolve([]),
    ])
      .then(([memberList, invitationList]) => {
        if (cancelled) return;
        setMembers(memberList || []);
        setInvitations(invitationList || []);
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.response?.data?.message || "Could not load workspace members.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [workspaceId, canManage, refreshKey]);

  if (!workspaceId) {
    return (
      <>
        <PageHeader title="Members" description="Invite people and assign workspace roles." />
        <Card>
          <p className="text-sm text-slate-600">
            You're viewing your Personal account, which has no team members. Switch to a team workspace from the switcher in the top bar, or create one, to manage members.
          </p>
        </Card>
      </>
    );
  }
  const seatsUsed = members.filter((member) => member.role !== "owner").length;
  const seatsTotal = PLAN_LIMITS[activeWorkspace?.plan]?.maxInvitedMembers ?? 0;

  const q = query.trim().toLowerCase();
  const memberName = (member) => `${member.user?.firstName || ""} ${member.user?.lastName || ""}`.trim();
  const visible = members
    .filter((member) => memberName(member).toLowerCase().includes(q) || (member.user?.email || "").toLowerCase().includes(q))
    .sort((a, b) => (sortAsc ? memberName(a).localeCompare(memberName(b)) : memberName(b).localeCompare(memberName(a))));

  const refreshMembers = () => {
    setLoadError("");
    setLoading(true);
    setRefreshKey((value) => value + 1);
  };

  const handleRemove = async (member) => {
    if (!window.confirm(`Remove ${memberName(member)} from this workspace?`)) return;
    try {
      setBusyId(String(member.user._id));
      await removeWorkspaceMember(workspaceId, member.user._id);
      refreshMembers();
    } catch (error) {
      setLoadError(error.response?.data?.message || "Could not remove this member.");
      setLoading(false);
    } finally {
      setBusyId("");
    }
  };

  const handleMemberStatus = async (member) => {
    const nextStatus = member.status === "paused" ? "active" : "paused";
    const action = nextStatus === "paused" ? "pause" : "resume";
    if (!window.confirm(`${action === "pause" ? "Pause" : "Resume"} ${memberName(member)} in this workspace?`)) return;
    setBusyId(String(member.user._id));
    setLoadError("");
    try {
      await updateWorkspaceMemberStatus(workspaceId, member.user._id, nextStatus);
      refreshMembers();
    } catch (error) {
      setLoadError(error.response?.data?.message || `Could not ${action} this member.`);
    } finally { setBusyId(""); }
  };

  const handlePasswordReset = async (member) => {
    if (!window.confirm(`Create a one-time password reset link for ${memberName(member)}?`)) return;
    setBusyId(String(member.user._id));
    setLoadError("");
    try {
      const reset = await createWorkspaceMemberPasswordReset(workspaceId, member.user._id);
      setShareLink({
        title: `Password reset for ${member.user.email}`,
        url: `${window.location.origin}/reset-password?token=${reset.token}`,
        note: `This link expires ${new Date(reset.expiresAt).toLocaleString()} and can be used once. Share it directly with ${member.user.email}.`,
      });
    } catch (error) {
      setLoadError(error.response?.data?.message || "Could not create a password reset link.");
    } finally { setBusyId(""); }
  };

  const handleRevoke = async (invitation) => {
    if (!window.confirm(`Revoke the invitation for ${invitation.email}?`)) return;
    try {
      setBusyId(String(invitation._id));
      await revokeInvitation(workspaceId, invitation._id);
      refreshMembers();
    } catch (error) {
      setLoadError(error.response?.data?.message || "Could not revoke this invitation.");
      setLoading(false);
    } finally {
      setBusyId("");
    }
  };

  const handleResend = async (invitation) => {
    setBusyId(String(invitation._id));
    setLoadError("");
    try {
      const result = await resendInvitation(workspaceId, invitation._id);
      setShareLink({
        title: `Invitation for ${invitation.email}`,
        url: `${window.location.origin}/accept-invitation?token=${result.invitationToken}`,
        note: `This invitation link expires ${new Date(result.expiresAt).toLocaleString()}. Share it directly with ${invitation.email}.`,
      });
      refreshMembers();
    } catch (error) {
      setLoadError(error.response?.data?.message || "Could not resend this invitation.");
    } finally { setBusyId(""); }
  };

  return (
    <>
      <PageHeader
        title="Members"
        description={`Invite people and assign roles in ${activeWorkspace?.name || "this workspace"}.`}
      />

      {loadError && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"><span>{loadError}</span><button type="button" onClick={refreshMembers} className="rounded-lg border border-red-200 px-3 py-1.5 font-medium hover:bg-red-100">Try again</button></div>}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        {canManage ? <PrimaryButton icon={UserPlus} onClick={() => setShowInviteModal(true)}>Invite members</PrimaryButton> : <p className="text-sm text-slate-600">Your role in this workspace is <span className="font-medium capitalize">{activeWorkspace?.role || "member"}</span>. Contact an owner or admin to invite or remove members.</p>}

        <div className="w-full sm:w-64">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-slate-600">Invited-member seats</span>
            <span>
              <span className="font-semibold text-slate-900">{seatsUsed}</span>
              <span className="text-xs text-slate-500"> /{Number.isFinite(seatsTotal) ? seatsTotal : "∞"}</span>
            </span>
          </div>
          <div className="mt-2 h-1 w-full rounded-full bg-slate-100">
            <div
              className="h-1 rounded-full bg-blue-800"
              style={{ width: `${Number.isFinite(seatsTotal) && seatsTotal > 0 ? Math.min(100, (seatsUsed / seatsTotal) * 100) : 0}%` }}
            />
          </div>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg text-slate-800">
            Workspace members ({members.length})
          </h2>

          <label className="relative block w-full sm:w-96">
            <span className="sr-only">Search by name or email</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email"
              className={`w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-800 placeholder-slate-500 ${focusRing}`}
            />
          </label>
        </div>

        <div className="mt-6 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className={`inline-flex items-center gap-1 rounded text-sm text-slate-900 ${focusRing}`}
            aria-label={`Sort by name, ${sortAsc ? "ascending" : "descending"}`}
          >
            Name
            <ChevronsUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {loading && <p aria-live="polite" className="py-8 text-center text-sm text-slate-500">Loading members for {activeWorkspace?.name || "this workspace"}…</p>}

        <ul>
          {!loading && !loadError && visible.map((member) => (
            <li key={member.membershipId} className="flex items-center justify-between gap-4 py-5">
              <div className="flex items-center gap-3">
                <Avatar size="lg" user={member.user} />
                <div>
                  <p className="text-sm text-slate-800">{memberName(member) || member.user?.email}</p>
                  <p className="text-sm text-slate-600">{member.user?.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm capitalize ${member.status === "paused" ? "border-amber-200 bg-amber-50 text-amber-800" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
                  {member.status === "paused" ? "Paused · " : ""}{member.role}
                </span>
                {canManage && member.role !== "owner" && String(member.user?._id) !== String(currentUser?._id || currentUser?.id) && <div className="flex flex-wrap justify-end gap-1 sm:gap-2">
                  <button type="button" onClick={() => handlePasswordReset(member)} disabled={Boolean(busyId)} className={`inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs text-slate-700 hover:bg-slate-100 sm:px-3 sm:text-sm ${focusRing}`}><KeyRound size={14} />Reset Password</button>
                  <button type="button" onClick={() => handleMemberStatus(member)} disabled={Boolean(busyId)} className={`inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs text-slate-700 hover:bg-slate-100 sm:px-3 sm:text-sm ${focusRing}`}>{member.status === "paused" ? <Play size={14} /> : <Pause size={14} />}{member.status === "paused" ? "Resume" : "Pause"}</button>
                  <button type="button" onClick={() => handleRemove(member)} disabled={Boolean(busyId)} aria-label={`Remove ${memberName(member)}`} title="Remove member" className={`rounded-lg px-2 py-2 text-red-600 hover:bg-red-50 sm:px-3 ${focusRing}`}><Trash2 size={15} /></button>
                </div>}
              </div>
            </li>
          ))}

          {!loading && !loadError && visible.length === 0 && (
            <li className="py-8 text-center text-sm text-slate-500">
              {members.length ? `No members match “${query}”. Try a different name or email.` : "This workspace has no active members yet."}
            </li>
          )}
        </ul>
      </Card>

      {canManage && invitations.length > 0 && (
        <Card className="mt-4">
          <h2 className="text-lg text-slate-800">Pending invitations ({invitations.length})</h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {invitations.map((invitation) => (
              <li key={invitation._id} className="flex items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm text-slate-800">{invitation.email}</p>
                  <p className="text-xs capitalize text-slate-500">{invitation.role} · expires {new Date(invitation.expiresAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handleResend(invitation)} disabled={Boolean(busyId)} className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-primary hover:bg-primary-light ${focusRing}`}><RefreshCw size={14} />Resend</button>
                  <button type="button" onClick={() => handleRevoke(invitation)} disabled={Boolean(busyId)} className={`rounded-lg px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 ${focusRing}`}>{busyId === String(invitation._id) ? "Revoking…" : "Revoke"}</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <InviteMembersModal
        open={showInviteModal}
        onClose={() => {
          setShowInviteModal(false);
          refreshMembers();
        }}
        workspaceId={workspaceId}
        workspaceName={activeWorkspace?.name}
      />
      {shareLink && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" aria-labelledby="member-link-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between gap-4"><div><h2 id="member-link-title" className="text-lg font-semibold text-slate-900">{shareLink.title}</h2><p className="mt-2 text-sm text-slate-600">{shareLink.note}</p></div><button type="button" onClick={() => setShareLink(null)} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">×</button></div><div className="mt-5 flex gap-2"><input readOnly value={shareLink.url} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm" onFocus={(event) => event.target.select()} /><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(shareLink.url); } catch { /* The link remains selectable for manual copying. */ } }} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900"><Copy size={15} />Copy</button></div><p className="mt-2 text-xs text-slate-500">No email provider is connected, so share this link manually.</p><div className="mt-5 flex justify-end"><button type="button" onClick={() => setShareLink(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50">Done</button></div></div></div>}
    </>
  );
}

function WorkspacePlanCard({ workspace }) {
  const limits = PLAN_LIMITS[workspace.plan] || {};
  const surveysUsed = workspace.activeSurveyCount ?? 0;
  const surveysLimit = limits.maxActiveSurveys;
  const pct = Number.isFinite(surveysLimit) && surveysLimit > 0 ? Math.min(100, (surveysUsed / surveysLimit) * 100) : 0;
  const isActive = workspace.subscriptionStatus === "active";

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-800">
            {PLAN_LABELS[workspace.plan] || workspace.plan} — {workspace.name || "Untitled workspace"}
          </h2>
          <p className="text-sm text-slate-600">
            {isActive
              ? "This workspace's subscription is active."
              : "This workspace is pending activation. No payment provider is connected yet — an operator must activate its subscription before Shared surveys can be published or members invited."}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-800">Active Shared surveys</span>
          <span className="text-slate-800">
            <span className="font-semibold">{surveysUsed}</span>
            <span className="text-xs text-slate-500"> / {Number.isFinite(surveysLimit) ? surveysLimit : "unlimited"}</span>
          </span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded bg-slate-100">
          <div className="h-full rounded bg-blue-800" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">
        Invited members: {workspace.activeMemberCount ?? 0} / {Number.isFinite(limits.maxInvitedMembers) ? limits.maxInvitedMembers : "unlimited"}
      </div>
    </Card>
  );
}

function PlanBillingPage() {
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();

  return (
    <>
      <PageHeader
        title="Plan & billing"
        description="Change or cancel your plan, update your billing info, and download your invoices."
      />

      <div className="space-y-4">
        {activeWorkspaceId && activeWorkspace ? (
          <WorkspacePlanCard workspace={activeWorkspace} />
        ) : (
          <FreePlanCard showViewPlans />
        )}

        <Card>
          <h2 className="text-lg text-slate-800">Billing details</h2>
          <p className="mt-4 text-sm text-slate-600">
            You haven't added any billing information yet
          </p>
          <p className="mt-4 text-xs text-slate-500">Billing details are managed by the workspace owner.</p>
        </Card>

        <Card>
          <h2 className="text-lg text-slate-800">Payment method</h2>
          <p className="text-sm text-slate-600">
            Manage your primary and backup payment methods.
          </p>
          <p className="mt-4 text-sm text-slate-600">
            You haven't added any billing information yet
          </p>
          <p className="mt-4 text-xs text-slate-500">Payment method management is not available yet.</p>
        </Card>

        <Card>
          <div id="plan-features" />
          <h2 className="text-lg text-slate-800">Your Free plan includes</h2>
          <ul className="mt-4 space-y-4">
            {PLAN_FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3 text-sm text-slate-900">
                <Check className="h-4 w-4 flex-shrink-0 text-blue-700" strokeWidth={1.75} />
                {feature}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Shell                                                                      */
/* -------------------------------------------------------------------------- */

function Sidebar({ active, onChange }) {
  return (
    <nav
      aria-label="Organization"
      className="w-full flex-shrink-0 rounded-2xl bg-blue-50 p-4 md:w-60 md:self-start md:min-h-[40rem]"
    >
      <h2 className="px-3 pb-2 pt-3 text-lg text-slate-600">Organization</h2>
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === active;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${focusRing} ${
                  isActive
                    ? "bg-blue-100 text-slate-900"
                    : "text-slate-600 hover:bg-blue-100"
                }`}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function OrganizationSettings() {
  const [page, setPage] = useState("account");

  return (
    <div className="min-h-screen bg-white font-sans text-slate-800 antialiased">
      <div className="mx-auto max-w-screen px-4 py-6 sm:px-6">
        <Link
          to="/dashboard"
          className={`mb-4 inline-flex items-center gap-2 rounded text-sm text-slate-700 hover:text-slate-900 ${focusRing}`}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          Workspaces
        </Link>

        <div className="flex flex-col gap-6 md:flex-row md:gap-8">
          <Sidebar active={page} onChange={setPage} />

          <main className="min-w-0 flex-1 pb-12 md:pt-2">
            {page === "account" && <AccountSettingsPage />}
            {page === "billing" && <PlanBillingPage />}
          </main>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceMembers() {
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();
  return (
    <div className="min-h-screen bg-white font-sans text-slate-800 antialiased">
      <div className="mx-auto max-w-screen px-4 py-6 sm:px-6">
        <MembersPage key={activeWorkspaceId || "personal"} workspaceId={activeWorkspaceId} activeWorkspace={activeWorkspace} />
      </div>
    </div>
  );
}
