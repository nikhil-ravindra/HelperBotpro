import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import type { Group, Mesh, MeshStandardMaterial } from 'three'
import { MathUtils } from 'three'
import { onSpeechLevel } from '../lib/speech'
import { WarmLights } from './common'

export type CompanionMood = 'idle' | 'listening' | 'talking'

/*
  "Mynah", HelperBot's companion: a small, round, softly glowing bird built from
  primitives. No human face, on purpose. Idles with a slow bob and blinks, leans in
  while listening, and bounces with the speech level while talking.
*/
function Bird({ mood, still }: { mood: CompanionMood; still: boolean }) {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const lidL = useRef<Mesh>(null)
  const lidR = useRef<Mesh>(null)
  const wingL = useRef<Mesh>(null)
  const wingR = useRef<Mesh>(null)
  const glow = useRef<MeshStandardMaterial>(null)
  const level = useRef(0)
  const nextBlink = useRef(2)
  const blinkUntil = useRef(0)

  useEffect(() => {
    const off = onSpeechLevel((l) => {
      level.current = l
    })
    return () => {
      off()
    }
  }, [])

  useFrame((state, dt) => {
    if (still || !root.current || !body.current) return
    const t = state.clock.elapsedTime
    const lean = mood === 'listening' ? 0.32 : 0
    root.current.rotation.x = MathUtils.damp(root.current.rotation.x, lean, 4, dt)
    root.current.position.z = MathUtils.damp(root.current.position.z, mood === 'listening' ? 0.25 : 0, 4, dt)
    const bob = Math.sin(t * 1.6) * 0.04
    const talk = mood === 'talking' ? level.current * 0.16 : 0
    body.current.position.y = bob + talk
    body.current.scale.y = 1 + talk * 0.6
    body.current.scale.x = body.current.scale.z = 1 - talk * 0.25
    const flap = mood === 'talking' ? level.current * 0.5 : Math.sin(t * 1.6) * 0.05
    if (wingL.current) wingL.current.rotation.z = 0.35 + flap
    if (wingR.current) wingR.current.rotation.z = -0.35 - flap
    // blink every few seconds
    if (t > nextBlink.current) {
      blinkUntil.current = t + 0.14
      nextBlink.current = t + 2.5 + Math.random() * 3
    }
    const blinking = t < blinkUntil.current
    const lid = MathUtils.damp(lidL.current?.scale.y ?? 0.05, blinking ? 1 : 0.05, 30, dt)
    if (lidL.current) lidL.current.scale.y = lid
    if (lidR.current) lidR.current.scale.y = lid
    if (glow.current) glow.current.opacity = 0.16 + Math.sin(t * 1.2) * 0.04 + (mood === 'listening' ? 0.08 : 0) + talk * 0.4
  })

  const teal = '#22B5A5'
  return (
    <group ref={root}>
      {/* soft glow halo */}
      <mesh position={[0, 0.95, -0.4]}>
        <sphereGeometry args={[1.25, 32, 32]} />
        <meshStandardMaterial ref={glow} color="#FFD27A" emissive="#FFB347" emissiveIntensity={0.6} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <group ref={body} position={[0, 0, 0]}>
        {/* body */}
        <mesh position={[0, 0.9, 0]} castShadow>
          <sphereGeometry args={[0.85, 48, 48]} />
          <meshStandardMaterial color={teal} roughness={0.55} emissive="#12857A" emissiveIntensity={0.2} />
        </mesh>
        {/* belly */}
        <mesh position={[0, 0.78, 0.46]} scale={[0.62, 0.62, 0.42]}>
          <sphereGeometry args={[0.85, 40, 40]} />
          <meshStandardMaterial color="#FFF1D0" roughness={0.7} />
        </mesh>
        {/* eyes */}
        {[-0.3, 0.3].map((x, i) => (
          <group key={x} position={[x, 1.12, 0.7]}>
            <mesh>
              <sphereGeometry args={[0.11, 24, 24]} />
              <meshStandardMaterial color="#2A2522" roughness={0.25} />
            </mesh>
            <mesh position={[0.035, 0.04, 0.09]}>
              <sphereGeometry args={[0.03, 12, 12]} />
              <meshBasicMaterial color="#FBF8F2" />
            </mesh>
            <mesh ref={i === 0 ? lidL : lidR} position={[0, 0.02, 0.02]} scale={[1.15, 0.05, 1.15]}>
              <sphereGeometry args={[0.115, 16, 16]} />
              <meshStandardMaterial color={teal} />
            </mesh>
          </group>
        ))}
        {/* cheeks */}
        {[-0.48, 0.48].map((x) => (
          <mesh key={x} position={[x, 0.92, 0.6]} scale={[1, 0.6, 0.4]}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial color="#FF7C9C" roughness={0.8} />
          </mesh>
        ))}
        {/* beak */}
        <mesh position={[0, 0.98, 0.86]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.11, 0.26, 24]} />
          <meshStandardMaterial color="#FF9F1C" roughness={0.5} />
        </mesh>
        {/* wings */}
        <mesh ref={wingL} position={[-0.8, 0.82, 0]} rotation={[0, 0, 0.35]} scale={[0.25, 0.5, 0.45]}>
          <sphereGeometry args={[0.85, 24, 24]} />
          <meshStandardMaterial color="#7B5BD6" roughness={0.6} />
        </mesh>
        <mesh ref={wingR} position={[0.8, 0.82, 0]} rotation={[0, 0, -0.35]} scale={[0.25, 0.5, 0.45]}>
          <sphereGeometry args={[0.85, 24, 24]} />
          <meshStandardMaterial color="#7B5BD6" roughness={0.6} />
        </mesh>
        {/* tuft */}
        {[-0.12, 0.05, 0.2].map((x, i) => (
          <mesh key={x} position={[x, 1.78 - i * 0.03, -0.05]} rotation={[0, 0, -0.4 + i * 0.35]}>
            <coneGeometry args={[0.06, 0.28, 12]} />
            <meshStandardMaterial color={['#FF5E8A', '#FFB400', '#7B5BD6'][i]} roughness={0.6} />
          </mesh>
        ))}
        {/* feet */}
        {[-0.25, 0.25].map((x) => (
          <mesh key={x} position={[x, 0.06, 0.3]} scale={[1, 0.4, 1.4]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color="#FF9F1C" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* Pulls the camera back until the whole bird, wings and glow included, fits the box. */
function FitCamera() {
  const { camera, size } = useThree()
  useFrame(() => {
    const cam = camera as import('three').PerspectiveCamera
    const aspect = size.width / Math.max(1, size.height)
    const halfV = Math.tan(MathUtils.degToRad(cam.fov / 2))
    const needV = 1.75 / halfV // the bird is about 3.5 tall including the glow
    const needH = 1.5 / (halfV * aspect) // and about 3 wide
    const z = Math.max(needV, needH, 4)
    cam.position.set(0, 0.85, z)
    cam.lookAt(0, 0.8, 0)
  })
  return null
}

export default function Companion3D({ mood = 'idle', still = false, height = 240 }: { mood?: CompanionMood; still?: boolean; height?: number | string }) {
  return (
    <div style={{ height }} className="w-full" aria-hidden="true">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.85, 7], fov: 34 }} frameloop={still ? 'demand' : 'always'} gl={{ antialias: true, alpha: true }}>
        <WarmLights />
        <FitCamera />
        <group position={[0, -0.3, 0]}>
          <Bird mood={mood} still={still} />
          <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={4} blur={2.6} far={2} color="#5E554D" />
        </group>
      </Canvas>
    </div>
  )
}
