export type Outcome = 'win' | 'lose' | 'draw'

export interface RoundCommitment {
  houseIdx: number
  houseMove: string
  key: string
  hmac: string
}

export const DEFAULT_MOVES = ['Rock', 'Paper', 'Scissors']

const MYTH_NAMES = [
  // Greek
  'Zeus', 'Athena', 'Poseidon', 'Hades', 'Apollo', 'Artemis', 'Hermes', 'Ares',
  'Hera', 'Hephaestus', 'Demeter', 'Prometheus', 'Kronos', 'Nyx', 'Helios', 'Medusa', 'Nike',
  // Egyptian
  'Osiris', 'Anubis', 'Ra', 'Isis', 'Horus', 'Thoth', 'Bastet', 'Seth',
  'Sekhmet', 'Sobek', 'Hathor', 'Ptah', 'Maat', 'Khepri', 'Apophis', 'Amun', 'Sphinx',
  // Nordic
  'Odin', 'Thor', 'Loki', 'Freya', 'Tyr', 'Heimdall', 'Baldur', 'Fenrir',
  'Jormungandr', 'Valkyrie', 'Hel', 'Frigg', 'Skadi', 'Surtr', 'Ymir', 'Sleipnir', 'Yggdrasil',
  // Roman
  'Jupiter', 'Mars', 'Minerva', 'Neptune', 'Pluto', 'Venus', 'Vulcan', 'Diana',
  'Mercury', 'Juno', 'Saturn', 'Janus', 'Bellona', 'Fortuna', 'Sol', 'Ceres', 'Vesta',
]

export const isValidOddCount = (n: number) => Number.isInteger(n) && n >= 3 && n % 2 === 1

export function pickMythNames(count: number, existing: string[]): string[] {
  const used = new Set(existing.map((s) => s.trim().toLowerCase()))
  const pool = MYTH_NAMES.filter((n) => !used.has(n.toLowerCase()))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  return Array.from({ length: count }, (_, i) => {
    const next = pool.pop()
    if (next) {
      used.add(next.toLowerCase())
      return next
    }
    const base = MYTH_NAMES[i % MYTH_NAMES.length]
    let n = 2
    while (used.has(`${base} ${n}`.toLowerCase())) n++
    const fallback = `${base} ${n}`
    used.add(fallback.toLowerCase())
    return fallback
  })
}

// Each move defeats the (N - 1) / 2 moves preceding it cyclically.
export function judge(moves: string[], playerIdx: number, houseIdx: number): Outcome {
  if (playerIdx === houseIdx) return 'draw'
  const n = moves.length
  const dist = (playerIdx - houseIdx + n) % n
  return dist <= (n - 1) / 2 ? 'win' : 'lose'
}

export function beatsOf(moves: string[], index: number): string[] {
  const n = moves.length
  const reach = (n - 1) / 2
  return Array.from({ length: reach }, (_, i) => moves[(index - (i + 1) + n) % n])
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

async function hmacSha256(key: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(message))
  return toHex(new Uint8Array(sig))
}

export async function createCommitment(moves: string[]): Promise<RoundCommitment> {
  const keyBytes = new Uint8Array(32)
  crypto.getRandomValues(keyBytes)
  const key = toHex(keyBytes)

  const limit = 0xffffffff - (0x100000000 % moves.length)
  const rand = new Uint32Array(1)
  do crypto.getRandomValues(rand)
  while (rand[0] > limit)

  const houseIdx = rand[0] % moves.length
  const houseMove = moves[houseIdx]
  const hmac = await hmacSha256(key, houseMove)
  return { houseIdx, houseMove, key, hmac }
}
