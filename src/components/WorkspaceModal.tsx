// components/WorkspaceModal.tsx
import { useState, useMemo } from "react"
import { Search, X, FolderOpen, Calendar, ArrowDownAZ, Clock } from "lucide-react"

type Repo = {
  path: string
  name: string
  indexed_at: string // Matches your backend perfectly
}

type Props = {
  isOpen: boolean
  onClose: () => void
  repositories: Repo[]
  activeRepo: string | null
  onSelectRepo: (path: string) => void
}

export default function WorkspaceModal({ isOpen, onClose, repositories, activeRepo, onSelectRepo }: Props) {
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "name-asc">("date-desc")

  // Filter and sort logic
  const filteredAndSorted = useMemo(() => {
    let result = repositories.filter(repo => 
      (repo.name || "").toLowerCase().includes(search.toLowerCase()) || 
      (repo.path || "").toLowerCase().includes(search.toLowerCase())
    )

    result.sort((a, b) => {
      if (sortBy === "name-asc") return (a.name || "").localeCompare(b.name || "")
      
      const dateA = new Date(a.indexed_at || 0).getTime()
      const dateB = new Date(b.indexed_at || 0).getTime()
      return sortBy === "date-desc" ? dateB - dateA : dateA - dateB
    })

    return result
  }, [repositories, search, sortBy])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[80vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <FolderOpen size={18} className="text-zinc-400" />
            Select Workspace
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white transition">
            <X size={20} />
          </button>
        </div>

        {/* Controls: Search & Sort */}
        <div className="p-4 border-b border-zinc-800 space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search repositories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg pl-9 pr-4 py-2 outline-none focus:border-zinc-600 transition"
              autoFocus
            />
          </div>
          
          <div className="flex gap-2 text-sm">
            <button
              onClick={() => setSortBy("date-desc")}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md border transition ${sortBy === "date-desc" ? "bg-zinc-800 border-zinc-700 text-white" : "border-transparent text-zinc-400 hover:bg-zinc-900"}`}
            >
              <Clock size={14} /> Newest
            </button>
            <button
              onClick={() => setSortBy("date-asc")}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md border transition ${sortBy === "date-asc" ? "bg-zinc-800 border-zinc-700 text-white" : "border-transparent text-zinc-400 hover:bg-zinc-900"}`}
            >
              <Calendar size={14} /> Oldest
            </button>
            <button
              onClick={() => setSortBy("name-asc")}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-md border transition ${sortBy === "name-asc" ? "bg-zinc-800 border-zinc-700 text-white" : "border-transparent text-zinc-400 hover:bg-zinc-900"}`}
            >
              <ArrowDownAZ size={14} /> A-Z
            </button>
          </div>
        </div>

        {/* Repo List */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredAndSorted.length === 0 ? (
            <div className="text-center text-zinc-500 py-8 text-sm">No repositories found.</div>
          ) : (
            filteredAndSorted.map(repo => {
              const isActive = repo.path === activeRepo
              
              // Formatting the indexed_at date 
              const dateLoaded = repo.indexed_at 
                ? new Date(repo.indexed_at).toLocaleDateString(undefined, { 
                    month: 'short', day: 'numeric', year: 'numeric' 
                  }) 
                : 'Unknown date'

              return (
                <div
                  key={repo.path}
                  onClick={() => {
                    onSelectRepo(repo.path)
                    onClose()
                  }}
                  className={`flex flex-col p-3 rounded-lg cursor-pointer transition mb-1 ${
                    isActive 
                    ? "bg-zinc-800/80 border-zinc-700 border" 
                    : "hover:bg-zinc-900 border border-transparent"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-medium text-zinc-200">{repo.name}</span>
                    {isActive && (
                      <span className="text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between items-center mt-2 text-xs text-zinc-500">
                    <span className="truncate pr-4 max-w-[70%]" title={repo.path}>{repo.path}</span>
                    <span className="whitespace-nowrap flex items-center gap-1">
                      <Calendar size={10} /> {dateLoaded}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}