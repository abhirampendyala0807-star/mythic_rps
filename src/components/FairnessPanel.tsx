import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import {
  buildOpenSslCommand,
  computeHmacSha256,
  type RoundCommitment,
} from '../engine/cryptoFairness'

interface FairnessPanelProps {
  commitment: RoundCommitment | null
  isRevealed: boolean
}

export function FairnessPanel({ commitment, isRevealed }: FairnessPanelProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [verifierOpen, setVerifierOpen] = useState(false)
  const [verifyKey, setVerifyKey] = useState('')
  const [verifyMove, setVerifyMove] = useState('')
  const [verifyExpected, setVerifyExpected] = useState('')
  const [recomputedOutput, setRecomputedOutput] = useState('')
  const [verifyState, setVerifyState] = useState<'idle' | 'match' | 'mismatch'>('idle')

  useEffect(() => {
    if (!commitment) return
    if (isRevealed) {
      setVerifyKey(commitment.secretKey)
      setVerifyMove(commitment.computerMoveName)
      setVerifyExpected(commitment.hmac)
      let active = true
      computeHmacSha256(commitment.secretKey, commitment.computerMoveName)
        .then((digest) => {
          if (!active) return
          setRecomputedOutput(digest)
          setVerifyState(digest === commitment.hmac ? 'match' : 'mismatch')
        })
        .catch(() => {
          if (!active) return
          setRecomputedOutput('')
          setVerifyState('mismatch')
        })
      return () => {
        active = false
      }
    }

    setVerifyKey('')
    setVerifyMove('')
    setVerifyExpected(commitment.hmac)
    setRecomputedOutput('')
    setVerifyState('idle')
  }, [commitment, isRevealed])

  const handleRecompute = async () => {
    const digest = await computeHmacSha256(verifyKey.trim(), verifyMove)
    const expected = verifyExpected.trim().toLowerCase()
    setRecomputedOutput(digest)
    setVerifyState(expected.length > 0 && digest === expected ? 'match' : 'mismatch')
  }

  const copyValue = async (field: string, value: string) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 1200)
    } catch {
      // ignore if clipboard permission denied
    }
  }

  const opensslCmd =
    commitment && isRevealed
      ? buildOpenSslCommand(commitment.secretKey, commitment.computerMoveName)
      : ''

  return (
    <aside
      aria-label="Provably Fair HMAC"
      className="lg:col-span-5 lg:pl-8 lg:border-l border-rule py-6 flex flex-col gap-5"
    >
      <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-rule">
        <div className="flex items-baseline gap-2">
          <h2 className="font-sans text-[13px] font-semibold uppercase tracking-wider text-ink">
            Provably Fair
          </h2>
          <span className="font-mono text-[11px] text-ink-muted">HMAC-SHA256</span>
        </div>
        <span
          className={`font-mono text-[11px] uppercase font-medium ${
            isRevealed
              ? verifyState === 'mismatch'
                ? 'text-vermilion'
                : 'text-forest'
              : 'text-ink-muted'
          }`}
        >
          {isRevealed
            ? verifyState === 'mismatch'
              ? 'Mismatch'
              : 'Verified'
            : 'Committed'}
        </span>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-ink-muted uppercase">
              Commitment
            </span>
            <button
              type="button"
              onClick={() => copyValue('hmac', commitment?.hmac ?? '')}
              className="font-mono text-[11px] text-ink underline underline-offset-2 hover:text-vermilion transition-colors cursor-pointer"
            >
              {copiedField === 'hmac' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <code className="font-mono text-[11px] leading-[17px] text-ink bg-paper-well border border-rule px-3 py-2 rounded-sm break-all select-all">
            {commitment?.hmac ?? '…'}
          </code>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-ink-muted uppercase">
              Secret key
            </span>
            <button
              type="button"
              disabled={!isRevealed}
              onClick={() => copyValue('key', commitment?.secretKey ?? '')}
              className="font-mono text-[11px] text-ink underline underline-offset-2 hover:text-vermilion disabled:opacity-35 disabled:no-underline transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {copiedField === 'key' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <code
            className={`font-mono text-[11px] leading-[17px] bg-paper-well border border-rule px-3 py-2 rounded-sm break-all ${
              isRevealed ? 'text-ink select-all' : 'text-ink-muted'
            }`}
          >
            {isRevealed && commitment ? commitment.secretKey : 'hidden until move'}
          </code>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] text-ink-muted uppercase">
              OpenSSL
            </span>
            <button
              type="button"
              disabled={!isRevealed}
              onClick={() => copyValue('openssl', opensslCmd)}
              className="font-mono text-[11px] text-ink underline underline-offset-2 hover:text-vermilion disabled:opacity-35 disabled:no-underline transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {copiedField === 'openssl' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <code className="font-mono text-[11px] leading-[17px] text-ink-muted bg-paper-alt border border-rule px-3 py-2 rounded-sm break-all">
            {isRevealed ? opensslCmd : 'reveals after your move'}
          </code>
        </div>
      </div>

      <div className="pt-4 border-t border-rule">
        <button
          type="button"
          onClick={() => setVerifierOpen((open) => !open)}
          aria-expanded={verifierOpen}
          className="w-full flex items-center justify-between text-left py-1 text-[13px] font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
        >
          <span>Verify manually</span>
          {verifierOpen ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {verifierOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleRecompute()
            }}
            className="mt-3 flex flex-col gap-3"
          >
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[11px] text-ink-muted uppercase">
                Key
              </span>
              <input
                type="text"
                value={verifyKey}
                onChange={(e) => setVerifyKey(e.target.value)}
                placeholder="Reveals after your move"
                className="w-full bg-paper border border-rule px-3 py-1.5 font-mono text-[11px] text-ink placeholder:text-ink-muted/50 focus:border-ink focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-12 gap-2">
              <label className="col-span-4 flex flex-col gap-1">
                <span className="font-mono text-[11px] text-ink-muted uppercase">
                  Move
                </span>
                <input
                  type="text"
                  value={verifyMove}
                  onChange={(e) => setVerifyMove(e.target.value)}
                  placeholder="House move"
                  className="w-full bg-paper border border-rule px-3 py-1.5 font-sans text-[13px] text-ink placeholder:text-ink-muted/50 focus:border-ink focus:outline-none"
                />
              </label>
              <label className="col-span-8 flex flex-col gap-1">
                <span className="font-mono text-[11px] text-ink-muted uppercase">
                  Expected HMAC
                </span>
                <input
                  type="text"
                  value={verifyExpected}
                  onChange={(e) => setVerifyExpected(e.target.value)}
                  className="w-full bg-paper border border-rule px-3 py-1.5 font-mono text-[11px] text-ink focus:border-ink focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-ink text-paper font-sans text-[12px] font-medium hover:bg-vermilion active:translate-y-px transition cursor-pointer"
              >
                Recompute
              </button>

              <span
                className={`font-sans text-[12px] font-medium ${
                  verifyState === 'match'
                    ? 'text-forest'
                    : verifyState === 'mismatch'
                      ? 'text-vermilion'
                      : 'text-ink-muted'
                }`}
              >
                {verifyState === 'match'
                  ? 'Match — verified'
                  : verifyState === 'mismatch'
                    ? 'Mismatch'
                    : 'Waiting for round'}
              </span>
            </div>

            {recomputedOutput && (
              <p className="font-mono text-[11px] leading-[17px] text-ink-muted break-all">
                Output: <span className="text-ink">{recomputedOutput}</span>
              </p>
            )}
          </form>
        )}
      </div>
    </aside>
  )
}
