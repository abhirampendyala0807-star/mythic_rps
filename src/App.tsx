import { useCallback, useEffect, useState } from 'react'
import { FairnessPanel } from './components/FairnessPanel'
import { OracleBot } from './components/OracleBot'
import { RulesModal } from './components/RulesModal'
import { SettingsModal } from './components/SettingsModal'
import { WhyPanel } from './components/WhyPanel'
import { getPantheon, PANTHEON_LABELS } from './data/myths'
import {
  createFairCommitment,
  type RoundCommitment,
} from './engine/cryptoFairness'
import {
  DEFAULT_MOVES,
  evaluateMatchup,
  getMovesBeatenBy,
  getMovesThatBeat,
  type MatchupResult,
  type MoveItem,
} from './engine/gameRules'

export default function App() {
  const [moves, setMoves] = useState<MoveItem[]>(DEFAULT_MOVES)
  const [roundNumber, setRoundNumber] = useState<number>(1)
  const [commitment, setCommitment] = useState<RoundCommitment | null>(null)
  const [playerIndex, setPlayerIndex] = useState<number | null>(null)
  const [result, setResult] = useState<MatchupResult | null>(null)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [whyOpen, setWhyOpen] = useState(false)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [oracleOpen, setOracleOpen] = useState(false)

  const startFreshRound = useCallback(
    async (activeMoves: MoveItem[], nextRoundNum: number) => {
      setPlayerIndex(null)
      setResult(null)
      setWhyOpen(false)
      const nextCommitment = await createFairCommitment(activeMoves, nextRoundNum)
      setCommitment(nextCommitment)
      setRoundNumber(nextRoundNum)
    },
    []
  )

  useEffect(() => {
    void startFreshRound(DEFAULT_MOVES, 1)
  }, [startFreshRound])

  const handleSelectMove = useCallback(
    (index: number) => {
      if (!commitment || result !== null) return
      setPlayerIndex(index)
      setResult(evaluateMatchup(moves, index, commitment.computerIndex))
    },
    [commitment, moves, result]
  )

  const handleNextRound = useCallback(() => {
    void startFreshRound(moves, roundNumber + 1)
  }, [moves, roundNumber, startFreshRound])

  const handleApplySettings = useCallback(
    (nextMoves: MoveItem[]) => {
      setMoves(nextMoves)
      void startFreshRound(nextMoves, roundNumber + 1)
    },
    [roundNumber, startFreshRound]
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || rulesOpen || oracleOpen) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (e.code === 'Space') {
        if (result !== null) {
          e.preventDefault()
          handleNextRound()
        }
        return
      }

      if (result === null && e.key >= '1' && e.key <= '9') {
        const idx = Number.parseInt(e.key, 10) - 1
        if (idx >= 0 && idx < moves.length) handleSelectMove(idx)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    handleNextRound,
    handleSelectMove,
    moves.length,
    oracleOpen,
    result,
    rulesOpen,
    settingsOpen,
  ])

  const n = moves.length
  const isRevealed = result !== null

  const hoveredMove = hoveredIndex !== null ? moves[hoveredIndex] : null
  const hoveredBeats =
    hoveredIndex !== null ? getMovesBeatenBy(moves, hoveredIndex) : []
  const hoveredBeatsSet = new Set(hoveredBeats.map((m) => m.id))
  const hoveredCountersSet =
    hoveredIndex !== null
      ? new Set(getMovesThatBeat(moves, hoveredIndex).map((m) => m.id))
      : new Set<string>()

  const playerDisplayMove =
    isRevealed && playerIndex !== null ? moves[playerIndex] : null
  const computerDisplayMove =
    isRevealed && commitment ? moves[commitment.computerIndex] : null

  const fillerCount = (3 - (n % 3)) % 3

  const outcomeTagStyle = !isRevealed
    ? 'bg-paper-alt text-ink-muted'
    : result.outcome === 'win'
      ? 'bg-forest-soft text-forest'
      : result.outcome === 'lose'
        ? 'bg-vermilion-soft text-vermilion'
        : 'bg-paper-alt text-ink'

  const outcomeTagLabel = !isRevealed
    ? 'Ready'
    : result.outcome === 'win'
      ? 'Win'
      : result.outcome === 'lose'
        ? 'Loss'
        : 'Draw'

  const outcomeHeadline = !isRevealed
    ? `Pick your move (1–${Math.min(n, 9)})`
    : result.headline

  return (
    <div className="min-h-screen flex flex-col max-w-[1280px] mx-auto px-6 md:px-10 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule-strong">
        <div className="flex items-baseline gap-3">
          <h1 className="font-sans font-semibold text-[26px] leading-[30px] tracking-[-0.02em] text-ink">
            Clash Arena
          </h1>
          <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-rule text-ink-muted">
            {n} moves
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[12px] tabular-nums text-ink-muted">
            ROUND{' '}
            <strong className="text-ink font-medium">
              {String(roundNumber).padStart(2, '0')}
            </strong>
          </span>

          <span className="text-rule hidden sm:inline">/</span>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="px-3 py-1.5 border border-rule text-[12px] font-medium text-ink hover:border-ink hover:bg-paper-alt active:translate-y-px transition cursor-pointer"
            >
              Rules
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-3 py-1.5 border border-rule-strong text-[12px] font-medium text-ink hover:bg-ink hover:text-paper active:translate-y-px transition cursor-pointer"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setOracleOpen((o) => !o)}
              className={`px-3 py-1.5 border text-[12px] font-medium active:translate-y-px transition cursor-pointer ${
                oracleOpen
                  ? 'border-ink bg-ink text-paper'
                  : 'border-vermilion text-vermilion hover:bg-vermilion hover:text-paper'
              }`}
            >
              Oracle
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <section className="lg:col-span-7 lg:pr-8 py-6 flex flex-col gap-6">
          <div className="flex flex-col gap-4 pb-6 border-b border-rule">
            <div className="grid grid-cols-11 items-center gap-3">
              <div
                key={isRevealed ? `p-${roundNumber}` : 'p-idle'}
                className={`col-span-5 flex flex-col min-w-0 pl-3 border-l-2 ${
                  isRevealed ? 'animate-reveal' : ''
                } ${
                  isRevealed && result.outcome === 'win'
                    ? 'border-forest'
                    : 'border-rule-strong'
                }`}
              >
                <span className="font-sans text-[11px] uppercase tracking-wider text-ink-muted">
                  You
                </span>
                <span className="font-sans font-semibold text-[24px] sm:text-[28px] leading-[32px] tracking-[-0.015em] text-ink truncate">
                  {playerDisplayMove ? playerDisplayMove.name : '—'}
                </span>
              </div>

              <div className="col-span-1 flex justify-center">
                <span className="font-sans text-[12px] text-ink-muted">vs</span>
              </div>

              <div
                key={isRevealed ? `c-${roundNumber}` : `c-wait-${roundNumber}`}
                className={`col-span-5 flex flex-col items-end text-right min-w-0 pr-3 border-r-2 ${
                  isRevealed ? 'animate-reveal' : ''
                } ${
                  isRevealed && result.outcome === 'lose'
                    ? 'border-vermilion'
                    : 'border-rule'
                }`}
              >
                <span className="font-sans text-[11px] uppercase tracking-wider text-ink-muted">
                  House
                </span>
                <span className="font-sans font-semibold text-[24px] sm:text-[28px] leading-[32px] tracking-[-0.015em] text-ink truncate">
                  {computerDisplayMove ? computerDisplayMove.name : 'Sealed'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div
                key={isRevealed ? `res-${roundNumber}` : 'res-wait'}
                className={`flex items-center gap-3 min-w-0 ${isRevealed ? 'animate-reveal' : ''}`}
              >
                <span
                  className={`font-sans text-[12px] uppercase px-2 py-0.5 font-semibold shrink-0 ${outcomeTagStyle}`}
                >
                  {outcomeTagLabel}
                </span>
                <p className="font-sans font-semibold text-[22px] sm:text-[26px] leading-[30px] tracking-[-0.015em] text-ink truncate">
                  {outcomeHeadline}
                </p>
              </div>

              {isRevealed && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setWhyOpen((open) => !open)}
                    aria-expanded={whyOpen}
                    className={`px-3.5 py-2 border font-sans text-[13px] font-medium active:translate-y-px transition cursor-pointer ${
                      whyOpen
                        ? 'border-ink bg-paper-alt text-ink'
                        : 'border-rule-strong text-ink-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    {whyOpen ? 'Hide why' : 'Why?'}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-ink text-paper font-sans text-[13px] font-medium hover:bg-vermilion active:translate-y-px transition cursor-pointer"
                  >
                    <span>Next round</span>
                    <span className="text-[11px] opacity-65">(Space)</span>
                  </button>
                </div>
              )}
            </div>

            {isRevealed && whyOpen && (
              <WhyPanel
                moves={moves}
                result={result}
                onOpenRules={() => setRulesOpen(true)}
                onOpenOracle={() => setOracleOpen(true)}
              />
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-sans text-[13px] font-semibold uppercase tracking-wider text-ink">
                {isRevealed ? 'Board' : 'Choose a move'}
              </h2>
              <p className="font-sans text-[12px] text-ink-muted truncate max-w-full">
                {hoveredMove ? (
                  <>
                    <strong className="text-ink font-medium">{hoveredMove.name}</strong>{' '}
                    beats:{' '}
                    <span className="text-forest">
                      {hoveredBeats.map((m) => m.name).join(', ')}
                    </span>
                  </>
                ) : (
                  `Keys 1–${Math.min(n, 9)} · Hover to preview`
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-rule border border-rule">
              {moves.map((move, index) => {
                const tierLabel = PANTHEON_LABELS[getPantheon(move.name)]
                const isSelected = isRevealed && playerIndex === index
                const isHousePick =
                  isRevealed && commitment?.computerIndex === index && !isSelected
                const isBeatenHover =
                  hoveredIndex !== null &&
                  hoveredIndex !== index &&
                  hoveredBeatsSet.has(move.id)
                const isCounterHover =
                  hoveredIndex !== null &&
                  hoveredIndex !== index &&
                  hoveredCountersSet.has(move.id)

                return (
                  <button
                    key={move.id}
                    type="button"
                    disabled={isRevealed}
                    onClick={() => handleSelectMove(index)}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() =>
                      setHoveredIndex((prev) => (prev === index ? null : prev))
                    }
                    className={`relative p-4 min-h-[88px] flex flex-col justify-between gap-4 text-left transition-colors ${
                      isSelected
                        ? 'bg-ink text-paper'
                        : isHousePick
                          ? 'bg-paper-alt text-ink'
                          : isRevealed
                            ? 'bg-paper-well text-ink opacity-75'
                            : 'bg-paper-well hover:bg-paper-alt active:bg-paper text-ink cursor-pointer'
                    } ${isRevealed ? 'cursor-default' : ''}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`font-mono text-[12px] tabular-nums ${
                          isSelected ? 'text-paper-alt' : 'text-ink-muted'
                        }`}
                      >
                        {index + 1}
                      </span>

                      {isBeatenHover && (
                        <span className="font-mono text-[11px] uppercase text-forest">
                          Beats
                        </span>
                      )}
                      {isCounterHover && (
                        <span className="font-mono text-[11px] uppercase text-vermilion">
                          Loses
                        </span>
                      )}
                      {isHousePick && !isBeatenHover && !isCounterHover && (
                        <span className="font-mono text-[11px] uppercase text-vermilion">
                          House
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-2 w-full min-w-0">
                      <span
                        className={`font-sans text-[15px] font-semibold truncate ${
                          isSelected ? 'text-paper' : 'text-ink'
                        }`}
                      >
                        {move.name}
                      </span>
                      <span
                        className={`font-mono text-[11px] shrink-0 ${
                          isSelected ? 'text-paper-alt' : 'text-ink-muted'
                        }`}
                      >
                        {isSelected ? 'Picked' : tierLabel}
                      </span>
                    </div>
                  </button>
                )
              })}

              {Array.from({ length: fillerCount }).map((_, idx) => (
                <div
                  key={`filler-${idx}`}
                  aria-hidden="true"
                  className="hidden sm:block hatch-cell"
                />
              ))}
            </div>
          </div>
        </section>

        <FairnessPanel commitment={commitment} isRevealed={isRevealed} />
      </main>

      <SettingsModal
        open={settingsOpen}
        moves={moves}
        onClose={() => setSettingsOpen(false)}
        onApply={handleApplySettings}
      />

      <RulesModal
        open={rulesOpen}
        moves={moves}
        onClose={() => setRulesOpen(false)}
      />

      <OracleBot
        open={oracleOpen}
        moves={moves}
        currentHmac={commitment?.hmac}
        roundNumber={roundNumber}
        onClose={() => setOracleOpen(false)}
      />
    </div>
  )
}
