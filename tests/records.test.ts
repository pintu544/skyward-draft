import test from 'node:test'
import assert from 'node:assert/strict'
import { boardEntries, emptyRecords, initialsFor, parseRecords, recordFinish, RecordStore, renameEntry } from '../src/game/records.ts'

test('leaderboard ranks five finished flights with stable ties', () => {
  let records = emptyRecords()
  const seed = 20261212
  for (const [index, score] of [500, 750, 750, 40, 2000, 1100, 0].entries()) {
    records = recordFinish(records, { id: String(index), score, shards: 1, combo: 1 }, seed)
  }
  const daily = boardEntries(records, seed)
  assert.deepEqual(daily.map(entry => entry.number), [5, 6, 2, 3, 1])
  assert.equal(records.totalFinishes, 7)
  assert.equal(records.booth.finishes, 7)
  assert.equal(recordFinish(records, daily[0], seed), records)
})

test('bad storage is recoverable and initials are limited to three letters or digits', () => {
  assert.deepEqual(parseRecords('{wrong json'), emptyRecords())
  assert.deepEqual(parseRecords('[]'), emptyRecords())
  assert.equal(initialsFor('a-9BLong'), 'A9B')
  const parsed = parseRecords(JSON.stringify({
    entries: [null, { id: 'flight', number: 3, score: -9, initials: '<Zzz!' }],
    booth: { starts: 'fake', arrivals: 1, conversions: 2 },
  }))
  assert.deepEqual(parsed.entries[0], { id: 'flight', number: 3, score: 0, shards: 0, combo: 0, initials: 'ZZZ' })
  assert.equal(parsed.totalFinishes, 3)
  assert.equal(parsed.booth.starts, 0)
  assert.equal(parsed.booth.conversions, 1)
})

test('denied storage and quota failures preserve the session board', () => {
  const denied = new RecordStore(() => { throw new Error('denied') })
  const full = new RecordStore(() => ({
    getItem: () => null,
    setItem: () => { throw new Error('quota exceeded') },
  }))
  for (const store of [denied, full]) {
    store.update(records => recordFinish(records, { id: 'first', score: 700, shards: 2, combo: 2 }))
    assert.equal(store.read().entries[0].score, 700)
    assert.equal(store.read().booth.finishes, 0)
  }
})

test('daily boards keep personal and older scores isolated across reads and renames', () => {
  const legacy = parseRecords(JSON.stringify({ entries: [{ id: 'old', number: 7, score: 30_000 }] }))
  const finish = { score: 500, shards: 5, combo: 3 }
  const firstDay = 20261212
  const nextDay = 20261213
  let records = recordFinish(legacy, { ...finish, id: 'yesterday' }, firstDay)
  records = recordFinish(records, { ...finish, id: 'today' }, nextDay)
  records = renameEntry(records, 'today', 'BOO', nextDay)
  records = parseRecords(JSON.stringify(records))
  assert.deepEqual(boardEntries(records).map(entry => entry.id), ['old'])
  assert.deepEqual(boardEntries(records, firstDay).map(entry => [entry.id, entry.initials]), [['yesterday', '']])
  assert.deepEqual(boardEntries(records, nextDay).map(entry => [entry.id, entry.initials]), [['today', 'BOO']])
  assert.deepEqual(boardEntries(records, 20261214), [])
  assert.equal(records.booth.finishes, 2)
  assert.equal(records.totalFinishes, 9)
})
