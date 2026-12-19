import type { Move } from './rules'

export interface Commitment {
  houseIdx: number
  houseMove: string
  key: string
  hmac: string
}

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

function randomInt(max: number): number {
  const limit = 0xffffffff - ((0x100000000) % max)
  const buf = new Uint32Array(1)
  while (true) {
    crypto.getRandomValues(buf)
    if (buf[0] <= limit) return buf[0] % max
  }
}

export async function hmacSha256(key: string, message: string): Promise<string> {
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

export async function createCommitment(moves: Move[]): Promise<Commitment> {
  const keyBytes = new Uint8Array(32)
  crypto.getRandomValues(keyBytes)
  const key = toHex(keyBytes)
  const houseIdx = randomInt(moves.length)
  const houseMove = moves[houseIdx].name
  const hmac = await hmacSha256(key, houseMove)
  return { houseIdx, houseMove, key, hmac }
}
