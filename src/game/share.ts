import { poster } from './art.ts'
import { gradeFor } from './engine.ts'
import type { Entry } from './records.ts'

export function scoreCard(entry: Pick<Entry, 'score' | 'shards' | 'combo'>): Promise<File | null> {
  return new Promise(resolve => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 640
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      resolve(null)
      return
    }
    poster(ctx, canvas.width, canvas.height)
    ctx.strokeStyle = '#ffe0aa80'
    ctx.lineWidth = 2
    ctx.strokeRect(24, 24, 1032, 592)
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff3e1'
    ctx.font = '800 38px system-ui, sans-serif'
    ctx.fillText('SKYWARD DRAFT', 70, 108)
    ctx.fillStyle = '#ffd99b'
    ctx.font = '800 26px system-ui, sans-serif'
    ctx.fillText(`GRADE ${gradeFor(entry.score)}`, 70, 208)
    ctx.fillStyle = '#fff3e1'
    ctx.font = '900 110px system-ui, sans-serif'
    ctx.fillText(new Intl.NumberFormat('en-US').format(entry.score), 65, 294, 505)
    ctx.font = '680 24px system-ui, sans-serif'
    ctx.fillStyle = '#ffd99b'
    ctx.fillText('POINTS', 72, 375)
    ctx.fillStyle = '#f5dce1'
    ctx.font = '550 24px system-ui, sans-serif'
    ctx.fillText(`${entry.shards} shards  ·  Best streak ${entry.combo}`, 72, 448)
    ctx.fillText('90-second flight', 72, 542)
    canvas.toBlob(blob => resolve(blob ? new File([blob], 'skyward-draft-score.png', { type: 'image/png' }) : null), 'image/png')
  })
}

export function downloadCard(card: File) {
  const url = URL.createObjectURL(card)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = card.name
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
