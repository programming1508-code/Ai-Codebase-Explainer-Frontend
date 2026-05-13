import { useState } from "react"
import { SendHorizonal } from "lucide-react"

type Props = {
  onSend: (text: string) => void
  disabled?: boolean
}

export default function ChatInput({
  onSend,
  disabled,
}: Props) {

  const [text, setText] = useState("")

  async function handleSend() {

    if (!text.trim() || disabled) return

    await onSend(text)

    setText("")
  }

  function handleKeyDown(
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) {

    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {

      e.preventDefault()

      handleSend()
    }
  }

  return (

    <div
      className="
        sticky bottom-0 z-20
        bg-black/95 backdrop-blur-xl
        border-t border-zinc-800
        px-4 py-4
      "
    >

      <div className="w-full max-w-5xl mx-auto px-8">

        <div
          className="
            flex items-end gap-3
            rounded-3xl
            border border-zinc-700
            bg-zinc-900
            px-4 py-3
            shadow-2xl
            transition
            focus-within:border-zinc-500
          "
        >

          <textarea
            rows={1}
            value={text}
            disabled={disabled}
            placeholder="Message codebase..."
            onChange={(e) => {

                setText(e.target.value)

                e.target.style.height = "24px"
                e.target.style.height =
                e.target.scrollHeight + "px"
            }}
            onKeyDown={handleKeyDown}
            className="
                flex-1 resize-none
                bg-transparent
                text-zinc-100
                placeholder:text-zinc-500
                outline-none
                text-[15px]
                leading-6
                min-h-[24px]
                max-h-52
                overflow-y-auto
                py-1
                scrollbar-dark
            "
            />

          <button
            onClick={handleSend}
            disabled={disabled || !text.trim()}
            className="
              flex h-10 w-10 items-center justify-center
              rounded-full
              bg-white text-black
              transition
              hover:scale-105
              disabled:opacity-40
              disabled:hover:scale-100
            "
          >

            <SendHorizonal size={18} />

          </button>

        </div>

      </div>

    </div>
  )
}