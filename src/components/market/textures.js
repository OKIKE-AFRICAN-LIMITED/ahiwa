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

// The big painted gate sign: a green board with a cream border, the name in
// large letters and a row of painted diamonds along the bottom.
export function gateTexture() {
  return canvasTexture('gate-v2', 1024, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#126b41')
    g.addColorStop(1, '#0b4a2c')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#f8f3e6'
    ctx.lineWidth = 10
    ctx.strokeRect(14, 14, w - 28, h - 28)
    ctx.strokeStyle = '#f4c542'
    ctx.lineWidth = 3
    ctx.strokeRect(28, 28, w - 56, h - 56)
    // painted diamonds
    for (let i = 0; i < 22; i++) {
      const x = 60 + i * ((w - 120) / 21)
      ctx.fillStyle = ['#f4c542', '#c2410c', '#f8f3e6'][i % 3]
      ctx.beginPath()
      ctx.moveTo(x, h - 62)
      ctx.lineTo(x + 11, h - 50)
      ctx.lineTo(x, h - 38)
      ctx.lineTo(x - 11, h - 50)
      ctx.closePath()
      ctx.fill()
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowOffsetY = 4
    ctx.shadowBlur = 6
    ctx.fillStyle = '#fff8e7'
    ctx.font = "900 130px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillText('AHIWA', w / 2, h * 0.38)
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = '#f4c542'
    ctx.font = "700 38px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillText('AHỊA ỤWA · MARKET OF THE WORLD', w / 2, h * 0.66)
  })
}

// Painted bands for the gate pillars: zigzags and dots in market colours.
export function pillarTexture() {
  return canvasTexture('pillar', 128, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f8f3e6'
    ctx.fillRect(0, 0, w, h)
    const band = (y, color) => {
      ctx.fillStyle = color
      ctx.fillRect(0, y, w, 46)
      ctx.lineWidth = 4
      ctx.strokeStyle = '#f8f3e6'
      ctx.beginPath()
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + ((x / 16) % 2 ? 10 : 36))
      ctx.stroke()
    }
    band(30, '#15803d')
    band(150, '#c2410c')
    band(270, '#15803d')
    band(390, '#c2410c')
    ctx.fillStyle = '#a16207'
    for (let y = 100; y < h; y += 120) {
      for (let x = 16; x < w; x += 32) {
        ctx.beginPath()
        ctx.arc(x, y, 5, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

// Wedges of two colours for a round market umbrella, drawn around the u axis.
export function umbrellaTexture(color) {
  return canvasTexture(`umbrella-${color}`, 512, 64, (ctx, w, h) => {
    const n = 8
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#fbf3e4' : color
      ctx.fillRect((i * w) / n, 0, w / n + 1, h)
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)'
    ctx.fillRect(0, h - 8, w, 8)
  })
}

// Laid stone circles for the square.
export function plazaTexture() {
  return canvasTexture('plaza', 1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#c9b79c'
    ctx.fillRect(0, 0, w, h)
    const cx = w / 2
    const cy = h / 2
    let seed = 11
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    for (let ring = 1; ring < 12; ring++) {
      const r0 = ring * 42
      const r1 = r0 + 42
      const pieces = Math.max(8, Math.round(ring * 7))
      for (let i = 0; i < pieces; i++) {
        const a0 = (i / pieces) * Math.PI * 2
        const a1 = ((i + 1) / pieces) * Math.PI * 2
        const t = rand()
        ctx.fillStyle = ring % 4 === 0 ? (t > 0.5 ? '#9a3412' : '#a8431c') : `hsl(${30 + t * 10}, ${18 + t * 10}%, ${64 + t * 10}%)`
        ctx.beginPath()
        ctx.arc(cx, cy, r1 - 3, a0 + 0.01, a1 - 0.01)
        ctx.arc(cx, cy, r0 + 3, a1 - 0.01, a0 + 0.01, true)
        ctx.closePath()
        ctx.fill()
      }
    }
  })
}

// A soft dark spot used as a cheap shadow under people on phones.
export function blobTexture() {
  return canvasTexture('blob', 64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(0,0,0,0.55)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

// A soft round spot of light, white in the middle and fading out (for pools
// of lamplight on the ground at night).
export function lightPoolTexture() {
  return canvasTexture('light-pool', 64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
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

// Sawn planks with grain and knots, for stall frames, counters and walls.
// "tone" picks a lighter (newer) or darker (older, oiled) wood.
export function woodTexture(tone = 'mid', planks = 6) {
  const base = { light: [176, 128, 82], mid: [139, 94, 56], dark: [96, 62, 36] }[tone] ?? [139, 94, 56]
  return canvasTexture(`wood:${tone}:${planks}`, 256, 256, (ctx, w, h) => {
    const ph = h / planks
    let seed = planks * 97 + tone.length * 13
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }
    for (let p = 0; p < planks; p++) {
      const t = (rand() - 0.5) * 26
      ctx.fillStyle = `rgb(${base[0] + t}, ${base[1] + t * 0.8}, ${base[2] + t * 0.6})`
      ctx.fillRect(0, p * ph, w, ph)
      // grain lines running along the plank
      for (let g = 0; g < 14; g++) {
        const y = p * ph + rand() * ph
        ctx.strokeStyle = `rgba(50,28,12,${0.08 + rand() * 0.14})`
        ctx.lineWidth = 0.6 + rand() * 1.2
        ctx.beginPath()
        ctx.moveTo(0, y)
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x / 40 + g) * 1.6)
        ctx.stroke()
      }
      // a knot now and then
      if (rand() > 0.55) {
        const kx = rand() * w
        const ky = p * ph + ph / 2
        ctx.fillStyle = 'rgba(55,30,14,0.45)'
        ctx.beginPath()
        ctx.ellipse(kx, ky, 6 + rand() * 5, 3 + rand() * 2, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      // dark gap between planks
      ctx.fillStyle = 'rgba(30,16,6,0.55)'
      ctx.fillRect(0, p * ph, w, 2)
    }
    // a few nail heads at the plank ends
    ctx.fillStyle = 'rgba(40,40,40,0.7)'
    for (let p = 0; p < planks; p++) {
      for (const x of [10, w - 10]) {
        ctx.beginPath()
        ctx.arc(x, p * ph + ph / 2, 2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

// Awning cloth: wide stripes in the shop's colour with a woven look.
export function fabricTexture(color) {
  return canvasTexture(`fabric:${color}`, 256, 256, (ctx, w, h) => {
    const stripes = 6
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#f7ecd6' : color
      ctx.fillRect((i * w) / stripes, 0, w / stripes, h)
      // a thin accent line inside each coloured stripe
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(255,214,102,0.75)'
        ctx.fillRect((i * w) / stripes + 5, 0, 3, h)
        ctx.fillRect(((i + 1) * w) / stripes - 8, 0, 3, h)
      }
    }
    // weave: faint cross threads
    ctx.globalAlpha = 0.07
    ctx.fillStyle = '#000'
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1)
    for (let x = 0; x < w; x += 3) ctx.fillRect(x, 0, 1, h)
    ctx.globalAlpha = 1
    // sun fade toward the front edge
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(0,0,0,0.12)')
    g.addColorStop(1, 'rgba(255,248,230,0.16)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

// Hand-painted signboard on a plank: shop name, and the category below.
export function plankSignTexture(title, subtitle, color, { premium = false, muted = false } = {}) {
  const key = `plank-sign:${title}|${subtitle}|${color}|${premium}|${muted}`
  return canvasTexture(key, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = muted ? '#e3dccf' : '#f6ecd5'
    ctx.fillRect(0, 0, w, h)
    // paint brushed on unevenly
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = 'rgba(120,90,50,0.05)'
      ctx.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 20, 1)
    }
    ctx.strokeStyle = premium ? '#d4a017' : muted ? '#a8a29e' : color
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = muted ? '#78716c' : shade(color, -0.12)
    fitText(ctx, title.toUpperCase(), w - 60, 56, 900)
    ctx.fillText(title.toUpperCase(), w / 2, h * 0.42)
    ctx.fillStyle = '#4a3b2c'
    fitText(ctx, subtitle, w - 90, 24, 700)
    ctx.fillText(subtitle, w / 2, h * 0.77)
  })
}

// A product card for the shelf: the seller's photo (when there is one) with a
// price tag underneath. Without a photo it shows the product's name instead.
// The photo loads after the card is drawn, then the card is redrawn.
export function productCardTexture(product, priceLabel, color, size = 256) {
  const image = product.image || ''
  const key = `product:${size}:${product.name}|${priceLabel}|${color}|${image.length}:${image.slice(-24)}`
  const h = Math.round(size * 1.25)
  let photo = null
  const draw = (ctx, w) => {
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(0, 0, w, h)
    const pad = Math.round(w * 0.06)
    const boxH = w - pad * 2
    if (photo) {
      // cover-fit the photo into the square
      const s = Math.max(boxH / photo.width, boxH / photo.height)
      const pw = photo.width * s
      const phh = photo.height * s
      ctx.save()
      ctx.beginPath()
      ctx.rect(pad, pad, boxH, boxH)
      ctx.clip()
      ctx.drawImage(photo, pad + (boxH - pw) / 2, pad + (boxH - phh) / 2, pw, phh)
      ctx.restore()
    } else {
      ctx.fillStyle = color
      ctx.fillRect(pad, pad, boxH, boxH)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      for (let i = -boxH; i < boxH; i += 18) {
        ctx.beginPath()
        ctx.moveTo(pad + i, pad)
        ctx.lineTo(pad + i + boxH, pad + boxH)
        ctx.lineTo(pad + i + boxH + 8, pad + boxH)
        ctx.lineTo(pad + i + 8, pad)
        ctx.fill()
      }
      // the product's name, wrapped onto up to three lines
      ctx.fillStyle = '#fffaf0'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const words = product.name.split(/\s+/)
      const lines = []
      ctx.font = `800 ${Math.round(w * 0.11)}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
      let line = ''
      for (const word of words) {
        const test = line ? `${line} ${word}` : word
        if (ctx.measureText(test).width > boxH - 20 && line) {
          lines.push(line)
          line = word
        } else line = test
      }
      if (line) lines.push(line)
      const shown = lines.slice(0, 3)
      if (lines.length > 3) shown[2] = `${shown[2].replace(/\s+\S*$/, '')}…`
      const lh = w * 0.13
      shown.forEach((l, i) => ctx.fillText(l, w / 2, pad + boxH / 2 + (i - (shown.length - 1) / 2) * lh))
    }
    // price tag
    ctx.fillStyle = shade(color, -0.15)
    ctx.fillRect(0, w - pad + 4, w, h - w + pad - 4)
    ctx.fillStyle = '#fffaf0'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    fitText(ctx, priceLabel, w - 24, Math.round(w * 0.15), 900)
    ctx.fillText(priceLabel, w / 2, w + (h - w) / 2)
  }
  const tex = canvasTexture(key, size, h, (ctx, w) => draw(ctx, w))
  if (image && !tex.userData.photoRequested) {
    tex.userData.photoRequested = true
    const img = new Image()
    img.onload = () => {
      photo = img
      const ctx = tex.image.getContext('2d')
      draw(ctx, tex.image.width)
      tex.needsUpdate = true
    }
    if (/^https?:/.test(image)) img.crossOrigin = 'anonymous' // photos from the database's storage
    img.src = image
  }
  return tex
}

// The same picture tiled a different number of times, for a surface of
// another size (the canvas is shared, so this costs no extra drawing).
export function repeated(texture, rx, ry) {
  const key = `${texture.uuid}:${rx}x${ry}`
  if (cache.has(key)) return cache.get(key)
  const t = texture.clone()
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.needsUpdate = true
  cache.set(key, t)
  return t
}

// The board over a street's arch: the street's name, cream on its colour.
export function streetSignTexture(name, color = '#0b5a8a') {
  return canvasTexture(`street-sign:${name}:${color}`, 1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, color)
    g.addColorStop(1, shade(color, -0.1))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#f8f3e6'
    ctx.lineWidth = 10
    ctx.strokeRect(14, 14, w - 28, h - 28)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff8e7'
    const size = fitText(ctx, name.toUpperCase(), w - 120, 120, 900)
    ctx.font = `900 ${size}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
    ctx.fillText(name.toUpperCase(), w / 2, h * 0.44)
    ctx.fillStyle = '#f4c542'
    ctx.font = "700 32px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.fillText('AHIWA MARKET · MORE STALLS THIS WAY', w / 2, h * 0.76)
  })
}

// Wrap words onto lines no wider than maxWidth, at the current font.
function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s+\S*$/, '')}…`
  }
  return lines
}

// A billboard: a coloured board with a big headline, a line of text and a
// call to action in a pale band along the bottom. 2:1, like the boards.
export function billboardTexture({ headline, body, cta, color }) {
  const bg = /^#[0-9a-f]{6}$/i.test(color ?? '') ? color : '#9a3412'
  const key = `billboard:${bg}:${headline}:${body}:${cta}`
  return canvasTexture(key, 1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, shade(bg, 0.06))
    g.addColorStop(1, shade(bg, -0.08))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    // painted market pattern down the left edge
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ['#f4c542', '#fbf3e4', 'rgba(255,255,255,0.25)'][i % 3]
      ctx.beginPath()
      const y = 40 + i * 52
      ctx.moveTo(34, y)
      ctx.lineTo(52, y + 18)
      ctx.lineTo(34, y + 36)
      ctx.lineTo(16, y + 18)
      ctx.closePath()
      ctx.fill()
    }
    const left = 90
    const width = w - left - 50
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = '#fff8e7'
    const hs = fitText(ctx, headline || 'Ahiwa', width, 104, 900)
    ctx.font = `900 ${hs}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
    ctx.fillText(headline || 'Ahiwa', left, 150)
    ctx.fillStyle = 'rgba(255,248,231,0.92)'
    ctx.font = "600 44px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    wrapLines(ctx, body, width, 3).forEach((line, i) => ctx.fillText(line, left, 232 + i * 56))
    if (cta) {
      ctx.fillStyle = '#fbf3e4'
      ctx.fillRect(0, h - 104, w, 104)
      ctx.fillStyle = shade(bg, -0.12)
      const cs = fitText(ctx, cta, w - left - 50, 46, 800)
      ctx.font = `800 ${cs}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
      ctx.fillText(cta, left, h - 38)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = "700 22px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    ctx.textAlign = 'right'
    ctx.fillText('AHIWA', w - 28, 44)
  })
}

// Town buildings beyond the fences: a painted wall with two rows of windows
// and a door. White, so each building's own colour tints it.
export function buildingTexture() {
  return canvasTexture('building', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.04)'
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3)
    }
    // plinth
    ctx.fillStyle = 'rgba(70,40,20,0.35)'
    ctx.fillRect(0, h * 0.9, w, h * 0.1)
    const win = (x, y, ww, hh) => {
      ctx.fillStyle = '#3b2f2a'
      ctx.fillRect(x, y, ww, hh)
      ctx.fillStyle = 'rgba(160,200,220,0.55)'
      ctx.fillRect(x + 3, y + 3, ww / 2 - 4, hh - 6)
      ctx.fillStyle = 'rgba(120,80,50,0.9)'
      ctx.fillRect(x + ww / 2 + 1, y + 3, ww / 2 - 4, hh - 6)
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.fillRect(x - 3, y + hh, ww + 6, 4)
    }
    for (let c = 0; c < 3; c++) {
      win(26 + c * 80, 34, 44, 52)
      if (c !== 1) win(26 + c * 80, 136, 44, 52)
    }
    ctx.fillStyle = '#5b3a1f'
    ctx.fillRect(w / 2 - 22, 136, 44, h * 0.9 - 136)
  })
}

// Corrugated zinc for roofs: grey ridges with rust streaks.
export function zincTexture() {
  return canvasTexture(
    'zinc',
    128,
    128,
    (ctx, w, h) => {
      for (let x = 0; x < w; x += 8) {
        const g = ctx.createLinearGradient(x, 0, x + 8, 0)
        g.addColorStop(0, '#8d8f8c')
        g.addColorStop(0.5, '#c9cbc6')
        g.addColorStop(1, '#7d7f7b')
        ctx.fillStyle = g
        ctx.fillRect(x, 0, 8, h)
      }
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = `rgba(${140 + Math.random() * 40},70,30,${0.15 + Math.random() * 0.25})`
        ctx.fillRect(Math.random() * w, Math.random() * h * 0.6, 3 + Math.random() * 5, 20 + Math.random() * 50)
      }
    },
    [2, 1],
  )
}

// A fence wall: real plaster (from a photo) painted cream, with a green band
// along the bottom and a white line above it. The band is multiplied onto the
// plaster, so its grain shows through the paint.
export function paintedWallTexture(plaster, band = '#15803d') {
  return canvasTexture(`painted-wall:${band}:${plaster?.uuid ?? 'none'}`, 512, 256, (ctx, w, h) => {
    if (plaster?.image) ctx.drawImage(plaster.image, 0, 0, w, h)
    else {
      ctx.fillStyle = '#efe2c8'
      ctx.fillRect(0, 0, w, h)
    }
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = '#f6e9cf' // cream paint over the grey plaster
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = band
    ctx.fillRect(0, h * 0.68, w, h * 0.32)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = 'rgba(250,246,236,0.85)'
    ctx.fillRect(0, h * 0.64, w, h * 0.04)
    // a few stains where rain runs down
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * w
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.6)
      g.addColorStop(0, 'rgba(90,60,30,0.10)')
      g.addColorStop(1, 'rgba(90,60,30,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, 0, 6 + Math.random() * 14, h * 0.6)
    }
  })
}

// Give a flat piece of ground texture coordinates from where it lies in the
// world, so paving and stones line up across strips and never stretch.
export function worldUV(geo, size) {
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / size, -pos.getZ(i) / size)
  uv.needsUpdate = true
  return geo
}

// Short grass for the verges: a green base with thousands of little blades in
// lighter and darker greens, tiling seamlessly.
export function grassTexture() {
  return canvasTexture(
    'grass',
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#5c8a2e'
      ctx.fillRect(0, 0, w, h)
      let s = 11
      const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
      const greens = ['#6f9e36', '#4f7a26', '#7fae42', '#58852b', '#8cb84d', '#466e22']
      for (let i = 0; i < 2600; i++) {
        const x = rand() * w
        const y = rand() * h
        const len = 3 + rand() * 6
        const lean = (rand() - 0.5) * 3
        ctx.strokeStyle = greens[Math.floor(rand() * greens.length)]
        ctx.lineWidth = 1 + rand()
        for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
          ctx.beginPath()
          ctx.moveTo(x + dx, y + dy)
          ctx.lineTo(x + dx + lean, y + dy - len)
          ctx.stroke()
        }
      }
    },
    [1, 1],
  )
}
