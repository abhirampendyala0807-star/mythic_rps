export interface Move {
  id: string
  name: string
}

export type Outcome = 'win' | 'lose' | 'draw'

export interface RoundResult {
  outcome: Outcome
  playerIdx: number
  houseIdx: number
  distance: number
  reach: number
  headline: string
  reason: string
}

export const DEFAULT_MOVES: Move[] = [
  { id: 'rock', name: 'Rock' },
  { id: 'paper', name: 'Paper' },
  { id: 'scissors', name: 'Scissors' },
]

export const isOddAtLeastThree = (n: number) => Number.isInteger(n) && n >= 3 && n % 2 === 1
export const winReach = (n: number) => Math.floor((n - 1) / 2)

// Cyclic non-transitive rule: move i beats the k = (N - 1) / 2 moves before it
// and loses to the k moves after it.
export function judgeRound(moves: Move[], playerIdx: number, houseIdx: number): RoundResult {
  const n = moves.length
  const reach = winReach(n)
  const player = moves[playerIdx].name
  const house = moves[houseIdx].name

  if (playerIdx === houseIdx) {
    return {
      outcome: 'draw',
      playerIdx,
      houseIdx,
      distance: 0,
      reach,
      headline: `${player} mirrors ${house}`,
      reason: `Both played #${playerIdx + 1} ${player} (cyclic distance 0).`,
    }
  }

  const dist = (playerIdx - houseIdx + n) % n
  if (dist <= reach) {
    return {
      outcome: 'win',
      playerIdx,
      houseIdx,
      distance: dist,
      reach,
      headline: `${player} beats ${house}`,
      reason: `#${playerIdx + 1} ${player} is +${dist} ahead of #${houseIdx + 1} ${house} in the ${n}-move ring (reach ${reach}).`,
    }
  }

  const houseDist = (houseIdx - playerIdx + n) % n
  return {
    outcome: 'lose',
    playerIdx,
    houseIdx,
    distance: houseDist,
    reach,
    headline: `${house} beats ${player}`,
    reason: `#${houseIdx + 1} ${house} is +${houseDist} ahead of #${playerIdx + 1} ${player} in the ${n}-move ring (reach ${reach}).`,
  }
}

export function movesBeatenBy(moves: Move[], index: number): Move[] {
  const n = moves.length
  const reach = winReach(n)
  return Array.from({ length: reach }, (_, i) => moves[(index - (i + 1) + n) % n])
}
