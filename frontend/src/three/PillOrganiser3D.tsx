import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, RoundedBox } from '@react-three/drei'
import type { Group, MeshStandardMaterial } from 'three'
import { MathUtils } from 'three'
import { WarmLights, labelTexture } from './common'
import type { Medicine, Slot } from '../lib/types'
import { SLOTS } from '../lib/types'

/*
  Weekly pill organiser, 7 days x 4 slots, built procedurally from drei RoundedBox
  pieces with hinged lids. It is modelled on the plastic boxes elders already use:
  a cream base, translucent lids, the day letter printed on the front.
*/

export type CellStatus = 'empty' | 'pending' | 'current' | 'taken' | 'missed'
export interface Cell {
  day: number // 0..6, left to right, oldest first
  slot: Slot
  status: CellStatus
  pills: Pick<Medicine, 'id' | 'shape' | 'colour'>[]
}

const CW = 0.58 // cell width (x)
const CD = 0.5 // cell depth (z)
const CH = 0.34 // cell height
const GAP = 0.06

function Pill({ shape, colour, position }: { shape: Medicine['shape']; colour: string; position: [number, number, number] }) {
  if (shape === 'round')
    return (
      <mesh position={position} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 24]} />
        <meshStandardMaterial color={colour} roughness={0.6} />
      </mesh>
    )
  if (shape === 'capsule')
    return (
      <mesh position={position} rotation={[0, 0.6, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.045, 0.12, 8, 16]} />
        <meshStandardMaterial color={colour} roughness={0.5} />
      </mesh>
    )
  if (shape === 'sachet')
    return (
      <mesh position={position} rotation={[0, -0.3, 0]} castShadow>
        <boxGeometry args={[0.2, 0.015, 0.14]} />
        <meshStandardMaterial color={colour} roughness={0.8} />
      </mesh>
    )
  return (
    <mesh position={position} scale={[1.5, 0.5, 1]} castShadow>
      <sphereGeometry args={[0.06, 20, 20]} />
      <meshStandardMaterial color={colour} roughness={0.55} />
    </mesh>
  )
}

function Compartment({ cell, x, z, open, onTap, still, dayLabel }: { cell: Cell; x: number; z: number; open: boolean; onTap: () => void; still: boolean; dayLabel?: string }) {
  const hinge = useRef<Group>(null)
  const lidMat = useRef<MeshStandardMaterial>(null)
  const shouldOpen = open || cell.status === 'taken'
  const target = shouldOpen ? -1.95 : 0

  useFrame((state, dt) => {
    if (!hinge.current) return
    hinge.current.rotation.x = still ? target : MathUtils.damp(hinge.current.rotation.x, target, 5, dt)
    if (lidMat.current && cell.status === 'current') {
      lidMat.current.emissiveIntensity = still ? 0.55 : 0.35 + Math.sin(state.clock.elapsedTime * 2.2) * 0.25
    }
  })

  const lidColour = cell.status === 'current' ? '#E7A584' : cell.status === 'missed' ? '#D8C7C0' : '#9FBDB4'
  const showPills = cell.status !== 'taken' && cell.status !== 'empty'

  return (
    <group position={[x, 0, z]}>
      {/* tray walls */}
      <RoundedBox args={[CW, CH, CD]} radius={0.05} smoothness={3} position={[0, CH / 2, 0]} onClick={(e) => (e.stopPropagation(), onTap())} receiveShadow>
        <meshStandardMaterial color="#F3ECDD" roughness={0.75} />
      </RoundedBox>
      {/* hollow: a darker inner floor seen through the open lid */}
      <mesh position={[0, CH + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CW - 0.08, CD - 0.08]} />
        <meshStandardMaterial color="#E6DCCA" roughness={0.9} />
      </mesh>
      {showPills &&
        cell.pills.map((p, i) => (
          <Pill key={p.id + i} shape={p.shape} colour={p.colour} position={[-0.13 + (i % 3) * 0.13, CH + 0.04, -0.07 + Math.floor(i / 3) * 0.14]} />
        ))}
      {/* hinged lid, pivot on the back edge */}
      <group ref={hinge} position={[0, CH + 0.015, -CD / 2]}>
        <RoundedBox args={[CW + 0.02, 0.03, CD + 0.02]} radius={0.012} smoothness={2} position={[0, 0, CD / 2]} onClick={(e) => (e.stopPropagation(), onTap())}>
          <meshStandardMaterial ref={lidMat} color={lidColour} transparent opacity={cell.status === 'empty' ? 0.35 : 0.72} roughness={0.25} emissive={cell.status === 'current' ? '#C0623D' : '#000000'} emissiveIntensity={cell.status === 'current' ? 0.4 : 0} />
        </RoundedBox>
        {/* small tab to lift the lid, like the real ones */}
        <mesh position={[0, 0, CD + 0.03]}>
          <boxGeometry args={[0.16, 0.025, 0.05]} />
          <meshStandardMaterial color={lidColour} transparent opacity={0.8} />
        </mesh>
        {cell.status === 'missed' && (
          <group position={[0, 0.02, CD / 2]}>
            <mesh rotation={[0, Math.PI / 4, 0]}>
              <boxGeometry args={[0.3, 0.012, 0.04]} />
              <meshStandardMaterial color="#A8322A" />
            </mesh>
            <mesh rotation={[0, -Math.PI / 4, 0]}>
              <boxGeometry args={[0.3, 0.012, 0.04]} />
              <meshStandardMaterial color="#A8322A" />
            </mesh>
          </group>
        )}
      </group>
      {dayLabel && (
        <mesh position={[0, 0.002, CD / 2 + 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.56, 0.28]} />
          <meshBasicMaterial map={labelTexture(dayLabel, { w: 128, h: 64, size: 44, color: '#2A2522' })} transparent toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

export default function PillOrganiser3D({ cells, dayLabels, onSelect, still = false, height = 340 }: { cells: Cell[]; dayLabels: string[]; onSelect?: (c: Cell) => void; still?: boolean; height?: number }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const width = 7 * CW + 6 * GAP
  const depth = 4 * CD + 3 * GAP
  const lookup = useMemo(() => new Map(cells.map((c) => [`${c.day}-${c.slot}`, c])), [cells])

  return (
    <div style={{ height }} className="w-full touch-pan-y">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 6.4, 3.4], fov: 40 }} frameloop={still ? 'demand' : 'always'} shadows gl={{ alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0, 0.35)}>
        <WarmLights />
        <group rotation={[0, 0, 0]} position={[0, 0, 0]}>
          {/* base plate */}
          <RoundedBox args={[width + 0.16, 0.08, depth + 0.6]} radius={0.04} position={[0, -0.04, 0.2]} receiveShadow>
            <meshStandardMaterial color="#EDE4D3" roughness={0.8} />
          </RoundedBox>
          {Array.from({ length: 7 }).map((_, day) =>
            SLOTS.map((slot, row) => {
              const cell = lookup.get(`${day}-${slot}`) ?? { day, slot, status: 'empty' as const, pills: [] }
              const key = `${day}-${slot}`
              return (
                <Compartment
                  key={key}
                  cell={cell}
                  still={still}
                  x={-width / 2 + CW / 2 + day * (CW + GAP)}
                  z={-depth / 2 + CD / 2 + row * (CD + GAP)}
                  open={openKey === key}
                  dayLabel={row === 3 ? dayLabels[day] : undefined}
                  onTap={() => {
                    setOpenKey((k) => (k === key ? null : key))
                    onSelect?.(cell)
                  }}
                />
              )
            }),
          )}
        </group>
        <ContactShadows position={[0, -0.08, 0]} opacity={0.3} scale={7} blur={2.4} far={1.5} color="#5E554D" />
      </Canvas>
    </div>
  )
}
