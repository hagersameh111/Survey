import { useCallback, useEffect, useState } from "react";
import { getFolders, getResponseStats } from "../api/forms";
import { FALLBACK_FOLDERS } from "../config/folders";
import { useWorkspace } from "../context/WorkspaceContext.jsx";

export default function useFolders() {
  const [folders, setFolders] = useState(FALLBACK_FOLDERS);
  const [stats, setStats] = useState({ collected: 0, limit: 100 });
  const [tick, setTick] = useState(0);
  const { activeWorkspaceId } = useWorkspace();

  useEffect(() => {
    const ctrl = new AbortController();
    setFolders([]);
    setStats({ collected: 0, limit: 100 });
    getFolders(ctrl.signal, activeWorkspaceId)
      .then((f) => !ctrl.signal.aborted && setFolders(f))
      .catch(() => {});
    getResponseStats(ctrl.signal, activeWorkspaceId)
      .then((s) => !ctrl.signal.aborted && s && setStats({ collected: s.collected ?? 0, limit: s.limit ?? 100 }))
      .catch(() => {});
    return () => ctrl.abort();
  }, [tick, activeWorkspaceId]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  return { folders, stats, refresh };
}
