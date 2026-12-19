// Real surface textures, photographed and released into the public domain
// (CC0) by Poly Haven: weathered planks, rough wood, worn counters, rusty
// zinc, linen, red laterite earth, paving, plaster and cobbles. They live in
// public/textures (about half a megabyte in all, see CREDITS.md there).
//
// Every device gets the colour pictures. Computers and strong devices also
// get the matching "normal" pictures, which give each surface its bumps and
// grain in the light; phones skip them to stay light.
import { useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { SurfaceContext } from './surfaces.js'

const NAMES = ['planks', 'rough-wood', 'worn-wood', 'zinc', 'linen', 'laterite', 'pavers', 'plaster', 'cobbles']
const COLOR = Object.fromEntries(NAMES.filter((n) => n !== 'linen').map((n) => [n, `/textures/${n}-color.webp`]))
const NORMAL = Object.fromEntries(NAMES.map((n) => [`${n}N`, `/textures/${n}-normal.webp`]))

// Loads the textures (the scene waits for them) and shares them with every
// part of the market below it.
export default function MarketTextures({ normals, children }) {
  const urls = useMemo(() => (normals ? { ...COLOR, ...NORMAL } : COLOR), [normals])
  const loaded = useTexture(urls)
  const maxAniso = useThree((st) => st.gl.capabilities?.getMaxAnisotropy?.() ?? 8)
  const value = useMemo(() => {
    const out = {}
    for (const [key, tex] of Object.entries(loaded)) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.anisotropy = maxAniso // the sharpest the device offers, so paving doesn't shimmer
      tex.colorSpace = key.endsWith('N') ? THREE.NoColorSpace : THREE.SRGBColorSpace
      tex.needsUpdate = true
      out[key] = tex
    }
    return out
  }, [loaded, maxAniso])
  return <SurfaceContext.Provider value={value}>{children}</SurfaceContext.Provider>
}

