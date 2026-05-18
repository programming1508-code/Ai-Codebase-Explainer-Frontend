import { ChevronDown, ChevronUp } from "lucide-react"

type Props = {
  steps: string[]
  open: boolean
  setOpen: (v: boolean) => void
  done: boolean
  loading: boolean
}

export default function ThinkingPanel({
  steps,
  open,
  setOpen,
  done,
  loading,
}: Props) {

  // 1. If thinking is finished, remove the box entirely
  if (done) return null

  // 2. If it hasn't started and there are no steps, don't show anything yet
  if (!loading && steps.length === 0) return null

  return (
    <div className="fixed bottom-24 left-0 right-0 flex justify-center px-4 z-20">
      <div className="w-full max-w-5xl">
        <div className="rounded-xl border border-zinc-700 bg-zinc-950">
          
          {/* HEADER */}
          <button
            onClick={() => setOpen(!open)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-900 transition"
          >
            <span>🧠 Thinking...</span>
            {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>

          {/* BODY */}
          {open && (
            <div className="px-4 pb-4 space-y-2">
              {steps.map((step, i) => (
                <div key={i} className="text-sm text-zinc-400 flex gap-2">
                  <span className="text-green-400">✓</span>
                  <span className="capitalize">
                    {step.replace(/_/g, " ")}
                  </span>
                </div>
              ))}

              {loading && (
                <div className="text-sm text-zinc-500">
                  ⏳ Working...
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}