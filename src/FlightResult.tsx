import { useEffect, useState } from 'react'
import { Icon } from './Icon.tsx'
import { gradeFor } from './game/engine.ts'
import { initialsFor, type Entry } from './game/records.ts'
import { downloadCard, scoreCard } from './game/share.ts'

const format = new Intl.NumberFormat('en-US')

export function FlightResult({ result, entry, booth, replay, rename, onSharing }: {
  result: Pick<Entry, 'score' | 'shards' | 'combo'>
  entry?: Entry
  booth: boolean
  replay: () => void
  rename: (initials: string) => void
  onSharing: (sharing: boolean) => void
}) {
  const [card, setCard] = useState<File | null>(null)
  const [status, setStatus] = useState('')
  const [sharing, setSharing] = useState(false)
  const [initials, setInitials] = useState(entry?.initials ?? '')
  const { score, shards, combo } = result
  const grade = gradeFor(score)

  useEffect(() => {
    let open = true
    scoreCard({ score, shards, combo }).then(file => {
      if (!open) return
      setCard(file)
      if (!file) setStatus('Score image is unavailable.')
    }).catch(() => { if (open) setStatus('Score image is unavailable.') })
    return () => { open = false }
  }, [score, shards, combo])

  const share = async () => {
    if (!card || sharing) return
    const shareData = { files: [card], title: 'Skyward Draft', text: `${format.format(score)} points · Grade ${grade}` }
    setSharing(true)
    onSharing(true)
    try {
      if (navigator.canShare?.({ files: [card] })) {
        await navigator.share(shareData)
        setStatus('Score card shared.')
      } else {
        downloadCard(card)
        setStatus('Score card downloaded.')
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setStatus('Sharing canceled.')
      } else {
        try {
          downloadCard(card)
          setStatus('Score card downloaded.')
        } catch {
          setStatus('Score card could not be saved. Try again.')
        }
      }
    } finally {
      setSharing(false)
      onSharing(false)
    }
  }

  return (
    <div className="result-panel">
      <span className="grade"><span className="sr-only">Grade </span>{grade}</span>
      <h2>Flight complete</h2>
      <div className="result-score">{format.format(score)} <span>pts</span></div>
      <p>{shards} shards <b>·</b> Best streak {combo}</p>
      <div className="actions">
        <button className="primary" onClick={replay} data-phase-focus>Fly again <Icon name="replay" size={18} /></button>
        <button className="secondary" onClick={() => void share()} disabled={!card || sharing}>
          Share score <Icon name="share" size={17} />
        </button>
      </div>
      {entry && (
        <form className="initials-form" onSubmit={event => {
          event.preventDefault()
          rename(initials)
          setStatus('Flight board updated.')
        }}>
          <label htmlFor="initials">Board initials</label>
          <input id="initials" value={initials} placeholder="ABC" maxLength={3} autoComplete="off" spellCheck={false}
            onChange={event => setInitials(initialsFor(event.target.value))} />
          <button className="secondary" type="submit" disabled={initials === entry.initials}>Save</button>
        </form>
      )}
      {booth && <p className="reset-note">Returns to start after 20 seconds idle.</p>}
      <div className="result-status" role="status">{status}</div>
    </div>
  )
}
