import { useState } from 'react'
import { X } from 'lucide-react'
import {
  evaluateMatchup,
  findNonTransitiveCycle,
  getMovesBeatenBy,
  getMovesThatBeat,
  type MoveItem,
} from '../engine/gameRules'

interface RulesModalProps {
  open: boolean
  moves: MoveItem[]
  onClose: () => void
}

export function RulesModal({ open, moves, onClose }: RulesModalProps) {
  const [tab, setTab] = useState<'ring' | 'matrix'>('ring')
  const [selectedIndex, setSelectedIndex] = useState<number>(0)

  if (!open) return null

  const n = moves.length
  const k = Math.floor((n - 1) / 2)
  const safeIdx = Math.min(selectedIndex, n - 1)
  const selectedMove = moves[safeIdx]
  const beats = getMovesBeatenBy(moves, safeIdx)
  const beatenBy = getMovesThatBeat(moves, safeIdx)
  const [cycleA, cycleB, cycleC] = findNonTransitiveCycle(moves, safeIdx)

  const size = 380
  const cx = size / 2
  const cy = size / 2
  const radius = n > 9 ? 142 : 128

  const coords = moves.map((_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    return {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    }
  })

  const beatsSet = new Set(beats.map((m) => m.id))
  const beatenBySet = new Set(beatenBy.map((m) => m.id))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Arena Rules"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col border border-rule-strong bg-paper"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-rule-strong">
          <div>
            <h2 className="font-sans text-[20px] font-semibold tracking-tight text-ink">
              Non-Transitive Rules
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5">
              {n} moves active · Each beats the {k} move{k === 1 ? '' : 's'} behind it in order and loses to the {k} ahead.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-rule text-ink-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
            aria-label="Close rules"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-rule bg-paper-well">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('ring')}
              className={`px-3 py-1 text-[12px] font-medium border transition-colors cursor-pointer ${
                tab === 'ring'
                  ? 'border-ink bg-ink text-paper'
                  : 'border-rule text-ink-muted hover:border-ink hover:text-ink'
              }`}
            >
              Cyclic ring
            </button>
            <button
              type="button"
              onClick={() => setTab('matrix')}
              className={`px-3 py-1 text-[12px] font-medium border transition-colors cursor-pointer ${
                tab === 'matrix'
                  ? 'border-ink bg-ink text-paper'
                  : 'border-rule text-ink-muted hover:border-ink hover:text-ink'
              }`}
            >
              Matchup table
            </button>
          </div>

          <span className="font-mono text-[12px] text-ink-muted">
            Loop: <strong className="text-ink">{cycleA.name}</strong> &gt;{' '}
            <strong className="text-ink">{cycleB.name}</strong> &gt;{' '}
            <strong className="text-ink">{cycleC.name}</strong> &gt;{' '}
            <strong className="text-ink">{cycleA.name}</strong>
          </span>
        </div>

        <div className="overflow-y-auto p-6">
          {tab === 'ring' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 flex justify-center">
                <svg
                  viewBox={`0 0 ${size} ${size}`}
                  className="w-full max-w-[380px] h-auto select-none"
                >
                  <defs>
                    <marker
                      id="arrow-win"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#52B788" />
                    </marker>
                    <marker
                      id="arrow-lose"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#E5634D" />
                    </marker>
                  </defs>

                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke="#2E2D2A"
                    strokeDasharray="3 4"
                    strokeWidth="1.2"
                  />

                  {n <= 9 &&
                    moves.map((_, i) =>
                      getMovesBeatenBy(moves, i).map((victim) => {
                        const j = moves.findIndex((m) => m.id === victim.id)
                        if (i === safeIdx || j === safeIdx) return null
                        return (
                          <line
                            key={`bg-${i}-${j}`}
                            x1={coords[i].x}
                            y1={coords[i].y}
                            x2={coords[j].x}
                            y2={coords[j].y}
                            stroke="#2E2D2A"
                            strokeWidth="0.9"
                          />
                        )
                      })
                    )}

                  {moves.map((other, j) => {
                    if (j === safeIdx) return null
                    const isWin = beatsSet.has(other.id)
                    const p1 = isWin ? coords[safeIdx] : coords[j]
                    const p2 = isWin ? coords[j] : coords[safeIdx]
                    const dx = p2.x - p1.x
                    const dy = p2.y - p1.y
                    const len = Math.hypot(dx, dy) || 1
                    const nodePad = n > 11 ? 18 : 26
                    const sx = p1.x + (dx / len) * nodePad
                    const sy = p1.y + (dy / len) * nodePad
                    const ex = p2.x - (dx / len) * (nodePad + 3)
                    const ey = p2.y - (dy / len) * (nodePad + 3)

                    return (
                      <line
                        key={`edge-${j}`}
                        x1={sx}
                        y1={sy}
                        x2={ex}
                        y2={ey}
                        stroke={isWin ? '#52B788' : '#E5634D'}
                        strokeWidth={isWin ? 2 : 1.6}
                        markerEnd={isWin ? 'url(#arrow-win)' : 'url(#arrow-lose)'}
                      />
                    )
                  })}

                  {moves.map((move, i) => {
                    const { x, y } = coords[i]
                    const isSelected = i === safeIdx
                    const isBeaten = beatsSet.has(move.id)
                    const isCounter = beatenBySet.has(move.id)
                    const nodeR = n > 13 ? 15 : n > 9 ? 19 : 23

                    const fill = isSelected
                      ? '#EAE8E1'
                      : isBeaten
                        ? '#182E23'
                        : isCounter
                          ? '#301A17'
                          : '#191917'
                    const stroke = isSelected
                      ? '#EAE8E1'
                      : isBeaten
                        ? '#52B788'
                        : isCounter
                          ? '#E5634D'
                          : '#52504A'
                    const textColor = isSelected ? '#141413' : '#EAE8E1'

                    const shortName =
                      move.name.length > 9 ? `${move.name.slice(0, 8)}…` : move.name

                    return (
                      <g
                        key={move.id}
                        transform={`translate(${x}, ${y})`}
                        onClick={() => setSelectedIndex(i)}
                        onMouseEnter={() => setSelectedIndex(i)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={nodeR}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isSelected ? 2 : 1.5}
                        />
                        <text
                          textAnchor="middle"
                          dy={n > 11 ? '0.35em' : '-0.15em'}
                          fill={textColor}
                          className="text-[10px] font-semibold pointer-events-none"
                        >
                          #{i + 1}
                        </text>
                        {n <= 11 && (
                          <text
                            textAnchor="middle"
                            dy="1.05em"
                            fill={textColor}
                            className="text-[9px] font-medium pointer-events-none"
                          >
                            {shortName}
                          </text>
                        )}
                      </g>
                    )
                  })}
                </svg>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="border border-rule-strong bg-paper-well p-4">
                  <div className="font-mono text-[11px] uppercase text-ink-muted">
                    Position #{safeIdx + 1} of {n}
                  </div>
                  <div className="font-sans text-[24px] font-semibold text-ink mt-1">
                    {selectedMove.name}
                  </div>
                  <p className="text-[12px] text-ink-muted mt-1">
                    Hover or click any node to inspect its matchups.
                  </p>
                </div>

                <div className="border border-rule p-3.5">
                  <div className="font-mono text-[11px] uppercase text-forest mb-2">
                    Beats ({beats.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {beats.map((m) => (
                      <span
                        key={m.id}
                        className="bg-forest-soft text-forest px-2 py-0.5 text-[12px] font-medium"
                      >
                        {m.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border border-rule p-3.5">
                  <div className="font-mono text-[11px] uppercase text-vermilion mb-2">
                    Loses to ({beatenBy.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {beatenBy.map((m) => (
                      <span
                        key={m.id}
                        className="bg-vermilion-soft text-vermilion px-2 py-0.5 text-[12px] font-medium"
                      >
                        {m.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto border border-rule">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-paper-well border-b border-rule">
                    <th className="p-2.5 font-semibold text-ink sticky left-0 bg-paper-well z-10 border-r border-rule">
                      You \ House
                    </th>
                    {moves.map((col, j) => (
                      <th
                        key={col.id}
                        className="p-2.5 font-medium text-ink-muted whitespace-nowrap text-center"
                      >
                        <span className="font-mono mr-1">{j + 1}</span>
                        {col.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {moves.map((row, i) => (
                    <tr key={row.id} className="border-b border-rule last:border-b-0">
                      <td className="p-2.5 font-medium text-ink whitespace-nowrap sticky left-0 bg-paper z-10 border-r border-rule">
                        <span className="font-mono text-ink-muted mr-1.5">{i + 1}</span>
                        {row.name}
                      </td>
                      {moves.map((col, j) => {
                        const res = evaluateMatchup(moves, i, j)
                        const cellClass =
                          res.outcome === 'win'
                            ? 'bg-forest-soft text-forest font-semibold'
                            : res.outcome === 'lose'
                              ? 'bg-vermilion-soft text-vermilion'
                              : 'bg-paper-alt text-ink-muted'
                        return (
                          <td
                            key={col.id}
                            className={`p-2 text-center font-mono text-[11px] whitespace-nowrap ${cellClass}`}
                          >
                            {res.outcome === 'win'
                              ? 'WIN'
                              : res.outcome === 'lose'
                                ? 'LOSS'
                                : 'DRAW'}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
