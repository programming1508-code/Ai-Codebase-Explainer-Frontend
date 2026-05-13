import { useEffect, useRef, useState } from "react"

import { api } from "./api/client"

import Sidebar from "./components/Sidebar"
import ChatWindow from "./components/ChatWindow"
import MessageBubble from "./components/MessageBubble"
import ChatInput from "./components/ChatInput"

type Source = {
  file: string
}

type Message = {
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  thinking?: boolean
  steps?: {
    name: string
    status: "loading" | "done"
  }[]
  done?: boolean
}

export default function App() {
  const [conversations, setConversations] = useState<any[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const sseLineBuffer = useRef("")

  // ── RAF token queue ────────────────────────────────────────────────────────
  // Tokens from the SSE loop are pushed here instantly (no setState per token).
  // A requestAnimationFrame drains the queue once per screen refresh (~16ms),
  // batching however many tokens arrived into a single React state update.
  // This gives smooth per-frame rendering without blocking the read loop.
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
      const base = last.content.endsWith("▍")
        ? last.content.slice(0, -1)
        : last.content
      copy[copy.length - 1] = {
        ...last,
        content: base + tokens.join("") + "▍",
      }
      return copy
    })

    // If more tokens arrived while we were rendering, schedule another frame
    if (tokenQueue.current.length > 0) {
      rafPending.current = requestAnimationFrame(drainTokenQueue)
    }
  }

  useEffect(() => {
    loadConversations()
  }, [])

  useEffect(() => {
    if (activeId) loadMessages(activeId)
  }, [activeId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // ─── Process a single complete SSE line ───────────────────────────────────
  function handleSSELine(line: string) {
    if (!line.startsWith("data: ")) return

    let data: any
    try {
      data = JSON.parse(line.slice(6))
    } catch {
      return
    }

    if (data.type === "node_start") {
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        const existing = last.steps || []
        if (existing.find((s: any) => s.name === data.node.replace(/_/g, " "))) return copy
        copy[copy.length - 1] = {
          ...last,
          steps: [
            ...existing,
            { name: data.node.replace(/_/g, " "), status: "loading" },
          ],
        }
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
          steps: (last.steps || []).map((s: any) =>
            s.name === data.node.replace(/_/g, " ")
              ? { ...s, status: "done" }
              : s
          ),
        }
        return copy
      })
      return
    }

    if (data.type === "token") {
      // Push to queue — no setState here, RAF drains it
      tokenQueue.current.push(data.content)
      if (!rafPending.current) {
        rafPending.current = requestAnimationFrame(drainTokenQueue)
      }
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

    if (data.type === "done") {
      // Flush any remaining tokens immediately before marking done
      if (rafPending.current) {
        cancelAnimationFrame(rafPending.current)
        rafPending.current = null
      }
      const remaining = tokenQueue.current.splice(0)
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        const base = last.content.endsWith("▍")
          ? last.content.slice(0, -1)
          : last.content
        copy[copy.length - 1] = {
          ...last,
          content: base + remaining.join(""),
          thinking: false,
          done: true,
        }
        return copy
      })
      setLoading(false)
      return
    }

    if (data.type === "error") {
      if (rafPending.current) {
        cancelAnimationFrame(rafPending.current)
        rafPending.current = null
      }
      tokenQueue.current = []
      setMessages(prev => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role !== "assistant") return copy
        copy[copy.length - 1] = {
          ...last,
          content: `⚠️ Error: ${data.error}`,
          thinking: false,
          done: true,
        }
        return copy
      })
      setLoading(false)
    }
  }

  // ─── Load helpers ─────────────────────────────────────────────────────────
  async function loadConversations() {
    const res = await api.get("/conversations")
    setConversations(res.data)
    if (res.data.length > 0 && !activeId) {
      setActiveId(res.data[0].id)
    }
  }

  async function loadMessages(conversationId: string) {
    const res = await api.get(`/conversations/${conversationId}/messages`)
    setMessages(res.data)
  }

  async function createConversation() {
    if (!activeId) return
    const current = conversations.find(c => c.id === activeId)
    if (!current) return
    const res = await api.post("/conversations", {
      repo_path: current.repo_path,
      title: `Chat ${conversations.length + 1}`,
    })
    await loadConversations()
    setActiveId(res.data.id)
  }

  async function renameConversation(id: string, title: string) {
    await api.patch(`/conversations/${id}`, { title })
    loadConversations()
  }

  async function deleteConversation(id: string) {
    await api.delete(`/conversations/${id}`)
    await loadConversations()
    if (activeId === id) {
      const remaining = conversations.filter(c => c.id !== id)
      setActiveId(remaining.length ? remaining[0].id : null)
    }
  }

  async function loadRepo(repoPath: string) {
    const res = await api.post("/repo/load", { repo_path: repoPath })
    await loadConversations()
    setActiveId(res.data.conversation.id)
  }

  // ─── Send message ─────────────────────────────────────────────────────────
  async function sendMessage(text: string) {
    if (!activeId) return

    setLoading(true)
    sseLineBuffer.current = ""
    tokenQueue.current = []
    if (rafPending.current) {
      cancelAnimationFrame(rafPending.current)
      rafPending.current = null
    }

    const userMsg: Message = { role: "user", content: text }
    const assistantMsg: Message = {
      role: "assistant",
      content: "",
      thinking: true,
      steps: [],
      done: false,
    }

    setMessages(prev => [...prev, userMsg, assistantMsg])

    let response: Response
    try {
      response = await fetch(
        `http://localhost:8000/conversations/${activeId}/query/stream`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: text }),
        }
      )
    } catch (err) {
      setMessages(prev => {
        const copy = [...prev]
        copy[copy.length - 1] = {
          ...copy[copy.length - 1],
          content: "⚠️ Network error — could not reach server.",
          thinking: false,
          done: true,
        }
        return copy
      })
      setLoading(false)
      return
    }

    if (!response.body) {
      setLoading(false)
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      sseLineBuffer.current += decoder.decode(value, { stream: true })
      const lines = sseLineBuffer.current.split("\n")
      sseLineBuffer.current = lines.pop() ?? ""

      for (const line of lines) {
        handleSSELine(line.trimEnd())
      }
    }

    if (sseLineBuffer.current.trim()) {
      handleSSELine(sseLineBuffer.current.trimEnd())
      sseLineBuffer.current = ""
    }
  }

  return (
    <div className="flex h-screen bg-black text-white">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onDelete={deleteConversation}
        onRename={renameConversation}
        onNewChat={createConversation}
        onLoadRepo={loadRepo}
      />

      <ChatWindow>
        <div className="flex-1 overflow-y-auto scrollbar-dark">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <h1 className="text-3xl text-zinc-700">Start chatting</h1>
            </div>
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
                  onRetry={() => {
                    if (msg.role !== "assistant") return
                    const previous = messages[index - 1]
                    if (previous?.role === "user") sendMessage(previous.content)
                  }}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <ChatInput onSend={sendMessage} disabled={loading} />
      </ChatWindow>
    </div>
  )
}