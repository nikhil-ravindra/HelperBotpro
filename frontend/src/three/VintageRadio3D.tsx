import { useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, RoundedBox } from '@react-three/drei'
import type { Group, Mesh, MeshStandardMaterial } from 'three'
import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { WarmLights } from './common'

/*
  A 1960s style valve radio, built procedurally (no external model needed, so it
  stays tiny). Drag the big knob sideways to turn the dial; the needle slides
  across the station window and the cloth grille pulses with the audio level.
  If you prefer a scanned model, see CREDITS.md for CC licensed options.
*/

function dialTexture(names: string[]) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 160
  const g = c.getContext('2d')!
  g.fillStyle = '#F4E6C8'
  g.fillRect(0, 0, 1024, 160)
  g.strokeStyle = '#5E554D'
  g.lineWidth = 3
  for (let i = 0; i <= 40; i++) {
    const x = 40 + (i * 944) / 40
    g.beginPath()
    g.moveTo(x, 18)
    g.lineTo(x, i % 5 === 0 ? 56 : 38)
    g.stroke()
  }
  g.fillStyle = '#2A2522'
  g.font = '700 30px "Atkinson Hyperlegible", sans-serif'
  g.textAlign = 'center'
  names.forEach((n, i) => {
    const x = 40 + ((i + 0.5) * 944) / names.length
    g.fillText(n.length > 16 ? n.slice(0, 15) + '.' : n, x, 112)
  })
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

function Radio({ stations, index, onIndex, levelRef, still, volume, onVolume }: { stations: string[]; index: number; onIndex: (i: number) => void; levelRef: MutableRefObject<number>; still: boolean; volume: number; onVolume: (v: number) => void }) {
  const knob = useRef<Group>(null)
  const volKnob = useRef<Group>(null)
  const volDrag = useRef<{ x: number; start: number } | null>(null)
  const needle = useRef<Mesh>(null)
  const grilleMat = useRef<MeshStandardMaterial>(null)
  const grille = useRef<Group>(null)
  const drag = useRef<{ x: number; start: number } | null>(null)
  const angle = useRef(0)
  const tex = useMemo(() => dialTexture(stations.length ? stations : ['']), [stations])
  const n = Math.max(1, stations.length)
  const step = (Math.PI * 1.5) / n

  useFrame((_, dt) => {
    const targetAngle = drag.current ? angle.current : index * step
    if (!drag.current) angle.current = still ? targetAngle : MathUtils.damp(angle.current, targetAngle, 8, dt)
    if (knob.current) knob.current.rotation.z = -angle.current
    if (volKnob.current) volKnob.current.rotation.z = MathUtils.damp(volKnob.current.rotation.z, 2.3 - volume * 4.6, 12, dt)
    const frac = Math.min(0.999, Math.max(0, angle.current / (step * n)))
    if (needle.current) needle.current.position.x = -0.9 + frac * 1.8
    const lvl = levelRef.current
    if (grille.current) grille.current.scale.z = 1 + (still ? 0 : lvl * 3)
    if (grilleMat.current) grilleMat.current.emissiveIntensity = still ? 0.05 : 0.05 + lvl * 0.35
  })

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    ;(e.target as Element)?.setPointerCapture?.(e.pointerId)
    drag.current = { x: e.clientX, start: angle.current }
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return
    const a = Math.min(step * n - 0.01, Math.max(0, drag.current.start + (e.clientX - drag.current.x) * 0.012))
    angle.current = a
    const i = Math.min(n - 1, Math.floor(a / step))
    if (i !== index) onIndex(i)
  }
  const onUp = () => {
    drag.current = null
  }

  const onVolDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    ;(e.target as Element)?.setPointerCapture?.(e.pointerId)
    volDrag.current = { x: e.clientX, start: volume }
  }
  const onVolMove = (e: ThreeEvent<PointerEvent>) => {
    if (!volDrag.current) return
    onVolume(Math.min(1, Math.max(0, volDrag.current.start + (e.clientX - volDrag.current.x) / 140)))
  }
  const onVolUp = () => {
    volDrag.current = null
  }

  const wood = '#6E4330'
  return (
    <group>
      {/* cabinet */}
      <RoundedBox args={[3.2, 1.9, 1.1]} radius={0.22} smoothness={4} position={[0, 0.95, 0]} castShadow>
        <meshStandardMaterial color={wood} roughness={0.45} metalness={0.05} />
      </RoundedBox>
      {/* front inset panel */}
      <RoundedBox args={[2.9, 1.6, 0.06]} radius={0.12} smoothness={3} position={[0, 0.95, 0.54]}>
        <meshStandardMaterial color="#5A3626" roughness={0.6} />
      </RoundedBox>
      {/* cloth grille, pulses with sound */}
      <group ref={grille} position={[-0.55, 1.05, 0.58]}>
        <RoundedBox args={[1.5, 1.05, 0.03]} radius={0.08} smoothness={3}>
          <meshStandardMaterial ref={grilleMat} color="#E2D2B4" roughness={0.95} emissive="#C0623D" emissiveIntensity={0.05} />
        </RoundedBox>
      </group>
      {[-0.3, -0.1, 0.1, 0.3].map((y) => (
        <mesh key={y} position={[-0.55, 1.05 + y, 0.61]}>
          <boxGeometry args={[1.46, 0.035, 0.03]} />
          <meshStandardMaterial color={wood} roughness={0.5} />
        </mesh>
      ))}
      {/* station window */}
      <group position={[0.85, 1.38, 0.58]}>
        <mesh>
          <planeGeometry args={[1.0, 0.34]} />
          <meshStandardMaterial color="#F4E6C8" emissive="#F2C08A" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.002]} scale={[0.48, 0.48, 1]}>
          <planeGeometry args={[2, 0.31]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <group scale={[0.48, 1, 1]}>
          <mesh ref={needle} position={[-0.9, 0, 0.01]}>
            <boxGeometry args={[0.03, 0.3, 0.01]} />
            <meshStandardMaterial color="#A8322A" />
          </mesh>
        </group>
      </group>
      {/* tuning knob: drag sideways to turn */}
      <group ref={knob} position={[0.85, 0.72, 0.62]} rotation={[0, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} castShadow>
          <cylinderGeometry args={[0.3, 0.33, 0.18, 40]} />
          <meshStandardMaterial color="#EDE2CC" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.2, 0.1]}>
          <boxGeometry args={[0.05, 0.16, 0.02]} />
          <meshStandardMaterial color="#2A2522" />
        </mesh>
      </group>
      {/* volume knob: drag sideways, right is louder */}
      <group ref={volKnob} position={[0.25, 0.42, 0.62]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} onPointerDown={onVolDown} onPointerMove={onVolMove} onPointerUp={onVolUp} onPointerLeave={onVolUp} castShadow>
          <cylinderGeometry args={[0.2, 0.22, 0.14, 32]} />
          <meshStandardMaterial color="#EDE2CC" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.13, 0.08]}>
          <boxGeometry args={[0.04, 0.1, 0.02]} />
          <meshStandardMaterial color="#A8322A" />
        </mesh>
      </group>
      {/* feet */}
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} position={[x, 0.03, 0.3]}>
          <cylinderGeometry args={[0.1, 0.12, 0.08, 16]} />
          <meshStandardMaterial color="#3C2419" />
        </mesh>
      ))}
      {/* brass trim */}
      <mesh position={[0, 0.18, 0.56]}>
        <boxGeometry args={[2.7, 0.03, 0.03]} />
        <meshStandardMaterial color="#C9A46A" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  )
}

export default function VintageRadio3D(props: { stations: string[]; index: number; onIndex: (i: number) => void; levelRef: MutableRefObject<number>; volume: number; onVolume: (v: number) => void; still?: boolean; height?: number }) {
  const { height = 300, still = false } = props
  return (
    <div style={{ height }} className="w-full touch-pan-y">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.6, 5.2], fov: 36 }} frameloop={still ? 'demand' : 'always'} shadows gl={{ alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}>
        <WarmLights />
        <group rotation={[0, -0.18, 0]}>
          <Radio {...props} still={still} />
        </group>
        <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={7} blur={2.4} far={1.6} color="#5E554D" />
      </Canvas>
    </div>
  )
}
