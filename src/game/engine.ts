export const RUN_SECONDS = 90
export const SURGE_AT = 75
export const DRAFT_SECONDS = 8
const POWER_DURATION = .45
const POWER_COOLDOWN = { dash: 3, phase: 4 } as const
export const WAVE_TIMES = [0, 25, 55] as const
export const WAVE_NAMES = ['Clear Skies', 'Crosswind', 'Stormfront'] as const

export type Lane = 0 | 1 | 2
export type Wave = 0 | 1 | 2
export type Phase = 'flight' | 'draft' | 'result'
export type DraftMode = 'timed' | 'untimed' | 'booth'
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'
export type Cell = 'shard' | 'charge' | 'hazard' | 'barrier' | null

export const LANES = [0, 1, 2] as const

export const UPGRADES = {
  aegis: { name: 'Aegis', description: 'Block the next 3 hits and keep your combo.', icon: 'shield' },
  magnet: { name: 'Magnet', description: 'Collect shards from a neighboring lane.', icon: 'magnet' },
  overdrive: { name: 'Overdrive', description: 'Earn 25% more points from every shard.', icon: 'bolt' },
  reserve: { name: 'Reserve', description: 'Keep your combo on the next 3 missed shards.', icon: 'layers' },
  afterburn: { name: 'Afterburn', description: 'Double shard points during the final surge.', icon: 'flame' },
  tailwind: { name: 'Tailwind', description: 'Raise your maximum shard multiplier to ×6.', icon: 'wind' },
  dash: { name: 'Lane Dash', description: 'Jump across lanes and scoop center shards. Press Space or tap Dash.', icon: 'dash' },
  phase: { name: 'Hazard Phase', description: 'Briefly fly through barriers. Press F or tap Phase.', icon: 'phase' },
} as const

export type Upgrade = keyof typeof UPGRADES
export type Power = keyof typeof POWER_COOLDOWN
const POWERS = ['dash', 'phase'] as const
const STANDARD_UPGRADES = ['aegis', 'magnet', 'overdrive', 'reserve', 'afterburn', 'tailwind'] as const

export interface Row {
  at: number
  lead: number
  cells: [Cell, Cell, Cell]
}

export type Feedback = { kind: 'collect' | 'hit' | 'block' | 'save'; at: number; points?: number }

export interface Run {
  phase: Phase
  elapsed: number
  wave: Wave
  lane: Lane
  rows: Row[]
  nextRowAt: number
  rowIndex: number
  readonly seed: number
  rng: number
  draftMode: DraftMode
  drafts: Upgrade[][]
  offer: Upgrade[]
  picks: Upgrade[]
  powerReadyAt: Record<Power, number>
  dashUntil: number
  phaseUntil: number
  shields: number
  saves: number
  score: number
  combo: number
  bestCombo: number
  shards: number
  hits: number
  feedback: Feedback | null
}

export function dailySeed(date = new Date()): number {
  return Number(date.toISOString().slice(0, 10).replaceAll('-', ''))
}

export function newRun(seed: number, draftMode: DraftMode = 'timed'): Run {
  return {
    phase: 'flight', elapsed: 0, wave: 0, lane: 1, rows: [], nextRowAt: 2.1, rowIndex: 0,
    seed, rng: seed >>> 0, draftMode, drafts: createDrafts(seed), offer: [], picks: [], shields: 0, saves: 0,
    powerReadyAt: { dash: 0, phase: 0 }, dashUntil: 0, phaseUntil: 0,
    score: 0, combo: 0, bestCombo: 0, shards: 0, hits: 0, feedback: null,
  }
}

function nextRandom(state: number): number {
  return (Math.imul(1664525, state) + 1013904223) >>> 0
}

function random(run: Run): number {
  run.rng = nextRandom(run.rng)
  return run.rng / 0x100000000
}

function createDrafts(seed: number): Upgrade[][] {
  let rng = nextRandom((seed ^ 0x9e3779b9) >>> 0)
  const index = (size: number) => {
    rng = nextRandom(rng)
    return Math.floor(rng / 0x100000000 * size)
  }
  const firstPower = index(POWERS.length)
  const pool = [...STANDARD_UPGRADES]
  return [POWERS[firstPower], POWERS[1 - firstPower]].map(power => {
    const offer: Upgrade[] = [pool.splice(index(pool.length), 1)[0], pool.splice(index(pool.length), 1)[0]]
    offer.splice(index(offer.length + 1), 0, power)
    return offer
  })
}

export function multiplier(combo: number, cap = 5): number {
  return Math.min(cap, 1 + Math.floor(combo / 4))
}

export function gradeFor(score: number): Grade {
  if (score >= 30_000) return 'S'
  if (score >= 20_000) return 'A'
  if (score >= 10_000) return 'B'
  if (score >= 4_000) return 'C'
  return 'D'
}

export function surge(run: Run): boolean {
  return run.elapsed >= SURGE_AT
}

export function setLane(run: Run, lane: number): void {
  if (run.phase !== 'flight') return
  const target = Math.round(Math.max(0, Math.min(2, lane))) as Lane
  if (target !== run.lane) run.dashUntil = 0
  run.lane = target
}

export function activatePower(run: Run, power: Power): boolean {
  if (run.phase !== 'flight' || !run.picks.includes(power) || powerCooldown(run, power) > 0) return false
  run.powerReadyAt[power] = run.elapsed + POWER_COOLDOWN[power]
  if (power === 'dash') {
    run.lane = run.lane === 0 ? 2 : 0
    run.dashUntil = run.elapsed + POWER_DURATION
  } else {
    run.phaseUntil = run.elapsed + POWER_DURATION
  }
  return true
}

export function powerCooldown(run: Run, power: Power): number {
  return Math.max(0, Math.ceil(run.powerReadyAt[power] - run.elapsed - 1e-8))
}

export function phaseActive(run: Run, at = run.elapsed): boolean {
  return at < run.phaseUntil || (at < run.dashUntil && run.picks.includes('phase'))
}

export function chooseUpgrade(run: Run, id: Upgrade): boolean {
  if (run.phase !== 'draft' || !run.offer.includes(id)) return false
  run.picks.push(id)
  if (id === 'aegis') run.shields += 3
  if (id === 'reserve') run.saves += 3
  run.offer = []
  run.phase = 'flight'
  const waveStart = run.draftMode === 'booth' ? WAVE_TIMES[run.wave] + DRAFT_SECONDS : run.elapsed
  run.nextRowAt = waveStart + 1.85
  return true
}

function beginDraft(run: Run): void {
  run.wave = (run.wave + 1) as Wave
  run.phase = 'draft'
  run.rows = []
  run.rowIndex = 0
  run.feedback = null
  run.offer = run.drafts[run.wave - 1]
}

export function draftRemaining(run: Run): number {
  return Math.max(0, WAVE_TIMES[run.wave] + DRAFT_SECONDS - run.elapsed)
}

export function resolveRow(run: Run, row: Row): void {
  const cell = row.cells[run.lane]
  const catchWithDash = row.at < run.dashUntil && (row.cells[1] === 'shard' || row.cells[1] === 'charge')
  if (cell === 'hazard' || cell === 'barrier') {
    const phased = phaseActive(run, row.at)
    if (phased) {
      run.feedback = { kind: 'block', at: row.at }
    } else if (run.shields > 0) {
      run.shields--
      run.feedback = { kind: 'block', at: row.at }
    } else {
      run.hits++
      run.combo = 0
      run.score = Math.max(0, run.score - 120)
      run.feedback = { kind: 'hit', at: row.at }
    }
    if (!phased || !catchWithDash) return
  }

  const pickupLane = row.cells.findIndex(item => item === 'shard' || item === 'charge')
  if (pickupLane === -1) return
  const distance = Math.abs(run.lane - pickupLane)
  if (distance === 0 || catchWithDash || (distance === 1 && run.picks.includes('magnet'))) {
    run.combo++
    run.shards++
    run.bestCombo = Math.max(run.bestCombo, run.combo)
    const base = row.cells[pickupLane] === 'charge' ? 180 : 100
    const cap = run.picks.includes('tailwind') ? 6 : 5
    const power = run.picks.includes('overdrive') ? 1.25 : 1
    const boost = row.at >= SURGE_AT && run.picks.includes('afterburn') ? 2 : 1
    const points = Math.round(base * multiplier(run.combo, cap) * power * boost)
    run.score += points
    run.feedback = { kind: 'collect', at: row.at, points }
  } else if (run.combo > 0) {
    if (run.saves > 0) {
      run.saves--
      run.feedback = { kind: 'save', at: row.at }
    } else {
      run.combo = 0
    }
  }
}

function createRow(run: Run, at: number, lead: number): Row {
  const final = at >= SURGE_AT
  const index = run.rowIndex++
  let safe = Math.floor(random(run) * 3) as Lane
  if (run.wave === 0 && index < 4) safe = ([1, 1, 0, 2] as const)[index]
  const cells: Row['cells'] = [null, null, null]
  cells[safe] = final && index % 3 === 0 ? 'charge' : 'shard'
  const other = LANES.filter(lane => lane !== safe)
  if (run.wave !== 0 || index >= 2) {
    const hazard = Math.floor(random(run) * 2)
    cells[other[hazard]] = final ? 'barrier' : 'hazard'
    if ((final && index % 3 !== 1) || (run.wave === 2 && index % 4 === 3)) {
      cells[other[1 - hazard]] = final ? 'barrier' : 'hazard'
    }
  }
  return { at, lead, cells }
}

function advanceFlight(run: Run, until: number): void {
  const boundary = WAVE_TIMES[run.wave + 1] ?? RUN_SECONDS
  while (run.nextRowAt < boundary) {
    const final = run.nextRowAt >= SURGE_AT
    const lead = final ? 1.08 : [1.6, 1.42, 1.24][run.wave]
    if (run.nextRowAt - lead > until) break
    run.rows.push(createRow(run, run.nextRowAt, lead))
    run.nextRowAt += final ? 0.68 : [1.38, 1.08, 0.86][run.wave]
  }

  while (run.rows[0]?.at <= until) resolveRow(run, run.rows.shift()!)
  run.elapsed = until

  if (until >= RUN_SECONDS) {
    run.phase = 'result'
    run.rows = []
  } else if (until >= boundary) {
    beginDraft(run)
  }
}

export function stepRun(run: Run, seconds: number): void {
  if (!(seconds > 0) || !Number.isFinite(seconds)) return
  const target = run.elapsed + seconds
  while (run.elapsed < target && run.phase !== 'result') {
    if (run.phase === 'draft') {
      if (run.draftMode === 'untimed') return
      const deadline = WAVE_TIMES[run.wave] + DRAFT_SECONDS
      run.elapsed = Math.min(deadline, target)
      if (run.elapsed >= deadline) chooseUpgrade(run, run.offer[0])
    } else {
      const boundary = WAVE_TIMES[run.wave + 1] ?? RUN_SECONDS
      advanceFlight(run, target >= boundary - 1e-8 ? boundary : target)
    }
  }
}
