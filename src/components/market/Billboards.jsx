import { useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BILLBOARD_SPOTS } from '../../data/market.js'
import { billboardTexture } from './textures.js'

// Big boards on steel posts above the stalls. Each shows a headline, a line
// of text and a call to action, or a picture an admin uploaded. Tapping one
// that has a link opens it.
export default function Billboards({ boards }) {
  const byId = useMemo(() => new Map(boards.map((b) => [b.id, b])), [boards])
  return (
    <group>
      {BILLBOARD_SPOTS.map((spot) => {
        const board = byId.get(spot.id)
        return board ? <Billboard key={spot.id} spot={spot} board={board} /> : null
      })}
    </group>
  )
}

function usePicture(url, anisotropy) {
  const [loaded, setLoaded] = useState({ url: '', texture: null })
  useEffect(() => {
    if (!url) return undefined
    let live = true
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    loader.load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = anisotropy
        if (live) setLoaded({ url, texture: t })
        else t.dispose()
      },
      undefined,
      () => {}, // a picture that won't load leaves the painted board showing
    )
    return () => {
      live = false
    }
  }, [url, anisotropy])
  return loaded.url === url ? loaded.texture : null
}

function Billboard({ spot, board }) {
  // The sharpest filtering the device offers, so the words stay crisp when the
  // board is seen at an angle or from far down the street.
  const anisotropy = useThree((s) => s.gl.capabilities?.getMaxAnisotropy?.() ?? 4)
  const painted = useMemo(() => {
    const t = billboardTexture(board)
    if (t.anisotropy !== anisotropy) {
      t.anisotropy = anisotropy
      t.needsUpdate = true
    }
    return t
  }, [board, anisotropy])
  const picture = usePicture(board.imageUrl, anisotropy)
  const face = picture ?? painted
  const { width, height, y } = spot
  const postX = width / 2 - 0.6

  const open = (e) => {
    e.stopPropagation()
    if (e.delta > 6 || !board.link) return
    if (!/^https:\/\//.test(board.link)) return
    window.open(board.link, '_blank', 'noopener,noreferrer')
  }

  return (
    <group position={[spot.x, 0, spot.z]} rotation-y={spot.rotationY}>
      {[-postX, postX].map((x) => (
        <mesh key={x} position={[x, (y + 0.3) / 2, -0.12]} castShadow>
          <boxGeometry args={[0.16, y + 0.3, 0.16]} />
          <meshStandardMaterial color="#3a3f44" roughness={0.45} metalness={0.6} />
        </mesh>
      ))}
      {/* frame and back */}
      <mesh position={[0, y + height / 2, -0.08]} castShadow>
        <boxGeometry args={[width + 0.24, height + 0.24, 0.14]} />
        <meshStandardMaterial color="#2b2f33" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* the face */}
      <mesh
        position={[0, y + height / 2, 0.001]}
        onClick={open}
        onPointerOver={(e) => {
          if (!board.link) return
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <planeGeometry args={[width, height]} />
        {/* A lit board: it shows its picture at its own colours, day and night,
            instead of being shaded by the sun and toned down with the scene. */}
        <meshBasicMaterial map={face} toneMapped={false} />
      </mesh>
      {/* a small catwalk under the board, as on real billboards */}
      <mesh position={[0, y - 0.06, 0.25]}>
        <boxGeometry args={[width - 0.4, 0.05, 0.5]} />
        <meshStandardMaterial color="#3a3f44" metalness={0.6} roughness={0.5} />
      </mesh>
    </group>
  )
}
