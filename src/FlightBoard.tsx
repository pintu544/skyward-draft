import { Icon } from './Icon.tsx'
import { gradeFor } from './game/engine.ts'
import { labelEntry, type Activity, type Entry } from './game/records.ts'

const format = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })

export function FlightBoard({ entries, current, seed }: { entries: Entry[]; current?: string; seed?: number }) {
  return (
    <section className="side-section board" aria-labelledby="board-title">
      <h2 id="board-title"><Icon name="trophy" size={19} /> Flight board</h2>
      <p className="board-local">Top 5 on this device</p>
      {seed !== undefined && <p className="board-seed">Daily seed <strong>{seed}</strong></p>}
      {entries.length ? (
        <ol className="leaderboard" aria-label="Top flights">
          {entries.map((entry, index) => (
            <li key={entry.id} className={entry.id === current ? 'current' : undefined}>
              <span className="rank">{String(index + 1).padStart(2, '0')}</span>
              <strong>{labelEntry(entry)}</strong>
              <span>{format.format(entry.score)}</span>
              <span className="board-grade" aria-label={`Grade ${gradeFor(entry.score)}`}>{gradeFor(entry.score)}</span>
            </li>
          ))}
        </ol>
      ) : <p className="board-empty">Finish a flight to set the first score.</p>}
    </section>
  )
}

export function BoothActivity({ activity, tally }: { activity: Activity; tally: (type: 'arrivals' | 'conversions') => void }) {
  const throughput = activity.visibleMs >= 60_000 ? format.format(Math.round(activity.starts * 3_600_000 / activity.visibleMs)) : '—'
  const replayRate = activity.finishes ? percent.format(activity.replays / activity.finishes) : '—'
  const conversion = activity.arrivals ? percent.format(activity.conversions / activity.arrivals) : '—'

  return (
    <details className="side-section activity">
      <summary>Booth activity</summary>
      <dl>
        <div><dt>Flights started</dt><dd>{format.format(activity.starts)}</dd></div>
        <div><dt>Starts per visible hour</dt><dd>{throughput}</dd></div>
        <div><dt>Replays per finish</dt><dd>{replayRate}</dd></div>
        <div><dt>Queue conversion</dt><dd>{conversion}</dd></div>
      </dl>
      <p>Queue conversion uses the staff tally. Count each arrival once and record their first flight.</p>
      <div className="tally">
        <button className="secondary" onClick={() => tally('arrivals')}>Log arrival</button>
        <button className="secondary" onClick={() => tally('conversions')} disabled={activity.conversions >= activity.arrivals}>Log first flight</button>
      </div>
      <p>{activity.conversions} of {activity.arrivals} arrivals flew</p>
    </details>
  )
}
