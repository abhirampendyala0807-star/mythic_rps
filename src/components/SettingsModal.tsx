import { useEffect, useState } from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, X } from 'lucide-react'
import { pickMythNames } from '../game/myths'
import {
  isOddAtLeastThree,
  movesBeatenBy,
  winReach,
  type Move,
} from '../game/rules'

interface Props {
  open: boolean
  moves: Move[]
  onClose: () => void
  onApply: (next: Move[]) => void
}

function SortableRow({
  move,
  index,
  beats,
  invalid,
  onRename,
}: {
  move: Move
  index: number
  beats: string
  invalid: boolean
  onRename: (id: string, name: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: move.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 border px-3 py-2 ${
        isDragging
          ? 'z-30 border-ink bg-paper-alt'
          : invalid
            ? 'border-vermilion bg-vermilion-soft/50'
            : 'border-rule bg-paper-well'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="touch-none cursor-grab active:cursor-grabbing p-1 text-ink-muted hover:text-ink"
        aria-label={`Reorder ${move.name}`}
      >
        <GripVertical className="w-4 h-4" />
      </button>

      <span className="w-6 font-mono text-[12px] text-ink-muted text-center">
        {index + 1}
      </span>

      <div className="flex-1 min-w-0">
        <input
          value={move.name}
          onChange={(e) => onRename(move.id, e.target.value)}
          maxLength={32}
          className="w-full bg-paper border border-rule px-2.5 py-1 text-[14px] font-medium focus:border-ink focus:outline-none"
        />
        <p className="mt-1 text-[11px] text-ink-muted truncate">
          <span className="text-forest">Beats:</span> {beats}
        </p>
      </div>
    </div>
  )
}

export function SettingsModal({ open, moves, onClose, onApply }: Props) {
  const [draft, setDraft] = useState<Move[]>(moves)
  const [countStr, setCountStr] = useState(String(moves.length))
  const [countErr, setCountErr] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setDraft(moves.map((m) => ({ ...m })))
      setCountStr(String(moves.length))
      setCountErr(null)
    }
  }, [open, moves])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  if (!open) return null

  const resize = (target: number) => {
    if (!isOddAtLeastThree(target)) return
    setDraft((prev) => {
      if (target <= prev.length) return prev.slice(0, target)
      const added = pickMythNames(target - prev.length, prev.map((m) => m.name))
      return [
        ...prev,
        ...added.map((name) => ({ id: crypto.randomUUID(), name })),
      ]
    })
    setCountStr(String(target))
    setCountErr(null)
  }

  const onCountInput = (raw: string) => {
    setCountStr(raw)
    const n = Number.parseInt(raw, 10)
    if (!isOddAtLeastThree(n) || n > 99) {
      setCountErr('Must be an odd number from 3 to 99.')
      return
    }
    resize(n)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    setDraft((prev) =>
      arrayMove(
        prev,
        prev.findIndex((m) => m.id === active.id),
        prev.findIndex((m) => m.id === over.id)
      )
    )
  }

  const nameCounts = new Map<string, number>()
  for (const m of draft) {
    const key = m.name.trim().toLowerCase()
    if (key) nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
  }
  const invalidIds = new Set(
    draft
      .filter((m) => {
        const key = m.name.trim().toLowerCase()
        return !key || (nameCounts.get(key) ?? 0) > 1
      })
      .map((m) => m.id)
  )

  const canApply = invalidIds.size === 0 && isOddAtLeastThree(draft.length)
  const reach = winReach(draft.length)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col border border-rule-strong bg-paper"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-rule-strong">
          <h2 className="text-[18px] font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-rule text-ink-muted hover:border-ink hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-rule bg-paper-well space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] uppercase text-ink-muted mr-1">
              Moves
            </span>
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
              onChange={(e) => onCountInput(e.target.value)}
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
            Drag to reorder. Each move beats the {reach} above it (wrapping around) and loses to the {reach} below.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={draft.map((m) => m.id)}
              strategy={verticalListSortingStrategy}
            >
              {draft.map((move, i) => {
                const beaten = movesBeatenBy(draft, i).map((m) => m.name || '…')
                const preview =
                  beaten.length <= 4
                    ? beaten.join(', ')
                    : `${beaten.slice(0, 3).join(', ')} +${beaten.length - 3}`
                return (
                  <SortableRow
                    key={move.id}
                    move={move}
                    index={i}
                    beats={preview}
                    invalid={invalidIds.has(move.id)}
                    onRename={(id, name) =>
                      setDraft((prev) =>
                        prev.map((m) => (m.id === id ? { ...m, name } : m))
                      )
                    }
                  />
                )
              })}
            </SortableContext>
          </DndContext>
        </div>

        <div className="px-5 py-3.5 border-t border-rule flex items-center justify-between gap-3">
          <span className="text-[12px] text-vermilion">
            {invalidIds.size > 0 ? 'All move names must be non-empty and unique.' : ''}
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
              disabled={!canApply}
              onClick={() => {
                onApply(draft.map((m) => ({ ...m, name: m.name.trim() })))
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
