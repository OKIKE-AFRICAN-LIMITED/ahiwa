// Picks how much 3D detail this device can handle.
// Phones and low-memory devices get "low": no shadows, fewer people in the
// crowd and a lower pixel ratio, so walking stays smooth.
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
  low: { shadows: false, dpr: [1, 1.25], crowd: 24, antialias: false, decor: false, shadowMap: 0, effects: false },
  high: { shadows: true, dpr: [1, 1.75], crowd: 44, antialias: true, decor: true, shadowMap: 2048, effects: true },
}
