import { useCallback, useEffect, useState } from 'react'
import {
  DEFAULT_MOVES,
  createCommitment,
  judge,
  type Outcome,
  type RoundCommitment,
} from './game'
import { SettingsModal } from './SettingsModal'

export default function App() {
  const [moves, setMoves] = useState<string[]>(DEFAULT_MOVES)
  const [commitment, setCommitment] = useState<RoundCommitment | null>(null)
  const [playerIdx, setPlayerIdx] = useState<number | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [copied, setCopied] = useState<'hmac' | 'key' | null>(null)

  const newRound = useCallback(async (activeMoves: string[]) => {
    setPlayerIdx(null)
    setOutcome(null)
    setCommitment(await createCommitment(activeMoves))
  }, [])

  useEffect(() => {
    void newRound(DEFAULT_MOVES)
  }, [newRound])

  const play = (idx: number) => {
    if (!commitment || outcome !== null) return
    setPlayerIdx(idx)
    setOutcome(judge(moves, idx, commitment.houseIdx))
  }

  const copy = (field: 'hmac' | 'key', value?: string) => {
    if (!value) return
    navigator.clipboard?.writeText(value).catch(() => {})
    setCopied(field)
    setTimeout(() => setCopied(null), 1200)
  }

  const revealed = outcome !== null && playerIdx !== null && commitment !== null

  const badgeStyle = !revealed
    ? 'bg-paper-alt text-ink-muted'
    : outcome === 'win'
      ? 'bg-forest-soft text-forest'
      : outcome === 'lose'
        ? 'bg-vermilion-soft text-vermilion'
        : 'bg-paper-alt text-ink'

  const headline = !revealed
    ? 'Pick your move'
    : outcome === 'draw'
      ? `${moves[playerIdx]} mirrors ${commitment.houseMove}`
      : outcome === 'win'
        ? `${moves[playerIdx]} beats ${commitment.houseMove}`
        : `${commitment.houseMove} beats ${moves[playerIdx]}`

  return (
    <div className="min-h-screen flex flex-col max-w-[1280px] mx-auto px-6 md:px-10 py-6">
      <header className="flex items-center justify-between gap-4 pb-4 border-b border-rule-strong">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[26px] leading-[30px] font-semibold tracking-[-0.02em]">
            Clash Arena
          </h1>
          <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-rule text-ink-muted">
            {moves.length} moves
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="px-3 py-1.5 border border-rule-strong text-[12px] font-medium hover:bg-ink hover:text-paper transition cursor-pointer"
        >
          Settings
        </button>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <section className="lg:col-span-7 lg:pr-8 py-6 flex flex-col gap-6">
          <div className="flex flex-col gap-4 pb-6 border-b border-rule">
            <div className="grid grid-cols-11 items-center gap-3">
              <div
                className={`col-span-5 flex flex-col min-w-0 pl-3 border-l-2 ${
                  revealed && outcome === 'win' ? 'border-forest' : 'border-rule-strong'
                }`}
              >
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">You</span>
                <span className="text-[26px] leading-[32px] font-semibold truncate">
                  {revealed ? moves[playerIdx] : '—'}
                </span>
              </div>

              <span className="col-span-1 text-center text-[12px] text-ink-muted">vs</span>

              <div
                className={`col-span-5 flex flex-col items-end text-right min-w-0 pr-3 border-r-2 ${
                  revealed && outcome === 'lose' ? 'border-vermilion' : 'border-rule'
                }`}
              >
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">House</span>
                <span className="text-[26px] leading-[32px] font-semibold truncate">
                  {revealed ? commitment.houseMove : 'Sealed'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`text-[12px] uppercase px-2 py-0.5 font-semibold ${badgeStyle}`}>
                  {!revealed ? 'Ready' : outcome === 'win' ? 'Win' : outcome === 'lose' ? 'Lose' : 'Draw'}
                </span>
                <p className="text-[24px] leading-[30px] font-semibold truncate">{headline}</p>
              </div>

              {revealed && (
                <button
                  type="button"
                  onClick={() => void newRound(moves)}
                  className="px-4 py-2 bg-ink text-paper text-[13px] font-medium hover:bg-vermilion transition cursor-pointer"
                >
                  Next round
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-rule border border-rule">
            {moves.map((name, i) => {
              const isPicked = revealed && playerIdx === i
              const isHouse = revealed && commitment.houseIdx === i && !isPicked
              return (
                <button
                  key={`${i}-${name}`}
                  type="button"
                  disabled={revealed}
                  onClick={() => play(i)}
                  className={`p-4 min-h-[82px] flex flex-col justify-between gap-4 text-left transition-colors ${
                    isPicked
                      ? 'bg-ink text-paper'
                      : isHouse
                        ? 'bg-paper-alt'
                        : revealed
                          ? 'bg-paper-well opacity-75'
                          : 'bg-paper-well hover:bg-paper-alt cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between w-full font-mono text-[11px]">
                    <span className={isPicked ? 'text-paper-alt' : 'text-ink-muted'}>{i + 1}</span>
                    {isHouse && <span className="uppercase text-vermilion">House</span>}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span className="text-[15px] font-semibold truncate">{name}</span>
                    {isPicked && <span className="font-mono text-[11px] text-paper-alt">Picked</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        <aside className="lg:col-span-5 lg:pl-8 lg:border-l border-rule py-6 flex flex-col gap-5">
          <div className="flex items-baseline justify-between pb-3 border-b border-rule">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider">Provably Fair</h2>
              <span className="font-mono text-[11px] text-ink-muted">HMAC-SHA256</span>
            </div>
            <span className={`font-mono text-[11px] uppercase ${revealed ? 'text-forest' : 'text-ink-muted'}`}>
              {revealed ? 'Revealed' : 'Committed'}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-ink-muted uppercase">HMAC-SHA256(key, move)</span>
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
                className="underline underline-offset-2 hover:text-vermilion disabled:opacity-35 disabled:no-underline cursor-pointer"
              >
                {copied === 'key' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <code
              className={`font-mono text-[11px] leading-[17px] bg-paper-well border border-rule px-3 py-2 break-all ${
                revealed ? 'text-ink select-all' : 'text-ink-muted'
              }`}
            >
              {revealed ? commitment.key : 'hidden until move'}
            </code>
          </div>
        </aside>
      </main>

      <SettingsModal
        open={settingsOpen}
        moves={moves}
        onClose={() => setSettingsOpen(false)}
        onApply={(next) => {
          setMoves(next)
          void newRound(next)
        }}
      />
    </div>
  )
}
