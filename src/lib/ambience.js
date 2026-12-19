// Market sounds made in the browser with the Web Audio API, so there are no
// audio files to download: a low crowd murmur, distant voices, now and then a
// talking drum, a highlife guitar from the square, a hawker's hand bell and
// a motorbike horn out on the road. Browsers only allow sound after a tap, so
// start() must be called from a tap or click.
//
// Built to stay smooth on phones (iPhones especially): everything goes through
// a soft limiter so sounds never clip, the murmur loops without a seam, the
// voices are low and soft, and no sound uses feedback loops.

const PREF_KEY = 'ahiwa.sound'

export function soundWanted() {
  return localStorage.getItem(PREF_KEY) === 'on'
}

export function saveSoundWanted(on) {
  localStorage.setItem(PREF_KEY, on ? 'on' : 'off')
}

// Noise that loops without a click: the end is faded into the start.
function loopingNoise(ctx, seconds, kind) {
  const length = Math.floor(ctx.sampleRate * seconds)
  const fade = Math.floor(ctx.sampleRate * 0.4)
  const raw = new Float32Array(length + fade)
  let last = 0
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1
    if (kind === 'brown') {
      last = (last + 0.02 * white) / 1.02
      raw[i] = last * 3.2
    } else if (kind === 'pink') {
      // a cheap pink filter: softer than white noise, less hiss
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.963 * b1 + white * 0.2965164
      b2 = 0.57 * b2 + white * 1.0526913
      raw[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2
    } else {
      raw[i] = white
    }
  }
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = raw[i]
  // equal-power crossfade: the tail of the extra samples blends into the start
  for (let i = 0; i < fade; i++) {
    const t = i / fade
    data[i] = raw[i] * Math.sin((t * Math.PI) / 2) + raw[length + i] * Math.cos((t * Math.PI) / 2)
  }
  // keep every sample inside [-1, 1]
  let peak = 0
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]))
  if (peak > 0.95) for (let i = 0; i < length; i++) data[i] *= 0.95 / peak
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
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.linearRampToValueAtTime(0.5, now + 1.2)
    this.running = true
    this.later(() => this.scheduleVoices(), 400)
    this.later(() => this.scheduleDrum(), 3000)
    this.later(() => this.scheduleGuitar(), 2500)
    this.later(() => this.scheduleBell(), 6000 + Math.random() * 6000)
    this.later(() => this.scheduleHorn(), 9000 + Math.random() * 9000)
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  stop() {
    if (!this.running) return
    this.running = false
    this.timers.forEach(clearTimeout)
    this.timers = []
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.linearRampToValueAtTime(0, now + 0.3)
    this.timers.push(setTimeout(() => !this.running && this.ctx.suspend(), 600))
    document.removeEventListener('visibilitychange', this.onVisibility)
  }

  later(fn, ms) {
    this.timers.push(setTimeout(fn, ms))
  }

  onVisibility = () => {
    if (!this.ctx) return
    if (document.hidden) this.ctx.suspend()
    else if (this.running) this.ctx.resume()
  }

  // When the phone is busy drawing the 3D market, timers can fire late. Sounds
  // are booked a little ahead, and skipped if their time has already gone.
  when(ahead = 0.12) {
    return this.ctx.currentTime + ahead
  }

  build(Ctx) {
    let ctx
    try {
      // "playback" asks for bigger audio buffers: a little more delay, far
      // fewer crackles while the 3D market keeps the phone busy.
      ctx = new Ctx({ latencyHint: 'playback' })
    } catch {
      ctx = new Ctx()
    }
    this.ctx = ctx

    // master volume -> gentle low-pass -> soft limiter -> speakers
    this.master = ctx.createGain()
    this.master.gain.value = 0
    const tone = ctx.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = 6500
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.knee.value = 10
    limiter.ratio.value = 8
    limiter.attack.value = 0.005
    limiter.release.value = 0.25
    this.master.connect(tone).connect(limiter).connect(ctx.destination)

    // Crowd murmur: brown noise, band-passed, swelling slowly.
    const murmur = ctx.createBufferSource()
    murmur.buffer = loopingNoise(ctx, 8, 'brown')
    murmur.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 380
    band.Q.value = 0.6
    const murmurGain = ctx.createGain()
    murmurGain.gain.value = 0.45
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.07
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.12
    lfo.connect(lfoGain).connect(murmurGain.gain)
    murmur.connect(band).connect(murmurGain).connect(this.master)
    murmur.start()
    lfo.start()

    // Soft noise for the distant voices.
    this.voiceNoise = loopingNoise(ctx, 2, 'pink')

    // Bus for the guitar, a little to the right.
    this.guitarBus = ctx.createGain()
    this.guitarBus.gain.value = 0.16
    const gtone = ctx.createBiquadFilter()
    gtone.type = 'lowpass'
    gtone.frequency.value = 2400
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = 0.25
      this.guitarBus.connect(gtone).connect(pan).connect(this.master)
    } else this.guitarBus.connect(gtone).connect(this.master)
  }

  // Distant chatter: soft, low bursts of pink noise shaped like vowels.
  // (Bright, sharp bursts here can sound like scratching on phone speakers.)
  scheduleVoices() {
    if (!this.running) return
    const ctx = this.ctx
    const t = this.when()
    const src = ctx.createBufferSource()
    src.buffer = this.voiceNoise
    src.loop = true // so a late start never runs off the end of the noise
    const f1 = ctx.createBiquadFilter()
    f1.type = 'bandpass'
    f1.frequency.value = 320 + Math.random() * 380
    f1.Q.value = 2.5 + Math.random() * 2
    const soft = ctx.createBiquadFilter()
    soft.type = 'lowpass'
    soft.frequency.value = 1300
    const g = ctx.createGain()
    const len = 0.18 + Math.random() * 0.35
    const peak = 0.05 + Math.random() * 0.06
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.07)
    g.gain.setTargetAtTime(0, t + len * 0.6, len * 0.25)
    let out = g
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = Math.random() * 1.4 - 0.7
      g.connect(pan)
      out = pan
    }
    src.connect(f1).connect(soft).connect(g)
    out.connect(this.master)
    src.start(t, Math.random() * 1.5, len + 0.4)
    this.later(() => this.scheduleVoices(), 220 + Math.random() * 600)
  }

  // A talking drum far away: two or three pitch-bending taps.
  scheduleDrum() {
    if (!this.running) return
    const ctx = this.ctx
    const hits = 2 + Math.floor(Math.random() * 3)
    let t = this.when()
    for (let i = 0; i < hits; i++) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      const top = 150 + Math.random() * 90
      osc.frequency.setValueAtTime(top, t)
      osc.frequency.exponentialRampToValueAtTime(top * (0.55 + Math.random() * 0.2), t + 0.28)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.2, t + 0.012)
      g.gain.setTargetAtTime(0, t + 0.05, 0.09)
      osc.connect(g).connect(this.master)
      osc.start(t)
      osc.stop(t + 0.6)
      t += 0.18 + Math.random() * 0.22
    }
    this.later(() => this.scheduleDrum(), 4000 + Math.random() * 7000)
  }

  // One plucked note: two slightly detuned tones with a quick attack and a
  // ringing fade. Cheap for the phone, with no feedback loops.
  pluck(t, freq) {
    const ctx = this.ctx
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.5, t + 0.006)
    g.gain.setTargetAtTime(0, t + 0.01, 0.28)
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(freq * 6, t)
    f.frequency.setTargetAtTime(freq * 2, t + 0.01, 0.15)
    f.connect(g).connect(this.guitarBus)
    ;[0, 4].forEach((cents) => {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = freq
      osc.detune.value = cents
      osc.connect(f)
      osc.start(t)
      osc.stop(t + 1.4)
    })
  }

  // A few bars of a bright, highlife-style guitar line from the square.
  scheduleGuitar() {
    if (!this.running) return
    const ctx = this.ctx
    // I and V chords in G major, as rolling arpeggios
    const chords = [
      [196, 247, 294, 392, 294, 247],
      [147, 185, 220, 294, 220, 185],
    ]
    const beat = 0.19
    let t = this.when(0.2)
    const bars = 4 + Math.floor(Math.random() * 3)
    for (let b = 0; b < bars; b++) {
      const notes = chords[b % 2]
      notes.forEach((freq, i) => {
        if (Math.random() < 0.12) return // leave a gap now and then
        this.pluck(t + i * beat, freq)
      })
      t += notes.length * beat
    }
    this.later(() => this.scheduleGuitar(), (t - ctx.currentTime) * 1000 + 6000 + Math.random() * 9000)
  }

  // A hawker ringing a small hand bell: a few soft, fading rings.
  scheduleBell() {
    if (!this.running) return
    const ctx = this.ctx
    let t = this.when()
    const rings = 3 + Math.floor(Math.random() * 3)
    let out = this.master
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = Math.random() * 1.2 - 0.6
      pan.connect(this.master)
      out = pan
    }
    for (let i = 0; i < rings; i++) {
      ;[1, 2.76].forEach((ratio, k) => {
        const osc = ctx.createOscillator()
        osc.frequency.value = 1100 * ratio
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.022 / (k + 1), t + 0.008)
        g.gain.setTargetAtTime(0, t + 0.02, 0.12)
        osc.connect(g).connect(out)
        osc.start(t)
        osc.stop(t + 0.7)
      })
      t += 0.17 + Math.random() * 0.05
    }
    this.later(() => this.scheduleBell(), 14000 + Math.random() * 16000)
  }

  // A motorbike horn far off on the road: one or two soft beeps.
  scheduleHorn() {
    if (!this.running) return
    const ctx = this.ctx
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 700
    lp.connect(this.master)
    let t = this.when()
    const beeps = 1 + Math.floor(Math.random() * 2)
    for (let i = 0; i < beeps; i++) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = 410 + Math.random() * 40
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.012, t + 0.03)
      g.gain.setValueAtTime(0.012, t + 0.15)
      g.gain.linearRampToValueAtTime(0, t + 0.21)
      osc.connect(g).connect(lp)
      osc.start(t)
      osc.stop(t + 0.25)
      t += 0.3
    }
    this.later(() => this.scheduleHorn(), 20000 + Math.random() * 25000)
  }
}

export const ambience = new Ambience()
