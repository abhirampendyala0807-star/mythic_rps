import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { MoveItem } from '../engine/gameRules'
import { answerWithLocalOracle } from '../engine/oracleBot'

interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  text: string
}

interface OracleBotProps {
  open: boolean
  moves: MoveItem[]
  currentHmac?: string
  roundNumber: number
  onClose: () => void
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
    return (
      <p key={lineIdx} className={lineIdx > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-semibold text-ink">
                {part.slice(2, -2)}
              </strong>
            )
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                className="font-mono text-[11px] bg-paper border border-rule px-1 py-0.5 text-forest"
              >
                {part.slice(1, -1)}
              </code>
            )
          }
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <em key={idx} className="italic text-ink-muted">
                {part.slice(1, -1)}
              </em>
            )
          }
          return <span key={idx}>{part}</span>
        })}
      </p>
    )
  })
}

export function OracleBot({
  open,
  moves,
  currentHmac,
  roundNumber,
  onClose,
}: OracleBotProps) {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'bot',
      text: 'Ask about matchups, counters, strategy, or how HMAC works.',
    },
  ])

  const endRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open, messages.length])

  const handleAsk = () => {
    const q = input.trim()
    if (!q) return

    const reply = answerWithLocalOracle(q, { moves, currentHmac, roundNumber })
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: q },
      { id: `b-${Date.now() + 1}`, role: 'bot', text: reply.text },
    ])
    setInput('')
  }

  if (!open) return null

  const sampleMove = moves[moves.length - 1]?.name ?? 'Scissors'

  return (
    <aside
      aria-label="Oracle"
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md flex flex-col border-l border-rule-strong bg-paper"
    >
      <div className="px-5 py-4 border-b border-rule-strong flex items-center justify-between gap-2">
        <h2 className="font-sans text-[16px] font-semibold text-ink">Oracle</h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 border border-rule text-ink-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
          aria-label="Close Oracle"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[90%] px-3.5 py-2.5 text-[13px] leading-[19px] border ${
                msg.role === 'user'
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-paper-well text-ink-muted border-rule'
              }`}
            >
              {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleAsk()
        }}
        className="p-4 border-t border-rule flex items-center gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Try "What wins against ${sampleMove}?"`}
          className="flex-1 bg-paper-well border border-rule px-3 py-2 text-[13px] text-ink placeholder:text-ink-muted/60 focus:border-ink focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="px-4 py-2 bg-ink text-paper text-[13px] font-medium hover:bg-vermilion active:translate-y-px disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
        >
          Ask
        </button>
      </form>
    </aside>
  )
}
