// Picks how much 3D detail this device can handle.
// Phones and low-memory devices get "low": shadows drawn once, fewer people in the
// crowd and a lower pixel ratio, so walking stays smooth. Edges are still smoothed
// (antialiasing), which phone graphics chips do cheaply, so small lights and
// cobbles don't sparkle and shimmer as you walk.
export function detectQuality() {
  if (typeof window === 'undefined') return 'high'
  const saved = localStorage.getItem('ahiwa.quality')
  if (saved === 'low' || saved === 'high') return saved
  const coarse = window.matchMedia?.('(pointer: coarse)').matches
  const memory = navigator.deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  if (coarse || memory <= 4 || cores <= 4) return 'low'
  return 'high'
}

export function saveQuality(q) {
  localStorage.setItem('ahiwa.quality', q)
}

export const QUALITY = {
  // low: shadows are drawn once ("baked") with the sun held still, then reused
  // every frame, so phones get real shadows for almost nothing.
  low: { shadows: false, bake: true, dpr: [1, 1.25], crowd: 28, antialias: true, decor: false, shadowMap: 1024, effects: false },
  high: { shadows: true, bake: false, dpr: [1, 1.75], crowd: 52, antialias: true, decor: true, shadowMap: 4096, effects: true },
}
