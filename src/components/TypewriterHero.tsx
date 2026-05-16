// components/TypewriterHero.tsx
import { useState, useEffect } from "react"
import { Code2, FolderGit2 } from "lucide-react"

type Props = {
  isActive: boolean
}

export default function TypewriterHero({ isActive }: Props) {
  // Define the different texts based on whether a chat is selected
  const activeStrings = [
    "Ask me about your architecture...",
    "How does the authentication flow work?",
    "Help me refactor the database models...",
    "Write a test for the user service...",
    "Explain this codebase to me..."
  ]

  const inactiveStrings = [
    "Select a workspace to begin...",
    "Load a new repository to start...",
    "Choose a chat from the sidebar..."
  ]

  const strings = isActive ? activeStrings : inactiveStrings

  const [text, setText] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  const [loopNum, setLoopNum] = useState(0)
  const [typingSpeed, setTypingSpeed] = useState(50)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>

    const handleType = () => {
      const i = loopNum % strings.length
      const fullText = strings[i]

      setText(
        isDeleting
          ? fullText.substring(0, text.length - 1)
          : fullText.substring(0, text.length + 1)
      )

      // Dynamic speeds: type normal, delete fast
      setTypingSpeed(isDeleting ? 30 : 60)

      if (!isDeleting && text === fullText) {
        // Pause at the end of the sentence before deleting
        setTimeout(() => setIsDeleting(true), 2500)
      } else if (isDeleting && text === "") {
        // Move to the next string and start typing again
        setIsDeleting(false)
        setLoopNum(loopNum + 1)
      }
    }

    timer = setTimeout(handleType, typingSpeed)
    return () => clearTimeout(timer)
  }, [text, isDeleting, loopNum, strings, typingSpeed])

  // Reset the animation if the user switches states (active vs inactive)
  useEffect(() => {
    setText("")
    setIsDeleting(false)
    setLoopNum(0)
  }, [isActive])

  return (
    <div className="h-full flex flex-col items-center justify-center -mt-20">
      
      {/* Cool animated icon above the text */}
      <div className="mb-6 p-4 rounded-full bg-zinc-900/50 border border-zinc-800 shadow-2xl">
        {isActive ? (
          <Code2 size={40} className="text-zinc-500" />
        ) : (
          <FolderGit2 size={40} className="text-zinc-500" />
        )}
      </div>

      {/* The Typewriter Text */}
      <h1 className="text-3xl font-medium text-zinc-300 flex items-center h-10">
        {text}
        {/* Blinking Cursor */}
        <span className="inline-block w-0.5 h-8 bg-zinc-400 ml-1 animate-[pulse_1s_step-end_infinite]" />
      </h1>

      {/* Subtitle */}
      <p className="mt-4 text-zinc-600 text-sm">
        {isActive 
          ? "Powered by your codebase. Ready when you are." 
          : "Your AI programming assistant."}
      </p>
    </div>
  )
}