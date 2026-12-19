import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { hmacSha256, type Commitment } from '../game/hmac'

interface Props {
  commitment: Commitment | null
  revealed: boolean
}

export function FairnessPanel({ commitment, revealed }: Props) {
  const [copied, setCopied] = useState<'hmac' | 'key' | null>(null)
  const [verifyOpen, setVerifyOpen] = useState(false)
  const [keyInput, setKeyInput] = useState('')
  const [moveInput, setMoveInput] = useState('')
  const [expectedInput, setExpectedInput] = useState('')
  const [computed, setComputed] = useState('')
  const [status, setStatus] = useState<'idle' | 'match' | 'mismatch'>('idle')

  useEffect(() => {
    if (!commitment) return
    setExpectedInput(commitment.hmac)

    if (!revealed) {
      setKeyInput('')
      setMoveInput('')
      setComputed('')
      setStatus('idle')
      return
    }

    setKeyInput(commitment.key)
    setMoveInput(commitment.houseMove)

    let active = true
    hmacSha256(commitment.key, commitment.houseMove).then((digest) => {
      if (!active) return
      setComputed(digest)
      setStatus(digest === commitment.hmac ? 'match' : 'mismatch')
    })
    return () => {
      active = false
    }
  }, [commitment, revealed])

  const copy = (field: 'hmac' | 'key', text?: string) => {
    if (!text) return
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(field)
    setTimeout(() => setCopied(null), 1200)
  }

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    const digest = await hmacSha256(keyInput.trim(), moveInput)
    setComputed(digest)
    setStatus(digest === expectedInput.trim().toLowerCase() ? 'match' : 'mismatch')
  }

  return (
    <aside className="lg:col-span-5 lg:pl-8 lg:border-l border-rule py-6 flex flex-col gap-5">
      <div className="flex items-baseline justify-between pb-3 border-b border-rule">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider">Provably Fair</h2>
          <span className="font-mono text-[11px] text-ink-muted">HMAC-SHA256</span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase font-medium ${
            !revealed ? 'text-ink-muted' : status === 'mismatch' ? 'text-vermilion' : 'text-forest'
          }`}
        >
          {!revealed ? 'Committed' : status === 'mismatch' ? 'Mismatch' : 'Verified'}
        </span>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-ink-muted uppercase">Commitment</span>
            <button
              type="button"
              onClick={() => copy('hmac', commitment?.hmac)}
              className="underline underline-offset-2 hover:text-vermilion cursor-pointer"
            >
              {copied === 'hmac' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <code className="font-mono text-[11px] leading-[17px] bg-paper-well border border-rule px-3 py-2 break-all select-all">
            {commitment?.hmac ?? '…'}
          </code>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-ink-muted uppercase">Secret key</span>
            <button
              type="button"
              disabled={!revealed}
              onClick={() => copy('key', commitment?.key)}
              className="underline underline-offset-2 hover:text-vermilion disabled:opacity-35 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
            >
              {copied === 'key' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <code
            className={`font-mono text-[11px] leading-[17px] bg-paper-well border border-rule px-3 py-2 break-all ${
              revealed ? 'text-ink select-all' : 'text-ink-muted'
            }`}
          >
            {revealed && commitment ? commitment.key : 'hidden until move'}
          </code>
        </div>
      </div>

      <div className="pt-4 border-t border-rule">
        <button
          type="button"
          onClick={() => setVerifyOpen((v) => !v)}
          className="w-full flex items-center justify-between py-1 text-[13px] font-medium text-ink-muted hover:text-ink cursor-pointer"
        >
          <span>Verify manually</span>
          {verifyOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {verifyOpen && (
          <form onSubmit={verify} className="mt-3 flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[11px] text-ink-muted uppercase">Key</span>
              <input
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Reveals after your move"
                className="w-full bg-paper border border-rule px-3 py-1.5 font-mono text-[11px] focus:border-ink focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-12 gap-2">
              <label className="col-span-4 flex flex-col gap-1">
                <span className="font-mono text-[11px] text-ink-muted uppercase">Move</span>
                <input
                  value={moveInput}
                  onChange={(e) => setMoveInput(e.target.value)}
                  className="w-full bg-paper border border-rule px-3 py-1.5 text-[13px] focus:border-ink focus:outline-none"
                />
              </label>
              <label className="col-span-8 flex flex-col gap-1">
                <span className="font-mono text-[11px] text-ink-muted uppercase">Expected HMAC</span>
                <input
                  value={expectedInput}
                  onChange={(e) => setExpectedInput(e.target.value)}
                  className="w-full bg-paper border border-rule px-3 py-1.5 font-mono text-[11px] focus:border-ink focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-ink text-paper text-[12px] font-medium hover:bg-vermilion cursor-pointer"
              >
                Recompute
              </button>
              <span
                className={`text-[12px] font-medium ${
                  status === 'match'
                    ? 'text-forest'
                    : status === 'mismatch'
                      ? 'text-vermilion'
                      : 'text-ink-muted'
                }`}
              >
                {status === 'match' ? 'Match' : status === 'mismatch' ? 'Mismatch' : 'Waiting'}
              </span>
            </div>

            {computed && (
              <p className="font-mono text-[11px] text-ink-muted break-all">
                Output: <span className="text-ink">{computed}</span>
              </p>
            )}
          </form>
        )}
      </div>
    </aside>
  )
}
