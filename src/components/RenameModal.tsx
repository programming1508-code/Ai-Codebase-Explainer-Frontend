// components/RenameModal.tsx
import { useState, useEffect } from "react"
import { X, Pencil } from "lucide-react"

type Props = {
  isOpen: boolean
  onClose: () => void
  onRename: (id: string, newTitle: string) => void
  chatId: string
  currentTitle: string
}

export default function RenameModal({ isOpen, onClose, onRename, chatId, currentTitle }: Props) {
  const [title, setTitle] = useState("")

  // Update local state when modal opens with a new chat
  useEffect(() => {
    if (isOpen) setTitle(currentTitle)
  }, [isOpen, currentTitle])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim() && title.trim() !== currentTitle) {
      onRename(chatId, title.trim())
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-sm shadow-2xl flex flex-col">
        
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Pencil size={18} className="text-zinc-400" />
            Rename Chat
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Chat name..."
            className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg px-3 py-2.5 outline-none focus:border-zinc-600 transition"
            autoFocus
          />
          
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || title.trim() === currentTitle}
              className="bg-white text-black text-sm font-medium px-4 py-2 rounded-lg hover:bg-zinc-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}