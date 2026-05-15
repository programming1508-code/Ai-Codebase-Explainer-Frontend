import { useEffect, useLayoutEffect, useRef, useState } from "react"
import toast, { Toaster } from "react-hot-toast"

import { api } from "./api/client"

import Sidebar from "./components/Sidebar"
import ChatWindow from "./components/ChatWindow"
import MessageBubble from "./components/MessageBubble"
import ChatInput from "./components/ChatInput"
import TypewriterHero from "./components/TypewriterHero"

type Source = { file: string }

type Message = {
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  thinking?: boolean
  steps?: { name: string; status: "loading" | "done" }[]
  done?: boolean
}

export default function App() {
  const [conversations, setConversations] = useState<any[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  
  // ── NEW: Workspace State ──
  const [repositories, setRepositories] = useState<any[]>([])
  const [activeRepo, setActiveRepo] = useState<string | null>(null)

  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const isAutoScrollEnabled = useRef(true)
  
  const handleScroll = () => {
    if (!scrollRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current
    const isNearBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - 15
    isAutoScrollEnabled.current = isNearBottom
  }

  const sseLineBuffer = useRef("")
  const isInitialLoad = useRef(false)

  // ── RAF token queue ────────────────────────────────────────────────────────
  const tokenQueue = useRef<string[]>([])
  const rafPending = useRef<number | null>(null)

  function drainTokenQueue() {
    rafPending.current = null
    if (tokenQueue.current.length === 0) return

    const tokens = tokenQueue.current.splice(0)
    setMessages(prev => {
      const copy = [...prev]
      const last = copy[copy.length - 1]
      if (last?.role !== "assistant") return copy
      const base = last.content.endsWith("▍") ? last.content.slice(0, -1) : last.content
      copy[copy.length - 1] = { ...last, content: base + tokens.join("") + "▍" }
      return copy
    })

    if (tokenQueue.current.length > 0) {
      rafPending.current = requestAnimationFrame(drainTokenQueue)
    }
  }

  // ── Init Data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    loadRepositories()
    loadConversations()
  }, [])

  useEffect(() => {
    if (activeId) loadMessages(activeId)
    else setMessages([]) // Clear messages if no active chat
  }, [activeId])

  // ── Scroll Logic ───────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    if (messages.length === 0) return

    if (isInitialLoad.current) {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      }
      isInitialLoad.current = false
      return
    }

    const lastMessage = messages[messages.length - 1]

    if (lastMessage.role === "assistant" && !lastMessage.done) {
      if (isAutoScrollEnabled.current && scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      }
    } 
    else if (lastMessage.role === "user" || (lastMessage.role === "assistant" && lastMessage.done)) {
      scrollRef.current?.scrollTo({ top: scrollRef.current?.scrollHeight, behavior: "smooth" })
    }
  }, [messages])

  // ── SSE Handler ────────────────────────────────────────────────────────────
  function handleSSELine(line: string) {
    if (!line.startsWith("data: ")) return

    let data: any
    try { data = JSON.parse(line.slice(6)) } catch { return }

    if (data.type === "node_start") {
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        const existing = last.steps || []
        if (existing.find((s: any) => s.name === data.node.replace(/_/g, " "))) return copy
        copy[copy.length - 1] = { ...last, steps: [...existing, { name: data.node.replace(/_/g, " "), status: "loading" }] }
        return copy
      })
      return
    }

    if (data.type === "node_done") {
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        copy[copy.length - 1] = {
          ...last,
          steps: (last.steps || []).map((s: any) => s.name === data.node.replace(/_/g, " ") ? { ...s, status: "done" } : s)
        }
        return copy
      })
      return
    }

    if (data.type === "token") {
      tokenQueue.current.push(data.content)
      if (!rafPending.current) rafPending.current = requestAnimationFrame(drainTokenQueue)
      return
    }

    if (data.type === "sources") {
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        copy[copy.length - 1] = { ...last, sources: data.sources }
        return copy
      })
      return
    }

    if (data.type === "final") {
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        copy[copy.length - 1] = { ...last, content: data.full_answer }
        return copy
      })
      return
    }
    
    if (data.type === "done") {
      if (rafPending.current) {
        cancelAnimationFrame(rafPending.current)
        rafPending.current = null
      }
      const remaining = tokenQueue.current.splice(0)
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        const base = last.content.endsWith("▍") ? last.content.slice(0, -1) : last.content
        copy[copy.length - 1] = { ...last, content: base + remaining.join(""), thinking: false, done: true }
        return copy
      })
      setLoading(false)
      return
    }

    if (data.type === "error") {
      if (rafPending.current) { cancelAnimationFrame(rafPending.current); rafPending.current = null }
      tokenQueue.current = []
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        copy[copy.length - 1] = { ...last, content: `⚠️ Error: ${data.error}`, thinking: false, done: true }
        return copy
      })
      setLoading(false)
    }
  }

  // ── Load Helpers ───────────────────────────────────────────────────────────
  
  // ── NEW: Fetch Repositories ──
  async function loadRepositories() {
    const res = await api.get("/repos")
    setRepositories(res.data)
    if (res.data.length > 0 && !activeRepo) {
      setActiveRepo(res.data[0].path)
    }
  }

  async function loadConversations() {
    const res = await api.get("/conversations")
    setConversations(res.data)
    
    // Auto-select first chat of current repo if activeId is null
    if (res.data.length > 0 && !activeId) {
      const firstChat = activeRepo 
        ? res.data.find((c: any) => c.repo_path === activeRepo) 
        : res.data[0]
      if (firstChat) setActiveId(firstChat.id)
    }
  }

  async function loadMessages(conversationId: string) {
    isInitialLoad.current = true
    const res = await api.get(`/conversations/${conversationId}/messages`)
    const formattedMessages = res.data.map((m: any) => ({ ...m, done: m.is_done !== 0 }))
    setMessages(formattedMessages)
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "auto" }), 0)
  }

  // ── NEW: Update to use activeRepo ──
  async function createConversation() {
    if (!activeRepo) {
      toast.error("Please select or load a repository first.")
      return
    }
    
    // Count how many chats this repo already has to name it properly
    const repoChatsCount = conversations.filter(c => c.repo_path === activeRepo).length
    
    try {
      const res = await api.post("/conversations", {
        repo_path: activeRepo,
        title: `Chat ${repoChatsCount + 1}`,
      })
      await loadConversations()
      setActiveId(res.data.id)
      toast.success("New chat created")
    } catch (err) {
      toast.error("Failed to create chat")
    }
  }

  async function renameConversation(id: string, title: string) {
    try {
      await api.patch(`/conversations/${id}`, { title })
      await loadConversations()
      toast.success("Chat renamed")
    } catch (err) {
      toast.error("Failed to rename chat")
    }
  }

  async function deleteConversation(id: string) {
    try {
      await api.delete(`/conversations/${id}`)
      await loadConversations()
      if (activeId === id) setActiveId(null)
      toast.success("Chat deleted")
    } catch (err) {
      toast.error("Failed to delete chat")
    }
  }

  async function loadRepo(repoPath: string, customName?: string) {
    
    // Note: We don't try/catch here because LoadRepoModal catches the error 
    // to display it inline. We just want to toast on success.
    const res = await api.post("/repo/load", { 
      repo_path: repoPath, 
      custom_name: customName || null 
    })
    
    await loadRepositories() 
    await loadConversations() 
    
    setActiveRepo(res.data.repo_path) 
    setActiveId(res.data.conversation.id)
    
    toast.success("Workspace loaded successfully!")
  }
  
  // ── NEW: Switch Workspace Logic ──
  function handleSelectRepo(path: string) {
    setActiveRepo(path)
    // Find the most recent chat for this repo, or set to null
    const repoChats = conversations.filter(c => c.repo_path === path)
    setActiveId(repoChats.length > 0 ? repoChats[0].id : null)
  }

  // ── Send Message ───────────────────────────────────────────────────────────
  async function sendMessage(text: string) {
    if (!activeId) return
    isAutoScrollEnabled.current = true
    setLoading(true)

    abortControllerRef.current = new AbortController()

    sseLineBuffer.current = ""
    tokenQueue.current = []
    if (rafPending.current) { cancelAnimationFrame(rafPending.current); rafPending.current = null }

    const userMsg: Message = { role: "user", content: text }
    const assistantMsg: Message = { role: "assistant", content: "", thinking: true, steps: [], done: false }

    setMessages(prev => [...prev, userMsg, assistantMsg])

    try {
    const response = await fetch(`http://localhost:8000/conversations/${activeId}/query/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: text }),
      signal: abortControllerRef.current.signal, // <-- Add the signal here
    })
      if (!response.body) { setLoading(false); return }
      
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        sseLineBuffer.current += decoder.decode(value, { stream: true })
        const lines = sseLineBuffer.current.split("\n")
        sseLineBuffer.current = lines.pop() ?? ""
        for (const line of lines) handleSSELine(line.trimEnd())
      }
      if (sseLineBuffer.current.trim()) { handleSSELine(sseLineBuffer.current.trimEnd()); sseLineBuffer.current = "" }
    } catch (err: any) {
      // If the error is just us aborting the request, don't show an error message
      if (err.name === "AbortError") {
        setMessages(prev => {
          const copy = [...prev]
          copy[copy.length - 1] = { ...copy[copy.length - 1], thinking: false, done: true }
          return copy
        })
      } else {
        setMessages(prev => {
          const copy = [...prev]
          copy[copy.length - 1] = { ...copy[copy.length - 1], content: "⚠️ Network error — could not reach server.", thinking: false, done: true }
          return copy
        })
      }
    } finally {
      setLoading(false)
      abortControllerRef.current = null
    }
  }

  function handleStop() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
  }

  return (
    <div className="flex h-screen bg-black text-white">

      <Toaster 
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#18181b', // bg-zinc-900
            color: '#f4f4f5',      // text-zinc-100
            border: '1px solid #27272a', // border-zinc-800
            fontSize: '14px',
          },
          success: {
            iconTheme: {
              primary: '#fff',
              secondary: '#18181b',
            },
          },
        }} 
      />

      <Sidebar
        conversations={conversations}
        activeId={activeId}
        repositories={repositories}     // <--- Passed to Sidebar
        activeRepo={activeRepo}         // <--- Passed to Sidebar
        onSelectRepo={handleSelectRepo} // <--- Passed to Sidebar
        onSelect={setActiveId}
        onDelete={deleteConversation}
        onRename={renameConversation}
        onNewChat={createConversation}
        onLoadRepo={loadRepo}
      />

      <ChatWindow>
        <div 
          ref={scrollRef}           
          onScroll={handleScroll}   
          className="flex-1 overflow-y-auto scrollbar-dark flex flex-col"
        >
          {messages.length === 0 ? (
            <TypewriterHero isActive={!!activeId} />
          ) : (
            <div className="w-full max-w-5xl mx-auto px-15 py-8 pb-6">
              {messages.map((msg, index) => (
                <MessageBubble
                  key={index}
                  role={msg.role}
                  content={msg.content}
                  sources={msg.sources}
                  thinking={msg.thinking}
                  steps={msg.steps}
                  done={msg.done}
                  onCopy={(text) => navigator.clipboard.writeText(text)}
                  onRetry={(additionalDetails) => {
                    if (msg.role !== "assistant") return
                    const previous = messages[index - 1]
                    if (previous?.role === "user") {
                      // Append the new details to the old prompt!
                      const newPrompt = additionalDetails 
                        ? `${previous.content}\n\nAdditional details: ${additionalDetails}`
                        : previous.content
                      
                      sendMessage(newPrompt)
                    }
                  }}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Disable input if there is no active chat selected */}
        <ChatInput 
          onSend={sendMessage} 
          onStop={handleStop}
          isGenerating={loading}
          disabled={!activeId} />
      </ChatWindow>
    </div>
  )
}