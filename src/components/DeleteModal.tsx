// components/DeleteModal.tsx
import { X, AlertTriangle, Trash2 } from "lucide-react"

type Props = {
  isOpen: boolean
  onClose: () => void
  onDelete: (id: string) => void
  chatId: string
  chatTitle: string
}

export default function DeleteModal({ isOpen, onClose, onDelete, chatId, chatTitle }: Props) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-sm shadow-2xl flex flex-col">
        
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-400" />
            Delete Chat
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-sm text-zinc-300">
            Are you sure you want to delete <span className="font-semibold text-white">"{chatTitle}"</span>? This action cannot be undone.
          </p>
          
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onDelete(chatId)
                onClose()
              }}
              className="flex items-center gap-2 bg-red-500/10 text-red-500 border border-red-500/20 text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-500/20 transition"
            >
              <Trash2 size={16} />
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}