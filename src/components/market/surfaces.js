// The loaded surface textures (see materials.jsx), shared with every part of
// the market through React context.
import { createContext, useContext, useMemo } from 'react'
import { repeated } from './textures.js'

export const SurfaceContext = createContext(null)

// One surface's textures, tiled rx by ry times: { map, normalMap }.
// The normal map is left out on phones.
export function useSurface(name, rx = 1, ry = 1) {
  const all = useContext(SurfaceContext)
  return useMemo(() => {
    if (!all) return {}
    const out = {}
    if (all[name]) out.map = repeated(all[name], rx, ry)
    if (all[`${name}N`]) out.normalMap = repeated(all[`${name}N`], rx, ry)
    return out
  }, [all, name, rx, ry])
}

// The raw loaded textures, for drawing on (the painted fence).
export function useRawTexture(name) {
  return useContext(SurfaceContext)?.[name] ?? null
}
