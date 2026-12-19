const MYTH_NAMES = [
  // Greek
  'Zeus', 'Athena', 'Poseidon', 'Hades', 'Apollo', 'Artemis', 'Hermes', 'Ares',
  'Hera', 'Hephaestus', 'Demeter', 'Dionysus', 'Prometheus', 'Kronos', 'Nyx',
  'Helios', 'Medusa', 'Cerberus', 'Pegasus', 'Hydra', 'Hecate', 'Atlas', 'Nike',
  // Egyptian
  'Osiris', 'Anubis', 'Ra', 'Isis', 'Horus', 'Thoth', 'Bastet', 'Seth',
  'Sekhmet', 'Sobek', 'Hathor', 'Ptah', 'Maat', 'Nephthys', 'Khepri', 'Apophis',
  'Amun', 'Khonsu', 'Geb', 'Nut', 'Serqet', 'Sphinx', 'Neith',
  // Nordic
  'Odin', 'Thor', 'Loki', 'Freya', 'Tyr', 'Heimdall', 'Baldur', 'Fenrir',
  'Jormungandr', 'Valkyrie', 'Hel', 'Frigg', 'Skadi', 'Surtr', 'Ymir', 'Sleipnir',
  'Freyr', 'Njord', 'Idunn', 'Ullr', 'Nidhogg', 'Yggdrasil', 'Mimir',
  // Roman
  'Jupiter', 'Mars', 'Minerva', 'Neptune', 'Pluto', 'Venus', 'Vulcan', 'Diana',
  'Mercury', 'Juno', 'Saturn', 'Janus', 'Bellona', 'Fortuna', 'Sol', 'Ceres',
  'Vesta', 'Bacchus', 'Aurora', 'Victoria', 'Orcus', 'Luna',
]

export function pickMythNames(count: number, existing: string[]): string[] {
  const used = new Set(existing.map((n) => n.trim().toLowerCase()))
  const pool = MYTH_NAMES.filter((n) => !used.has(n.toLowerCase()))
  const picked: string[] = []

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  for (let i = 0; i < count; i++) {
    if (pool.length > 0) {
      const name = pool.pop()!
      used.add(name.toLowerCase())
      picked.push(name)
    } else {
      const base = MYTH_NAMES[i % MYTH_NAMES.length]
      let suffix = 2
      while (used.has(`${base} ${suffix}`.toLowerCase())) suffix++
      const name = `${base} ${suffix}`
      used.add(name.toLowerCase())
      picked.push(name)
    }
  }

  return picked
}
