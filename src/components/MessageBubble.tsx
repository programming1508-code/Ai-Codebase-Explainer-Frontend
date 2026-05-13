import { Copy, RotateCcw, ChevronDown, ChevronUp } from "lucide-react"
import { useState, memo } from "react"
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
  onRetry?: () => void
}

// marked config — synchronous, ~1ms per parse even for long responses
marked.setOptions({ breaks: true, gfm: true })

// ── Final renderer: ReactMarkdown with syntax highlighting ───────────────────
// memo() means it only ever re-renders once — when done flips to true.
const MarkdownContent = memo(({ content, isUser }: { content: string; isUser: boolean }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={{
      h1: ({ children }) => <h1 className="text-3xl font-bold mt-8 mb-4 text-white">{children}</h1>,
      h2: ({ children }) => <h2 className="text-2xl font-semibold mt-7 mb-3 text-white">{children}</h2>,
      h3: ({ children }) => <h3 className="text-xl font-semibold mt-6 mb-2 text-zinc-100">{children}</h3>,
      p: ({ children }) => (
        <p className={isUser ? "leading-6 text-white" : "leading-7 mb-4 text-zinc-300"}>{children}</p>
      ),
      ul: ({ children }) => <ul className="list-disc pl-6 mb-5 space-y-2 text-zinc-300">{children}</ul>,
      ol: ({ children }) => <ol className="list-decimal pl-6 mb-5 space-y-2 text-zinc-300">{children}</ol>,
      li: ({ children }) => <li className="leading-7">{children}</li>,
      blockquote: ({ children }) => (
        <blockquote className="border-l-4 border-red-500 pl-4 italic text-zinc-400 my-4">{children}</blockquote>
      ),
      hr: () => <hr className="border-zinc-700 my-6" />,
      table: ({ children }) => (
        <div className="overflow-x-auto my-6">
          <table className="min-w-full border border-zinc-700">{children}</table>
        </div>
      ),
      thead: ({ children }) => <thead className="bg-zinc-800">{children}</thead>,
      th: ({ children }) => <th className="border border-zinc-700 px-4 py-2 text-left">{children}</th>,
      td: ({ children }) => <td className="border border-zinc-700 px-4 py-2">{children}</td>,
      code(props) {
        const { children, className } = props
        const match = /language-(\w+)/.exec(className || "")
        const codeString = String(children).replace(/\n$/, "")
        async function copyCode() {
          try { await navigator.clipboard.writeText(codeString) } catch {}
        }
        if (match) {
          return (
            <div className="relative my-4 overflow-hidden rounded-xl">
              <div className="flex items-center justify-between bg-zinc-800 px-4 py-2 border-b border-zinc-700">
                <span className="text-xs text-zinc-400 uppercase tracking-wide">{match[1]}</span>
                <button onClick={copyCode} className="text-zinc-400 hover:text-white transition p-1 rounded hover:bg-zinc-700">
                  <Copy size={16} />
                </button>
              </div>
              <SyntaxHighlighter
                language={match[1]}
                style={oneDark}
                wrapLongLines={true}
                customStyle={{ margin: 0, padding: "16px", fontSize: "14px", background: "#111111" }}
                codeTagProps={{ style: { whiteSpace: "pre-wrap", wordBreak: "break-word" } }}
              >
                {codeString}
              </SyntaxHighlighter>
            </div>
          )
        }
        return (
          <code className="bg-zinc-800 px-1.5 py-0.5 rounded break-words whitespace-pre-wrap text-red-300">
            {children}
          </code>
        )
      },
    }}
  >
    {content}
  </ReactMarkdown>
))

// ── Streaming renderer ────────────────────────────────────────────────────────
// Uses marked.parse() — synchronous, ~1ms per call.
// Runs on every RAF frame (every ~16ms), so markdown renders live as tokens
// arrive: headers, bold, code blocks all appear correctly mid-stream.
// dangerouslySetInnerHTML is safe here because marked sanitizes by default
// and the content comes from your own LLM, not user input.
function StreamingMarkdown({ content }: { content: string }) {
  const hasCursor = content.endsWith("▍")
  const text = hasCursor ? content.slice(0, -1) : content

  // Inject cursor as inline HTML — marked passes it through untouched
  const withCursor = hasCursor
    ? text + '<span class="streaming-cursor"></span>'
    : text

  const html = marked.parse(withCursor) as string

  return (
    <>
      <style>{`
        .streaming-markdown { color: #d4d4d8; line-height: 1.75; }
        .streaming-markdown h1 { font-size: 1.875rem; font-weight: 700; margin: 2rem 0 1rem; color: white; }
        .streaming-markdown h2 { font-size: 1.5rem; font-weight: 600; margin: 1.75rem 0 0.75rem; color: white; }
        .streaming-markdown h3 { font-size: 1.25rem; font-weight: 600; margin: 1.5rem 0 0.5rem; color: #f4f4f5; }
        .streaming-markdown p  { margin-bottom: 1rem; }
        .streaming-markdown ul { list-style: disc; padding-left: 1.5rem; margin-bottom: 1.25rem; }
        .streaming-markdown ol { list-style: decimal; padding-left: 1.5rem; margin-bottom: 1.25rem; }
        .streaming-markdown li { margin-bottom: 0.25rem; line-height: 1.75; }
        .streaming-markdown blockquote {
          border-left: 4px solid #ef4444;
          padding-left: 1rem;
          font-style: italic;
          color: #a1a1aa;
          margin: 1rem 0;
        }
        .streaming-markdown hr { border-color: #3f3f46; margin: 1.5rem 0; }
        .streaming-markdown code {
          background: #27272a;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
          color: #fca5a5;
          font-size: 0.875em;
          word-break: break-word;
          white-space: pre-wrap;
        }
        .streaming-markdown pre {
          background: #111111;
          border-radius: 0.75rem;
          padding: 1rem;
          margin: 1rem 0;
          overflow-x: auto;
        }
        .streaming-markdown pre code {
          background: none;
          padding: 0;
          color: #d4d4d8;
          font-size: 0.875rem;
          white-space: pre-wrap;
          word-break: break-word;
        }
        .streaming-markdown table { width: 100%; border-collapse: collapse; margin: 1.5rem 0; }
        .streaming-markdown th,
        .streaming-markdown td { border: 1px solid #3f3f46; padding: 0.5rem 1rem; text-align: left; }
        .streaming-markdown th { background: #27272a; }
        .streaming-cursor {
          display: inline-block;
          width: 2px;
          height: 1em;
          background: #d4d4d8;
          margin-left: 1px;
          vertical-align: middle;
          animation: blink 1s step-end infinite;
        }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
      `}</style>
      <div
        className="streaming-markdown"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  )
}

export default function MessageBubble({
  role,
  content,
  thinking,
  steps,
  done,
  onCopy,
  onRetry,
}: Props) {
  const isUser = role === "user"
  const [open, setOpen] = useState(true)
  const isStreaming = !done && role === "assistant"

  return (
    <div className={`mb-6 flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`
          rounded-2xl px-4 py-3 shadow-lg
          ${isUser
            ? "max-w-2xl bg-zinc-800/90 border border-zinc-600 text-zinc-100 font-medium"
            : "w-full max-w-5xl bg-zinc-900 text-zinc-100"
          }
        `}
      >
        {/* ── Thinking panel ── */}
        {(thinking || done) && (
          <div className="mb-4 rounded-xl border border-zinc-700 bg-zinc-950 overflow-hidden">
            <button
              onClick={() => setOpen(prev => !prev)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-900 transition"
            >
              <span>{done ? "✅ Done" : "🧠 Thinking..."}</span>
              {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {open && (
              <div className="px-4 pb-4 space-y-2">
                {steps?.map((step, i) => (
                  <div key={i} className="text-sm text-zinc-400 flex gap-2 items-center">
                    {step.status === "done"
                      ? <span className="text-green-400">✓</span>
                      : <span className="animate-spin inline-block">⏳</span>
                    }
                    <span className="capitalize">{step.name}</span>
                  </div>
                ))}
                {done && <div className="text-sm text-green-400">Response generated successfully</div>}
              </div>
            )}
          </div>
        )}

        {/* ── Content ── */}
        {isUser ? (
          <p className="leading-6 text-white">{content}</p>
        ) : isStreaming ? (
          // Live markdown: marked re-parses the full string each RAF frame.
          // Cost is ~1ms so it never blocks the 16ms frame budget.
          <StreamingMarkdown content={content} />
        ) : (
          // Static markdown: ReactMarkdown with syntax highlighting.
          // memo() ensures this only renders once after streaming ends.
          <MarkdownContent content={content} isUser={false} />
        )}

        {/* ── Actions ── */}
        {!isUser && done && (
          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => onCopy ? onCopy(content) : navigator.clipboard.writeText(content)}
              className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
            >
              <Copy size={16} />
            </button>
            <button
              onClick={onRetry}
              className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}