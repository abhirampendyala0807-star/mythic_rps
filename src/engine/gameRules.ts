export interface MoveItem {
  id: string
  name: string
}

export type Outcome = 'win' | 'lose' | 'draw'

export interface MatchupResult {
  outcome: Outcome
  playerMove: MoveItem
  computerMove: MoveItem
  playerIndex: number
  computerIndex: number
  cyclicDistance: number
  halfWindow: number
  headline: string
  explanation: string
}

export interface CyclicStep {
  index: number
  move: MoveItem
  wrappedBefore: boolean
}

export const DEFAULT_MOVES: MoveItem[] = [
  { id: 'move-rock', name: 'Rock' },
  { id: 'move-paper', name: 'Paper' },
  { id: 'move-scissors', name: 'Scissors' },
]

export function isValidMoveCount(count: number): boolean {
  return Number.isInteger(count) && count >= 3 && count % 2 === 1
}

// Each move beats the k = (N - 1) / 2 preceding moves in cyclic order
// and loses to the k following moves.
export function evaluateMatchup(
  moves: MoveItem[],
  playerIndex: number,
  computerIndex: number
): MatchupResult {
  const n = moves.length
  const k = Math.floor((n - 1) / 2)
  const playerMove = moves[playerIndex]
  const computerMove = moves[computerIndex]

  if (playerIndex === computerIndex) {
    return {
      outcome: 'draw',
      playerMove,
      computerMove,
      playerIndex,
      computerIndex,
      cyclicDistance: 0,
      halfWindow: k,
      headline: `${playerMove.name} mirrors ${computerMove.name}`,
      explanation: `Both sides played ${playerMove.name}.`,
    }
  }

  const dist = (playerIndex - computerIndex + n) % n
  if (dist >= 1 && dist <= k) {
    return {
      outcome: 'win',
      playerMove,
      computerMove,
      playerIndex,
      computerIndex,
      cyclicDistance: dist,
      halfWindow: k,
      headline: `${playerMove.name} beats ${computerMove.name}`,
      explanation: `${playerMove.name} (#${playerIndex + 1}) is ${dist} step${dist === 1 ? '' : 's'} ahead of ${computerMove.name} (#${computerIndex + 1}) in the ${n}-move ring (reach ${k}).`,
    }
  }

  const oppDist = (computerIndex - playerIndex + n) % n
  return {
    outcome: 'lose',
    playerMove,
    computerMove,
    playerIndex,
    computerIndex,
    cyclicDistance: oppDist,
    halfWindow: k,
    headline: `${computerMove.name} beats ${playerMove.name}`,
    explanation: `${computerMove.name} (#${computerIndex + 1}) is ${oppDist} step${oppDist === 1 ? '' : 's'} ahead of ${playerMove.name} (#${playerIndex + 1}) in the ${n}-move ring (reach ${k}).`,
  }
}

export function getMovesBeatenBy(moves: MoveItem[], index: number): MoveItem[] {
  const n = moves.length
  const k = Math.floor((n - 1) / 2)
  const beaten: MoveItem[] = []
  for (let step = 1; step <= k; step++) {
    beaten.push(moves[(index - step + n) % n])
  }
  return beaten
}

export function getMovesThatBeat(moves: MoveItem[], index: number): MoveItem[] {
  const n = moves.length
  const k = Math.floor((n - 1) / 2)
  const counters: MoveItem[] = []
  for (let step = 1; step <= k; step++) {
    counters.push(moves[(index + step) % n])
  }
  return counters
}

export function findNonTransitiveCycle(
  moves: MoveItem[],
  anchorIndex = 0
): [MoveItem, MoveItem, MoveItem] {
  const n = moves.length
  const k = Math.floor((n - 1) / 2)
  const aIdx = ((anchorIndex % n) + n) % n
  const bIdx = (aIdx - k + n) % n
  const cIdx = (bIdx - k + n) % n
  return [moves[aIdx], moves[bIdx], moves[cIdx]]
}

export function getCyclicStepPath(
  moves: MoveItem[],
  fromIndex: number,
  toIndex: number
): CyclicStep[] {
  const n = moves.length
  const dist = (toIndex - fromIndex + n) % n
  const steps: CyclicStep[] = []
  for (let s = 0; s <= dist; s++) {
    const idx = (fromIndex + s) % n
    const prevIdx = s > 0 ? (fromIndex + s - 1) % n : -1
    steps.push({
      index: idx,
      move: moves[idx],
      wrappedBefore: s > 0 && idx < prevIdx,
    })
  }
  return steps
}

export function createMoveId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `move-${crypto.randomUUID()}`
  }
  return `move-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
