import { Component } from 'react'
import { Link } from 'react-router-dom'

// If the 3D hall can't start (for example the phone or browser has no
// WebGL), show a plain message instead of a blank page.
export default class SceneErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="scene-error">
        <h2>The 3D market couldn't open on this device</h2>
        <p className="muted">
          Your browser may have 3D graphics turned off. You can still see every shop as a list, or open a stall.
        </p>
        <div className="row">
          {this.props.onBrowse && (
            <button type="button" className="btn" onClick={this.props.onBrowse}>Browse all shops</button>
          )}
          <Link to="/sell" className="btn btn--ghost">Sell here</Link>
        </div>
        <p className="small muted">Details: {String(this.state.error?.message || this.state.error)}</p>
      </div>
    )
  }
}
