// Things that glow (lamp bulbs, lanterns, the arch lamps) brighten as the
// day turns to evening. Each glowing material signs up here, and the day
// cycle in MarketScene turns them all up or down together.
export const GLOW = new Set()

// Use as a material's ref: <meshStandardMaterial ref={glow} ... />.
// React calls the returned function when the material goes away.
export function glow(material) {
  if (!material) return
  if (material.userData.glowBase === undefined) {
    material.userData.glowBase = material.isMeshBasicMaterial ? material.color.r : material.emissiveIntensity
  }
  GLOW.add(material)
  return () => GLOW.delete(material)
}

// Set how bright every glowing thing is: 1 in daylight, more at dusk.
export function setGlow(level) {
  for (const m of GLOW) {
    const base = m.userData.glowBase
    if (m.isMeshBasicMaterial) m.color.setScalar(base * level)
    else m.emissiveIntensity = base * level
  }
}
