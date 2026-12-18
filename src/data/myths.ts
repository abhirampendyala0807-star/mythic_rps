export type Pantheon = 'classic' | 'greek' | 'egyptian' | 'nordic' | 'roman' | 'custom'

type MythPantheon = Exclude<Pantheon, 'classic' | 'custom'>

export const PANTHEON_LABELS: Record<Pantheon, string> = {
  classic: 'Classic',
  greek: 'Greek',
  egyptian: 'Egyptian',
  nordic: 'Nordic',
  roman: 'Roman',
  custom: 'Custom',
}

const MYTH_POOLS: Record<MythPantheon, string[]> = {
  greek: [
    'Zeus', 'Athena', 'Poseidon', 'Hades', 'Apollo', 'Artemis', 'Hermes', 'Ares',
    'Hera', 'Hephaestus', 'Aphrodite', 'Demeter', 'Dionysus', 'Prometheus', 'Kronos',
    'Persephone', 'Nyx', 'Helios', 'Medusa', 'Cerberus', 'Pegasus', 'Achilles',
    'Hydra', 'Nemesis', 'Hecate', 'Atlas', 'Nike', 'Chimera',
  ],
  egyptian: [
    'Osiris', 'Anubis', 'Ra', 'Isis', 'Horus', 'Thoth', 'Bastet', 'Seth',
    'Sekhmet', 'Sobek', 'Hathor', 'Ptah', 'Maat', 'Nephthys', 'Khepri', 'Apophis',
    'Amun', 'Khonsu', 'Nut', 'Geb', 'Shu', 'Tefnut', 'Serqet', 'Ammit',
    'Sphinx', 'Bennu', 'Neith', 'Wadjet',
  ],
  nordic: [
    'Odin', 'Thor', 'Loki', 'Freya', 'Tyr', 'Heimdall', 'Baldur', 'Fenrir',
    'Jormungandr', 'Valkyrie', 'Hel', 'Frigg', 'Skadi', 'Surtr', 'Ymir', 'Sleipnir',
    'Freyr', 'Njord', 'Bragi', 'Idunn', 'Sif', 'Ullr', 'Vidar', 'Huginn',
    'Muninn', 'Nidhogg', 'Yggdrasil', 'Mimir',
  ],
  roman: [
    'Jupiter', 'Mars', 'Minerva', 'Neptune', 'Pluto', 'Venus', 'Vulcan', 'Diana',
    'Mercury', 'Juno', 'Saturn', 'Janus', 'Bellona', 'Fortuna', 'Sol', 'Ceres',
    'Vesta', 'Bacchus', 'Cupid', 'Proserpina', 'Quirinus', 'Aurora', 'Victoria',
    'Orcus', 'Faunus', 'Luna',
  ],
}

const EPITHETS = [
  'Solar', 'Astral', 'Iron', 'Shadow', 'Runic', 'Crimson',
  'Gilded', 'Storm', 'Frost', 'Obsidian', 'Eternal', 'Celestial',
]

export const ALL_MYTH_NAMES: string[] = Object.values(MYTH_POOLS).flat()

const PANTHEON_BY_NAME = new Map<string, Pantheon>([
  ['rock', 'classic'],
  ['paper', 'classic'],
  ['scissors', 'classic'],
])

for (const [pantheon, names] of Object.entries(MYTH_POOLS) as [MythPantheon, string[]][]) {
  for (const name of names) {
    PANTHEON_BY_NAME.set(name.toLowerCase(), pantheon)
  }
}

export function getPantheon(name: string): Pantheon {
  const key = name.trim().toLowerCase()
  const direct = PANTHEON_BY_NAME.get(key)
  if (direct) return direct

  const parts = key.split(/\s+/)
  if (parts.length === 2) {
    const base = PANTHEON_BY_NAME.get(parts[1])
    if (base && base !== 'classic') return base
  }

  return 'custom'
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function pickMythicNames(count: number, excludeNames: string[] = []): string[] {
  const used = new Set(excludeNames.map((n) => n.trim().toLowerCase()))
  const picked: string[] = []

  const pantheons = shuffle<MythPantheon>(['greek', 'egyptian', 'nordic', 'roman'])
  const buckets: Record<MythPantheon, string[]> = {
    greek: shuffle(MYTH_POOLS.greek.filter((n) => !used.has(n.toLowerCase()))),
    egyptian: shuffle(MYTH_POOLS.egyptian.filter((n) => !used.has(n.toLowerCase()))),
    nordic: shuffle(MYTH_POOLS.nordic.filter((n) => !used.has(n.toLowerCase()))),
    roman: shuffle(MYTH_POOLS.roman.filter((n) => !used.has(n.toLowerCase()))),
  }

  let turn = 0
  while (picked.length < count) {
    let found = false
    for (let offset = 0; offset < pantheons.length; offset++) {
      const p = pantheons[(turn + offset) % pantheons.length]
      const next = buckets[p].pop()
      if (next) {
        used.add(next.toLowerCase())
        picked.push(next)
        turn = (turn + offset + 1) % pantheons.length
        found = true
        break
      }
    }

    if (!found) {
      for (const prefix of shuffle(EPITHETS)) {
        for (const base of shuffle(ALL_MYTH_NAMES)) {
          const candidate = `${prefix} ${base}`
          if (!used.has(candidate.toLowerCase())) {
            used.add(candidate.toLowerCase())
            picked.push(candidate)
            if (picked.length >= count) return picked
          }
        }
      }
      break
    }
  }

  return picked
}
