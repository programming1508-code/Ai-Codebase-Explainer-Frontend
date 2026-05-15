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
}: Props) {
  
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false)
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<{id: string, title: string} | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{id: string, title: string} | null>(null)

  // ── NEW: Collapse State ──
  const [isCollapsed, setIsCollapsed] = useState(false)

  const filteredConversations = conversations.filter(
    conv => conv.repo_path === activeRepo
  )

  const activeRepoObj = repositories.find(r => r.path === activeRepo)

  return (
    <div 
      className={`
        border-r border-zinc-800 bg-zinc-950 h-screen flex flex-col relative
        transition-all duration-300 ease-in-out shrink-0
        ${isCollapsed ? "w-[72px]" : "w-[320px]"}
      `}
    >
      {/* ── TOP SECTION: WORKSPACE MANAGEMENT & ACTIONS ── */}
      <div className={`border-b border-zinc-800 flex flex-col gap-5 ${isCollapsed ? "p-3" : "p-4"}`}>
        
        {/* Header & Toggle Button */}
        <div className={`flex items-center ${isCollapsed ? "justify-center mt-1" : "justify-between"}`}>
          {!isCollapsed && <h1 className="text-xl font-bold text-white tracking-tight truncate">Codebase Chat</h1>}
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <div className="space-y-4">
          
          {/* Workspace Dropdown */}
          <div>
            {!isCollapsed && (
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1 mb-2 whitespace-nowrap overflow-hidden">
                <FolderOpen size={12} /> Current Workspace
              </label>
            )}
            <button
              onClick={() => setIsWorkspaceModalOpen(true)}
              title={activeRepoObj ? activeRepoObj.name : "Select Workspace"}
              className={`
                w-full flex items-center bg-zinc-900 border border-zinc-800 text-sm text-zinc-300 
                rounded-lg outline-none hover:bg-zinc-800 hover:border-zinc-700 transition group
                ${isCollapsed ? "justify-center p-2.5" : "justify-between p-2.5 text-left"}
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

          {/* Action Buttons Group */}
          <div className="flex flex-col gap-2">
            <button
              onClick={() => setIsLoadModalOpen(true)}
              title="Add Workspace"
              className={`
                w-full flex items-center border border-zinc-700 border-dashed text-zinc-400 
                rounded-lg hover:border-zinc-500 hover:text-zinc-300 transition
                ${isCollapsed ? "justify-center p-2.5 bg-zinc-900" : "justify-center gap-2 p-2 bg-transparent text-sm"}
              `}
            >
              <Download size={isCollapsed ? 18 : 14} />
              {!isCollapsed && <span className="whitespace-nowrap">Add Workspace</span>}
            </button>

            <button
              onClick={onNewChat}
              title="New Chat"
              className={`
                w-full flex items-center bg-zinc-900 border border-zinc-800 text-sm text-zinc-300 
                rounded-lg outline-none hover:bg-zinc-800 hover:border-zinc-700 transition shadow-sm
                ${isCollapsed ? "justify-center p-2.5" : "justify-center gap-2 p-2.5 text-sm"}
              `}
            >
              <SquarePen size={isCollapsed ? 18 : 16} />
              {!isCollapsed && <span className="whitespace-nowrap">New Chat</span>}
            </button>
          </div>

        </div>
      </div>

      {/* ── BOTTOM SECTION: CHATS ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Scrollable Chat History List */}
        <div className={`flex-1 overflow-y-auto pt-3 scrollbar-dark ${isCollapsed ? "p-2" : "p-2"}`}>
          
          {filteredConversations.length === 0 && repositories.length > 0 && !isCollapsed && (
            <div className="text-center text-sm text-zinc-500 mt-6">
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
                  ${isActive ? "bg-zinc-800/80 border border-zinc-700" : "hover:bg-zinc-900 border border-transparent"}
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

                {/* Hover actions (hidden when collapsed) */}
                {!isCollapsed && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-inherit pl-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setRenameTarget({ id: conv.id, title: conv.title })
                      }}
                      className="p-1 rounded hover:bg-zinc-700 text-zinc-400"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteTarget({ id: conv.id, title: conv.title })
                      }}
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

      {/* Modals */}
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
    </div>
  )
}