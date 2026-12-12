import { LANES, phaseActive, surge, type Cell, type Run } from './engine.ts'

type Context = CanvasRenderingContext2D
type Point = readonly [number, number]

const terrain: Point[][] = [
  [[0,.76],[.06,.71],[.14,.72],[.22,.63],[.27,.65],[.33,.59],[.39,.68],[.48,.74],[.55,.68],[.62,.68],[.68,.59],[.72,.61],[.8,.53],[.85,.65],[.9,.61],[.96,.67],[1,.63]],
  [[0,.83],[.12,.75],[.19,.8],[.28,.7],[.37,.8],[.42,.78],[.51,.83],[.6,.72],[.65,.75],[.73,.65],[.78,.72],[.84,.76],[.9,.66],[.98,.76],[1,.74]],
  [[0,.9],[.07,.82],[.12,.85],[.21,.77],[.26,.84],[.36,.91],[.47,.86],[.55,.91],[.67,.82],[.76,.85],[.89,.74],[.96,.8],[1,.78]],
  [[0,.94],[.06,.89],[.14,.96],[.24,.91],[.32,.97],[.42,.92],[.52,.98],[.65,.92],[.74,.96],[.82,.9],[.92,.95],[1,.87]],
]

const starField = Array.from({ length: 95 }, (_, i) => ({
  x: ((i * 173 + 137) % 997) / 997,
  y: ((i * 83 + 23) % 499) / 499,
  size: i % 13 === 0 ? 1.6 : i % 4 === 0 ? 1.1 : 0.65,
  opacity: 0.12 + (i % 7) * 0.08,
}))

function polygon(ctx: Context, fill: string | CanvasGradient, points: readonly Point[]) {
  ctx.beginPath()
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

function line(ctx: Context, color: string, width: number, points: readonly Point[]) {
  ctx.beginPath()
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function linear(ctx: Context, x: number, y: number, x2: number, y2: number, colors: string[]) {
  const gradient = ctx.createLinearGradient(x, y, x2, y2)
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  return gradient
}

function circle(ctx: Context, x: number, y: number, radius: number, fill?: string | CanvasGradient, outline?: string) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (outline) {
    ctx.strokeStyle = outline
    ctx.lineWidth = 1
    ctx.stroke()
  }
}

function stars(ctx: Context, width: number, height: number) {
  for (const star of starField) {
    ctx.fillStyle = `rgba(235,221,255,${star.opacity})`
    ctx.fillRect(star.x * width, star.y * height, star.size, star.size)
  }
}

function ridges(ctx: Context, width: number, height: number, colors: string[]) {
  terrain.forEach((ridge, i) => {
    const points: Point[] = ridge.map(([x, y]) => [x * width, y * height])
    polygon(ctx, colors[i], [...points, [width, height], [0, height]])
    for (let j = i % 2; j < points.length - 1; j += 4) {
      const [x, y] = points[j]
      polygon(ctx, 'rgba(255,203,163,.07)', [[x, y], points[j + 1], [x + width * .028, y + height * .13]])
    }
  })
}

export function glider(ctx: Context, x: number, y: number, scale: number, angle: number, trail: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  if (trail) {
    const flare = linear(ctx, -180, 0, -20, 0, ['rgba(239,114,110,0)', '#f09470', '#ffe4a1'])
    polygon(ctx, flare, [[-165, 26], [-48, 1], [-37, 3], [-66, 11]])
    polygon(ctx, flare, [[-138, 40], [-45, 11], [-30, 11], [-66, 20]])
    polygon(ctx, flare, [[-109, 11], [-46, -8], [-38, -6], [-67, 1]])
  }
  polygon(ctx, '#24192d', [[-66,-26],[-20,-16],[24,-13],[68,0],[36,15],[-6,21],[-43,47],[-61,44],[-45,13],[-63,6],[-50,-1]])
  polygon(ctx, '#f5b68b', [[-65,-28],[-21,-19],[20,-15],[65,-2],[26,6],[-24,-6]])
  polygon(ctx, '#ffe8ba', [[-53,-23],[-17,-17],[19,-12],[64,-2],[4,1],[-19,-5]])
  polygon(ctx, '#c86b66', [[65,-2],[37,11],[5,16],[-32,10],[-54,3],[-18,2],[11,5]])
  polygon(ctx, '#fee1a3', [[20,3],[-9,20],[-48,44],[-59,42],[-40,14],[-10,2]])
  polygon(ctx, '#a64d62', [[-37,19],[-53,39],[-44,37],[-10,16],[3,9]])
  polygon(ctx, '#2d3047', [[-36,-6],[-5,-10],[22,-6],[34,-1],[6,2]])
  polygon(ctx, '#9ae1e1', [[-12,-8],[18,-5],[27,-2],[9,-1]])
  line(ctx, '#fff2d5', 1.25, [[-43,-17],[-14,-12],[21,-10],[56,-3]])
  line(ctx, '#ffe4ac', 1.55, [[-54,4],[-38,7],[-26,8]])
  ctx.restore()
}

export function poster(ctx: Context, width: number, height: number, time = 0, animate = false) {
  const compact = width <= 528
  const x = width * (compact ? .66 : .74)
  const y = height * (compact ? .235 : .40)
  const size = Math.min(width * (compact ? .225 : .167), height * .255)

  ctx.fillStyle = linear(ctx, 0, 0, 0, height, ['#211932', '#442746', '#985367', '#efa987'])
  ctx.fillRect(0, 0, width, height)
  stars(ctx, width, height * .75)

  const halo = ctx.createRadialGradient(x, y, size * .55, x, y, size * 2.3)
  halo.addColorStop(0, 'rgba(255,175,117,.28)')
  halo.addColorStop(1, 'rgba(255,175,117,0)')
  circle(ctx, x, y, size * 2.3, halo)
  circle(ctx, x, y, size * 1.14, undefined, 'rgba(255,220,172,.32)')
  circle(ctx, x, y, size * 1.25, undefined, 'rgba(255,220,172,.15)')

  ctx.save()
  circle(ctx, x, y, size)
  ctx.clip()
  ctx.fillStyle = linear(ctx, x, y - size, x, y + size, ['#ffedb5', '#f7b583', '#eb8075'])
  ctx.fillRect(x - size, y - size, size * 2, size * 2)
  for (let i = 0; i < 11; i++) {
    const band = y + size * (.08 + i * .09)
    ctx.fillStyle = `rgba(87,45,77,${.09 + i * .035})`
    ctx.fillRect(x - size, band, size * 2, Math.max(1, i * .65))
  }
  ctx.restore()

  const drift = animate ? Math.sin(time * .65) : 0
  for (let i = 0; i < 13; i++) {
    const left = width * (.44 + ((i * 17) % 43) / 100) + drift * 8
    const top = height * (.10 + ((i * 13) % 50) / 100)
    line(ctx, i % 4 === 0 ? '#f4ba9a80' : '#f8be9d36', 1, [[left, top], [left + 15 + (i * 19) % 70, top]])
  }
  ridges(ctx, width, height, ['#70435f', '#51334e', '#33263f', '#221d30'])

  const shipScale = Math.min(width / (compact ? 290 : 510), height / 300)
  const gliderX = x + size * .07 + drift * 13
  const gliderY = y + size * .27 + drift * size * .39
  if (animate) {
    const slide = (time % 3) / 3
    const across = (width - gliderX) * (1 - slide)
    cellArt(ctx, 'shard', gliderX + size * .43 + across, gliderY - size * .16, .83)
    cellArt(ctx, 'hazard', gliderX + size * .38 + across, gliderY + size * .37, .78)
  }
  glider(ctx, gliderX, gliderY, shipScale, -.22 + drift * .065, true)
  const shade = compact
    ? linear(ctx, 0, height * .39, 0, height, ['#17132300', '#171323df', '#171323f9'])
    : linear(ctx, 0, 0, width * .7, 0, ['#171323', '#171323c9', '#17132300'])
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, width, height)
}

export function laneY(lane: number): number {
  return .32 + lane * .235
}

function cellArt(ctx: Context, cell: Exclude<Cell, null>, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  if (cell === 'shard' || cell === 'charge') {
    if (cell === 'charge') circle(ctx, 0, 0, 15, '#2a3f53', '#a1f4eb')
    polygon(ctx, '#a1f4eb', [[0,-13],[9,0],[0,13],[-9,0]])
    polygon(ctx, '#4b99a7', [[0,-13],[0,13],[-9,0]])
    polygon(ctx, '#e9fff4', [[0,-9],[4,-1],[0,3],[-3,-1]])
  } else {
    const wide = cell === 'barrier' ? 19 : 16
    polygon(ctx, '#251b34', [[-wide,-13],[wide,-13],[wide+4,-8],[wide+4,8],[wide,13],[-wide,13],[-wide-4,8],[-wide-4,-8]])
    line(ctx, '#ffab89', 1.4, [[-wide,-13],[wide,-13],[wide+4,-8],[wide+4,8],[wide,13],[-wide,13],[-wide-4,8],[-wide-4,-8],[-wide,-13]])
    for (let n = -11; n <= 9; n += 7) {
      line(ctx, '#e58a76', cell === 'barrier' ? 3 : 2, [[n - 4, 7], [n + 5, -7]])
    }
  }
  ctx.restore()
}

export function flight(ctx: Context, width: number, height: number, run: Run, visualLane: number, reduced: boolean) {
  const final = surge(run)
  const from = width * .165
  const to = width * 1.06
  const size = Math.max(.83, Math.min(1.45, width / 540))
  const tones = final ? ['#20182e', '#412b45', '#623d56'] : ['#17182b', '#302b46', '#5d4158']
  ctx.fillStyle = linear(ctx, 0, 0, 0, height, tones)
  ctx.fillRect(0, 0, width, height)
  stars(ctx, width, height * .85)
  circle(ctx, width * .81, height * .46, height * .24, final ? '#a46465' : '#65506a')
  circle(ctx, width * .81, height * .46, height * .265, undefined, '#cba2a343')
  ridges(ctx, width, height, ['#52405a', '#3e324c', '#2d273e', '#201d30'])
  ctx.fillStyle = '#2018295c'
  ctx.fillRect(0, 0, width, height)

  if (!reduced) {
    for (let index = 0; index < 15; index++) {
      const offset = (index * .137 + 10 - (run.elapsed * (.10 + index % 3 * .03)) % 1) % 1
      const x = width * offset
      const y = height * (.22 + ((index * 23) % 59) / 100)
      line(ctx, final ? '#ffbc9975' : '#f0c5e236', 1, [[x - 25, y], [x, y]])
    }
  }

  for (const lane of LANES) {
    const y = laneY(lane) * height
    const active = lane === run.lane
    if (active) {
      ctx.fillStyle = linear(ctx, 0, 0, width, 0, ['#f9ca8d27', '#f9ca8d0b', '#f9ca8d00'])
      ctx.fillRect(0, y - height * .084, width, height * .168)
    }
    ctx.setLineDash([5, 9])
    line(ctx, active ? '#f9d39e62' : '#e2cfe030', 1, [[0,y],[width,y]])
    ctx.setLineDash([])
    line(ctx, active ? '#ffcf95c7' : '#d3b9d34f', 1, [[from,y - height * .074],[from,y + height * .074]])
  }

  for (const row of run.rows) {
    const fraction = (row.at - run.elapsed) / row.lead
    const x = from + fraction * (to - from)
    for (const lane of LANES) {
      const cell = row.cells[lane]
      if (cell) cellArt(ctx, cell, x, laneY(lane) * height, size)
    }
  }
  const y = height * laneY(visualLane)
  const shipSize = Math.max(.34, Math.min(.61, width / 1250))
  if (run.elapsed < run.dashUntil) {
    ctx.setLineDash([4, 5])
    line(ctx, '#ffe4a1', 2, [[from, height * laneY(1)], [from, y]])
    ctx.setLineDash([])
  }
  glider(ctx, from, y, shipSize, 0, !reduced)
  if (run.shields > 0) circle(ctx, from, y, shipSize * 75, undefined, '#a1f4eb9c')
  if (phaseActive(run)) {
    ctx.setLineDash([4, 3])
    circle(ctx, from, y, shipSize * 88, undefined, '#d1fff1')
    ctx.setLineDash([])
  }

  if (run.feedback && run.elapsed - run.feedback.at < .65) {
    const { kind, points } = run.feedback
    const age = Math.max(0, run.elapsed - run.feedback.at)
    const label = kind === 'collect' ? `+${points}` : kind === 'hit' ? '−120' : kind === 'block' ? 'BLOCKED' : 'SAVED'
    ctx.font = '800 15px system-ui, sans-serif'
    ctx.fillStyle = kind === 'hit' ? '#ffd1bd' : '#ccfff5'
    ctx.strokeStyle = '#1c172a'
    ctx.lineWidth = 4
    const labelY = y - 27 - (reduced ? 0 : age * 19)
    ctx.strokeText(label, from + 14, labelY)
    ctx.fillText(label, from + 14, labelY)
  }
}
