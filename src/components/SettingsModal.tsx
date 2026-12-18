import { useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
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
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, Dices, GripVertical, X } from 'lucide-react'
import { getPantheon, PANTHEON_LABELS, pickMythicNames } from '../data/myths'
import {
  DEFAULT_MOVES,
  createMoveId,
  getMovesBeatenBy,
  isValidMoveCount,
  type MoveItem,
} from '../engine/gameRules'

interface SettingsModalProps {
  open: boolean
  moves: MoveItem[]
  onClose: () => void
  onApply: (nextMoves: MoveItem[]) => void
}

interface SortableMoveRowProps {
  move: MoveItem
  index: number
  total: number
  beatsPreview: string
  hasError: boolean
  onRename: (id: string, name: string) => void
  onReroll: (id: string) => void
  onMoveStep: (index: number, delta: -1 | 1) => void
}

function SortableMoveRow({
  move,
  index,
  total,
  beatsPreview,
  hasError,
  onRename,
  onReroll,
  onMoveStep,
}: SortableMoveRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: move.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const pantheonLabel = PANTHEON_LABELS[getPantheon(move.name)]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 border px-3 py-2.5 transition-colors ${
        isDragging
          ? 'z-30 border-ink bg-paper-alt'
          : hasError
            ? 'border-vermilion bg-vermilion-soft/50'
            : 'border-rule bg-paper-well hover:border-rule-strong'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="touch-none cursor-grab active:cursor-grabbing p-1 text-ink-muted hover:text-ink transition-colors"
        aria-label={`Drag to reorder ${move.name || `move ${index + 1}`}`}
        title="Drag to reorder"
      >
        <GripVertical className="w-4 h-4" />
      </button>

      <span className="shrink-0 w-6 font-mono text-[12px] tabular-nums text-ink-muted text-center">
        {String(index + 1).padStart(2, '0')}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={move.name}
            onChange={(e) => onRename(move.id, e.target.value)}
            maxLength={32}
            placeholder="Move name…"
            aria-label={`Move ${index + 1} name`}
            className="w-full bg-paper border border-rule px-2.5 py-1 text-[14px] font-medium text-ink placeholder:text-ink-muted/50 focus:border-ink focus:outline-none"
          />
          <span className="hidden sm:inline-block shrink-0 font-mono text-[11px] uppercase px-2 py-0.5 border border-rule text-ink-muted">
            {pantheonLabel}
          </span>
        </div>
        <div className="mt-1 font-sans text-[12px] text-ink-muted truncate">
          <span className="text-forest">Beats:</span> {beatsPreview}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onReroll(move.id)}
          className="p-1.5 border border-rule text-ink-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
          title="Reroll mythological name"
          aria-label={`Reroll name for ${move.name}`}
        >
          <Dices className="w-3.5 h-3.5" />
        </button>
        <div className="flex flex-col border border-rule divide-y divide-rule">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMoveStep(index, -1)}
            className="p-0.5 text-ink-muted hover:text-ink disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
            aria-label={`Move ${move.name} up`}
            title="Move up"
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMoveStep(index, 1)}
            className="p-0.5 text-ink-muted hover:text-ink disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
            aria-label={`Move ${move.name} down`}
            title="Move down"
          >
            <ArrowDown className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function SettingsModal({
  open,
  moves,
  onClose,
  onApply,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<MoveItem[]>(moves)
  const [countInput, setCountInput] = useState<string>(String(moves.length))
  const [countError, setCountError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setDraft(moves.map((m) => ({ ...m })))
      setCountInput(String(moves.length))
      setCountError(null)
    }
  }, [open, moves])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const resizeDraft = (targetCount: number) => {
    if (!isValidMoveCount(targetCount)) return
    setDraft((prev) => {
      if (targetCount === prev.length) return prev
      if (targetCount < prev.length) return prev.slice(0, targetCount)

      const needed = targetCount - prev.length
      const freshNames = pickMythicNames(needed, prev.map((m) => m.name))
      return [
        ...prev,
        ...freshNames.map((name) => ({ id: createMoveId(), name })),
      ]
    })
    setCountInput(String(targetCount))
    setCountError(null)
  }

  const handleCountInputChange = (raw: string) => {
    setCountInput(raw)
    const parsed = Number.parseInt(raw, 10)
    if (!raw.trim() || Number.isNaN(parsed)) {
      setCountError('Enter an odd integer ≥ 3.')
      return
    }
    if (parsed < 3) {
      setCountError('Minimum 3 moves required.')
      return
    }
    if (parsed > 99) {
      setCountError('Maximum 99 moves supported.')
      return
    }
    if (parsed % 2 === 0) {
      setCountError(`Must be an odd number (e.g. ${parsed + 1}) so wins and losses stay balanced.`)
      return
    }
    resizeDraft(parsed)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setDraft((prev) => {
        const oldIdx = prev.findIndex((m) => m.id === active.id)
        const newIdx = prev.findIndex((m) => m.id === over.id)
        return arrayMove(prev, oldIdx, newIdx)
      })
    }
  }

  const handleMoveStep = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta
    if (nextIdx < 0 || nextIdx >= draft.length) return
    setDraft((prev) => arrayMove(prev, index, nextIdx))
  }

  const handleRename = (id: string, name: string) => {
    setDraft((prev) => prev.map((m) => (m.id === id ? { ...m, name } : m)))
  }

  const handleRerollOne = (id: string) => {
    setDraft((prev) => {
      const [fresh] = pickMythicNames(1, prev.map((m) => m.name))
      return prev.map((m) => (m.id === id ? { ...m, name: fresh } : m))
    })
  }

  const handleFillAllMythic = () => {
    const freshNames = pickMythicNames(draft.length, [])
    setDraft((prev) => prev.map((m, idx) => ({ ...m, name: freshNames[idx] })))
  }

  const handleResetClassic = () => {
    setDraft(DEFAULT_MOVES.map((m) => ({ ...m })))
    setCountInput('3')
    setCountError(null)
  }

  const validation = useMemo(() => {
    const invalidIds = new Set<string>()
    const counts = new Map<string, number>()

    for (const m of draft) {
      const key = m.name.trim().toLowerCase()
      if (!key) invalidIds.add(m.id)
      else counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    for (const m of draft) {
      const key = m.name.trim().toLowerCase()
      if (key && (counts.get(key) ?? 0) > 1) invalidIds.add(m.id)
    }

    let message: string | null = null
    if (draft.some((m) => !m.name.trim())) {
      message = 'Every move needs a name.'
    } else if (invalidIds.size > 0) {
      message = 'Move names must be unique.'
    } else if (!isValidMoveCount(draft.length)) {
      message = 'Move count must be an odd number ≥ 3.'
    }

    return {
      invalidIds,
      message,
      ok: invalidIds.size === 0 && isValidMoveCount(draft.length),
    }
  }, [draft])

  if (!open) return null

  const n = draft.length
  const k = Math.floor((n - 1) / 2)
  const parsedCount = Number.parseInt(countInput, 10)
  const canSnapOdd =
    Number.isFinite(parsedCount) &&
    parsedCount >= 3 &&
    parsedCount < 99 &&
    parsedCount % 2 === 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Arena Settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col border border-rule-strong bg-paper"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-rule-strong">
          <div>
            <h2 className="font-sans text-[20px] font-semibold tracking-tight text-ink">
              Settings
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Arbitrary odd move count (≥ 3) · Drag-and-drop to change what beats what.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-rule text-ink-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 border-b border-rule bg-paper-well space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[12px] uppercase text-ink-muted">
                Moves
              </span>
              <button
                type="button"
                disabled={n <= 3}
                onClick={() => resizeDraft(Math.max(3, n - 2))}
                className="px-2.5 py-1 border border-rule bg-paper text-[12px] font-mono text-ink hover:border-ink disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                -2
              </button>

              <input
                type="number"
                min={3}
                max={99}
                step={2}
                value={countInput}
                onChange={(e) => handleCountInputChange(e.target.value)}
                aria-label="Number of moves"
                className="w-16 text-center border border-rule-strong bg-paper py-1 font-mono text-[14px] font-medium text-ink focus:border-ink focus:outline-none"
              />

              <button
                type="button"
                disabled={n >= 99}
                onClick={() => resizeDraft(Math.min(99, n + 2))}
                className="px-2.5 py-1 border border-rule-strong bg-paper text-[12px] font-mono text-ink hover:bg-ink hover:text-paper disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                +2
              </button>

              <div className="hidden sm:flex items-center gap-1 ml-2 pl-3 border-l border-rule">
                {[3, 5, 7, 9].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => resizeDraft(preset)}
                    className={`px-2 py-1 font-mono text-[12px] border transition-colors cursor-pointer ${
                      n === preset
                        ? 'border-ink bg-ink text-paper'
                        : 'border-rule text-ink-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFillAllMythic}
                className="px-3 py-1.5 border border-rule text-[12px] font-medium text-ink hover:border-ink hover:bg-paper-alt transition-colors cursor-pointer"
                title="Replace all moves with random Greek, Egyptian, Nordic, and Roman myths"
              >
                Mythic shuffle
              </button>
              <button
                type="button"
                onClick={handleResetClassic}
                className="px-3 py-1.5 border border-rule text-[12px] font-medium text-ink-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
              >
                Classic 3
              </button>
            </div>
          </div>

          {countError && (
            <div className="flex items-center justify-between gap-2 border border-vermilion bg-vermilion-soft px-3 py-2 text-[12px] text-vermilion">
              <span>{countError}</span>
              {canSnapOdd && (
                <button
                  type="button"
                  onClick={() => resizeDraft(parsedCount + 1)}
                  className="px-2 py-0.5 bg-vermilion text-paper font-medium cursor-pointer"
                >
                  Use {parsedCount + 1}
                </button>
              )}
            </div>
          )}

          <p className="text-[12px] text-ink-muted">
            <strong className="text-ink font-medium">Order rule:</strong> Each move beats the{' '}
            <strong className="text-ink">{k}</strong> move{k === 1 ? '' : 's'} above it (wrapping around) and loses to the{' '}
            <strong className="text-ink">{k}</strong> below it. Added moves pick from Greek, Egyptian, Nordic &amp; Roman myths.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={draft.map((m) => m.id)}
              strategy={verticalListSortingStrategy}
            >
              {draft.map((move, index) => {
                const beaten = getMovesBeatenBy(draft, index)
                const previewNames =
                  beaten.length <= 4
                    ? beaten.map((b) => b.name || '…').join(', ')
                    : `${beaten
                        .slice(0, 3)
                        .map((b) => b.name || '…')
                        .join(', ')} +${beaten.length - 3} more`

                return (
                  <SortableMoveRow
                    key={move.id}
                    move={move}
                    index={index}
                    total={draft.length}
                    beatsPreview={previewNames}
                    hasError={validation.invalidIds.has(move.id)}
                    onRename={handleRename}
                    onReroll={handleRerollOne}
                    onMoveStep={handleMoveStep}
                  />
                )
              })}
            </SortableContext>
          </DndContext>
        </div>

        <div className="px-6 py-4 border-t border-rule flex flex-wrap items-center justify-between gap-3">
          <span className={`text-[12px] ${validation.message ? 'text-vermilion' : 'text-ink-muted'}`}>
            {validation.message ?? 'Applying seals a fresh HMAC-SHA256 round.'}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-rule text-[13px] font-medium text-ink-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!validation.ok}
              onClick={() => {
                if (!validation.ok) return
                onApply(draft.map((m) => ({ ...m, name: m.name.trim() })))
                onClose()
              }}
              className="px-4 py-2 bg-ink text-paper text-[13px] font-medium hover:bg-vermilion disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {`Apply (${n} moves)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
