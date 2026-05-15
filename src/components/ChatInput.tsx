import { useState, useRef, useEffect } from "react"
import { SendHorizonal, Square } from "lucide-react"

type Props = {
  onSend: (text: string) => void
  onStop?: () => void
  isGenerating?: boolean
  disabled?: boolean
}

export default function ChatInput({ onSend, onStop, isGenerating, disabled }: Props) {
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
    <div
      className="
        sticky bottom-0 z-20
        w-full
        bg-gradient-to-t from-black via-black/95 to-transparent
        pt-2 pb-6 px-4
      "
    >
      <div className="w-full max-w-4xl mx-auto">
        <div
          className="
            flex flex-col
            rounded-[28px]
            bg-zinc-800/50 
            border border-zinc-700/80
            shadow-xl
            transition-all duration-200
            focus-within:bg-zinc-900 
            focus-within:border-zinc-600 
            focus-within:ring-4 
            focus-within:ring-zinc-800/30
            p-2
          "
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            // Optional: Keep textarea enabled while generating, or disable it
            // disabled={disabled || isGenerating} 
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
              px-4 pt-3 pb-2
              min-h-[48px]
              max-h-[200px]
              overflow-hidden
              
              [&::-webkit-scrollbar]:w-1.5
              [&::-webkit-scrollbar-track]:bg-transparent
              [&::-webkit-scrollbar-thumb]:bg-zinc-600/50
              [&::-webkit-scrollbar-thumb]:rounded-full
              hover:[&::-webkit-scrollbar-thumb]:bg-zinc-500/80
            "
          />

          <div className="flex justify-end pr-1 pb-1 pt-1">
            {isGenerating ? (
              <button
                onClick={onStop}
                className="
                  flex h-10 w-10 items-center justify-center
                  rounded-full
                  bg-zinc-700 text-white
                  transition-all duration-200
                  hover:bg-zinc-600 hover:scale-105
                "
                title="Stop generating"
              >
                <Square size={14} className="fill-white" />
              </button>
            ) : (
              <button
                onClick={handleSend}
                disabled={disabled || !text.trim()}
                className="
                  flex h-10 w-10 items-center justify-center
                  rounded-full
                  bg-white text-black
                  transition-all duration-200
                  hover:scale-105
                  disabled:opacity-20
                  disabled:hover:scale-100
                  disabled:cursor-not-allowed
                "
              >
                <SendHorizonal size={18} />
              </button>
            )}
          </div>
        </div>
        
        <div className="text-center text-xs text-zinc-500 mt-3 font-medium">
          AI can make mistakes. Verify important information.
        </div>
      </div>
    </div>
  )
}