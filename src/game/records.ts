export const STORAGE_KEY = 'skyward-draft.records.v1'
const BOARD_SIZE = 5

export interface Entry {
  id: string
  score: number
  shards: number
  combo: number
  number: number
  initials: string
}

export interface Activity {
  starts: number
  finishes: number
  replays: number
  visibleMs: number
  arrivals: number
  conversions: number
}

export interface Records {
  entries: Entry[]
  dailyEntries: Partial<Record<number, Entry[]>>
  totalFinishes: number
  booth: Activity
}

export function emptyRecords(): Records {
  return {
    entries: [], dailyEntries: {}, totalFinishes: 0,
    booth: { starts: 0, finishes: 0, replays: 0, visibleMs: 0, arrivals: 0, conversions: 0 },
  }
}

function nonnegative(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}

export function initialsFor(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseEntry(raw: unknown): Entry | null {
  if (!isObject(raw) || typeof raw.id !== 'string' || raw.id.length > 64 || !raw.id) return null
  const number = nonnegative(raw.number)
  if (!number) return null
  return {
    id: raw.id, number, score: nonnegative(raw.score), shards: nonnegative(raw.shards),
    combo: nonnegative(raw.combo), initials: typeof raw.initials === 'string' ? initialsFor(raw.initials) : '',
  }
}

function rank(entries: Entry[]): Entry[] {
  return entries.sort((a, b) => b.score - a.score || a.number - b.number).slice(0, BOARD_SIZE)
}

function parseBoard(raw: unknown): Entry[] {
  if (!Array.isArray(raw)) return []
  const entries: Entry[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    const entry = parseEntry(item)
    if (!entry || seen.has(entry.id)) continue
    seen.add(entry.id)
    entries.push(entry)
  }
  return rank(entries)
}

export function parseRecords(serialized: string | null): Records {
  const record = emptyRecords()
  if (!serialized) return record
  try {
    const raw: unknown = JSON.parse(serialized)
    if (!isObject(raw)) return record
    record.entries = parseBoard(raw.entries)
    record.totalFinishes = Math.max(nonnegative(raw.totalFinishes), ...record.entries.map(entry => entry.number))
    if (isObject(raw.dailyEntries)) {
      for (const [seed, items] of Object.entries(raw.dailyEntries)) {
        if (!/^\d{8}$/.test(seed)) continue
        const entries = parseBoard(items)
        if (!entries.length) continue
        record.dailyEntries[Number(seed)] = entries
        record.totalFinishes = Math.max(record.totalFinishes, ...entries.map(entry => entry.number))
      }
    }
    if (isObject(raw.booth)) {
      const booth = raw.booth
      record.booth = {
        starts: nonnegative(booth.starts), finishes: nonnegative(booth.finishes),
        replays: nonnegative(booth.replays), visibleMs: nonnegative(booth.visibleMs),
        arrivals: nonnegative(booth.arrivals), conversions: nonnegative(booth.conversions),
      }
      record.booth.replays = Math.min(record.booth.replays, record.booth.finishes)
      record.booth.conversions = Math.min(record.booth.conversions, record.booth.arrivals)
    }
  } catch {
    return emptyRecords()
  }
  return record
}

export function boardEntries(records: Records, seed?: number): Entry[] {
  return seed === undefined ? records.entries : records.dailyEntries[seed] ?? []
}

function updateBoard(records: Records, entries: Entry[], seed?: number): Records {
  return seed === undefined ? { ...records, entries } :
    { ...records, dailyEntries: { ...records.dailyEntries, [seed]: entries } }
}

export function renameEntry(records: Records, id: string, initials: string, seed?: number): Records {
  const entries = boardEntries(records, seed)
  if (!entries.some(entry => entry.id === id)) return records
  return updateBoard(records, entries.map(entry => entry.id === id ? { ...entry, initials: initialsFor(initials) } : entry), seed)
}

export function recordFinish(
  records: Records, finish: Pick<Entry, 'id' | 'score' | 'shards' | 'combo'>, boothSeed?: number,
): Records {
  const entries = boardEntries(records, boothSeed)
  if (entries.some(entry => entry.id === finish.id)) return records
  const totalFinishes = records.totalFinishes + 1
  const entry = { ...finish, number: totalFinishes, initials: '' }
  return {
    ...updateBoard(records, rank([...entries, entry]), boothSeed), totalFinishes,
    booth: { ...records.booth, finishes: records.booth.finishes + (boothSeed === undefined ? 0 : 1) },
  }
}

export function labelEntry(entry: Entry): string {
  return entry.initials || `Flight ${String(entry.number).padStart(2, '0')}`
}

export class RecordStore {
  private data = emptyRecords()
  private volatile = false

  private readonly storage: () => Pick<Storage, 'getItem' | 'setItem'>

  constructor(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
    this.storage = storage
  }

  read(): Records {
    if (!this.volatile) {
      try {
        this.data = parseRecords(this.storage().getItem(STORAGE_KEY))
      } catch {
        this.volatile = true
      }
    }
    return this.data
  }

  update(change: (records: Records) => Records): Records {
    this.data = change(this.read())
    if (!this.volatile) {
      try {
        this.storage().setItem(STORAGE_KEY, JSON.stringify(this.data))
      } catch {
        this.volatile = true
      }
    }
    return this.data
  }
}
