// components/Sidebar.tsx
import { useState } from "react"
import {
  Pencil,
  Trash2,
  Plus,
  FolderOpen,
  ChevronsUpDown,
  Download // <-- Add Download icon
} from "lucide-react"

import WorkspaceModal from "./WorkspaceModal"
import LoadRepoModal from "./LoadRepoModal" // <-- Import new modal

import RenameModal from "./RenameModal" // <-- Import Rename Modal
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

  // Update type signature to accept customName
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
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false) // <-- New state

  const [renameTarget, setRenameTarget] = useState<{id: string, title: string} | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{id: string, title: string} | null>(null)

  const filteredConversations = conversations.filter(
    conv => conv.repo_path === activeRepo
  )

  const activeRepoObj = repositories.find(r => r.path === activeRepo)

  return (
    <div className="w-[320px] border-r border-zinc-800 bg-zinc-950 h-screen flex flex-col relative">

      {/* Header Area */}
      <div className="p-4 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-white">Codebase Chat</h1>
          <div className="flex gap-1">
            {/* New Chat Button */}
            <button
              onClick={onNewChat}
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-300 transition"
              title="New Chat in this Workspace"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {/* Workspace Dropdown Button */}
        <div className="mb-3">
          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <FolderOpen size={12} /> Workspace
          </label>
          <button
            onClick={() => setIsWorkspaceModalOpen(true)}
            className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 text-sm text-zinc-300 rounded-lg p-2.5 outline-none hover:bg-zinc-800 hover:border-zinc-700 transition text-left group"
          >
            <span className="truncate pr-2 font-medium">
              {activeRepoObj ? activeRepoObj.name : "Select Workspace..."}
            </span>
            <ChevronsUpDown size={14} className="text-zinc-500 group-hover:text-zinc-300" />
          </button>
        </div>

        {/* ── NEW: Button to trigger Load Repo Modal ── */}
        <button
          onClick={() => setIsLoadModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 bg-transparent border border-zinc-700 border-dashed text-sm text-zinc-400 rounded-lg p-2 hover:border-zinc-500 hover:text-zinc-300 transition"
        >
          <Download size={14} /> Add Workspace
        </button>
      </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredConversations.length === 0 && repositories.length > 0 && (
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
              className={`
                group relative rounded-xl mb-1 p-3
                transition cursor-pointer flex flex-col
                ${isActive ? "bg-zinc-800/80 border border-zinc-700" : "hover:bg-zinc-900"}
              `}
            >
              <div className="pr-12">
                <div className="font-medium text-zinc-200 text-sm truncate">
                  {conv.title}
                </div>
              </div>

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
            </div>
          )
        })}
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