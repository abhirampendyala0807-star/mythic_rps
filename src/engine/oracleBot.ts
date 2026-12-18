import { ALL_MYTH_NAMES, getPantheon, PANTHEON_LABELS } from '../data/myths'
import {
  evaluateMatchup,
  findNonTransitiveCycle,
  getMovesBeatenBy,
  getMovesThatBeat,
  type MoveItem,
} from './gameRules'

export interface OracleContext {
  moves: MoveItem[]
  currentHmac?: string
  roundNumber?: number
}

export interface OracleReply {
  text: string
}

function editDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  )

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1)
      }
    }
  }
  return dp[m][n]
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenize(input: string): string[] {
  const norm = normalize(input)
  return norm ? norm.split(' ') : []
}

function hasKeyword(tokens: string[], keywords: string[], maxDist = 1): boolean {
  for (const token of tokens) {
    if (token.length < 2) continue
    for (const kw of keywords) {
      if (token === kw) return true
      const allowed = kw.length <= 3 ? 0 : kw.length <= 5 ? Math.min(maxDist, 1) : maxDist
      if (allowed > 0 && Math.abs(token.length - kw.length) <= allowed) {
        if (editDistance(token, kw) <= allowed) return true
      }
    }
  }
  return false
}

interface MentionedMove {
  index: number
  move: MoveItem
  position: number
}

const STOPWORDS = new Set([
  'what', 'which', 'who', 'where', 'when', 'why', 'how', 'does', 'do', 'did',
  'is', 'are', 'was', 'were', 'can', 'could', 'will', 'would', 'should',
  'move', 'moves', 'win', 'wins', 'winning', 'beat', 'beats', 'beating',
  'defeat', 'defeats', 'lose', 'loses', 'losing', 'against', 'versus', 'vs',
  'between', 'and', 'or', 'the', 'a', 'an', 'to', 'of', 'in', 'on', 'for',
  'best', 'bets', 'strategy', 'possible', 'optimal', 'game', 'rule', 'rules',
  'both', 'all', 'about', 'tell', 'me', 'show', 'explain', 'my', 'your',
])

function extractActiveMoves(question: string, moves: MoveItem[]): MentionedMove[] {
  const normQ = normalize(question)
  const paddedQ = ` ${normQ} `
  const tokens = tokenize(question)
  const found: MentionedMove[] = []
  const seen = new Set<number>()

  const byLength = moves
    .map((move, index) => ({ move, index, norm: normalize(move.name) }))
    .sort((a, b) => b.norm.length - a.norm.length)

  for (const item of byLength) {
    if (!item.norm) continue
    const pos = paddedQ.indexOf(` ${item.norm} `)
    if (pos !== -1 && !seen.has(item.index)) {
      seen.add(item.index)
      found.push({ index: item.index, move: item.move, position: pos })
    }
  }

  let cursor = 0
  for (const token of tokens) {
    const pos = normQ.indexOf(token, cursor)
    cursor = pos >= 0 ? pos + token.length : cursor
    if (token.length < 3 || STOPWORDS.has(token)) continue

    let best: { index: number; move: MoveItem; dist: number } | null = null
    for (let i = 0; i < moves.length; i++) {
      if (seen.has(i)) continue
      const moveNorm = normalize(moves[i].name)
      const parts = moveNorm.split(' ')
      const target = parts.length === 1 ? moveNorm : parts[parts.length - 1]
      if (target.length < 3) continue

      const maxAllowed = target.length <= 4 ? 1 : 2
      const dist = editDistance(token, target)
      if (dist <= maxAllowed && (!best || dist < best.dist)) {
        best = { index: i, move: moves[i], dist }
      }
    }

    if (best) {
      seen.add(best.index)
      found.push({
        index: best.index,
        move: best.move,
        position: pos >= 0 ? pos : normQ.length,
      })
    }
  }

  return found.sort((a, b) => a.position - b.position)
}

function findInactiveMythMention(question: string, activeMoves: MoveItem[]): string | null {
  const activeSet = new Set(activeMoves.map((m) => normalize(m.name)))
  for (const token of tokenize(question)) {
    if (token.length < 2 || STOPWORDS.has(token)) continue
    for (const myth of ALL_MYTH_NAMES) {
      const mNorm = normalize(myth)
      if (activeSet.has(mNorm)) continue
      if (token === mNorm || (mNorm.length >= 4 && editDistance(token, mNorm) <= 1)) {
        return myth
      }
    }
  }
  return null
}

function formatMoveList(items: MoveItem[]): string {
  if (items.length === 0) return 'none'
  if (items.length === 1) return `**${items[0].name}**`
  if (items.length === 2) return `**${items[0].name}** and **${items[1].name}**`
  return `${items
    .slice(0, -1)
    .map((m) => `**${m.name}**`)
    .join(', ')}, and **${items[items.length - 1].name}**`
}

export function answerWithLocalOracle(
  question: string,
  ctx: OracleContext
): OracleReply {
  const { moves, currentHmac, roundNumber } = ctx
  const n = moves.length
  const k = Math.floor((n - 1) / 2)
  const norm = normalize(question)
  const tokens = tokenize(question)

  if (!norm) {
    return {
      text: 'Ask about matchups, counters, optimal strategy, non-transitive cycles, or HMAC verification.',
    }
  }

  const mentioned = extractActiveMoves(question, moves)

  const asksStrategy =
    hasKeyword(tokens, [
      'strategy', 'tactic', 'tactics', 'optimal', 'nash', 'equilibrium',
      'odds', 'probability', 'chance', 'chances', 'percent', 'advice', 'tip', 'tips',
    ]) ||
    (hasKeyword(tokens, ['best', 'strongest', 'op', 'meta']) &&
      !hasKeyword(tokens, ['against', 'counter', 'beat', 'beats']))

  const asksFairness = hasKeyword(tokens, [
    'hmac', 'fair', 'fairness', 'cheat', 'cheating', 'rigged', 'verify',
    'verification', 'proof', 'hash', 'sha256', 'crypto', 'key', 'secret', 'trust',
  ])

  const asksCycle = hasKeyword(tokens, [
    'nontransitive', 'cycle', 'loop', 'paradox', 'circle', 'ring', 'transitive',
  ])

  const asksRules =
    hasKeyword(tokens, ['rule', 'rules', 'order', 'reorder', 'drag', 'work', 'works', 'mechanics']) ||
    /\bhow (do i|to) play\b/.test(norm)

  const asksListMoves =
    /\b(list|all|show|what are the) moves\b/.test(norm) ||
    /\bhow many moves\b/.test(norm)

  if (asksFairness && mentioned.length === 0) {
    const snippet = currentHmac
      ? `\n\nRound #${roundNumber ?? 1} is already committed to \`${currentHmac.slice(0, 16)}…${currentHmac.slice(-8)}\`.`
      : ''
    return {
      text:
        `Before you pick a move, the House chooses uniformly at random via Web Crypto (\`crypto.getRandomValues\`), generates a 256-bit key, and publishes \`HMAC-SHA256(key, move)\`.\n\n` +
        `Once you make your move, the key and move are revealed so you can recompute the digest in the right panel or with OpenSSL to confirm nothing changed after your pick.${snippet}`,
    }
  }

  if (asksStrategy && mentioned.length === 0) {
    const winPct = (((n - 1) / (2 * n)) * 100).toFixed(1)
    const drawPct = ((1 / n) * 100).toFixed(1)
    const pickPct = (100 / n).toFixed(1)

    return {
      text:
        `In a symmetric ${n}-move ring, the unique Nash equilibrium is playing **uniformly at random** (${pickPct}% per move).\n\n` +
        `Every move beats ${k} and loses to ${k}, so no move has an edge. Against the House's cryptographic RNG, any choice has a **${winPct}%** win rate, **${winPct}%** loss rate, and **${drawPct}%** draw rate.`,
    }
  }

  if (asksCycle) {
    const anchorIdx = mentioned.length > 0 ? mentioned[0].index : 0
    const [a, b, c] = findNonTransitiveCycle(moves, anchorIdx)
    return {
      text:
        `Here is a 3-move non-transitive cycle in the current ${n}-move order:\n` +
        `**${a.name}** beats **${b.name}**, **${b.name}** beats **${c.name}**, and **${c.name}** beats **${a.name}**.\n\n` +
        `Because dominance wraps in a ring, there is no top move.`,
    }
  }

  if (mentioned.length >= 2) {
    const wantsSharedCounter =
      /\b(both|all)\b/.test(norm) ||
      (/^(what|which|who)\b/.test(norm) &&
        hasKeyword(tokens, ['beat', 'beats', 'win', 'wins', 'defeat', 'defeats', 'counter', 'counters']) &&
        !(/\b(between|or|vs|versus)\b/.test(norm)))

    if (wantsSharedCounter) {
      const counterSets = mentioned.map((m) =>
        new Set(getMovesThatBeat(moves, m.index).map((x) => x.id))
      )
      const shared = moves.filter((m) => counterSets.every((s) => s.has(m.id)))
      const targets = formatMoveList(mentioned.map((m) => m.move))

      if (shared.length > 0) {
        return {
          text: `${formatMoveList(shared)} ${shared.length === 1 ? 'beats' : 'beat'} ${targets} in the current ${n}-move order.`,
        }
      }

      return {
        text:
          `No single move beats ${targets} at once in this ${n}-move order.\n\n` +
          mentioned
            .map((m) => `Against **${m.move.name}**: ${formatMoveList(getMovesThatBeat(moves, m.index))}`)
            .join('\n'),
      }
    }

    const first = mentioned[0]
    const second = mentioned[1]
    const result = evaluateMatchup(moves, first.index, second.index)
    const askedLose = hasKeyword(tokens, ['lose', 'loses', 'fall', 'falls', 'weak'])
    const askedDoes = /^(does|do|can|will|is|would)\b/.test(norm)

    if (result.outcome === 'draw') {
      return {
        text: `Draw. ${first.move.name} and ${second.move.name} are the same move.`,
      }
    }

    if (askedDoes) {
      const yes = askedLose ? result.outcome === 'lose' : result.outcome === 'win'
      return {
        text: `**${yes ? 'Yes' : 'No'}.** ${result.headline}.\n\n${result.explanation}`,
      }
    }

    return {
      text: `**${result.headline}.**\n\n${result.explanation}`,
    }
  }

  if (mentioned.length === 1) {
    const target = mentioned[0]
    const counters = getMovesThatBeat(moves, target.index)
    const victims = getMovesBeatenBy(moves, target.index)
    const pantheon = PANTHEON_LABELS[getPantheon(target.move.name)]

    const asksWhatBeatsTarget =
      /\b(against|counter|counters|weak|weakness|weaknesses|stops|kills|crushes)\b/.test(norm) ||
      (/\b(what|which|who)\b.*\b(beat|beats|win|wins|defeat|defeats)\b/.test(norm) &&
        !(new RegExp(`\\b(does|can|will)\\b.*${normalize(target.move.name)}.*\\b(beat|defeat|win)\\b`).test(norm)) &&
        !(/\b(lose|loses)\s+to\b/.test(norm)))

    const asksWhatTargetBeats =
      /\b(lose|loses)\s+to\b/.test(norm) ||
      /\b(strength|strengths|strong against|can .* beat|does .* beat|does .* defeat)\b/.test(norm) ||
      new RegExp(`${normalize(target.move.name)}\\s+(beat|beats|defeat|defeats|win|wins)`).test(norm)

    if (asksWhatTargetBeats && !asksWhatBeatsTarget) {
      return {
        text:
          `**${target.move.name}** (#${target.index + 1}) beats ${formatMoveList(victims)}.\n\n` +
          `It loses to ${formatMoveList(counters)}.`,
      }
    }

    if (asksWhatBeatsTarget) {
      return {
        text:
          `Play ${formatMoveList(counters)} to win against **${target.move.name}** (#${target.index + 1}).\n\n` +
          `In this ${n}-move ring, **${target.move.name}** beats ${formatMoveList(victims)} and loses to the ${k} move${k === 1 ? '' : 's'} ahead of it.`,
      }
    }

    return {
      text:
        `**${target.move.name}** (#${target.index + 1} of ${n}, ${pantheon})\n\n` +
        `Beats (${k}): ${formatMoveList(victims)}\n` +
        `Loses to (${k}): ${formatMoveList(counters)}`,
    }
  }

  const inactiveMyth = findInactiveMythMention(question, moves)
  if (inactiveMyth) {
    const pantheon = PANTHEON_LABELS[getPantheon(inactiveMyth)]
    return {
      text:
        `**${inactiveMyth}** (${pantheon}) is not in the active move list right now.\n\n` +
        `Active moves: ${moves.map((m, i) => `#${i + 1} ${m.name}`).join(', ')}.\n\n` +
        `Add moves or rename one to **${inactiveMyth}** in **Settings** and ask again.`,
    }
  }

  if (asksRules || asksListMoves) {
    const ordered = moves.map((m, i) => `**#${i + 1} ${m.name}**`).join(' → ')
    const [a, b, c] = findNonTransitiveCycle(moves, 0)
    return {
      text:
        `Active order (${n} moves): ${ordered}\n\n` +
        `Each move beats the ${k} move${k === 1 ? '' : 's'} behind it (wrapping around) and loses to the ${k} ahead. Example cycle: **${a.name}** > **${b.name}** > **${c.name}** > **${a.name}**.\n\n` +
        `Open **Settings** to change the odd move count or drag moves to reorder matchups.`,
    }
  }

  return {
    text:
      `Active moves (${n}): ${moves.map((m) => `**${m.name}**`).join(', ')}.\n\n` +
      `Try asking:\n` +
      `"What move wins against ${moves[moves.length - 1].name}?"\n` +
      `"Does ${moves[1].name} beat ${moves[0].name}?"\n` +
      `"What is the best possible strategy?"`,
  }
}
