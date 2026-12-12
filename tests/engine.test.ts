import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  activatePower, chooseUpgrade, dailySeed, draftRemaining, gradeFor, multiplier, newRun, powerCooldown, resolveRow, setLane, stepRun, surge,
} from '../src/game/engine.ts'
import type { Row, Run, Upgrade } from '../src/game/engine.ts'

const shard: Row = { at: 2, lead: 1, cells: [null, 'shard', 'hazard'] }

function draft(run: Run, ...offers: Upgrade[]) {
  run.phase = 'draft'
  run.offer = offers
}

test('shards increase the streak, multiplier and score at defined boundaries', () => {
  const run = newRun(1)
  for (let index = 0; index < 8; index++) resolveRow(run, shard)
  assert.equal(run.score, 1400)
  assert.equal(run.bestCombo, 8)
  assert.equal(multiplier(3), 1)
  assert.equal(multiplier(4), 2)
  assert.equal(multiplier(80), 5)
  setLane(run, 0)
  resolveRow(run, shard)
  assert.equal(run.combo, 0)
  assert.equal(run.bestCombo, 8)
})

test('hits reset streak and cannot take the score below zero', () => {
  const run = newRun(1)
  resolveRow(run, shard)
  setLane(run, 2)
  resolveRow(run, shard)
  assert.equal(run.score, 0)
  assert.equal(run.hits, 1)
  assert.equal(run.combo, 0)
})

test('every grade threshold is inclusive', () => {
  assert.deepEqual([0, 3999, 4000, 9999, 10000, 19999, 20000, 29999, 30000].map(gradeFor),
    ['D', 'D', 'C', 'C', 'B', 'B', 'A', 'A', 'S'])
})

test('a draft accepts one offered upgrade and protects exactly three hits', () => {
  const run = newRun(2)
  draft(run, 'aegis', 'magnet', 'reserve')
  assert.equal(chooseUpgrade(run, 'overdrive'), false)
  assert.equal(chooseUpgrade(run, 'aegis'), true)
  assert.equal(chooseUpgrade(run, 'magnet'), false)
  resolveRow(run, shard)
  setLane(run, 2)
  for (let index = 0; index < 3; index++) resolveRow(run, shard)
  assert.equal(run.combo, 1)
  assert.equal(run.hits, 0)
  resolveRow(run, shard)
  assert.equal(run.hits, 1)
})

test('magnet reaches adjacent lanes while overdrive adds 25% to shard value', () => {
  const run = newRun(3)
  draft(run, 'magnet')
  chooseUpgrade(run, 'magnet')
  draft(run, 'overdrive')
  chooseUpgrade(run, 'overdrive')
  setLane(run, 0)
  resolveRow(run, shard)
  assert.equal(run.score, 125)
  setLane(run, 2)
  resolveRow(run, shard)
  assert.equal(run.hits, 1)
})

test('reserve charges, raised multiplier cap and surge-only doubling apply', () => {
  const run = newRun(4)
  run.picks = ['tailwind', 'afterburn']
  run.combo = 19
  resolveRow(run, shard)
  assert.equal(run.score, 600)
  resolveRow(run, { at: 75, lead: 1, cells: [null, 'charge', null] })
  assert.equal(run.score, 2760)
  draft(run, 'reserve')
  chooseUpgrade(run, 'reserve')
  setLane(run, 0)
  for (let index = 0; index < 3; index++) resolveRow(run, shard)
  assert.equal(run.combo, 21)
  resolveRow(run, shard)
  assert.equal(run.combo, 0)
})

test('lane dash crosses the center to scoop shards and recharges on the flight clock', () => {
  const run = newRun(1)
  assert.equal(activatePower(run, 'dash'), false)
  draft(run, 'dash')
  assert.equal(activatePower(run, 'dash'), false)
  chooseUpgrade(run, 'dash')
  run.elapsed = 2
  setLane(run, 2)
  assert.equal(activatePower(run, 'dash'), true)
  assert.equal(run.lane, 0)
  resolveRow(run, { ...shard, at: 2.1 })
  assert.equal(run.score, 100)
  resolveRow(run, { ...shard, at: 2.45 })
  assert.equal(run.score, 100)
  assert.equal(run.combo, 0)
  run.elapsed = 4.999
  assert.equal(activatePower(run, 'dash'), false)
  run.elapsed = 5
  assert.equal(activatePower(run, 'dash'), true)
  assert.equal(run.lane, 2)
  resolveRow(run, { ...shard, at: 5.1 })
  assert.equal(run.hits, 1, 'dash alone cannot land in a hazard safely')
})

test('hazard phase protects the streak and preserves shield charges until it expires', () => {
  const run = newRun(1)
  draft(run, 'phase')
  chooseUpgrade(run, 'phase')
  resolveRow(run, shard)
  run.elapsed = 2
  run.shields = 1
  setLane(run, 2)
  assert.equal(activatePower(run, 'phase'), true)
  resolveRow(run, { ...shard, at: 2.1 })
  resolveRow(run, { ...shard, at: 2.3, cells: [null, 'charge', 'barrier'] })
  assert.equal(run.combo, 1)
  assert.equal(run.hits, 0)
  assert.equal(run.shields, 1)
  resolveRow(run, { ...shard, at: 2.45 })
  assert.equal(run.shields, 0)
  resolveRow(run, { ...shard, at: 2.5 })
  assert.equal(run.hits, 1)
  run.elapsed = 5.999
  assert.equal(activatePower(run, 'phase'), false)
  run.elapsed = 6
  assert.equal(activatePower(run, 'phase'), true)
  run.elapsed = 63.211328125000006
  assert.equal(activatePower(run, 'phase'), true)
  assert.equal(powerCooldown(run, 'phase'), 4)
})

test('equipping both powers makes Dash collect through a blocked landing lane', () => {
  const run = newRun(1)
  for (const id of ['phase', 'dash'] as const) {
    draft(run, id)
    chooseUpgrade(run, id)
  }
  run.elapsed = 1
  activatePower(run, 'phase')
  run.elapsed = 2
  setLane(run, 0)
  assert.equal(activatePower(run, 'phase'), false)
  assert.equal(activatePower(run, 'dash'), true)
  resolveRow(run, { ...shard, at: 2.1, cells: ['barrier', 'charge', 'barrier'] })
  assert.equal(run.score, 180)
  assert.equal(run.hits, 0)
  assert.equal(run.combo, 1)
  assert.equal(run.powerReadyAt.phase, 5)
  setLane(run, 0)
  resolveRow(run, { ...shard, at: 2.2, cells: ['hazard', 'shard', null] })
  assert.equal(run.hits, 1, 'steering out of the dash ends its protection')
})

test('wave boundaries, surge and finish are deterministic on the shared clock', () => {
  const run = newRun(15)
  stepRun(run, 24.999)
  assert.equal(run.wave, 0)
  assert.equal(run.phase, 'flight')
  stepRun(run, 0.002)
  assert.equal(run.phase, 'draft')
  assert.equal(run.wave, 1)
  assert.equal(new Set(run.offer).size, 3)
  assert.ok(draftRemaining(run) < 8)
  const first = run.offer[0]
  stepRun(run, 55 - run.elapsed)
  assert.equal(run.wave, 2)
  assert.equal(run.phase, 'draft')
  assert.deepEqual(run.picks, [first])
  assert.ok(!run.offer.includes(first))
  chooseUpgrade(run, run.offer[1])
  stepRun(run, 19.99)
  assert.equal(surge(run), false)
  stepRun(run, 0.01)
  assert.equal(surge(run), true)
  stepRun(run, 15)
  assert.equal(run.phase, 'result')
  assert.equal(run.elapsed, 90)
  stepRun(run, 1_000)
  assert.equal(run.elapsed, 90)
})

test('untimed draft holds the clock through a long idle and resumes after a pick', () => {
  const run = newRun(7, 'untimed')
  stepRun(run, 60)
  assert.equal(run.elapsed, 25)
  stepRun(run, 100)
  assert.equal(run.elapsed, 25)
  chooseUpgrade(run, run.offer[2])
  stepRun(run, 30)
  assert.equal(run.elapsed, 55)
  assert.equal(run.wave, 2)
})

test('the daily seed uses UTC midnight regardless of the player clock offset', () => {
  assert.equal(dailySeed(new Date('2026-12-12T00:00:00Z')), 20261212)
  assert.equal(dailySeed(new Date('2026-12-13T02:59:59+03:00')), 20261212)
  assert.equal(dailySeed(new Date('2026-12-12T19:00:00-05:00')), 20261213)
})

test('booth replays share the same course even when picks and pick times differ', () => {
  const seed = dailySeed(new Date('2026-12-12T18:20:00Z'))
  const early = newRun(seed, 'booth')
  const late = newRun(seed, 'booth')
  for (let tick = 1; tick <= 900; tick++) {
    stepRun(early, .1)
    stepRun(late, .1)
    if (early.phase === 'draft') {
      assert.deepEqual(early.offer, late.offer)
      chooseUpgrade(early, early.offer[1])
    }
    assert.deepEqual(early.rows, late.rows)
  }
  assert.equal(early.phase, 'result')
  assert.equal(late.phase, 'result')
  assert.notEqual(early.picks[0], late.picks[0])
})

test('both drafts always offer a route to the combination and never repeat a card', () => {
  const powers: Upgrade[] = ['dash', 'phase']
  const firstPowers = new Set<Upgrade>()
  for (let seed = 20261201; seed <= 20261231; seed++) {
    const run = newRun(seed, 'booth')
    stepRun(run, 25)
    const firstOffer = run.offer.slice()
    const first = firstOffer.filter(id => powers.includes(id))
    assert.equal(first.length, 1)
    firstPowers.add(first[0])
    assert.equal(chooseUpgrade(run, first[0]), true)
    stepRun(run, 30)
    const second = run.offer.filter(id => powers.includes(id))
    assert.equal(second.length, 1)
    assert.equal(new Set([...firstOffer, ...run.offer]).size, 6)
    assert.equal(chooseUpgrade(run, second[0]), true)
    assert.deepEqual(new Set(run.picks), new Set(powers))
  }
  assert.deepEqual(firstPowers, new Set(powers))
})

test('every generated row retains one safe pickup lane', () => {
  const run = newRun(72)
  let checked = 0
  for (let index = 0; index < 9000; index++) {
    stepRun(run, 0.01)
    for (const row of run.rows) {
      assert.equal(row.cells.filter(cell => cell === 'shard' || cell === 'charge').length, 1)
      checked++
    }
  }
  assert.ok(checked > 100)
})

test('a clean route through all three waves can reach grade S', () => {
  const run = newRun(11, 'untimed')
  while (run.phase !== 'result') {
    if (run.phase === 'draft') chooseUpgrade(run, run.offer[0])
    const next = run.rows[0]
    if (next) setLane(run, next.cells.findIndex(cell => cell === 'shard' || cell === 'charge'))
    stepRun(run, 0.025)
  }
  assert.equal(run.hits, 0)
  assert.equal(run.shards, run.bestCombo)
  assert.equal(gradeFor(run.score), 'S')
})
