type Cue = 'launch' | 'collect' | 'hit' | 'block' | 'save' | 'pick' | 'surge' | 'finish'

const notes: Record<Cue, readonly number[]> = {
  launch: [330, 495, 660],
  collect: [659, 988],
  hit: [178, 116],
  block: [280, 560],
  save: [370, 554],
  pick: [440, 660, 880],
  surge: [196, 294, 392],
  finish: [392, 494, 587, 784],
}

export class FlightAudio {
  private context: AudioContext | null = null
  private volume: GainNode | null = null
  private enabled = false

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (this.volume) this.volume.gain.value = enabled ? .18 : 0
    if (enabled) this.unlock()
  }

  unlock() {
    if (!this.enabled || typeof AudioContext === 'undefined') return
    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.volume = this.context.createGain()
        this.volume.gain.value = .18
        this.volume.connect(this.context.destination)
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
    } catch {
      this.enabled = false
    }
  }

  play(cue: Cue) {
    const context = this.context
    if (!this.enabled || !context || !this.volume) return
    notes[cue].forEach((frequency, index) => {
      const at = context.currentTime + index * .065
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = cue === 'hit' ? 'triangle' : 'sine'
      oscillator.frequency.value = frequency
      envelope.gain.setValueAtTime(.001, at)
      envelope.gain.exponentialRampToValueAtTime(.22, at + .014)
      envelope.gain.exponentialRampToValueAtTime(.001, at + .12)
      oscillator.connect(envelope)
      envelope.connect(this.volume!)
      oscillator.start(at)
      oscillator.stop(at + .13)
    })
  }

  close() {
    if (this.context) void this.context.close().catch(() => {})
    this.context = null
    this.volume = null
  }
}
