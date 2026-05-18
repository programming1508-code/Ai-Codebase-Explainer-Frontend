import { Copy, RotateCcw, ChevronDown, ChevronUp, Check, X, Pencil } from "lucide-react"
import { useState, memo, useEffect } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism"
import { marked } from "marked"

type Source = { file: string }

type Props = {
  role: "user" | "assistant"
  content: string
  sources?: Source[]
  thinking?: boolean
  steps?: { name: string; status: "loading" | "done" }[]
  done?: boolean
  onCopy?: (text: string) => void
  onRetry?: (additionalDetails?: string) => void
}

marked.setOptions({ breaks: true, gfm: true })

// ── Reusable Tooltip Button ──────────────────────────────────────────────────
function TooltipButton({ icon: Icon, label, successLabel, onClick, className = "" }: any) {
  const [copied, setCopied] = useState(false)

  const handleClick = async () => {
    if (onClick) await onClick()
    if (successLabel) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="relative group/tooltip flex items-center justify-center">
      <button
        onClick={handleClick}
        className={`flex items-center justify-center transition cursor-pointer ${className}`}
      >
        {copied && successLabel ? <Check size={16} className="text-green-400" /> : <Icon size={16} />}
      </button>

      <div className="
        absolute bottom-full mb-2 left-1/2 -translate-x-1/2
        scale-95 opacity-0 group-hover/tooltip:scale-100 group-hover/tooltip:opacity-100 transition-all duration-200
        bg-zinc-950 text-zinc-200 text-xs py-1.5 px-2.5 rounded-lg
        pointer-events-none whitespace-nowrap z-50 border border-zinc-800 shadow-xl
      ">
        {copied && successLabel ? successLabel : label}
      </div>
    </div>
  )
}

const MarkdownContent = memo(({ content, isUser }: { content: string; isUser: boolean }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={{
      h1: ({ children }) => <h1 className="text-2xl md:text-3xl font-bold mt-8 mb-4 text-white">{children}</h1>,
      h2: ({ children }) => <h2 className="text-xl md:text-2xl font-semibold mt-7 mb-3 text-white">{children}</h2>,
      h3: ({ children }) => <h3 className="text-lg md:text-xl font-semibold mt-6 mb-2 text-zinc-100">{children}</h3>,
      p: ({ children }) => (
        <p className={isUser ? "leading-6 text-white" : "leading-7 mb-4 text-zinc-300"}>{children}</p>
      ),
      ul: ({ children }) => <ul className="list-disc pl-5 mb-5 space-y-2 text-zinc-300">{children}</ul>,
      ol: ({ children }) => <ol className="list-decimal pl-5 mb-5 space-y-2 text-zinc-300">{children}</ol>,
      li: ({ children }) => <li className="leading-7">{children}</li>,
      // Fixed Table Styles
      // Find these lines and add whitespace-nowrap to the th and td!
      table: ({ children }) => (
        <div className="w-full overflow-x-auto my-6 rounded-lg border border-zinc-700 bg-zinc-900/50">
          <table className="w-full text-sm text-left">{children}</table>
        </div>
      ),
      thead: ({ children }) => <thead className="bg-zinc-800/80 border-b border-zinc-700">{children}</thead>,
      tr: ({ children }) => <tr className="border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/30 transition-colors">{children}</tr>,
      th: ({ children }) => <th className="px-4 py-3 font-semibold text-zinc-200 whitespace-nowrap md:whitespace-normal">{children}</th>,
      td: ({ children }) => <td className="px-4 py-3 text-zinc-300 align-top whitespace-nowrap md:whitespace-normal">{children}</td>,
      
      code(props) {
        const { children, className } = props
        const match = /language-(\w+)/.exec(className || "") || /lang-(\w+)/.exec(className || "")
        const codeString = String(children).replace(/\n$/, "")

        if (match || codeString.includes("\n")) {
          return (
            <div className="relative my-4 rounded-xl border border-zinc-800 overflow-hidden">
              <div className="flex items-center justify-between bg-zinc-900 px-4 py-2 border-b border-zinc-800">
                <span className="text-xs text-zinc-400 tracking-wide">{match?.[1] || "code"}</span>
                <TooltipButton
                  icon={Copy}
                  label="Copy code"
                  successLabel="Copied!"
                  onClick={() => navigator.clipboard.writeText(codeString)}
                  className="text-zinc-400 hover:text-white p-1 rounded hover:bg-zinc-800"
                />
              </div>
              <div className="overflow-x-auto">
                <SyntaxHighlighter
                  language={match?.[1] || "tsx"}
                  style={oneDark}
                  wrapLongLines={false}
                  customStyle={{
                    margin: 0,
                    padding: "16px",
                    fontSize: "13px",
                    background: "#0a0a0a",
                    borderBottomLeftRadius: "0.75rem",
                    borderBottomRightRadius: "0.75rem",
                    minWidth: "100%",
                  }}
                  codeTagProps={{
                    style: {
                      background: "transparent",
                      display: "block"
                    }
                  }}
                >
                  {codeString}
                </SyntaxHighlighter>
              </div>
            </div>
          )
        }
        return (
          <code className="bg-zinc-800/50 px-1.5 py-0.5 rounded text-red-300 font-normal break-all">
            {children}
          </code>
        )
      },
    }}
  >
    {content}
  </ReactMarkdown>
))

function StreamingMarkdown({ content }: { content: string }) {
  const hasCursor = content.endsWith("▍")
  const text = hasCursor ? content.slice(0, -1) : content
  const withCursor = hasCursor ? text + '<span class="streaming-cursor"></span>' : text
  const html = marked.parse(withCursor) as string

  return (
    <div className="streaming-markdown" dangerouslySetInnerHTML={{ __html: html }} />
  )
}

export default function MessageBubble({ role, content, thinking, steps, done, onCopy, onRetry }: Props) {
  const isUser = role === "user"
  const isFinished = done === undefined ? true : done
  const isStreaming = !isFinished && role === "assistant"

  const [open, setOpen] = useState(!isFinished)
  const [isRetryModalOpen, setIsRetryModalOpen] = useState(false)
  const [additionalDetails, setAdditionalDetails] = useState("")

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editContent, setEditContent] = useState(content)

  useEffect(() => {
    if (isFinished) setOpen(false)
  }, [isFinished])

  useEffect(() => {
    if (isEditModalOpen) {
      setEditContent(content)
    }
  }, [isEditModalOpen, content])

  const showThinkingPanel = !isFinished && (thinking || (steps && steps.length > 0)) && role === "assistant"
  
  return (
    <div className={`mb-6 flex min-w-0 ${isUser ? "justify-end items-end gap-2" : "justify-start"} group`}>
      <style>{`
        ::selection {
          background: rgba(255, 255, 255, 0.15) !important;
          color: inherit !important;
        }
        .streaming-markdown { color: #d4d4d8; line-height: 1.75; }
        .streaming-markdown p { margin-bottom: 1rem; }
        .streaming-markdown code { background: #18181b; padding: 0.125rem 0.375rem; border-radius: 0.25rem; color: #fca5a5; word-break: break-all; }
        
        /* =========================================
          MOBILE FIRST (Default Styles for Scrolling)
          ========================================= */

        /* Code Blocks - Force scroll, prevent wrap */
        .streaming-markdown pre { background: #0a0a0a; border-radius: 0.75rem; padding: 1rem; margin: 1rem 0; }
        .streaming-markdown pre code { word-break: normal; }
        .prose pre, .prose pre code, .streaming-markdown pre, .streaming-markdown pre code {
          white-space: pre !important;
          overflow-x: auto !important;
          -webkit-overflow-scrolling: touch !important;
        }
        
        /* Tables - Force scroll, prevent wrap */
        .streaming-markdown table { width: 100%; text-align: left; border-collapse: collapse; margin: 1.5rem 0; font-size: 0.875rem; border: 1px solid #3f3f46; border-radius: 0.5rem; display: block; overflow-x: auto; background: rgba(24, 24, 27, 0.5); -webkit-overflow-scrolling: touch; }
        .streaming-markdown thead { background: rgba(39, 39, 42, 0.8); border-bottom: 1px solid #3f3f46; }
        .streaming-markdown th, .streaming-markdown td { padding: 0.75rem 1rem; border-bottom: 1px solid rgba(63, 63, 70, 0.5); white-space: nowrap; }
        .streaming-markdown th { font-weight: 600; color: #e4e4e7; }

        @media (min-width: 768px) {
          /* Allow text wrapping and native table layout */
          .streaming-markdown table { display: table; }
          .streaming-markdown th, .streaming-markdown td { white-space: normal; }

          /* Force Syntax Highlighter to wrap code on desktop */
          .custom-syntax-wrapper pre,
          .custom-syntax-wrapper code {
            white-space: pre-wrap !important;
            word-break: break-word !important;
            overflow-wrap: break-word !important;
          }

          /* Standard Markdown Code Blocks */
          .prose pre, 
          .prose pre code,
          .streaming-markdown pre, 
          .streaming-markdown pre code {
            white-space: pre-wrap !important;
            word-break: break-word !important;
            overflow-wrap: break-word !important;
            overflow-x: hidden !important;
          }
        }
        
        /* Cursor Animation */
        .streaming-cursor { display: inline-block; width: 2px; height: 1em; background: #d4d4d8; margin-left: 1px; vertical-align: middle; animation: blink 1s step-end infinite; }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
      `}</style>
      {/* User action buttons — strictly on the left of the bubble */}
      {isUser && (
        <div className="flex items-center gap-1 pb-3 opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity duration-200 shrink-0">
          <TooltipButton
            icon={Pencil}
            label="Edit & Retry"
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition bg-zinc-950/50"
          />
          <TooltipButton
            icon={Copy}
            label="Copy message"
            successLabel="Copied!"
            onClick={() => onCopy ? onCopy(content) : navigator.clipboard.writeText(content)}
            className="p-2 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-800 transition bg-zinc-950/50"
          />
        </div>
      )}

      {/* Bubble Content */}
      <div
        className={`
          rounded-2xl px-4 py-3 shadow-lg relative min-w-0 overflow-hidden
          ${isUser
            ? "max-w-[85%] md:max-w-2xl bg-zinc-800/90 border border-zinc-600 text-zinc-100"
            : "w-full bg-zinc-900 text-zinc-100"
          }
        `}
      >
        {showThinkingPanel && (
          <div className="mb-4 rounded-xl border border-zinc-700 bg-zinc-950 overflow-hidden">
            <button
              onClick={() => setOpen(!open)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-900 transition"
            >
              <span>{isFinished ? `✅ Finished (${steps?.length} steps)` : "🧠 Thinking..."}</span>
              {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {open && (
              <div className="px-4 pb-4 space-y-2">
                {steps?.map((step, i) => (
                  <div key={i} className="text-sm text-zinc-400 flex gap-2 items-center">
                    {step.status === "done" ? <span className="text-green-400">✓</span> : <span className="animate-spin">⏳</span>}
                    <span className="capitalize">{step.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="prose prose-invert max-w-none leading-7 min-h-7 min-w-0 overflow-hidden">
          {isUser ? (
            <div className="whitespace-pre-wrap leading-6 text-white break-words">{content}</div>
          ) : isStreaming ? (
            <StreamingMarkdown content={content} />
          ) : (
            <MarkdownContent content={content} isUser={false} />
          )}
        </div>

        {/* Assistant action buttons */}
        {!isUser && isFinished && (
          <div className="mt-4 flex items-center gap-2">
            <TooltipButton
              icon={Copy}
              label="Copy message"
              successLabel="Copied!"
              onClick={() => onCopy ? onCopy(content) : navigator.clipboard.writeText(content)}
              className="p-2 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 transition"
            />
            <TooltipButton
              icon={RotateCcw}
              label="Regenerate"
              onClick={() => setIsRetryModalOpen(true)}
              className="p-2 rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 transition"
            />
          </div>
        )}
      </div>

      {/* Assistant Retry Modal */}
      {isRetryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-left">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <RotateCcw size={18} className="text-zinc-400" />
                Refine & Retry
              </h2>
              <button
                onClick={() => setIsRetryModalOpen(false)}
                className="text-zinc-400 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-300">
                  Add additional instructions (optional)
                </label>
                <textarea
                  value={additionalDetails}
                  onChange={(e) => setAdditionalDetails(e.target.value)}
                  placeholder="e.g., Make it more concise, explain the regex better, etc."
                  className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg px-3 py-2.5 outline-none focus:border-zinc-600 transition min-h-[100px] resize-y"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsRetryModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (onRetry) onRetry(additionalDetails.trim())
                    setIsRetryModalOpen(false)
                    setAdditionalDetails("")
                  }}
                  className="flex items-center gap-2 bg-white text-black text-sm font-medium px-4 py-2 rounded-lg hover:bg-zinc-200 transition"
                >
                  <RotateCcw size={14} />
                  Regenerate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Edit & Retry Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-left">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Pencil size={18} className="text-zinc-400" />
                Edit & Retry
              </h2>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-zinc-400 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-300">
                  Modify your message
                </label>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  placeholder="Type your prompt here..."
                  className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg px-3 py-2.5 outline-none focus:border-zinc-600 transition min-h-[120px] resize-y"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (onRetry && editContent.trim()) onRetry(editContent.trim())
                    setIsEditModalOpen(false)
                  }}
                  className="flex items-center gap-2 bg-white text-black text-sm font-medium px-4 py-2 rounded-lg hover:bg-zinc-200 transition"
                >
                  <RotateCcw size={14} />
                  Send & Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}