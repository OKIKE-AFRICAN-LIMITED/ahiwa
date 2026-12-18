// Textures drawn on a canvas in the browser, so the market needs no image
// downloads: striped awnings, painted signboards, red earth and paving.
import * as THREE from 'three'

const cache = new Map()

function canvasTexture(key, w, h, draw, repeat) {
  if (cache.has(key)) return cache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  cache.set(key, tex)
  return tex
}

function shade(hex, amount) {
  const c = new THREE.Color(hex)
  c.offsetHSL(0, 0, amount)
  return `#${c.getHexString()}`
}

// Two-colour stripes for an awning, with a scalloped edge drawn on the valance.
export function awningTexture(color) {
  return canvasTexture(`awning:${color}`, 256, 128, (ctx, w, h) => {
    const stripes = 8
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#fbf3e4' : color
      ctx.fillRect((i * w) / stripes, 0, w / stripes, h)
    }
    // soft sun-fade towards the back
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(255,255,255,0.18)')
    g.addColorStop(1, 'rgba(0,0,0,0.12)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

export function valanceTexture(color) {
  return canvasTexture(`valance:${color}`, 256, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    const n = 8
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#fbf3e4' : color
      ctx.beginPath()
      const x0 = (i * w) / n
      ctx.moveTo(x0, 0)
      ctx.lineTo(x0 + w / n, 0)
      ctx.lineTo(x0 + w / n, h * 0.55)
      ctx.quadraticCurveTo(x0 + w / n / 2, h * 1.05, x0, h * 0.55)
      ctx.closePath()
      ctx.fill()
    }
  })
}

function fitText(ctx, text, maxWidth, size, weight = 800) {
  let s = size
  do {
    ctx.font = `${weight} ${s}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
    if (ctx.measureText(text).width <= maxWidth) break
    s -= 2
  } while (s > 12)
  return s
}

// A hand-painted looking signboard: shop name big, a second line small.
export function signTexture(title, subtitle, bg, { premium = false, muted = false } = {}) {
  const key = `sign:${title}|${subtitle}|${bg}|${premium}|${muted}`
  return canvasTexture(key, 512, 160, (ctx, w, h) => {
    ctx.fillStyle = muted ? '#6b625a' : shade(bg, -0.18)
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = muted ? '#857b72' : bg
    ctx.fillRect(10, 10, w - 20, h - 20)
    if (premium) {
      ctx.strokeStyle = '#f4c542'
      ctx.lineWidth = 8
      ctx.strokeRect(16, 16, w - 32, h - 32)
    }
    ctx.fillStyle = '#fffaf0'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 4
    fitText(ctx, title.toUpperCase(), w - 60, 64)
    ctx.fillText(title.toUpperCase(), w / 2, h * 0.42)
    ctx.shadowBlur = 0
    fitText(ctx, subtitle, w - 80, 28, 600)
    ctx.fillStyle = 'rgba(255,250,240,0.9)'
    ctx.fillText(subtitle, w / 2, h * 0.76)
  })
}

// The big painted gate sign.
export function gateTexture() {
  return canvasTexture('gate', 1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f5132'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f8f3e6'
    ctx.fillRect(0, h * 0.12, w, h * 0.06)
    ctx.fillRect(0, h * 0.82, w, h * 0.06)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff8e7'
    ctx.font = "900 112px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillText('AHIWA MARKET', w / 2, h * 0.47)
    ctx.fillStyle = '#f4c542'
    ctx.font = "600 34px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillText('MARKET OF THE WORLD · WELCOME', w / 2, h * 0.7)
  })
}

// Mural on the back wall.
export function muralTexture() {
  return canvasTexture('mural', 1024, 256, (ctx, w, h) => {
    const bands = ['#c2410c', '#f4c542', '#15803d', '#0f172a', '#be185d', '#0369a1']
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = bands[i % bands.length]
      ctx.beginPath()
      const x = (i * w) / 24
      ctx.moveTo(x, h)
      ctx.lineTo(x + w / 48, h * 0.62)
      ctx.lineTo(x + w / 24, h)
      ctx.fill()
      ctx.fillRect(x, 0, w / 24, h * 0.1)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#7c2d12'
    ctx.font = "900 84px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillText('AHỊA ỤWA', w / 2, h * 0.36)
    ctx.font = "600 30px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillStyle = '#5b4636'
    ctx.fillText('Buy from anyone, anywhere', w / 2, h * 0.56)
  })
}

// Laterite: the red-brown earth of an open market, with speckles.
export function groundTexture() {
  return canvasTexture(
    'ground',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#a4562f'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 2600; i++) {
        const v = Math.random()
        ctx.fillStyle = v > 0.5 ? 'rgba(255,214,170,0.18)' : 'rgba(60,25,10,0.22)'
        const s = Math.random() * 3 + 0.5
        ctx.fillRect(Math.random() * w, Math.random() * h, s, s)
      }
    },
    [6, 11],
  )
}

// Interlocking paving stones for the main walkway.
export function pavingTexture() {
  return canvasTexture(
    'paving',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#7d736a'
      ctx.fillRect(0, 0, w, h)
      const rows = 8
      const cols = 4
      const bw = w / cols
      const bh = h / rows
      for (let r = 0; r < rows; r++) {
        for (let c = -1; c < cols + 1; c++) {
          const x = c * bw + (r % 2 ? bw / 2 : 0)
          const tone = 150 + Math.floor(Math.random() * 30)
          ctx.fillStyle = `rgb(${tone + 25}, ${tone + 10}, ${tone - 15})`
          ctx.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6)
        }
      }
    },
    [1.5, 14],
  )
}

// Painted fence wall: cream with a coloured band, as on many Nigerian walls.
export function wallTexture() {
  return canvasTexture(
    'wall',
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#efe2c8'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#15803d'
      ctx.fillRect(0, h * 0.68, w, h * 0.32)
      ctx.fillStyle = '#f8f3e6'
      ctx.fillRect(0, h * 0.64, w, h * 0.04)
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = 'rgba(90,60,30,0.07)'
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
      }
    },
    [8, 1],
  )
}
