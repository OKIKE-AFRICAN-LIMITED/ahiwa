import { useState } from 'react'
import { photoToDataUrl } from '../lib/image.js'

// Add or edit one product: name, price, a short description and a photo.
export default function ProductForm({ initial, submitLabel = 'Add product', onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    price: initial?.price ? String(initial.price) : '',
    description: initial?.description ?? '',
    image: initial?.image ?? '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const image = await photoToDataUrl(file)
      setForm((f) => ({ ...f, image }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSubmit(form)
      if (!initial) setForm({ name: '', price: '', description: '', image: '' })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form product-form" onSubmit={submit}>
      <div className="product-form__photo">
        {form.image ? (
          <img src={form.image} alt="" />
        ) : (
          <span className="muted small">{busy ? 'Preparing photo…' : 'No photo yet'}</span>
        )}
        <div className="row">
          <label className="btn btn--ghost btn--small file-btn">
            {form.image ? 'Change photo' : 'Add a photo'}
            <input type="file" accept="image/*" onChange={pickPhoto} />
          </label>
          {form.image && (
            <button type="button" className="btn btn--ghost btn--small" onClick={() => setForm({ ...form, image: '' })}>
              Remove photo
            </button>
          )}
        </div>
      </div>
      <label>
        Product name
        <input required maxLength={60} value={form.name} onChange={set('name')} />
      </label>
      <label>
        Price in naira
        <input required inputMode="numeric" placeholder="5000" value={form.price} onChange={set('price')} />
      </label>
      <label>
        Short description <span className="muted">(optional)</span>
        <textarea rows={2} maxLength={300} value={form.description} onChange={set('description')} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn" type="submit" disabled={busy || saving}>{saving ? 'Saving…' : submitLabel}</button>
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  )
}
