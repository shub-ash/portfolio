import { Component, type ReactNode } from 'react'

/** Renders `fallback` if anything below throws (e.g. WebGL is unavailable). */
export class ErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('[portfolio] visual layer failed, showing fallback:', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
