// components/LoadRepoModal.tsx
import { useState } from "react"
import { X, Download, FolderGit2, Loader2, Info } from "lucide-react"

type Props = {
  isOpen: boolean
  onClose: () => void
  onLoad: (repoPath: string, customName?: string) => Promise<void>
}

export default function LoadRepoModal({ isOpen, onClose, onLoad }: Props) {
  const [path, setPath] = useState("")
  const [customName, setCustomName] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!path.trim()) return

    setIsLoading(true)
    setError(null)

    try {
      await onLoad(path.trim(), customName.trim() || undefined)
      // Reset and close on success
      setPath("")
      setCustomName("")
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || "Failed to load repository.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-md shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <FolderGit2 size={18} className="text-zinc-400" />
            Load New Repository
          </h2>
          <button 
            onClick={onClose} 
            disabled={isLoading}
            className="text-zinc-400 hover:text-white transition disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-lg flex gap-2">
              <Info size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">
              Repository Path or URL <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="/path/to/local/repo OR https://github.com/..."
              value={path}
              onChange={(e) => setPath(e.target.value)}
              disabled={isLoading}
              className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg px-3 py-2.5 outline-none focus:border-zinc-600 transition disabled:opacity-50"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">
              Custom Workspace Name <span className="text-zinc-500 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Core API"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              disabled={isLoading}
              className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg px-3 py-2.5 outline-none focus:border-zinc-600 transition disabled:opacity-50"
            />
            <p className="text-xs text-zinc-500">
              Leave blank to automatically extract the name from the path.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={!path.trim() || isLoading}
              className="w-full flex items-center justify-center gap-2 bg-white text-black font-medium py-2.5 rounded-lg hover:bg-zinc-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Indexing Repository...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Load Workspace
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}