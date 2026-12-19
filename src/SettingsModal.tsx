import { useEffect, useState } from 'react'
import { beatsOf, isValidOddCount, pickMythNames } from './game'

interface Props {
  open: boolean
  moves: string[]
  onClose: () => void
  onApply: (moves: string[]) => void
}

export function SettingsModal({ open, moves, onClose, onApply }: Props) {
  const [draft, setDraft] = useState<string[]>(moves)
  const [countStr, setCountStr] = useState(String(moves.length))
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [countErr, setCountErr] = useState('')

  useEffect(() => {
    if (open) {
      setDraft([...moves])
      setCountStr(String(moves.length))
      setCountErr('')
    }
  }, [open, moves])

  if (!open) return null

  const resize = (target: number) => {
    if (!isValidOddCount(target) || target > 99) return
    setDraft((prev) =>
      target <= prev.length
        ? prev.slice(0, target)
        : [...prev, ...pickMythNames(target - prev.length, prev)]
    )
    setCountStr(String(target))
    setCountErr('')
  }

  const onDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) return
    setDraft((prev) => {
      const next = [...prev]
      const [moved] = next.splice(dragIdx, 1)
      next.splice(targetIdx, 0, moved)
      return next
    })
    setDragIdx(null)
  }

  const normalized = draft.map((m) => m.trim().toLowerCase())
  const hasInvalid =
    draft.some((m) => !m.trim()) || new Set(normalized).size !== draft.length

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] flex flex-col border border-rule-strong bg-paper"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-rule-strong">
          <h2 className="text-[18px] font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 border border-rule text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-rule bg-paper-well space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] uppercase text-ink-muted">Moves</span>
            <button
              type="button"
              disabled={draft.length <= 3}
              onClick={() => resize(draft.length - 2)}
              className="px-2.5 py-1 border border-rule bg-paper font-mono text-[12px] hover:border-ink disabled:opacity-35 cursor-pointer"
            >
              -2
            </button>
            <input
              type="number"
              min={3}
              max={99}
              step={2}
              value={countStr}
              onChange={(e) => {
                setCountStr(e.target.value)
                const n = Number.parseInt(e.target.value, 10)
                if (!isValidOddCount(n) || n > 99) {
                  setCountErr('Enter an odd number from 3 to 99.')
                } else {
                  resize(n)
                }
              }}
              className="w-16 text-center border border-rule-strong bg-paper py-1 font-mono text-[13px] focus:border-ink focus:outline-none"
            />
            <button
              type="button"
              disabled={draft.length >= 99}
              onClick={() => resize(draft.length + 2)}
              className="px-2.5 py-1 border border-rule-strong bg-paper font-mono text-[12px] hover:bg-ink hover:text-paper disabled:opacity-35 cursor-pointer"
            >
              +2
            </button>
          </div>
          {countErr && <p className="text-[12px] text-vermilion">{countErr}</p>}
          <p className="text-[12px] text-ink-muted">
            Drag rows to reorder. Each move beats the {(draft.length - 1) / 2} above it (wrapping around).
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
          {draft.map((name, i) => (
            <div
              key={i}
              draggable
              onDragStart={() => setDragIdx(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(i)}
              onDragEnd={() => setDragIdx(null)}
              className="flex items-center gap-3 border border-rule bg-paper-well px-3 py-2 cursor-grab active:cursor-grabbing"
            >
              <span className="font-mono text-[13px] text-ink-muted select-none">≡</span>
              <span className="w-5 font-mono text-[12px] text-ink-muted">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <input
                  value={name}
                  maxLength={32}
                  onChange={(e) =>
                    setDraft((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))
                  }
                  className="w-full bg-paper border border-rule px-2.5 py-1 text-[14px] focus:border-ink focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-ink-muted truncate">
                  <span className="text-forest">Beats:</span> {beatsOf(draft, i).join(', ')}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-rule flex items-center justify-between gap-3">
          <span className="text-[12px] text-vermilion">
            {hasInvalid ? 'Names must be non-empty and unique.' : ''}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 border border-rule text-[13px] text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={hasInvalid || !isValidOddCount(draft.length)}
              onClick={() => {
                onApply(draft.map((m) => m.trim()))
                onClose()
              }}
              className="px-4 py-1.5 bg-ink text-paper text-[13px] font-medium hover:bg-vermilion disabled:opacity-35 cursor-pointer"
            >
              {`Apply (${draft.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
