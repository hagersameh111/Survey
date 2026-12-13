
import { useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";
import DashboardHeader from "./components/DashboardHeader";
import FormsTable from "./components/FormsTable";
import WorkspaceGrid from "./components/WorkspaceGrid";
import WorkspaceEmpty from "./components/WorkspaceEmpty";
import useForms from "../../hooks/useForms.js";
import {
  closeForm,
  deleteForm,
  duplicateForm,
  reopenForm,
  updateForm,
  moveForm,
} from "../../api/forms";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
import {
  SHARED_TAB_SLUG,
  SORT_OPTIONS,
} from "./folderConstants";

const Skeleton = () => (
  <div className="mt-6 space-y-3" aria-busy="true">
    {[0, 1, 2].map((i) => (
      <div key={i} className="h-12 animate-pulse rounded-xl bg-background" />
    ))}
  </div>
);

const FolderPage = () => {
  const { folderSlug } = useParams();
  const { folders, refreshFolders } = useOutletContext();
  const { activeWorkspaceId, activeWorkspace, workspaces } = useWorkspace();
  const [view, setView] = useState("list");
  const [sort, setSort] = useState(SORT_OPTIONS[0]);
  const [formAction, setFormAction] = useState(null);
  const [actionError, setActionError] = useState("");

  const isSharedTab = folderSlug === SHARED_TAB_SLUG;
  const folder = folders.find((f) => f.slug === folderSlug);
  const title = isSharedTab
    ? `Shared — ${activeWorkspace?.name || "workspace"}`
    : folder?.name ?? folderSlug.replace(/-/g, " ");

  const { forms, loading, error, refetch } = useForms(
    isSharedTab
      ? { workspaceId: activeWorkspaceId, sort: sort.value, order: sort.order }
      : { folder: folderSlug, sort: sort.value, order: sort.order, workspaceId: activeWorkspaceId }
  );

  const run = async (fn, id) => {
    setActionError("");
    try {
      await fn(id);
      refetch();
      refreshFolders();
      return true;
    } catch (e) {
      setActionError(e.response?.data?.message || e.message || "Action failed");
      return false;
    }
  };

  const actions = {
    onDelete: (f) => window.confirm(`Delete "${f.title}"?`) && run(deleteForm, f.id),
    onDuplicate: (f) => run(duplicateForm, f.id),
    onClose: (f) => run(closeForm, f.id),
    onReopen: (f) => run(reopenForm, f.id),
    onRename: (f) => setFormAction({ type: "rename", form: f, value: f.title }),
    onMove: (f, destination = "folder") => setFormAction({ type: destination === "workspace" ? "workspace" : "move", form: f, value: destination === "workspace" ? (f.workspace || "") : (f.folder || folderSlug) }),
  };

  const createParams = new URLSearchParams();
  if (activeWorkspaceId) {
    createParams.set("visibility", "shared");
    createParams.set("workspaceId", activeWorkspaceId);
  }
  if (!isSharedTab && folderSlug !== "drafts") {
    createParams.set("folder", folderSlug);
    if (folder?.folderId) createParams.set("folderId", folder.folderId);
  }
  const createHref = `/form-builder${createParams.size ? `?${createParams.toString()}` : ""}`;

  let content;
  if (isSharedTab && !activeWorkspaceId) {
    content = (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-medium text-text">Select a team workspace</p>
        <p className="text-sm text-text-muted">Use the workspace switcher in the top bar to choose which workspace's Shared surveys to view.</p>
      </div>
    );
  } else if (loading) content = <Skeleton />;
  else if (error)
    content = (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-medium text-text">Couldn't load your forms</p>
        <p className="text-sm text-text-muted">{error}</p>
        <button onClick={refetch} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover">
          Try again
        </button>
      </div>
    );
  else if (forms.length === 0) content = <WorkspaceEmpty folderName={title} folderSlug={folderSlug} createHref={createHref} />;
  else if (view === "list") content = <FormsTable forms={forms} {...actions} showFolderName={folderSlug === "drafts"} folderNames={Object.fromEntries(folders.map((item) => [item.slug, item.name]))} />;
  else content = <WorkspaceGrid forms={forms} {...actions} showFolderName={folderSlug === "drafts"} folderNames={Object.fromEntries(folders.map((item) => [item.slug, item.name]))} />;

  return (
    <>
      <DashboardHeader
        title={title}
        view={view}
        onViewChange={setView}
        sort={sort}
        onSortChange={setSort}
      />
      {actionError && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>}
      {content}
      {formAction && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
        <form onSubmit={async (event) => {
          event.preventDefault();
          const value = formAction.value.trim();
          if (!value && formAction.type !== "workspace") return;
          const changes = formAction.type === "rename" ? { title: value } : formAction.type === "workspace" ? { workspaceId: value || null } : { folder: value };
          const action = formAction.type === "workspace" || formAction.type === "move" ? moveForm : updateForm;
          if (await run((id) => action(id, changes), formAction.form.id)) setFormAction(null);
        }} className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
          <h2 className="text-lg font-semibold text-text">{formAction.type === "rename" ? "Rename form" : formAction.type === "workspace" ? "Move to workspace" : "Move to folder"}</h2>
          <label className="mt-4 block text-sm font-medium text-text" htmlFor="form-action-value">{formAction.type === "rename" ? "Form name" : formAction.type === "workspace" ? "Destination workspace" : "Destination folder"}</label>
          {formAction.type === "rename" ? <input id="form-action-value" autoFocus maxLength={200} value={formAction.value} onChange={(event) => setFormAction((previous) => ({ ...previous, value: event.target.value }))} className="mt-2 w-full rounded-xl border border-border bg-background p-3 text-sm text-text outline-none focus:border-primary" /> : <select id="form-action-value" autoFocus value={formAction.value} onChange={(event) => setFormAction((previous) => ({ ...previous, value: event.target.value }))} className="mt-2 w-full rounded-xl border border-border bg-background p-3 text-sm text-text outline-none focus:border-primary">
            {formAction.type === "workspace" ? <><option value="">Personal</option>{workspaces.map((workspace) => <option key={workspace._id} value={workspace._id}>{workspace.name || "Untitled workspace"}</option>)}</> : [...new Map(folders.map((item) => [item.slug, item])).values()].filter((item) => item.slug !== "drafts").map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setFormAction(null)} className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-background">Cancel</button>
            <button type="submit" disabled={formAction.type !== "workspace" && !formAction.value.trim()} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50">Confirm move</button>
          </div>
        </form>
      </div>}
    </>
  );
};

export default FolderPage;
