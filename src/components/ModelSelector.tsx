// components/ModelSelector.tsx
import { useState, useRef, useEffect } from "react"
import { ChevronDown, Check, Sparkles, Lock, Cpu, Zap } from "lucide-react"

export type Model = {
  id: string
  label: string
  provider: "ollama" | "groq" | "gemini"
  description: string
  free: boolean
  available: boolean
  requires_key: string | null
}

type Props = {
  models: Model[]
  selectedId: string | null
  onChange: (modelId: string) => void
  disabled?: boolean
}

const PROVIDER_LABELS: Record<string, string> = {
  ollama: "Local (Ollama)",
  groq  : "Groq Cloud",
  gemini: "Google Gemini",
}

// 1. Map each provider to a distinct icon
const PROVIDER_ICONS: Record<string, React.ElementType> = {
  ollama: Cpu,      // Represents local hardware/compute
  groq  : Zap,      // Represents speed/fast inference
  gemini: Sparkles, // Represents AI magic/Google
}

// 2. Map each provider to a subtle accent color
const PROVIDER_COLORS: Record<string, string> = {
  ollama: "text-emerald-400",
  groq  : "text-amber-400",
  gemini: "text-blue-400",
}

// 3. Map subtle background tints for the icons
const PROVIDER_BGS: Record<string, string> = {
  ollama: "bg-emerald-400/10",
  groq  : "bg-amber-400/10",
  gemini: "bg-blue-400/10",
}

export default function ModelSelector({ models, selectedId, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = models.find(m => m.id === selectedId) ?? models[0] ?? null

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  // Group models by provider
  const grouped = models.reduce<Record<string, Model[]>>((acc, m) => {
    acc[m.provider] = acc[m.provider] || []
    acc[m.provider].push(m)
    return acc
  }, {})

  if (!selected) return null

  // Determine the active icon and color for the trigger button
  const ActiveIcon = PROVIDER_ICONS[selected.provider] || Sparkles
  const activeColorClass = PROVIDER_COLORS[selected.provider] || "text-zinc-500"

  return (
    <div ref={ref} className="relative">
      {/* Refined Minimalist Trigger */}
      <button
        onClick={() => !disabled && setOpen(v => !v)}
        disabled={disabled}
        className="
          group flex items-center gap-1.5
          px-2 py-1.5 -ml-1
          rounded-lg
          text-sm font-medium text-zinc-400
          hover:text-zinc-200 hover:bg-zinc-700/40
          transition-all duration-200
          disabled:opacity-40 disabled:cursor-not-allowed
          select-none
        "
      >
        <ActiveIcon size={14} className={`${activeColorClass} opacity-80 group-hover:opacity-100 transition-opacity`} />
        <span className="truncate max-w-[160px]">{selected.label}</span>
        <ChevronDown
          size={14}
          className={`text-zinc-500 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Premium Dropdown Panel */}
      {open && (
        <div
          className="
            absolute bottom-full mb-2 left-0
            w-[320px]
            bg-[#18181b] border border-zinc-800
            rounded-xl shadow-2xl shadow-black/80
            overflow-hidden
            z-50
            animate-in fade-in slide-in-from-bottom-1 duration-150
            flex flex-col
          "
        >
          <div className="overflow-y-auto max-h-[40vh] p-1.5 scrollbar-dark">
            {Object.entries(grouped).map(([provider, providerModels]) => {
              const ProviderIcon = PROVIDER_ICONS[provider] || Sparkles
              const colorClass = PROVIDER_COLORS[provider] || "text-zinc-400"
              const bgClass = PROVIDER_BGS[provider] || "bg-zinc-800"

              return (
                <div key={provider} className="mb-2 last:mb-0">
                  {/* Visual Group Header */}
                  <div className="px-2.5 py-1.5 mt-1 flex items-center gap-2">
                    <div className={`p-1 rounded-md ${bgClass}`}>
                      <ProviderIcon size={12} className={colorClass} />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      {PROVIDER_LABELS[provider]}
                    </span>
                  </div>

                  {/* Model Items */}
                  <div className="flex flex-col gap-0.5">
                    {providerModels.map(model => {
                      const isSelected = model.id === selectedId
                      const isAvailable = model.available

                      return (
                        <button
                          key={model.id}
                          onClick={() => {
                            if (!isAvailable) return
                            onChange(model.id)
                            setOpen(false)
                          }}
                          disabled={!isAvailable}
                          className={`
                            relative w-full text-left px-2.5 py-2
                            rounded-lg
                            flex items-start justify-between gap-3
                            transition-colors duration-150
                            ${isSelected
                              ? "bg-zinc-800/80 text-white"
                              : isAvailable
                                ? "hover:bg-zinc-800/50 text-zinc-300 cursor-pointer"
                                : "opacity-50 cursor-not-allowed text-zinc-500"
                            }
                          `}
                        >
                          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                            <span className={`text-[13px] font-medium truncate ${isSelected ? "text-zinc-100" : ""}`}>
                              {model.label}
                            </span>
                            <span className="text-[11px] text-zinc-500 leading-snug line-clamp-2">
                              {model.description}
                            </span>
                          </div>

                          {/* Status Icons (Check for active, Lock for missing keys) */}
                          <div className="flex items-center shrink-0 mt-0.5 h-4 w-4 justify-center">
                            {isSelected ? (
                              <Check size={14} className="text-white" />
                            ) : !isAvailable ? (
                              <Lock size={12} className="text-zinc-600" />
                            ) : null}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          {/* API Key Reminder Footer */}
          <div className="border-t border-zinc-800/80 bg-zinc-900/50 px-3 py-2.5">
            <p className="text-[11px] text-zinc-500 leading-tight">
              Missing a model? Add API keys to your <code className="bg-zinc-800 px-1 py-0.5 rounded text-zinc-400">.env</code> file to unlock cloud providers.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}