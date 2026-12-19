import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

// Finishing touches for computers and strong devices only (phones skip this
// file entirely): soft shadows where things meet (ambient occlusion), a warm
// glow round the lamps and signs, and gently darker corners. Tone mapping
// goes last, because the effects turn off the renderer's own.
export default function Effects() {
  return (
    <EffectComposer multisampling={4}>
      <N8AO halfRes aoRadius={1.6} intensity={2.2} distanceFalloff={0.8} color="#2a1608" />
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} />
      <Vignette offset={0.32} darkness={0.42} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
