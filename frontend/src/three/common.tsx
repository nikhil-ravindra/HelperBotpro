import { Environment, Lightformer } from '@react-three/drei'
import { CanvasTexture, SRGBColorSpace } from 'three'

/*
  Shared warm lighting for the three 3D moments. The environment is built from
  local Lightformers, so it works offline and needs no HDRI download. To use a
  Poly Haven HDRI instead, drop a 1k .hdr in /public and use
  <Environment files="/apartment_1k.hdr" />, or <Environment preset="apartment" />.
*/
export function WarmLights({ intensity = 1 }: { intensity?: number }) {
  return (
    <>
      <ambientLight intensity={0.35 * intensity} color="#FBF1E2" />
      <directionalLight position={[3, 5, 4]} intensity={1.6 * intensity} color="#FFE2C2" />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={1.4} color="#FFF3E3" position={[0, 4, 3]} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#F6E2CC" position={[-4, 1, 0]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={0.4} color="#E9F0EC" position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
      </Environment>
    </>
  )
}

const texCache = new Map<string, CanvasTexture>()
/** Text drawn onto a small canvas, for labels inside 3D scenes. */
export function labelTexture(text: string, opts: { w?: number; h?: number; size?: number; color?: string; bg?: string; weight?: number } = {}) {
  const { w = 128, h = 64, size = 40, color = '#2A2522', bg = 'transparent', weight = 700 } = opts
  const key = `${text}|${w}|${h}|${size}|${color}|${bg}|${weight}`
  if (texCache.has(key)) return texCache.get(key)!
  const c = document.createElement('canvas')
  c.width = w * 2
  c.height = h * 2
  const g = c.getContext('2d')!
  g.scale(2, 2)
  if (bg !== 'transparent') {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
  }
  g.fillStyle = color
  g.font = `${weight} ${size}px "Atkinson Hyperlegible", "Noto Sans Kannada", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Telugu", sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, h / 2 + 2)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  texCache.set(key, tex)
  return tex
}
