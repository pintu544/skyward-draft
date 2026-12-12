import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Icon } from './Icon.tsx'
import { BoothActivity, FlightBoard } from './FlightBoard.tsx'
import { FlightResult } from './FlightResult.tsx'
import { FlightAudio } from './game/audio.ts'
import { boardEntries, recordFinish, RecordStore, renameEntry, STORAGE_KEY } from './game/records.ts'
import { flight, laneY, poster } from './game/art.ts'
import {
  activatePower, chooseUpgrade, dailySeed, DRAFT_SECONDS, draftRemaining, multiplier, newRun, powerCooldown, RUN_SECONDS, setLane,
  stepRun, surge, UPGRADES, WAVE_NAMES, WAVE_TIMES, type Power, type Run, type Upgrade, type Wave,
} from './game/engine.ts'

const BOOTH = new URLSearchParams(window.location.search).get('booth') === '1'
const BOOTH_IDLE_MS = 20_000
const UTC_DAY_MS = 86_400_000
const touchDevice = window.matchMedia('(any-pointer: coarse)')
const osMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const powerControls = [
  { id: 'dash', label: 'Dash', shortcut: 'Space' },
  { id: 'phase', label: 'Phase', shortcut: 'F' },
] as const

type Screen = 'home' | 'flight' | 'draft' | 'paused' | 'result'

interface View {
  screen: Screen
  seconds: number
  draftSeconds: number
  wave: Wave
  score: number
  combo: number
  final: boolean
  shields: number
  saves: number
  dashCooldown: number
  phaseCooldown: number
}

const home: View = {
  screen: 'home', seconds: RUN_SECONDS, draftSeconds: DRAFT_SECONDS, wave: 0, score: 0, combo: 0, final: false, shields: 0, saves: 0,
  dashCooldown: 0, phaseCooldown: 0,
}

function viewOf(run: Run, paused: boolean): View {
  return {
    screen: paused ? 'paused' : run.phase,
    seconds: Math.ceil(RUN_SECONDS - run.elapsed),
    draftSeconds: Math.ceil(draftRemaining(run)),
    wave: run.wave,
    score: run.score,
    combo: run.combo,
    final: surge(run),
    shields: run.shields,
    saves: run.saves,
    dashCooldown: powerCooldown(run, 'dash'),
    phaseCooldown: powerCooldown(run, 'phase'),
  }
}

function timeText(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const scoreText = new Intl.NumberFormat('en-US').format

export function App() {
  const [view, setView] = useState(home)
  const [store] = useState(() => new RecordStore(() => window.localStorage))
  const [records, setRecords] = useState(() => store.read())
  const [todaySeed, setTodaySeed] = useState(dailySeed)
  const [audio] = useState(() => new FlightAudio())
  const [attractPaused, setAttractPaused] = useState(false)
  const [sharing, setSharing] = useState(false)
  const flightId = useRef('')
  const [quiet, setQuiet] = useState(true)
  const [reduced, setReduced] = useState(osMotion.matches)
  const [untimed, setUntimed] = useState(false)
  const run = useRef<Run | null>(null)
  const paused = useRef(false)
  const lastView = useRef(home)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLElement>(null)
  const visualLane = useRef(1)
  const previousScreen = useRef<Screen>('home')

  const publish = useCallback(() => {
    const snapshot = run.current ? viewOf(run.current, paused.current) : home
    const last = lastView.current
    if (snapshot.screen === last.screen && snapshot.seconds === last.seconds && snapshot.wave === last.wave &&
        snapshot.score === last.score && snapshot.combo === last.combo && snapshot.draftSeconds === last.draftSeconds &&
        snapshot.shields === last.shields && snapshot.saves === last.saves && snapshot.final === last.final &&
        snapshot.dashCooldown === last.dashCooldown && snapshot.phaseCooldown === last.phaseCooldown) return
    lastView.current = snapshot
    setView(snapshot)
  }, [])

  const start = useCallback(() => {
    const previous = lastView.current.screen
    if (previous !== 'home' && previous !== 'result') return
    const random = crypto.getRandomValues(new Uint32Array(4))
    flightId.current = random.join('-')
    run.current = BOOTH ? newRun(dailySeed(), 'booth') : newRun(random[0], untimed ? 'untimed' : 'timed')
    if (BOOTH) setRecords(store.update(records => ({
      ...records,
      booth: { ...records.booth, starts: records.booth.starts + 1, replays: records.booth.replays + (previous === 'result' ? 1 : 0) },
    })))
    audio.unlock()
    audio.play('launch')
    visualLane.current = 1
    paused.current = false
    publish()
  }, [audio, publish, store, untimed])

  const goHome = useCallback(() => {
    run.current = null
    paused.current = false
    publish()
  }, [publish])

  const togglePause = useCallback(() => {
    if (!run.current || run.current.phase === 'result') return
    paused.current = !paused.current
    publish()
  }, [publish])

  const pick = useCallback((id: Upgrade) => {
    if (run.current && !paused.current && chooseUpgrade(run.current, id)) {
      audio.play('pick')
      publish()
    }
  }, [audio, publish])

  const move = useCallback((offset: number) => {
    if (run.current && !paused.current) setLane(run.current, run.current.lane + offset)
  }, [])

  const usePower = useCallback((power: Power) => {
    const session = run.current
    if (!session || paused.current || !activatePower(session, power)) return
    if (power === 'dash') visualLane.current = session.lane
    publish()
  }, [publish])

  useEffect(() => () => audio.close(), [audio])

  useEffect(() => {
    if (!BOOTH) return
    let timer = 0
    const refresh = () => {
      const now = Date.now()
      setTodaySeed(dailySeed(new Date(now)))
      window.clearTimeout(timer)
      timer = window.setTimeout(refresh, UTC_DAY_MS - now % UTC_DAY_MS)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setRecords(store.read())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [store])

  useEffect(() => {
    if (!BOOTH) return
    let since = document.hidden ? null : performance.now()
    const flush = () => {
      if (since === null) return
      const now = performance.now()
      const elapsed = Math.max(0, Math.round(now - since))
      since = now
      if (elapsed) setRecords(store.update(records => ({
        ...records, booth: { ...records.booth, visibleMs: records.booth.visibleMs + elapsed },
      })))
    }
    const visibility = () => {
      if (document.hidden) {
        flush()
        since = null
      } else if (since === null) {
        since = performance.now()
      }
    }
    const hide = () => { flush(); since = null }
    const show = () => { if (!document.hidden && since === null) since = performance.now() }
    const interval = window.setInterval(flush, 15_000)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
    }
  }, [store])

  useEffect(() => {
    if (!BOOTH || sharing || (view.screen !== 'result' && view.screen !== 'paused')) return
    let lastActivity = performance.now()
    let timeout = 0
    const activity = () => { lastActivity = performance.now() }
    const check = () => {
      const remaining = BOOTH_IDLE_MS - (performance.now() - lastActivity)
      if (remaining <= 0) goHome()
      else timeout = window.setTimeout(check, remaining)
    }
    timeout = window.setTimeout(check, BOOTH_IDLE_MS)
    const inputs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'focusin']
    for (const input of inputs) window.addEventListener(input, activity, { passive: true })
    return () => {
      window.clearTimeout(timeout)
      for (const input of inputs) window.removeEventListener(input, activity)
    }
  }, [goHome, sharing, view.screen])

  useEffect(() => {
    const change = () => setReduced(osMotion.matches)
    osMotion.addEventListener('change', change)
    return () => osMotion.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, select, textarea, [contenteditable]')) return
      const key = event.key.toLowerCase()
      const screen = lastView.current.screen
      const active = screen === 'flight' || screen === 'draft' || screen === 'paused'
      const target = event.target instanceof HTMLElement ? event.target : null
      const gameFocused = target?.closest('.game')
      if (screen === 'flight' && ['arrowup', 'arrowleft', 'w', 'a', 'arrowdown', 'arrowright', 's', 'd'].includes(key)) {
        event.preventDefault()
        if (!event.repeat) move(['arrowup', 'arrowleft', 'w', 'a'].includes(key) ? -1 : 1)
        return
      }
      if (screen === 'flight' && gameFocused && key === ' ' && run.current?.picks.includes('dash') &&
          !target?.closest('button, a, summary')) {
        event.preventDefault()
        if (!event.repeat) usePower('dash')
        return
      }
      if (event.repeat) return
      if (active && (key === 'escape' || key === 'p')) {
        event.preventDefault()
        togglePause()
      } else if (screen === 'flight' && gameFocused && key === 'f') {
        usePower('phase')
      } else if (screen === 'draft' && ['1', '2', '3'].includes(key)) {
        const id = run.current?.offer[Number(key) - 1]
        if (id) pick(id)
      } else if ((screen === 'home' || screen === 'result') && (key === ' ' || key === 'enter') &&
          !(event.target instanceof HTMLElement && event.target.closest('button, a, summary'))) {
        event.preventDefault()
        start()
      }
    }
    const onVisibility = () => {
      if (document.hidden && run.current && run.current.phase !== 'result' && !paused.current) togglePause()
    }
    window.addEventListener('keydown', handleKey)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [move, pick, start, togglePause, usePower])

  useEffect(() => {
    if (previousScreen.current === view.screen) return
    const starting = previousScreen.current === 'home' || previousScreen.current === 'result'
    previousScreen.current = view.screen
    if (starting && view.screen === 'flight' && (stage.current?.getBoundingClientRect().top ?? 0) < 0) {
      stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    stage.current?.querySelector<HTMLElement>('[data-phase-focus]')?.focus({ preventScroll: true })
  }, [view.screen])

  const attract = BOOTH && !reduced && !attractPaused
  const animate = view.screen === 'flight' || (view.screen === 'draft' && (BOOTH || !untimed)) ||
    (view.screen === 'home' && attract)

  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return
    let frameId = 0
    let previous = 0
    let width = 0
    let height = 0

    const draw = (now: number) => {
      if (!width || !height) return
      const session = run.current
      if (!session || session.phase === 'result') {
        poster(ctx, width, height, now / 1000, !session && attract)
      } else {
        flight(ctx, width, height, session, visualLane.current, reduced)
      }
    }
    const resize = () => {
      const rect = element.getBoundingClientRect()
      width = rect.width
      height = rect.height
      if (!width || !height) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      element.width = Math.round(width * dpr)
      element.height = Math.round(height * dpr)
      ctx.setTransform(element.width / width, 0, 0, element.height / height, 0, 0)
      draw(performance.now())
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()

    const frame = (now: number) => {
      const delta = previous ? Math.min(.25, (now - previous) / 1000) : 0
      previous = now
      const session = run.current
      if (session && !paused.current && !document.hidden) {
        const beforePhase = session.phase
        const beforeFeedback = session.feedback
        const beforeSurge = surge(session)
        stepRun(session, delta)
        if (session.feedback && session.feedback !== beforeFeedback) {
          audio.play(session.feedback.kind)
          if (session.feedback.kind === 'hit' && !reduced && touchDevice.matches) navigator.vibrate?.(28)
        }
        if (beforePhase === 'draft' && session.phase === 'flight') audio.play('pick')
        if (!beforeSurge && surge(session)) audio.play('surge')
        if (beforePhase !== 'result' && session.phase === 'result') {
          audio.play('finish')
          setRecords(store.update(records => recordFinish(records, {
            id: flightId.current, score: session.score, shards: session.shards, combo: session.bestCombo,
          }, BOOTH ? session.seed : undefined)))
        }
        visualLane.current = reduced ? session.lane :
          visualLane.current + (session.lane - visualLane.current) * (1 - Math.exp(-35 * delta))
        publish()
      }
      draw(now)
      frameId = requestAnimationFrame(frame)
    }
    if (animate) frameId = requestAnimationFrame(frame)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frameId)
    }
  }, [animate, attract, audio, publish, reduced, store, view.screen])

  const pointToLane = (event: PointerEvent<HTMLCanvasElement>) => {
    const session = run.current
    if (!event.isPrimary || event.button !== 0 || !session || paused.current || session.phase !== 'flight') return
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    const relativeY = (event.clientY - rect.top) / rect.height
    setLane(session, (relativeY - laneY(0)) / (laneY(1) - laneY(0)))
    stage.current?.querySelector<HTMLElement>('[data-phase-focus]')?.focus({ preventScroll: true })
  }

  const session = run.current
  const flightActive = view.screen === 'flight'
  const inGame = flightActive || view.screen === 'draft' || view.screen === 'paused'
  const showMotionControl = reduced ? 'Motion reduced' : 'Motion on'
  const progress = RUN_SECONDS - view.seconds
  const seed = BOOTH ? session?.seed ?? todaySeed : undefined
  const entries = boardEntries(records, seed)
  const entry = view.screen === 'result' ? entries.find(candidate => candidate.id === flightId.current) : undefined
  const waitingForWave = BOOTH && view.wave > 0 && view.draftSeconds > 0
  const equippedPowers = powerControls.filter(control => session?.picks.includes(control.id))
  const selectName = (initials: string) => {
    if (!entry) return
    setRecords(store.update(records => renameEntry(records, entry.id, initials, seed)))
  }
  const tally = (type: 'arrivals' | 'conversions') => {
    setRecords(store.update(records => {
      const { booth } = records
      if (type === 'conversions' && booth.conversions >= booth.arrivals) return records
      return { ...records, booth: { ...booth, [type]: booth[type] + 1 } }
    }))
  }

  return (
    <div className={`shell${BOOTH ? ' booth' : ''}`}>
      <header className="masthead">
        <div className="brand">
          <span className="brand-mark"><Icon name="mark" size={23} /></span>
          <div>Skyward Draft{seed !== undefined && <span className="masthead-seed">Daily seed {seed}</span>}</div>
        </div>
        <div className="settings">
          <button className="utility" aria-pressed={!quiet} aria-label="Sound" onClick={() => { audio.setEnabled(quiet); setQuiet(!quiet) }}>
            <Icon name={quiet ? 'mute' : 'sound'} size={18} /><span>{quiet ? 'Sound off' : 'Sound on'}</span>
          </button>
          <button className="utility" aria-pressed={reduced} aria-label="Reduce motion" onClick={() => setReduced(!reduced)}>
            <Icon name="motion" size={18} /><span>{showMotionControl}</span>
          </button>
        </div>
      </header>

      <main className="layout">
        {view.screen !== 'home' && <h1 className="sr-only">Skyward Draft</h1>}
        <div className="game">
          <section ref={stage} className={`stage stage--${view.screen}`} aria-label="Skyward Draft game">
            <canvas ref={canvas} aria-hidden="true" onPointerDown={pointToLane} />
            <div className="frame-lines" aria-hidden="true"><i /><i /><i /><i /></div>
            {view.screen === 'home' && BOOTH && !reduced && (
              <button className="utility attract" onClick={() => setAttractPaused(!attractPaused)}
                aria-label={attractPaused ? 'Play attract preview' : 'Pause attract preview'}>
                <Icon name={attractPaused ? 'play' : 'pause'} size={17} /> <span>{attractPaused ? 'Play preview' : 'Pause preview'}</span>
              </button>
            )}
            {view.screen === 'home' && (
              <div className="home-panel">
                <h1>Skyward<br /><em>Draft</em></h1>
                <p>Dodge the storm. Collect shards.<br className="wide-break" /> Draft upgrades on the fly.</p>
                <div className="launch">
                  <button className="primary" data-phase-focus onClick={start}>Start flight <Icon name="arrow" /></button>
                  <span>90s <b>·</b> 3 waves</span>
                </div>
              </div>
            )}

            {inGame && (
              <div className="hud">
                <div className="hud-score"><span>Score</span><strong>{scoreText(view.score)}</strong></div>
                <div className="route">
                  <div className="route-name">{view.final ? 'Final surge' : `Wave ${view.wave + 1} / 3`}</div>
                  <div className="meter" aria-hidden="true">
                    <div style={{ width: `${100 * progress / RUN_SECONDS}%` }} />
                    {WAVE_TIMES.slice(1).map(at => <i key={at} style={{ left: `${100 * at / RUN_SECONDS}%` }} />)}
                  </div>
                </div>
                <div className="hud-time"><span>Time</span><strong>{timeText(view.seconds)}</strong></div>
                <button className="utility pause" onClick={togglePause} aria-label={view.screen === 'paused' ? 'Resume flight' : 'Pause flight'}>
                  <Icon name={view.screen === 'paused' ? 'play' : 'pause'} />
                </button>
              </div>
            )}

            {flightActive && (
              <>
                <div className="flight-status">
                  <div className="wave-name">
                    <span role="status">{view.final ? <><Icon name="bolt" size={16} /> Double barriers ahead</> : WAVE_NAMES[view.wave]}</span>
                    {waitingForWave && <span> · Starts in {view.draftSeconds}s</span>}
                  </div>
                  <div className="combo">{session && multiplier(view.combo, session.picks.includes('tailwind') ? 6 : 5)}× <span>Combo</span></div>
                </div>
                <p className="sr-only" tabIndex={-1} data-phase-focus>Flight in progress. Use the arrow keys to steer and P to pause.</p>
                {session && session.picks.length > 0 && (
                  <div className="equipped" aria-label="Equipped upgrades">
                    {session.picks.map(id => (
                      <span key={id}><Icon name={UPGRADES[id].icon} size={15} /> {UPGRADES[id].name}
                        {id === 'aegis' ? ` · ${session.shields}` : id === 'reserve' ? ` · ${session.saves}` : ''}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}

            {view.screen === 'draft' && session && (
              <div className="overlay draft-panel">
                <div className="overlay-inner">
                  <div className="draft-heading">
                    <h2 tabIndex={-1} data-phase-focus>Pick an upgrade</h2>
                    {session.draftMode !== 'untimed' && <span className="draft-timer" aria-label={`${view.draftSeconds} seconds to pick`}>{view.draftSeconds}s</span>}
                  </div>
                  <p>{WAVE_NAMES[view.wave]} is next. {session.draftMode === 'untimed' ? 'The flight clock resumes after your pick.' : 'Option 1 locks in when time runs out.'}</p>
                  <div className="draft-options">
                    {session.offer.map((id, index) => (
                      <button className="draft-card" key={id} onClick={() => pick(id)}>
                        <Icon name={UPGRADES[id].icon} size={26} />
                        <strong>{UPGRADES[id].name}</strong>
                        <span>{UPGRADES[id].description}{((id === 'dash' && session.picks.includes('phase')) ||
                          (id === 'phase' && session.picks.includes('dash'))) && ' Together, Dash phases through barriers.'}</span>
                        <kbd>{index + 1}</kbd>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {view.screen === 'paused' && (
              <div className="overlay"><div className="overlay-inner compact-panel">
                <h2>Flight paused</h2>
                <div className="actions">
                  <button className="primary" onClick={togglePause} data-phase-focus>Resume <Icon name="play" size={18} /></button>
                  <button className="secondary" onClick={goHome}>End flight</button>
                </div>
                {BOOTH && <p>Returns to start after 20 seconds idle.</p>}
              </div></div>
            )}

            {view.screen === 'result' && session && (
              <FlightResult result={{ score: session.score, shards: session.shards, combo: session.bestCombo }} entry={entry}
                booth={BOOTH} replay={start} rename={selectName} onSharing={setSharing} />
            )}
          </section>

          <div className="flight-strip">
            {flightActive ? (
              <>
                <div className="steering">
                  <button className="secondary steer" onClick={() => move(-1)}><Icon name="up" size={18} /> Up</button>
                  <span>Tap a lane or use the arrow keys</span>
                  <button className="secondary steer" onClick={() => move(1)}>Down <Icon name="down" size={18} /></button>
                </div>
                {equippedPowers.length > 0 && (
                  <div className="flight-powers" role="group" aria-label="Flight powers">
                    {equippedPowers.map(({ id, label, shortcut }) => {
                      const cooldown = id === 'dash' ? view.dashCooldown : view.phaseCooldown
                      return (
                        <button key={id} className="secondary power" aria-keyshortcuts={shortcut} aria-disabled={cooldown > 0}
                          onClick={() => usePower(id)}>
                          <Icon name={UPGRADES[id].icon} size={17} /> {label}
                          <span>{cooldown > 0 ? `${cooldown}s` : 'Ready'}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="control-hints">
                <span><kbd>↑</kbd> <kbd>↓</kbd> Steer</span>
                <span><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Draft</span>
                <span><kbd>P</kbd> Pause</span>
              </div>
            )}
          </div>
        </div>

        <aside className="side">
          <FlightBoard entries={entries} current={entry?.id} seed={seed} />
          <section className="guide side-section" aria-labelledby="guide-title">
            <h2 id="guide-title">How to fly</h2>
            <div className="instruction"><span className="guide-icon mint"><Icon name="shard" /></span><div><strong>Collect shards</strong><p>Chain pickups to raise your multiplier.</p></div></div>
            <div className="instruction"><span className="guide-icon peach"><Icon name="hazard" /></span><div><strong>Dodge barriers</strong><p>Switch lanes to protect your streak.</p></div></div>
            <div className="instruction"><span className="guide-icon gold"><Icon name="bolt" /></span><div><strong>Draft upgrades</strong><p>Pick a new power between waves.</p></div></div>
            {!BOOTH && view.screen === 'home' && (
              <label className="untimed"><input type="checkbox" checked={untimed} onChange={event => setUntimed(event.target.checked)} /> Untimed drafts</label>
            )}
          </section>
          {BOOTH && <BoothActivity activity={records.booth} tally={tally} />}
        </aside>
      </main>
    </div>
  )
}
