// Models made in Blender (see /models in the repository's public folder and the
// scripts that build them). Each loads once and is shared by every copy in the
// market; the scene waits for them like it waits for the textures.
import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import * as THREE from 'three'

export const MODELS = {
  fountain: '/models/fountain.glb',
  streetLamp: '/models/street-lamp.glb',
  bollard: '/models/bollard-lamp.glb',
  paperLantern: '/models/paper-lantern.glb',
  stallFrame: '/models/stall-frame.glb',
  people: '/models/people.glb',
  goods: '/models/goods.glb',
}

// A model's meshes as plain geometries, keyed by the name of the material each
// one uses in Blender, with their place in the model already applied. Copies
// of the same material are merged into one geometry.
export function useModelParts(url, turn = 0) {
  const { scene } = useGLTF(url)
  return useMemo(() => {
    scene.updateMatrixWorld(true)
    const byMaterial = {}
    scene.traverse((o) => {
      if (!o.isMesh) return
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
      if (turn) g.rotateY(turn)
      const name = o.material?.name?.replace(/\.\d+$/, '') || 'default'
      // the Blender object it came from: the top-level node above it
      let top = o
      while (top.parent && top.parent !== scene) top = top.parent
      ;(byMaterial[name] ??= []).push({ node: o.name, object: top.name, geometry: g })
    })
    return byMaterial
  }, [scene, turn])
}

// The same, grouped by Blender object instead: { objectName: [{ material, geometry }] }.
export function useModelObjects(url) {
  const parts = useModelParts(url)
  return useMemo(() => {
    const out = {}
    for (const [material, list] of Object.entries(parts)) {
      for (const p of list) (out[p.object] ??= []).push({ material, geometry: p.geometry, key: p.node + material })
    }
    return out
  }, [parts])
}

export function preloadModels() {
  Object.values(MODELS).forEach((u) => useGLTF.preload(u))
}

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
`

// Falling water: thin bright streaks running down a see-through sheet.
export function waterFallMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#cfeeff') }, uOpacity: { value: 0.75 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv;
      ${NOISE}
      void main() {
        vec2 p = vec2(vUv.x * 46.0, vUv.y * 2.6 + uTime * 2.4);
        float s = noise(p) * 0.65 + noise(p * vec2(1.7, 2.9) + 4.0) * 0.35;
        float streak = smoothstep(0.42, 0.92, s);
        float a = uOpacity * (0.12 + 0.78 * streak);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), streak * 0.55), a);
        #include <colorspace_fragment>
      }
    `,
  })
}

// Still water in a basin: rings spreading out from the middle and a shimmer.
export function waterPoolMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#1f7fa3') },
      uLight: { value: new THREE.Color('#bfeaff') },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() { vPos = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uLight;
      varying vec2 vPos;
      ${NOISE}
      void main() {
        float d = length(vPos);
        float rings = sin(d * 10.0 - uTime * 3.2) * 0.5 + 0.5;
        float shimmer = noise(vPos * 3.0 + vec2(uTime * 0.4, -uTime * 0.3));
        float k = smoothstep(0.6, 1.0, rings * 0.55 + shimmer * 0.6);
        gl_FragColor = vec4(mix(uDeep, uLight, k * 0.7), 0.82);
        #include <colorspace_fragment>
      }
    `,
  })
}
