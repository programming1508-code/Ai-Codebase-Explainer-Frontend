import { useState, useRef, useEffect } from "react"
import { SendHorizonal, Square } from "lucide-react"

type Props = {
  onSend: (text: string) => void
  onStop?: () => void
  isGenerating?: boolean
  disabled?: boolean
  modelSelector?: React.ReactNode   // slot for <ModelSelector />
}

export default function ChatInput({ onSend, onStop, isGenerating, disabled, modelSelector }: Props) {
  const [text, setText] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      const scrollHeight = textareaRef.current.scrollHeight

      if (scrollHeight > 200) {
        textareaRef.current.style.height = "200px"
        textareaRef.current.style.overflowY = "auto"
      } else {
        textareaRef.current.style.height = `${scrollHeight}px`
        textareaRef.current.style.overflowY = "hidden"
      }
    }
  }, [text])

  function handleSend() {
    if (!text.trim() || disabled || isGenerating) return
    const messageToSend = text
    setText("")

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.overflowY = "hidden"
    }

    onSend(messageToSend)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    /*
      Outer wrapper: sticky at bottom, shrink-0 so it never compresses.
      No bg-transparent anywhere here — solid black base prevents bleed-through.
    */
    <div
      className="sticky bottom-0 z-20 w-full shrink-0"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/*
        Solid black section — no transparency at all.
        This is the key fix: bg-black here means chat bubbles can NEVER show through,
        regardless of screen size or scroll position.
      */}
      <div className="w-full bg-black px-3 md:px-6 pb-3 md:pb-5 pt-3 md:pt-1">
        <div className="w-full max-w-3xl mx-auto">
          <div
            className="
              flex flex-col
              rounded-3xl md:rounded-[28px]
              bg-zinc-800/80
              border border-zinc-700/80
              shadow-xl
              transition-all duration-200
              focus-within:bg-zinc-900
              focus-within:border-zinc-600
              focus-within:ring-2
              focus-within:ring-zinc-700
              p-2
            "
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              placeholder="Message codebase..."
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              className="
                w-full
                resize-none
                bg-transparent
                text-zinc-100
                placeholder:text-zinc-400
                outline-none
                text-[15px]
                leading-relaxed
                px-3 pt-3 pb-2
                min-h-11
                max-h-50
                overflow-hidden

                [&::-webkit-scrollbar]:w-1.5
                [&::-webkit-scrollbar-track]:bg-transparent
                [&::-webkit-scrollbar-thumb]:bg-zinc-600/50
                [&::-webkit-scrollbar-thumb]:rounded-full
                hover:[&::-webkit-scrollbar-thumb]:bg-zinc-500/80
              "
            />

            <div className="flex items-center justify-between pr-1 pb-1 pt-1 pl-2">
              {/* Model selector slot */}
              <div>{modelSelector}</div>
              {isGenerating ? (
                <button
                  onClick={onStop}
                  className="
                    flex h-9 w-9 items-center justify-center
                    rounded-full
                    bg-zinc-700 text-white
                    transition-all duration-200
                    hover:bg-zinc-600 active:scale-95
                  "
                  title="Stop generating"
                >
                  <Square size={13} className="fill-white" />
                </button>
              ) : (
                <button
                  onClick={handleSend}
                  disabled={disabled || !text.trim()}
                  className="
                    flex h-9 w-9 items-center justify-center
                    rounded-full
                    bg-white text-black
                    transition-all duration-200
                    hover:scale-105 active:scale-95
                    disabled:opacity-20
                    disabled:hover:scale-100
                    disabled:cursor-not-allowed
                  "
                >
                  <SendHorizonal size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="text-center text-xs text-zinc-500 mt-2 md:mt-3 font-medium pb-1">
            AI can make mistakes. Verify important information.
          </div>
        </div>
      </div>
    </div>
  )
}