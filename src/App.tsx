import { useEffect, useLayoutEffect, useRef, useState } from "react"
import toast, { Toaster } from "react-hot-toast"
import { Menu } from "lucide-react"

import { api } from "./api/client"

import Sidebar from "./components/Sidebar"
import ChatWindow from "./components/ChatWindow"
import MessageBubble from "./components/MessageBubble"
import ChatInput from "./components/ChatInput"
import TypewriterHero from "./components/TypewriterHero"
import ModelSelector, { type Model } from "./components/ModelSelector"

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

  const [repositories, setRepositories] = useState<any[]>([])
  const [activeRepo, setActiveRepo] = useState<string | null>(null)

  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<string | null>(null)

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const isAutoScrollEnabled = useRef(true)
  const hasTitleRef = useRef(false)

  const [isMobileOpen, setIsMobileOpen] = useState(false)

  const handleScroll = () => {
    if (!scrollRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current
    const isNearBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - 15
    isAutoScrollEnabled.current = isNearBottom
  }

  const sseLineBuffer = useRef("")
  const isInitialLoad = useRef(false)

  const tokenQueue = useRef<string[]>([])
  const rafPending = useRef<number | null>(null)

  function drainTokenQueue() {
    rafPending.current = null
    if (tokenQueue.current.length === 0) return

    // Throttle the output: grab 1-2 tokens per frame for smooth typing.
    // If the network delivers a massive burst and the queue gets huge, 
    // we dynamically increase the chunk size so the UI doesn't lag behind.
    let chunkSize = 1
    if (tokenQueue.current.length > 30) chunkSize = 5
    else if (tokenQueue.current.length > 10) chunkSize = 2

    const tokens = tokenQueue.current.splice(0, chunkSize)
    
    setMessages(prev => {
      const copy = [...prev]
      const last = copy[copy.length - 1]
      if (last?.role !== "assistant") return copy
      
      const base = last.content.endsWith("▍") ? last.content.slice(0, -1) : last.content
      copy[copy.length - 1] = { ...last, content: base + tokens.join("") + "▍" }
      return copy
    })

    // If there is still stuff in the queue, schedule the next frame
    if (tokenQueue.current.length > 0) {
      rafPending.current = requestAnimationFrame(drainTokenQueue)
    }
  }

  useEffect(() => {
    loadRepositories()
    loadConversations()
    loadModels()
  }, [])

  useEffect(() => {
    if (activeId) loadMessages(activeId)
    else setMessages([])
  }, [activeId])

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
    } else if (lastMessage.role === "user" || (lastMessage.role === "assistant" && lastMessage.done)) {
      scrollRef.current?.scrollTo({ top: scrollRef.current?.scrollHeight, behavior: "smooth" })
    }
  }, [messages])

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
      // before adding them to the queue!
      tokenQueue.current.push(...data.content.split(''))
      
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

  async function loadRepositories() {
    const res = await api.get("/repos")
    setRepositories(res.data)
    if (res.data.length > 0 && !activeRepo) {
      setActiveRepo(res.data[0].path)
    }
  }

 async function loadModels() {
  try {
    const res = await api.get("/models")
    console.log("models loaded:", res.data)
    setModels(res.data)
    const first = res.data.find((m: Model) => m.available)
    if (first) setSelectedModel(first.id)
  } catch (e) {
    console.error("Failed to load models:", e)   // was empty catch — add this
    toast.error("Could not load models from server")
  }
}

  async function loadConversations() {
    const res = await api.get("/conversations")
    setConversations(res.data)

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

  async function createConversation() {
    if (!activeRepo) {
      toast.error("Please select or load a repository first.")
      return
    }

    const repoChatsCount = conversations.filter(c => c.repo_path === activeRepo).length

    try {
      const res = await api.post("/conversations", {
        repo_path: activeRepo,
        title: `Chat ${repoChatsCount + 1}`,
      })
      await loadConversations()
      setActiveId(res.data.id)
      hasTitleRef.current = false 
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

  function handleSelectRepo(path: string) {
    setActiveRepo(path)
    const repoChats = conversations.filter(c => c.repo_path === path)
    setActiveId(repoChats.length > 0 ? repoChats[0].id : null)
  }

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

    if (messages.length === 0 && !hasTitleRef.current) {
      hasTitleRef.current = true
      fetch(`http://localhost:8000/conversations/${activeId}/generate-title`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text, model_id: selectedModel }),
      })
        .then(res => res.json())
        .then(data => {
          if (data.title) renameConversation(activeId!, data.title)
        })
        .catch(() => {})
    }

    setMessages(prev => [...prev, userMsg, assistantMsg])

    try {
      const response = await fetch(`http://localhost:8000/conversations/${activeId}/query/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text, model_id: selectedModel }),
        signal: abortControllerRef.current.signal,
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
    /*
      Root: full viewport, no overflow. On mobile the sidebar is a fixed overlay
      so the main content always takes the full width — it never shrinks.
    */
    <div className="flex h-dvh w-full bg-black text-white overflow-hidden">

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: { background: '#18181b', color: '#f4f4f5', border: '1px solid #27272a', fontSize: '14px' },
          success: { iconTheme: { primary: '#fff', secondary: '#18181b' } },
        }}
      />

      {/* Mobile backdrop — sits above content but below sidebar */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/*
        Sidebar:
        - Mobile: fixed overlay (z-50), slides in/out. Does NOT affect main layout width.
        - Desktop: static flex item, 320px wide (or 72px collapsed).
      */}
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        repositories={repositories}
        activeRepo={activeRepo}
        onSelectRepo={handleSelectRepo}
        onSelect={(id) => {
          setActiveId(id)
          hasTitleRef.current = false
          setIsMobileOpen(false)
        }}
        onDelete={deleteConversation}
        onRename={renameConversation}
        onNewChat={() => {
          createConversation()
          setIsMobileOpen(false)
        }}
        onLoadRepo={loadRepo}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/*
        Main content:
        - Always full width on mobile (sidebar is an overlay, not in flow).
        - On desktop: flex-1 fills the remaining space beside the sidebar.
        - overflow-hidden prevents horizontal scroll; inner scroll is handled by scrollRef.
      */}
      <div className="flex-1 flex flex-col w-full min-w-0 h-full overflow-hidden">

        {/* Mobile top bar */}
        <div className="md:hidden flex items-center px-3 py-3 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md z-10 shrink-0">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition shrink-0"
            aria-label="Open sidebar"
          >
            <Menu size={20} />
          </button>
          <span className="font-semibold text-zinc-200 text-sm truncate ml-2 flex-1 text-center pr-10">
            {conversations.find(c => c.id === activeId)?.title || "Codebase Chat"}
          </span>
        </div>

        {/* Chat area — flex column, takes remaining height */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <ChatWindow>
            {/* Scroll area + gradient overlay wrapper */}
            <div className="flex-1 relative min-h-0 flex flex-col overflow-hidden">
              <div
                ref={scrollRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-dark flex flex-col w-full"
              >
                {messages.length === 0 ? (
                  <TypewriterHero isActive={!!activeId} />
                ) : (
                  <div className="w-full max-w-4xl mx-auto px-3 md:px-6 py-6 pb-4 min-w-0">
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
                        onRetry={(value) => {
                          if (msg.role === "assistant") {
                            const previous = messages[index - 1]
                            if (previous?.role === "user") {
                              const newPrompt = value
                                ? `${previous.content}\n\nAdditional details: ${value}`
                                : previous.content
                              sendMessage(newPrompt)
                            }
                          } else if (msg.role === "user") {
                            if (value) {
                              sendMessage(value)
                            }
                          }
                        }}
                      />
                    ))}
                    <div ref={bottomRef} />
                  </div>
                )}
              </div>

              {/*
                Gradient overlay — absolutely pinned to bottom of the scroll wrapper.
                pointer-events-none so it never blocks clicks or taps.
                Fades scrollable content into the solid black input area below.
              */}
              <div
                className="absolute bottom-0 left-0 right-0 h-8 pointer-events-none"
                style={{ background: "linear-gradient(to bottom, transparent, #000000)" }}
              />
            </div>

            <ChatInput
              onSend={sendMessage}
              onStop={handleStop}
              isGenerating={loading}
              disabled={!activeId}
              modelSelector={
                models.length > 0 ? (
                  <ModelSelector
                    models={models}
                    selectedId={selectedModel}
                    onChange={setSelectedModel}
                    disabled={loading}
                  />
                ) : null
              }
            />
          </ChatWindow>
        </div>
      </div>
    </div>
  )
}