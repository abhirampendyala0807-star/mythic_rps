import {
  getCyclicStepPath,
  getMovesBeatenBy,
  getMovesThatBeat,
  type MatchupResult,
  type MoveItem,
} from '../engine/gameRules'

interface WhyPanelProps {
  moves: MoveItem[]
  result: MatchupResult
  onOpenRules: () => void
  onOpenOracle: () => void
}

export function WhyPanel({
  moves,
  result,
  onOpenRules,
  onOpenOracle,
}: WhyPanelProps) {
  const n = moves.length
  const k = result.halfWindow
  const isDraw = result.outcome === 'draw'

  const winnerIndex =
    result.outcome === 'win' ? result.playerIndex : result.computerIndex
  const loserIndex =
    result.outcome === 'win' ? result.computerIndex : result.playerIndex
  const winnerMove = moves[winnerIndex]
  const loserMove = moves[loserIndex]

  const pathSteps = isDraw
    ? []
    : getCyclicStepPath(moves, loserIndex, winnerIndex)
  const drawBeats = isDraw ? getMovesBeatenBy(moves, result.playerIndex) : []
  const drawCounters = isDraw ? getMovesThatBeat(moves, result.playerIndex) : []

  const headingLabel =
    result.outcome === 'win'
      ? 'Why you won'
      : result.outcome === 'lose'
        ? 'Why you lost'
        : 'Why it drew'

  const headingColor =
    result.outcome === 'win'
      ? 'text-forest'
      : result.outcome === 'lose'
        ? 'text-vermilion'
        : 'text-ink'

  return (
    <div className="animate-reveal mt-1 border border-rule-strong bg-paper-well p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className={`font-mono text-[11px] uppercase font-medium ${headingColor}`}>
          {headingLabel}
        </span>
        <span className="font-mono text-[11px] text-ink-muted">
          {n}-move ring · reach {k}
        </span>
      </div>

      {isDraw ? (
        <div className="space-y-2.5 text-[13px] leading-[19px] text-ink-muted">
          <p>
            Both sides played{' '}
            <strong className="text-ink font-semibold">
              #{result.playerIndex + 1} {result.playerMove.name}
            </strong>
            . Identical moves cancel out (distance{' '}
            <strong className="text-ink font-mono">0</strong>).
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[12px] pt-1 border-t border-rule">
            <span>
              <span className="text-forest">Beats {result.playerMove.name}:</span>{' '}
              <span className="text-ink">
                {drawCounters.map((m) => m.name).join(', ')}
              </span>
            </span>
            <span>
              <span className="text-ink-muted">{result.playerMove.name} beats:</span>{' '}
              <span className="text-ink">
                {drawBeats.map((m) => m.name).join(', ')}
              </span>
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-[13px] leading-[19px] text-ink-muted">
          <p>
            Each move beats the <strong className="text-ink">{k}</strong> behind it
            in the ring.{' '}
            <strong className="text-ink font-semibold">
              #{winnerIndex + 1} {winnerMove.name}
            </strong>{' '}
            is <strong className="text-ink font-mono">+{result.cyclicDistance}</strong>{' '}
            step{result.cyclicDistance === 1 ? '' : 's'} ahead of{' '}
            <strong className="text-ink font-semibold">
              #{loserIndex + 1} {loserMove.name}
            </strong>
            , so{' '}
            <strong className={headingColor}>
              {winnerMove.name} beats {loserMove.name}
            </strong>
            .
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-rule font-mono text-[11px]">
            {pathSteps.map((step, idx) => {
              const isStart = idx === 0
              const isEnd = idx === pathSteps.length - 1
              return (
                <span
                  key={`${step.move.id}-${idx}`}
                  className="inline-flex items-center gap-1.5"
                >
                  {idx > 0 && (
                    <span className="text-ink-muted">
                      {step.wrappedBefore ? '↻ →' : '→'}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 border ${
                      isEnd
                        ? result.outcome === 'win'
                          ? 'border-forest bg-forest-soft text-forest font-semibold'
                          : 'border-vermilion bg-vermilion-soft text-vermilion font-semibold'
                        : isStart
                          ? 'border-rule-strong bg-paper text-ink'
                          : 'border-rule bg-paper text-ink-muted'
                    }`}
                  >
                    #{step.index + 1} {step.move.name}
                  </span>
                </span>
              )
            })}
            <span className="ml-auto text-ink-muted">
              +{result.cyclicDistance} ≤ {k}
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-4 pt-2 border-t border-rule text-[12px]">
        <button
          type="button"
          onClick={onOpenRules}
          className="font-mono text-[12px] text-ink underline underline-offset-2 hover:text-vermilion transition-colors cursor-pointer"
        >
          View ring
        </button>
        <button
          type="button"
          onClick={onOpenOracle}
          className="font-mono text-[12px] text-vermilion underline underline-offset-2 hover:text-ink transition-colors cursor-pointer"
        >
          Ask Oracle
        </button>
      </div>
    </div>
  )
}
