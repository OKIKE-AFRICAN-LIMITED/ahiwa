// Market sounds made in the browser with the Web Audio API, so there are no
// audio files to download: a low crowd murmur, distant voices, now and then a
// talking drum, a highlife guitar from the square, a hawker's hand bell and
// a motorbike horn out on the road. Browsers only allow sound after a tap, so start() must
// be called from a tap or click.

const PREF_KEY = 'ahiwa.sound'

export function soundWanted() {
  return localStorage.getItem(PREF_KEY) === 'on'
}

export function saveSoundWanted(on) {
  localStorage.setItem(PREF_KEY, on ? 'on' : 'off')
}

function noiseBuffer(ctx, seconds, brown) {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    if (brown) {
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    } else {
      data[i] = white
    }
  }
  return buffer
}

class Ambience {
  ctx = null
  master = null
  timers = []
  running = false

  start() {
    if (this.running) return
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    if (!this.ctx) this.build(Ctx)
    this.ctx.resume()
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(0.55, now, 0.6)
    this.running = true
    this.scheduleVoices()
    this.scheduleDrum()
    this.timers.push(setTimeout(() => this.scheduleGuitar(), 2500))
    this.timers.push(setTimeout(() => this.scheduleBell(), 6000 + Math.random() * 6000))
    this.timers.push(setTimeout(() => this.scheduleHorn(), 9000 + Math.random() * 9000))
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  stop() {
    if (!this.running) return
    this.running = false
    this.timers.forEach(clearTimeout)
    this.timers = []
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(0, now, 0.25)
    this.timers.push(setTimeout(() => !this.running && this.ctx.suspend(), 1200))
    document.removeEventListener('visibilitychange', this.onVisibility)
  }

  onVisibility = () => {
    if (!this.ctx) return
    if (document.hidden) this.ctx.suspend()
    else if (this.running) this.ctx.resume()
  }

  build(Ctx) {
    const ctx = (this.ctx = new Ctx())
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)

    // Crowd murmur: brown noise, band-passed, swelling slowly.
    const murmur = ctx.createBufferSource()
    murmur.buffer = noiseBuffer(ctx, 6, true)
    murmur.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 420
    band.Q.value = 0.7
    const murmurGain = ctx.createGain()
    murmurGain.gain.value = 0.5
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.07
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.18
    lfo.connect(lfoGain).connect(murmurGain.gain)
    murmur.connect(band).connect(murmurGain).connect(this.master)
    murmur.start()
    lfo.start()

    this.whiteNoise = noiseBuffer(ctx, 1, false)
  }

  // Short bursts of voice-like noise at speech pitches: distant chatter.
  scheduleVoices() {
    if (!this.running) return
    const ctx = this.ctx
    const t = ctx.currentTime + 0.05
    const src = ctx.createBufferSource()
    src.buffer = this.whiteNoise
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 600 + Math.random() * 1400
    f.Q.value = 8 + Math.random() * 6
    const g = ctx.createGain()
    const len = 0.12 + Math.random() * 0.35
    const peak = 0.05 + Math.random() * 0.1
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0005, t + len)
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (pan) pan.pan.value = Math.random() * 1.6 - 0.8
    src.connect(f).connect(g)
    ;(pan ? g.connect(pan) : g).connect(this.master)
    src.start(t, Math.random() * 0.5, len + 0.05)
    this.timers.push(setTimeout(() => this.scheduleVoices(), 90 + Math.random() * 380))
  }

  // A talking drum far away: two or three pitch-bending taps.
  scheduleDrum() {
    if (!this.running) return
    const ctx = this.ctx
    const hits = 2 + Math.floor(Math.random() * 3)
    let t = ctx.currentTime + 0.1
    for (let i = 0; i < hits; i++) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      const top = 150 + Math.random() * 90
      osc.frequency.setValueAtTime(top, t)
      osc.frequency.exponentialRampToValueAtTime(top * (0.55 + Math.random() * 0.2), t + 0.28)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.22, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.4)
      osc.connect(g).connect(this.master)
      osc.start(t)
      osc.stop(t + 0.45)
      t += 0.18 + Math.random() * 0.22
    }
    this.timers.push(setTimeout(() => this.scheduleDrum(), 4000 + Math.random() * 7000))
  }

  // A plucked string: a short noise burst through a tuned feedback delay
  // (the Karplus-Strong trick), so it rings and fades like a guitar note.
  pluck(t, freq, gain) {
    const ctx = this.ctx
    const src = ctx.createBufferSource()
    src.buffer = this.whiteNoise
    const burst = ctx.createGain()
    burst.gain.setValueAtTime(gain, t)
    burst.gain.setValueAtTime(0, t + 1 / freq)
    const delay = ctx.createDelay(0.05)
    delay.delayTime.value = 1 / freq
    const damp = ctx.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 2600
    const feedback = ctx.createGain()
    feedback.gain.value = 0.975
    const out = ctx.createGain()
    out.gain.setValueAtTime(1, t)
    out.gain.exponentialRampToValueAtTime(0.0005, t + 1.6)
    src.connect(burst).connect(delay)
    delay.connect(damp).connect(feedback).connect(delay)
    damp.connect(out).connect(this.guitarBus)
    src.start(t, Math.random() * 0.5, 0.05)
    // let the loop die away, then disconnect it
    setTimeout(() => {
      out.disconnect()
      feedback.disconnect()
    }, (t - ctx.currentTime + 1.8) * 1000)
  }

  // A few bars of a bright, highlife-style guitar line from the square.
  scheduleGuitar() {
    if (!this.running) return
    const ctx = this.ctx
    if (!this.guitarBus) {
      this.guitarBus = ctx.createGain()
      this.guitarBus.gain.value = 0.32
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
      if (pan) {
        pan.pan.value = 0.25
        this.guitarBus.connect(pan).connect(this.master)
      } else this.guitarBus.connect(this.master)
    }
    // two chords (I and V) in G major, played as rolling arpeggios. Notes stay
    // at or below about 330 Hz: a feedback delay can't be shorter than ~3 ms.
    const chords = [
      [147, 196, 247, 294, 247, 196],
      [147, 185, 220, 294, 220, 185],
    ]
    const beat = 0.19
    let t = ctx.currentTime + 0.1
    const bars = 4 + Math.floor(Math.random() * 3)
    for (let b = 0; b < bars; b++) {
      const notes = chords[b % 2]
      notes.forEach((f, i) => {
        if (Math.random() < 0.12) return // leave a gap now and then
        this.pluck(t + i * beat, f * (i === 3 && Math.random() < 0.3 ? 1.122 : 1), 0.5)
      })
      t += notes.length * beat
    }
    this.timers.push(setTimeout(() => this.scheduleGuitar(), (t - ctx.currentTime) * 1000 + 6000 + Math.random() * 9000))
  }

  // A hawker ringing a small hand bell: a few bright, fading rings.
  scheduleBell() {
    if (!this.running) return
    const ctx = this.ctx
    let t = ctx.currentTime + 0.05
    const rings = 3 + Math.floor(Math.random() * 4)
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (pan) {
      pan.pan.value = Math.random() * 1.4 - 0.7
      pan.connect(this.master)
    }
    for (let i = 0; i < rings; i++) {
      ;[1, 2.76, 5.4].forEach((ratio, k) => {
        const osc = ctx.createOscillator()
        osc.frequency.value = 1240 * ratio
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.03 / (k + 1), t + 0.005)
        g.gain.exponentialRampToValueAtTime(0.0003, t + 0.5)
        osc.connect(g).connect(pan ?? this.master)
        osc.start(t)
        osc.stop(t + 0.55)
      })
      t += 0.16 + Math.random() * 0.05
    }
    this.timers.push(setTimeout(() => this.scheduleBell(), 12000 + Math.random() * 16000))
  }

  // A motorbike horn far off on the road: two short beeps.
  scheduleHorn() {
    if (!this.running) return
    const ctx = this.ctx
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 900
    lp.connect(this.master)
    let t = ctx.currentTime + 0.05
    const beeps = 1 + Math.floor(Math.random() * 2)
    for (let i = 0; i < beeps; i++) {
      const osc = ctx.createOscillator()
      osc.type = 'square'
      osc.frequency.value = 410 + Math.random() * 40
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.018, t + 0.02)
      g.gain.setValueAtTime(0.018, t + 0.16)
      g.gain.linearRampToValueAtTime(0, t + 0.2)
      osc.connect(g).connect(lp)
      osc.start(t)
      osc.stop(t + 0.22)
      t += 0.28
    }
    this.timers.push(setTimeout(() => this.scheduleHorn(), 18000 + Math.random() * 25000))
  }
}

export const ambience = new Ambience()
