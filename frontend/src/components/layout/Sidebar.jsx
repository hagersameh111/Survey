import { useMemo, useState } from "react";
import { Plus, Search, LayoutGrid, ChevronUp, FolderPlus } from "lucide-react";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
import { createFolder } from "../../api/forms";
import { Link, NavLink, useLocation } from "react-router-dom";

const Section = ({ title, items }) => {
  const [open, setOpen] = useState(true);
  return (
    <div className="space-y-1 pt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-2 py-2 text-primary"
      >
        <span className="text-sm font-medium">{title}</span>
        <ChevronUp size={16} className={`transition-transform ${open ? "" : "rotate-180"}`} />
      </button>

      {open &&
        (items.length === 0 ? (
          <p className="px-4 py-2 text-sm text-text-muted">No folders</p>
        ) : (
          items.map((f) => (
            <NavLink
              key={f.id}
              to={`/dashboard/${f.slug}`}
              className={({ isActive }) =>
                `flex w-full items-center justify-between rounded-xl px-4 py-2.5 transition ${
                  isActive
                    ? "bg-primary-light font-medium text-text"
                    : "text-text-secondary hover:bg-background"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{f.name}</span>
                  <span className={`text-sm ${isActive ? "font-medium text-primary" : ""}`}>
                    {f.count ?? ""}
                  </span>
                </>
              )}
            </NavLink>
          ))
        ))}
    </div>
  );
};

const Sidebar = ({ folders, stats, refreshFolders }) => {
  const [search, setSearch] = useState("");
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const { pathname } = useLocation();
  const folderSlug = pathname.match(/^\/dashboard\/([^/]+)/)?.[1] ? decodeURIComponent(pathname.match(/^\/dashboard\/([^/]+)/)[1]) : null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const regularFolders = folders.filter((f) => f.slug !== "drafts");
    return q ? regularFolders.filter((f) => f.name.toLowerCase().includes(q)) : regularFolders;
  }, [folders, search]);

  const percent = Math.min(100, (stats.collected / (stats.limit || 1)) * 100);

  // The create action always uses the currently selected scope: creating
  // from the Shared tab produces a workspace-owned survey in the active
  // workspace; creating from anywhere else produces a personal survey.
  const createParams = new URLSearchParams();
  if (activeWorkspaceId) {
    createParams.set("visibility", "shared");
    createParams.set("workspaceId", activeWorkspaceId);
  }
  const currentFolder = folders.find((item) => item.slug === folderSlug);
  if (folderSlug && !["drafts", "shared"].includes(folderSlug)) {
    createParams.set("folder", folderSlug);
    if (currentFolder?.folderId) createParams.set("folderId", currentFolder.folderId);
  }
  const createHref = `/form-builder${createParams.size ? `?${createParams.toString()}` : ""}`;
  const handleCreateFolder = async (event) => {
    event.preventDefault();
    const name = folderName.trim();
    if (!name) return;
    setCreatingFolder(true);
    setFolderError("");
    try {
      await createFolder(name, activeWorkspaceId);
      await refreshFolders?.();
      setFolderName("");
      setShowFolderModal(false);
    } catch (error) {
      setFolderError(error.response?.data?.message || error.message || "Could not create the folder.");
    } finally {
      setCreatingFolder(false);
    }
  };

  return (
    <aside className="flex min-h-[calc(100vh-8rem)] w-full shrink-0 flex-col gap-6 overflow-hidden rounded-2xl bg-surface p-4 shadow-sm sm:p-5 lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:min-h-0 lg:w-72">
      <div className="space-y-4">
        <Link
          to={createHref}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-white transition hover:bg-primary-hover"
        >
          <Plus size={18} />
          <span className="font-medium">Create survey</span>
        </Link>

      </div>

      <div className="flex h-11 items-center gap-3 rounded-xl bg-background px-4">
        <Search size={18} className="text-text-muted" />
        <input
          type="text"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-sm outline-none placeholder:text-text-muted"
        />
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-text">
            <LayoutGrid size={18} />
            <span className="font-medium">Surveys</span>
          </div>
          <button type="button" onClick={() => { setFolderError(""); setShowFolderModal(true); }} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary-light" aria-label="Create folder">
            <FolderPlus size={17} />
            <span>Create Folder</span>
          </button>
        </div>

        <Section title={activeWorkspace?.name || "Personal"} items={filtered.filter((f) => activeWorkspaceId ? f.section === "shared" : f.section === "private")} />
      </div>

      <div className="mt-auto border-t border-border pt-3">
        <NavLink to="/dashboard/drafts" className={({ isActive }) => `flex w-full items-center rounded-xl px-4 py-2.5 text-sm transition ${isActive ? "bg-primary-light font-medium text-primary" : "text-text-secondary hover:bg-background"}`}>
          Drafts
        </NavLink>
      </div>

      <div className="border-t border-border pt-5">
        <h3 className="mb-3 text-sm font-medium text-text-secondary">Responses collected</h3>
        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-xs font-medium">
          <span className="text-primary">{stats.collected}</span>
          <span className="text-text-muted"> / {stats.limit}</span>
        </p>
      </div>

      {showFolderModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowFolderModal(false); }}>
        <form onSubmit={handleCreateFolder} className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl">
          <h2 className="text-lg font-semibold text-text">Create a folder</h2>
          <p className="mt-1 text-sm text-text-secondary">Create a folder to organize surveys in {activeWorkspace?.name || "Personal"}.</p>
          <label className="mt-4 block text-sm font-medium text-text" htmlFor="new-folder-name">Folder name</label>
          <input id="new-folder-name" autoFocus value={folderName} onChange={(event) => setFolderName(event.target.value)} maxLength={100} className="mt-2 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary" />
          {folderError && <p role="alert" className="mt-3 text-sm text-red-700">{folderError}</p>}
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setShowFolderModal(false)} className="rounded-xl border border-border px-4 py-2 text-sm text-text-secondary">Cancel</button>
            <button type="submit" disabled={!folderName.trim() || creatingFolder} className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{creatingFolder ? "Creating…" : "Create folder"}</button>
          </div>
        </form>
      </div>}
    </aside>
  );
};

export default Sidebar;
