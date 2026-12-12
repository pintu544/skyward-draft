const paths = {
  mark: 'm2 16 7-6 4 2 9-7-5 13-4-3-4 2-2-2-5 1Z',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  up: 'M12 20V4m-6 6 6-6 6 6',
  down: 'M12 4v16m-6-6 6 6 6-6',
  mute: 'M3 9v6h4l5 4V5L7 9H3Zm13 1 5 5m0-5-5 5',
  sound: 'M3 9v6h4l5 4V5L7 9H3Zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  motion: 'M3 7h11m-5 5h11M3 17h11m2-12 2 2-2 2m3 1 2 2-2 2m-3 1 2 2-2 2',
  pause: 'M9 5v14m6-14v14',
  play: 'm8 5 12 7-12 7V5Z',
  trophy: 'M8 3h8v6a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8',
  shard: 'm12 2 7 10-7 10-7-10 7-10Zm0 0v20',
  hazard: 'M6 5h12l4 4v6l-4 4H6l-4-4V9l4-4Zm1 10 5-6m0 6 5-6',
  shield: 'm12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z',
  magnet: 'M5 5h4v8a3 3 0 0 0 6 0V5h4v8a7 7 0 0 1-14 0V5Zm0 4h4m6 0h4',
  bolt: 'm13 2-9 12h7l-1 8 10-12h-7l1-8Z',
  layers: 'm12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
  flame: 'M12 2c2 5 7 6 7 12a7 7 0 1 1-14 0c0-4 2-6 4-8-1 4 1 5 2 5 2-2 2-5 1-9Z',
  wind: 'M3 8h12a2 2 0 1 0-2-2m-9 6h15a2 2 0 1 1-2 2M3 16h9a2 2 0 1 1-2 2',
  dash: 'm9 5 7 7-7 7m5-14 7 7-7 7M3 8h4m-5 4h5m-4 4h4',
  phase: 'M3 12h18m-4-4 4 4-4 4M9 3v4m0 10v4m5-18v4m0 10v4',
  replay: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  share: 'M12 16V3m-4 4 4-4 4 4M5 11v9h14v-9',
  download: 'M12 3v12m-4-4 4 4 4-4M5 16v5h14v-5',
}

export type IconName = keyof typeof paths

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={name === 'mark' ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
