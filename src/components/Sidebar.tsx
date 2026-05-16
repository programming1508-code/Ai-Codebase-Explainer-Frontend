// components/Sidebar.tsx
import { useState } from "react"
import {
  Pencil,
  Trash2,
  FolderOpen,
  ChevronsUpDown,
  Download,
  SquarePen,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare
} from "lucide-react"

import WorkspaceModal from "./WorkspaceModal"
import LoadRepoModal from "./LoadRepoModal"
import RenameModal from "./RenameModal"
import DeleteModal from "./DeleteModal"

type Props = {
  conversations: any[]
  activeId: string | null
  repositories: any[]
  activeRepo: string | null
  onSelectRepo: (path: string) => void
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onNewChat: () => void
  onLoadRepo: (repoPath: string, customName?: string) => Promise<void>
  isMobileOpen: boolean
  setIsMobileOpen: (open: boolean) => void
}

export default function Sidebar({
  conversations,
  activeId,
  repositories,
  activeRepo,
  onSelectRepo,
  onSelect,
  onDelete,
  onRename,
  onNewChat,
  onLoadRepo,
  isMobileOpen,
  setIsMobileOpen,
}: Props) {

  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false)
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<{ id: string; title: string } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null)

  // Collapse only applies on desktop
  const [isCollapsed, setIsCollapsed] = useState(false)

  const filteredConversations = conversations.filter(
    (conv) => conv.repo_path === activeRepo
  )

  const activeRepoObj = repositories.find((r) => r.path === activeRepo)

  // On mobile: always show full labels (never collapsed)
  // On desktop: respect isCollapsed state
  // We pass this into rendering so both cases share the same JSX
  const renderCollapsed = isCollapsed // only true on desktop when user collapses

  return (
    <>
      {/*
        ── MOBILE SIDEBAR (fixed overlay, completely out of layout flow) ──
        Hidden by default. Slides in when isMobileOpen is true.
        `md:hidden` ensures it doesn't render at all on desktop.
      */}
      <div
        className={`
          md:hidden
          fixed inset-y-0 left-0 z-50
          w-[80vw] max-w-[300px]
          flex flex-col h-full
          border-r border-zinc-800 bg-zinc-950
          transition-transform duration-300 ease-in-out
          ${isMobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
        `}
      >
        <SidebarContent
          isCollapsed={false}           // Always full labels on mobile
          isMobile={true}
          filteredConversations={filteredConversations}
          activeId={activeId}
          activeRepoObj={activeRepoObj}
          repositories={repositories}
          onSelect={(id) => { onSelect(id); setIsMobileOpen(false) }}
          onRename={(id, title) => setRenameTarget({ id, title })}
          onDelete={(id, title) => setDeleteTarget({ id, title })}
          onNewChat={() => { onNewChat(); setIsMobileOpen(false) }}
          onOpenWorkspace={() => setIsWorkspaceModalOpen(true)}
          onOpenLoad={() => setIsLoadModalOpen(true)}
          onToggleCollapse={() => {}}   // no-op on mobile
        />
      </div>

      {/*
        ── DESKTOP SIDEBAR (in layout flow as a flex item) ──
        `hidden md:flex` — doesn't exist in DOM on mobile at all.
      */}
      <div
        className={`
          hidden md:flex flex-col shrink-0 h-full
          border-r border-zinc-800 bg-zinc-950
          transition-all duration-300 ease-in-out
          ${isCollapsed ? "w-[72px]" : "w-[280px]"}
        `}
      >
        <SidebarContent
          isCollapsed={renderCollapsed}
          isMobile={false}
          filteredConversations={filteredConversations}
          activeId={activeId}
          activeRepoObj={activeRepoObj}
          repositories={repositories}
          onSelect={onSelect}
          onRename={(id, title) => setRenameTarget({ id, title })}
          onDelete={(id, title) => setDeleteTarget({ id, title })}
          onNewChat={onNewChat}
          onOpenWorkspace={() => setIsWorkspaceModalOpen(true)}
          onOpenLoad={() => setIsLoadModalOpen(true)}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        />
      </div>

      {/* Modals — shared between mobile and desktop */}
      <WorkspaceModal
        isOpen={isWorkspaceModalOpen}
        onClose={() => setIsWorkspaceModalOpen(false)}
        repositories={repositories}
        activeRepo={activeRepo}
        onSelectRepo={onSelectRepo}
      />
      <LoadRepoModal
        isOpen={isLoadModalOpen}
        onClose={() => setIsLoadModalOpen(false)}
        onLoad={onLoadRepo}
      />
      <RenameModal
        isOpen={renameTarget !== null}
        onClose={() => setRenameTarget(null)}
        onRename={onRename}
        chatId={renameTarget?.id || ""}
        currentTitle={renameTarget?.title || ""}
      />
      <DeleteModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onDelete={onDelete}
        chatId={deleteTarget?.id || ""}
        chatTitle={deleteTarget?.title || ""}
      />
    </>
  )
}

// ── Shared inner content (used by both mobile and desktop sidebars) ──────────
type ContentProps = {
  isCollapsed: boolean
  isMobile: boolean
  filteredConversations: any[]
  activeId: string | null
  activeRepoObj: any
  repositories: any[]
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string, title: string) => void
  onNewChat: () => void
  onOpenWorkspace: () => void
  onOpenLoad: () => void
  onToggleCollapse: () => void
}

function SidebarContent({
  isCollapsed,
  isMobile,
  filteredConversations,
  activeId,
  activeRepoObj,
  onSelect,
  onRename,
  onDelete,
  onNewChat,
  onOpenWorkspace,
  onOpenLoad,
  onToggleCollapse,
}: ContentProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── TOP: workspace controls ── */}
      <div className={`border-b border-zinc-800 flex flex-col gap-4 ${isCollapsed ? "p-3" : "p-4"}`}>

        {/* Header row */}
        <div className={`flex items-center ${isCollapsed ? "justify-center mt-1" : "justify-between"}`}>
          {!isCollapsed && (
            <h1 className="text-lg font-bold text-white tracking-tight truncate">Codebase Chat</h1>
          )}
          {/* Collapse toggle — desktop only */}
          {!isMobile && (
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          )}
        </div>

        {/* Workspace picker */}
        <div>
          {!isCollapsed && (
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1 mb-2">
              <FolderOpen size={12} /> Current Workspace
            </label>
          )}
          <button
            onClick={onOpenWorkspace}
            title={activeRepoObj ? activeRepoObj.name : "Select Workspace"}
            className={`
              w-full flex items-center bg-zinc-900 border border-zinc-800 text-sm text-zinc-300
              rounded-lg hover:bg-zinc-800 hover:border-zinc-700 transition group
              ${isCollapsed ? "justify-center p-2.5" : "justify-between p-2.5"}
            `}
          >
            {isCollapsed ? (
              <FolderOpen size={18} className="text-zinc-400 group-hover:text-zinc-300" />
            ) : (
              <>
                <span className="truncate pr-2 font-medium">
                  {activeRepoObj ? activeRepoObj.name : "Select Workspace..."}
                </span>
                <ChevronsUpDown size={14} className="text-zinc-500 group-hover:text-zinc-300 shrink-0" />
              </>
            )}
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2">
          <button
            onClick={onOpenLoad}
            title="Add Workspace"
            className={`
              w-full flex items-center border border-zinc-700 border-dashed text-zinc-400
              rounded-lg hover:border-zinc-500 hover:text-zinc-300 transition
              ${isCollapsed ? "justify-center p-2.5 bg-zinc-900" : "justify-center gap-2 p-2 text-sm"}
            `}
          >
            <Download size={isCollapsed ? 18 : 14} />
            {!isCollapsed && <span>Add Workspace</span>}
          </button>

          <button
            onClick={onNewChat}
            title="New Chat"
            className={`
              w-full flex items-center bg-zinc-900 border border-zinc-800 text-sm text-zinc-300
              rounded-lg hover:bg-zinc-800 hover:border-zinc-700 transition shadow-sm
              ${isCollapsed ? "justify-center p-2.5" : "justify-center gap-2 p-2.5"}
            `}
          >
            <SquarePen size={isCollapsed ? 18 : 16} />
            {!isCollapsed && <span>New Chat</span>}
          </button>
        </div>
      </div>

      {/* ── BOTTOM: chat list ── */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden pt-3 p-2 scrollbar-dark">
        {filteredConversations.length === 0 && !isCollapsed && (
          <div className="text-center text-sm text-zinc-500 mt-6 px-2">
            No chats in this workspace yet.
          </div>
        )}

        {filteredConversations.map((conv) => {
          const isActive = activeId === conv.id
          return (
            <div
              key={conv.id}
              onClick={() => onSelect(conv.id)}
              title={isCollapsed ? conv.title : undefined}
              className={`
                group relative rounded-xl mb-1
                transition cursor-pointer flex flex-col
                ${isActive
                  ? "bg-zinc-800/80 border border-zinc-700"
                  : "hover:bg-zinc-900 border border-transparent"
                }
                ${isCollapsed ? "p-3 items-center" : "p-3"}
              `}
            >
              <div className={`flex items-center w-full ${isCollapsed ? "justify-center" : "gap-3"}`}>
                <MessageSquare
                  size={16}
                  className={`shrink-0 ${isActive ? "text-white" : "text-zinc-500 group-hover:text-zinc-300"}`}
                />
                {!isCollapsed && (
                  <div className="font-medium text-zinc-200 text-sm truncate pr-8 w-full">
                    {conv.title}
                  </div>
                )}
              </div>

              {/* Rename / delete — only when not collapsed */}
              {!isCollapsed && (
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-inherit pl-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); onRename(conv.id, conv.title) }}
                    className="p-1 rounded hover:bg-zinc-700 text-zinc-400"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete(conv.id, conv.title) }}
                    className="p-1 rounded hover:bg-zinc-700 text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}