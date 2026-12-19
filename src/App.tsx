import { useCallback, useEffect, useState } from 'react'
import { FairnessPanel } from './components/FairnessPanel'
import { SettingsModal } from './components/SettingsModal'
import { createCommitment, type Commitment } from './game/hmac'
import {
  DEFAULT_MOVES,
  judgeRound,
  movesBeatenBy,
  type Move,
  type RoundResult,
} from './game/rules'

export default function App() {
  const [moves, setMoves] = useState<Move[]>(DEFAULT_MOVES)
  const [round, setRound] = useState(1)
  const [commitment, setCommitment] = useState<Commitment | null>(null)
  const [result, setResult] = useState<RoundResult | null>(null)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [whyOpen, setWhyOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const startRound = useCallback(async (activeMoves: Move[], nextRound: number) => {
    setResult(null)
    setWhyOpen(false)
    setRound(nextRound)
    setCommitment(await createCommitment(activeMoves))
  }, [])

  useEffect(() => {
    void startRound(DEFAULT_MOVES, 1)
  }, [startRound])

  const play = useCallback(
    (index: number) => {
      if (!commitment || result) return
      setResult(judgeRound(moves, index, commitment.houseIdx))
    },
    [commitment, moves, result]
  )

  const nextRound = useCallback(() => {
    void startRound(moves, round + 1)
  }, [moves, round, startRound])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (e.code === 'Space' && result) {
        e.preventDefault()
        nextRound()
      } else if (!result && e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1
        if (idx < moves.length) play(idx)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moves.length, nextRound, play, result, settingsOpen])

  const revealed = result !== null
  const hoveredBeats = hoveredIdx !== null ? movesBeatenBy(moves, hoveredIdx) : []
  const hoveredBeatIds = new Set(hoveredBeats.map((m) => m.id))
  const fillerCount = (3 - (moves.length % 3)) % 3

  const badgeStyle = !revealed
    ? 'bg-paper-alt text-ink-muted'
    : result.outcome === 'win'
      ? 'bg-forest-soft text-forest'
      : result.outcome === 'lose'
        ? 'bg-vermilion-soft text-vermilion'
        : 'bg-paper-alt text-ink'

  return (
    <div className="min-h-screen flex flex-col max-w-[1280px] mx-auto px-6 md:px-10 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule-strong">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[26px] leading-[30px] font-semibold tracking-[-0.02em]">
            Clash Arena
          </h1>
          <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-rule text-ink-muted">
            {moves.length} moves
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[12px] tabular-nums text-ink-muted">
            ROUND <strong className="text-ink font-medium">{String(round).padStart(2, '0')}</strong>
          </span>
          <span className="text-rule">/</span>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="px-3 py-1.5 border border-rule-strong text-[12px] font-medium hover:bg-ink hover:text-paper active:translate-y-px transition cursor-pointer"
          >
            Settings
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <section className="lg:col-span-7 lg:pr-8 py-6 flex flex-col gap-6">
          <div className="flex flex-col gap-4 pb-6 border-b border-rule">
            <div className="grid grid-cols-11 items-center gap-3">
              <div
                key={revealed ? `p-${round}` : 'p-idle'}
                className={`col-span-5 flex flex-col min-w-0 pl-3 border-l-2 ${
                  revealed ? 'animate-reveal' : ''
                } ${revealed && result.outcome === 'win' ? 'border-forest' : 'border-rule-strong'}`}
              >
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">You</span>
                <span className="text-[24px] sm:text-[28px] leading-[32px] font-semibold truncate">
                  {revealed ? moves[result.playerIdx].name : '—'}
                </span>
              </div>

              <span className="col-span-1 text-center text-[12px] text-ink-muted">vs</span>

              <div
                key={revealed ? `h-${round}` : `h-wait-${round}`}
                className={`col-span-5 flex flex-col items-end text-right min-w-0 pr-3 border-r-2 ${
                  revealed ? 'animate-reveal' : ''
                } ${revealed && result.outcome === 'lose' ? 'border-vermilion' : 'border-rule'}`}
              >
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">House</span>
                <span className="text-[24px] sm:text-[28px] leading-[32px] font-semibold truncate">
                  {revealed ? moves[result.houseIdx].name : 'Sealed'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className={`flex items-center gap-3 min-w-0 ${revealed ? 'animate-reveal' : ''}`}>
                <span className={`text-[12px] uppercase px-2 py-0.5 font-semibold ${badgeStyle}`}>
                  {!revealed ? 'Ready' : result.outcome === 'win' ? 'Win' : result.outcome === 'lose' ? 'Loss' : 'Draw'}
                </span>
                <p className="text-[22px] sm:text-[26px] leading-[30px] font-semibold truncate">
                  {revealed ? result.headline : `Pick your move (1–${Math.min(moves.length, 9)})`}
                </p>
              </div>

              {revealed && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWhyOpen((v) => !v)}
                    className={`px-3.5 py-2 border text-[13px] font-medium transition cursor-pointer ${
                      whyOpen
                        ? 'border-ink bg-paper-alt text-ink'
                        : 'border-rule-strong text-ink-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    {whyOpen ? 'Hide why' : 'Why?'}
                  </button>
                  <button
                    type="button"
                    onClick={nextRound}
                    className="px-4 py-2 bg-ink text-paper text-[13px] font-medium hover:bg-vermilion active:translate-y-px transition cursor-pointer"
                  >
                    Next round <span className="text-[11px] opacity-65">(Space)</span>
                  </button>
                </div>
              )}
            </div>

            {revealed && whyOpen && (
              <p className="animate-reveal border border-rule-strong bg-paper-well px-3.5 py-2.5 text-[13px] text-ink-muted">
                {result.reason}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider">
                {revealed ? 'Board' : 'Choose a move'}
              </h2>
              <p className="text-[12px] text-ink-muted truncate">
                {hoveredIdx !== null ? (
                  <>
                    <strong className="text-ink font-medium">{moves[hoveredIdx].name}</strong> beats{' '}
                    <span className="text-forest">{hoveredBeats.map((m) => m.name).join(', ')}</span>
                  </>
                ) : (
                  `Keys 1–${Math.min(moves.length, 9)} · Hover to preview`
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-rule border border-rule">
              {moves.map((move, i) => {
                const isPicked = revealed && result.playerIdx === i
                const isHouse = revealed && result.houseIdx === i && !isPicked
                const beatsThis = hoveredIdx !== null && hoveredIdx !== i && hoveredBeatIds.has(move.id)
                const losesToThis = hoveredIdx !== null && hoveredIdx !== i && !beatsThis

                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={revealed}
                    onClick={() => play(i)}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
                    className={`p-4 min-h-[84px] flex flex-col justify-between gap-4 text-left transition-colors ${
                      isPicked
                        ? 'bg-ink text-paper'
                        : isHouse
                          ? 'bg-paper-alt'
                          : revealed
                            ? 'bg-paper-well opacity-75'
                            : 'bg-paper-well hover:bg-paper-alt active:bg-paper cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full font-mono text-[11px]">
                      <span className={isPicked ? 'text-paper-alt' : 'text-ink-muted'}>{i + 1}</span>
                      {beatsThis && <span className="uppercase text-forest">Beats</span>}
                      {losesToThis && <span className="uppercase text-vermilion">Loses</span>}
                      {isHouse && hoveredIdx === null && <span className="uppercase text-vermilion">House</span>}
                    </div>

                    <div className="flex items-baseline justify-between gap-2 w-full min-w-0">
                      <span className="text-[15px] font-semibold truncate">{move.name}</span>
                      {isPicked && <span className="font-mono text-[11px] text-paper-alt">Picked</span>}
                    </div>
                  </button>
                )
              })}

              {Array.from({ length: fillerCount }).map((_, idx) => (
                <div key={`empty-${idx}`} aria-hidden="true" className="hidden sm:block hatch-cell" />
              ))}
            </div>
          </div>
        </section>

        <FairnessPanel commitment={commitment} revealed={revealed} />
      </main>

      <SettingsModal
        open={settingsOpen}
        moves={moves}
        onClose={() => setSettingsOpen(false)}
        onApply={(next) => {
          setMoves(next)
          void startRound(next, round + 1)
        }}
      />
    </div>
  )
}
