import { useState, useEffect, useRef } from "react";
import { MoreVertical, Edit2, Copy, FolderInput, BriefcaseBusiness, Trash2 } from "lucide-react";
import { createPortal } from "react-dom";

const WorkspaceContextMenu = ({ onRename, onDuplicate, onMove, onMoveWorkspace, onDelete, canEdit = true }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const menuRef = useRef(null);
  const portalRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target) && !portalRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        aria-label="Form actions"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          if (!isOpen) {
            const rect = e.currentTarget.getBoundingClientRect();
            setPosition({ top: Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 260)), left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 208)) });
          }
          setIsOpen(!isOpen);
        }}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-900"
      >
        <MoreVertical size={18} />
      </button>

      {isOpen && createPortal(
        <div ref={portalRef} role="menu" className="fixed z-[100] w-48 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl" style={position} onMouseDown={(e) => e.stopPropagation()}>
          <div className="flex flex-col space-y-1">
            {canEdit && <button
              onClick={(e) => { e.stopPropagation(); setIsOpen(false); onRename?.(); }}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Edit2 size={16} className="text-gray-400" /> Rename
            </button>}
            <button 
              onClick={(e) => { e.stopPropagation(); setIsOpen(false); onDuplicate?.(); }}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Copy size={16} className="text-gray-400" /> Duplicate
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setIsOpen(false); onMove?.(); }}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <FolderInput size={16} className="text-gray-400" /> Move to Folder
            </button>
            <button onClick={(e) => { e.stopPropagation(); setIsOpen(false); onMoveWorkspace?.(); }} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
              <BriefcaseBusiness size={16} className="text-gray-400" /> Move to Workspace
            </button>
            
            <div className="my-1 border-t border-gray-100" />
            
            <button 
              onClick={(e) => { e.stopPropagation(); setIsOpen(false); onDelete?.(); }}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <Trash2 size={16} className="text-red-500" /> Delete
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default WorkspaceContextMenu;
