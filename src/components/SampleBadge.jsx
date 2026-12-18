// Marks the example shops, so nobody mistakes them for real sellers.
export default function SampleBadge({ shop, light = false }) {
  if (!shop?.sample) return null
  return <span className={`sample-badge ${light ? 'sample-badge--light' : ''}`}>Sample shop</span>
}
