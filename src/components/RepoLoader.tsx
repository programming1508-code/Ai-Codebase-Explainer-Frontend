import { useState } from "react"

type Props = {
  onLoad: (repoPath: string) => Promise<void>
}

export default function RepoLoader({
  onLoad,
}: Props) {

  const [repoPath, setRepoPath] = useState("")

  const [loading, setLoading] = useState(false)

  async function submit() {

    if (!repoPath.trim()) return

    try {

      setLoading(true)

      await onLoad(repoPath)

      setRepoPath("")

    } finally {

      setLoading(false)
    }
  }

  return (
    <div className="p-4 border-b border-zinc-800">

      <div className="text-sm text-zinc-400 mb-2">
        Load Repository
      </div>

      <div className="flex flex-col gap-2">

        <input
          value={repoPath}
          onChange={(e) => setRepoPath(e.target.value)}
          placeholder="Git URL or local path..."
          className="
            bg-zinc-900 border border-zinc-700
            rounded-xl px-4 py-3 text-white
            outline-none
          "
        />

        <button
          onClick={submit}
          disabled={loading}
          className="
            bg-zinc-50/90 border border-zinc-600 text-zinc-800
            rounded-xl py-3 font-medium
            disabled:opacity-50
          "
        >
          {loading
            ? "Indexing..."
            : "Load & Index"}
        </button>

      </div>

    </div>
  )
}