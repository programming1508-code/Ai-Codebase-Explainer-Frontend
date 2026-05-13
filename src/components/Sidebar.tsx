import {
  Pencil,
  Trash2,
  Plus,
} from "lucide-react"
import RepoLoader from "./RepoLoader"

type Props = {
  conversations: any[]
  activeId: string | null

  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onNewChat: () => void

  onLoadRepo: (repoPath: string) => Promise<void>
}

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onDelete,
  onRename,
  onNewChat,
  onLoadRepo,
}: Props) {

  return (
    <div className="w-[320px] border-r border-zinc-800 bg-zinc-950 h-screen flex flex-col">

      <div className="p-4 border-b border-zinc-800">

        <div className="flex items-center justify-between">

          <h1 className="text-xl font-bold text-white">
            Codebase Chat
          </h1>

          <button
            onClick={onNewChat}
            className="
              p-2 rounded-lg
              hover:bg-zinc-800
              text-zinc-300
            "
          >
            <Plus size={18} />
          </button>

        </div>

      </div>

      <RepoLoader onLoad={onLoadRepo} />
      <div className="flex-1 overflow-y-auto p-2">

        {conversations.map((conv) => {

          const isActive = activeId === conv.id

          return (

            <div
              key={conv.id}
              className={`
                group rounded-xl mb-2 p-3
                transition cursor-pointer
                ${isActive
                  ? "bg-zinc-400/20"
                  : "hover:bg-zinc-900"}
              `}
            >

              <div
                onClick={() => onSelect(conv.id)}
              >

                <div className="font-medium text-white">
                  {conv.title}
                </div>

                <div className="text-xs opacity-60 text-zinc-400 truncate">
                  {conv.repo_path}
                </div>

              </div>

              <div className="flex gap-2 mt-3 opacity-0 group-hover:opacity-100 transition">

                <button
                  onClick={() => {

                    const title = prompt(
                      "Rename conversation",
                      conv.title
                    )

                    if (title) {
                      onRename(conv.id, title)
                    }
                  }}
                  className="
                    p-1 rounded hover:bg-zinc-800
                    text-zinc-400
                  "
                >
                  <Pencil size={14} />
                </button>

                <button
                  onClick={() => {

                    const ok = confirm(
                      "Delete this conversation?"
                    )

                    if (ok) {
                      onDelete(conv.id)
                    }
                  }}
                  className="
                    p-1 rounded hover:bg-zinc-800
                    text-red-400
                  "
                >
                  <Trash2 size={14} />
                </button>

              </div>

            </div>

          )
        })}

      </div>
    </div>
  )
}