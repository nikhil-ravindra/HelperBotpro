import { Component } from 'react'
import type { ReactNode } from 'react'

/* If one screen crashes, show a calm way back instead of a blank page. */
export default class ScreenBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('HelperBot screen error:', error)
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false })
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="py-10">
        <p className="text-e-h2 font-display text-ink">Something went wrong on this screen.</p>
        <a href="/app" className="btn-primary mt-8 w-full text-e-lg">
          Home
        </a>
      </div>
    )
  }
}
