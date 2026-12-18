import type { MoveItem } from './gameRules'

export interface RoundCommitment {
  roundNumber: number
  computerIndex: number
  computerMoveName: string
  secretKey: string
  hmac: string
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function generateSecretKeyHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return toHex(bytes)
}

export function secureRandomInt(max: number): number {
  if (max <= 1) return 0
  const maxUint32 = 0xffffffff
  const limit = maxUint32 - ((maxUint32 + 1) % max)
  const buf = new Uint32Array(1)
  while (true) {
    crypto.getRandomValues(buf)
    if (buf[0] <= limit) return buf[0] % max
  }
}

export async function computeHmacSha256(
  secretKeyText: string,
  message: string
): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secretKeyText),
    { name: 'HMAC', hash: { name: 'SHA-256' } },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return toHex(new Uint8Array(sig))
}

export async function createFairCommitment(
  moves: MoveItem[],
  roundNumber: number
): Promise<RoundCommitment> {
  const computerIndex = secureRandomInt(moves.length)
  const computerMoveName = moves[computerIndex].name
  const secretKey = generateSecretKeyHex(32)
  const hmac = await computeHmacSha256(secretKey, computerMoveName)

  return {
    roundNumber,
    computerIndex,
    computerMoveName,
    secretKey,
    hmac,
  }
}

export function buildOpenSslCommand(secretKey: string, moveName: string): string {
  const escapedMove = moveName.replace(/'/g, `'\\''`)
  const escapedKey = secretKey.replace(/'/g, `'\\''`)
  return `printf '%s' '${escapedMove}' | openssl dgst -sha256 -hmac '${escapedKey}'`
}
