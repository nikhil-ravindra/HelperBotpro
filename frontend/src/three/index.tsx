import { Component, Suspense, lazy } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { hasWebGL, usePrefersReducedMotion } from '../components/ui'
import { CompanionStatic, PillBoxStatic, RadioStatic } from './StaticArt'

/*
  Every 3D scene is lazy loaded (three.js lives in its own chunk) and wrapped in
  Suspense with a static drawing as the fallback. With prefers-reduced-motion the
  scene renders once and stays still. Without WebGL the drawing stays.
*/

const LazyCompanion = lazy(() => import('./Companion3D'))
const LazyPillBox = lazy(() => import('./PillOrganiser3D'))
const LazyRadio = lazy(() => import('./VintageRadio3D'))

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

const webgl = typeof document !== 'undefined' && hasWebGL()

export function Companion(props: Omit<ComponentProps<typeof LazyCompanion>, 'still'>) {
  const reduced = usePrefersReducedMotion()
  const fb = <CompanionStatic height={props.height} />
  if (!webgl) return fb
  return (
    <SceneBoundary fallback={fb}>
      <Suspense fallback={fb}>
        <LazyCompanion {...props} still={reduced} />
      </Suspense>
    </SceneBoundary>
  )
}

export function PillOrganiser(props: Omit<ComponentProps<typeof LazyPillBox>, 'still'>) {
  const reduced = usePrefersReducedMotion()
  const fb = <PillBoxStatic height={props.height} />
  if (!webgl) return fb
  return (
    <SceneBoundary fallback={fb}>
      <Suspense fallback={fb}>
        <LazyPillBox {...props} still={reduced} />
      </Suspense>
    </SceneBoundary>
  )
}

export function VintageRadio(props: Omit<ComponentProps<typeof LazyRadio>, 'still'>) {
  const reduced = usePrefersReducedMotion()
  const fb = <RadioStatic height={props.height} />
  if (!webgl) return fb
  return (
    <SceneBoundary fallback={fb}>
      <Suspense fallback={fb}>
        <LazyRadio {...props} still={reduced} />
      </Suspense>
    </SceneBoundary>
  )
}
