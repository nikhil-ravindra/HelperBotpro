import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as RPointerEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Hash, GridFour, PuzzlePiece, SquaresFour } from '@phosphor-icons/react'
import { useStore } from '../../lib/store'
import { ElderTitle } from '../../components/ui'
import { tx } from '../../lib/elderText'
import { useReadAloud } from './ElderLayout'

/* Four gentle games: big targets, no timers, no scores, no "game over". */

export default function Games() {
  const { t } = useTranslation()
  const { state } = useStore()
  const lang = state.profile.lang
  const games = [
    { to: 'tictactoe', label: tx(lang, 'tictactoe'), Icon: Hash, a: '#E8604C', b: '#E0577F' },
    { to: 'sudoku', label: tx(lang, 'sudoku'), Icon: GridFour, a: '#3B8FD9', b: '#8B5CC7' },
    { to: 'puzzle', label: tx(lang, 'dragPuzzle'), Icon: PuzzlePiece, a: '#3FA66B', b: '#1F7A8C' },
    { to: 'slide', label: tx(lang, 'slidePuzzle'), Icon: SquaresFour, a: '#F5B83D', b: '#E8604C' },
  ]
  useReadAloud(`${t('games')}. ${games.map((g) => g.label).join(', ')}`)
  return (
    <div>
      <ElderTitle>{t('games')}</ElderTitle>
      <nav className="grid grid-cols-2 gap-4">
        {games.map(({ to, label, Icon, a, b }) => (
          <Link key={to} to={`/app/games/${to}`} className="flex min-h-[170px] flex-col justify-between rounded-[24px] p-5 text-surface shadow-md" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface/25">
              <Icon size={36} weight="bold" />
            </span>
            <span className="text-e-lg font-bold leading-tight">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}

export function GamePlay() {
  const { game } = useParams()
  if (game === 'tictactoe') return <TicTacToe />
  if (game === 'sudoku') return <Sudoku />
  if (game === 'slide') return <SlidingPuzzle />
  return <DragPuzzle />
}

function shuffle<T>(a: T[]) {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}

/* ------------------------------ Tic Tac Toe ------------------------------ */
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
type Mark = 'X' | 'O' | null
const winner = (b: Mark[]) => {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { who: b[a], line: [a, c, d] }
  return null
}
function computerMove(b: Mark[]): number {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
  const find = (m: Mark) => free.find((i) => LINES.some((l) => l.includes(i) && l.filter((x) => x !== i).every((x) => b[x] === m)))
  const win = find('O')
  if (win !== undefined) return win
  const block = find('X')
  if (block !== undefined) return block
  if (free.includes(4)) return 4
  const corners = free.filter((i) => [0, 2, 6, 8].includes(i))
  return corners.length ? corners[Math.floor(Math.random() * corners.length)] : free[Math.floor(Math.random() * free.length)]
}

function TicTacToe() {
  const { state } = useStore()
  const lang = state.profile.lang
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null))
  const w = winner(board)
  const full = board.every(Boolean)
  const over = Boolean(w) || full
  const status = w ? (w.who === 'X' ? tx(lang, 'youWon') : tx(lang, 'iWon')) : full ? tx(lang, 'draw') : tx(lang, 'yourTurn')
  useReadAloud(status)

  const play = (i: number) => {
    if (board[i] || over) return
    const next = [...board]
    next[i] = 'X'
    setBoard(next)
    if (!winner(next) && !next.every(Boolean)) {
      setTimeout(() => {
        setBoard((cur) => {
          if (winner(cur) || cur.every(Boolean)) return cur
          const n = [...cur]
          n[computerMove(cur)] = 'O'
          return n
        })
      }, 600)
    }
  }

  return (
    <div>
      <ElderTitle sub={status}>{tx(lang, 'tictactoe')}</ElderTitle>
      <div className="mx-auto grid max-w-sm grid-cols-3 gap-3">
        {board.map((v, i) => (
          <button
            key={i}
            onClick={() => play(i)}
            aria-label={v ?? String(i + 1)}
            className={`aspect-square rounded-[20px] border-4 font-display text-6xl font-bold ${w?.line.includes(i) ? 'border-leaf bg-[#E3F5EA]' : 'border-line bg-surface'} ${v === 'X' ? 'text-coral' : 'text-sky'}`}
          >
            {v}
          </button>
        ))}
      </div>
      {over && (
        <button className="btn-primary mt-8 w-full text-e-lg" onClick={() => setBoard(Array(9).fill(null))}>
          {tx(lang, 'newGame')}
        </button>
      )}
    </div>
  )
}

/* -------------------------------- Sudoku -------------------------------- */
const BASE = (r: number, c: number) => (r * 3 + Math.floor(r / 3) + c) % 9

function makeSudoku(): { puzzle: number[]; solution: number[] } {
  const g = (n: number) => shuffle([0, 1, 2]).map((x) => x + n * 3)
  const rows = shuffle([0, 1, 2]).flatMap(g)
  const cols = shuffle([0, 1, 2]).flatMap(g)
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])
  const solution = rows.flatMap((r) => cols.map((c) => nums[BASE(r, c)]))
  const puzzle = [...solution]
  shuffle(Array.from({ length: 81 }, (_, i) => i))
    .slice(0, 38) // a friendly puzzle: 43 numbers are already filled in
    .forEach((i) => (puzzle[i] = 0))
  return { puzzle, solution }
}

function Sudoku() {
  const { state } = useStore()
  const lang = state.profile.lang
  const [game, setGame] = useState(makeSudoku)
  const [cells, setCells] = useState<number[]>(game.puzzle)
  const [sel, setSel] = useState<number | null>(null)
  // Judge by the rules, not by one stored answer: a number is wrong only if it repeats in its row, column or box
  const clash = (i: number) => {
    const v = cells[i]
    if (!v) return false
    const r = Math.floor(i / 9)
    const c = i % 9
    return cells.some((w, j) => {
      if (j === i || w !== v) return false
      const r2 = Math.floor(j / 9)
      const c2 = j % 9
      return r2 === r || c2 === c || (Math.floor(r2 / 3) === Math.floor(r / 3) && Math.floor(c2 / 3) === Math.floor(c / 3))
    })
  }
  const won = cells.every((v, i) => v !== 0 && !clash(i))
  useReadAloud(won ? tx(lang, 'sudokuWon') : tx(lang, 'sudokuHint'))

  const put = (n: number) => {
    if (sel === null || game.puzzle[sel]) return
    setCells((c) => c.map((v, i) => (i === sel ? n : v)))
  }
  const wrong = (i: number) => !game.puzzle[i] && clash(i)
  const restart = () => {
    const g = makeSudoku()
    setGame(g)
    setCells(g.puzzle)
    setSel(null)
  }

  return (
    <div>
      <ElderTitle sub={won ? tx(lang, 'sudokuWon') : tx(lang, 'sudokuHint')}>{tx(lang, 'sudoku')}</ElderTitle>
      <div className="mx-auto grid max-w-md grid-cols-9 overflow-hidden rounded-[14px] border-[3px] border-ink bg-ink" style={{ gap: 1 }}>
        {cells.map((v, i) => {
          const r = Math.floor(i / 9)
          const c = i % 9
          const given = game.puzzle[i] !== 0
          const peer = sel !== null && (Math.floor(sel / 9) === r || sel % 9 === c || (Math.floor(sel / 27) === Math.floor(r / 3) && Math.floor((sel % 9) / 3) === Math.floor(c / 3)))
          return (
            <button
              key={i}
              onClick={() => setSel(i)}
              aria-label={`row ${r + 1} column ${c + 1}${v ? ` ${v}` : ''}`}
              className={`flex aspect-square items-center justify-center text-[clamp(1.1rem,5vw,1.7rem)] ${i === sel ? 'bg-sun' : wrong(i) ? 'bg-[#FBE0DC]' : peer ? 'bg-[#E2EFFB]' : (Math.floor(r / 3) + Math.floor(c / 3)) % 2 ? 'bg-[#FFF8EC]' : 'bg-surface'} ${given ? 'font-bold text-ink' : wrong(i) ? 'font-bold text-alert' : 'font-bold text-sky'}`}
              style={{ marginRight: c % 3 === 2 && c < 8 ? 2 : 0, marginBottom: r % 3 === 2 && r < 8 ? 2 : 0 }}
            >
              {v || ''}
            </button>
          )
        })}
      </div>
      <div className="mx-auto mt-5 grid max-w-md grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button key={n} onClick={() => put(n)} className="min-h-[60px] rounded-[16px] bg-gradient-to-br from-sky to-grape text-e-lg font-bold text-surface">
            {n}
          </button>
        ))}
        <button onClick={() => put(0)} className="min-h-[60px] rounded-[16px] border-2 border-line bg-surface text-e-sm font-bold text-ink">
          {tx(lang, 'erase')}
        </button>
      </div>
      <button className="btn-quiet mt-6 w-full text-e-body" onClick={restart}>
        {tx(lang, 'newGame')}
      </button>
    </div>
  )
}

/* ---------------------- Photo puzzles (colourful pictures) ---------------------- */
const PICTURES = [
  { src: `${import.meta.env.BASE_URL}puzzles/bee.jpg`, name: 'A bee on a sunflower' },
  { src: `${import.meta.env.BASE_URL}puzzles/lotus.jpg`, name: 'A pink lotus flower' },
  { src: `${import.meta.env.BASE_URL}puzzles/tulips.jpg`, name: 'A field of red tulips' },
  { src: `${import.meta.env.BASE_URL}puzzles/butterfly.jpg`, name: 'A monarch butterfly' },
]

function usePicture() {
  const [n, setN] = useState(() => Math.floor(Math.random() * PICTURES.length))
  return { pic: PICTURES[n], next: () => setN((x) => (x + 1) % PICTURES.length) }
}

const N = 3
const pieceStyle = (src: string, piece: number) => ({
  backgroundImage: `url("${src}")`,
  backgroundSize: `${N * 100}% ${N * 100}%`,
  backgroundPosition: `${((piece % N) / (N - 1)) * 100}% ${(Math.floor(piece / N) / (N - 1)) * 100}%`,
})

/** Drag a piece with finger or mouse and drop it on another piece to swap them. */
function DragPuzzle() {
  const { state } = useStore()
  const lang = state.profile.lang
  const { pic, next } = usePicture()
  const solved = useMemo(() => Array.from({ length: N * N }, (_, i) => i), [])
  const scramble = () => {
    let s = shuffle(solved)
    while (s.every((v, i) => v === i)) s = shuffle(solved)
    return s
  }
  const [order, setOrder] = useState(scramble)
  const [drag, setDrag] = useState<{ pos: number; dx: number; dy: number } | null>(null)
  const start = useRef({ x: 0, y: 0 })
  const done = order.every((v, i) => v === i)
  useReadAloud(done ? tx(lang, 'puzzleWon') : tx(lang, 'dragHint'))

  useEffect(() => setOrder(scramble()), [pic.src]) // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: RPointerEvent<HTMLDivElement>, pos: number) => {
    if (done) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY }
    setDrag({ pos, dx: 0, dy: 0 })
  }
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag) return
    setDrag({ ...drag, dx: e.clientX - start.current.x, dy: e.clientY - start.current.y })
  }
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag) return
    const el = document.elementsFromPoint(e.clientX, e.clientY).find((n) => (n as HTMLElement).dataset?.pos !== undefined) as HTMLElement | undefined
    const target = el ? Number(el.dataset.pos) : drag.pos
    if (target !== drag.pos) {
      setOrder((o) => {
        const x = [...o]
        ;[x[drag.pos], x[target]] = [x[target], x[drag.pos]]
        return x
      })
    }
    setDrag(null)
  }

  return (
    <div>
      <ElderTitle sub={done ? tx(lang, 'puzzleWon') : tx(lang, 'dragHint')}>{tx(lang, 'dragPuzzle')}</ElderTitle>
      <div className="mx-auto grid max-w-md grid-cols-3 gap-1.5 rounded-[18px] bg-ink p-1.5 select-none">
        {order.map((piece, pos) => {
          const dragging = drag?.pos === pos
          return (
            <div key={pos} data-pos={pos} className="relative aspect-square rounded-[10px] bg-line">
              <div
                onPointerDown={(e) => down(e, pos)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => setDrag(null)}
                role="img"
                aria-label={`piece ${piece + 1}`}
                className={`absolute inset-0 cursor-grab rounded-[10px] ${dragging ? 'z-20 scale-105 shadow-2xl ring-4 ring-sun' : ''} ${done ? 'ring-2 ring-leaf' : ''}`}
                style={{ ...pieceStyle(pic.src, piece), touchAction: 'none', transform: dragging ? `translate(${drag!.dx}px, ${drag!.dy}px) scale(1.05)` : undefined, transition: dragging ? 'none' : 'transform 0.15s' }}
              />
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-center text-e-sm text-ink2">{pic.name}</p>
      <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3">
        <button className="btn-quiet px-2 text-e-sm" onClick={() => setOrder(scramble())}>
          {tx(lang, 'newGame')}
        </button>
        <button className="btn-primary px-2 text-e-sm" onClick={next}>
          {tx(lang, 'newPicture')}
        </button>
      </div>
    </div>
  )
}

/** Slide the pieces into the empty space. Always solvable, because it is shuffled by real moves. */
function SlidingPuzzle() {
  const { state } = useStore()
  const lang = state.profile.lang
  const { pic, next } = usePicture()
  const EMPTY = N * N - 1
  const scramble = (): number[] => {
    let b = Array.from({ length: N * N }, (_, i) => i)
    let prev = -1
    for (let k = 0; k < 80; k++) {
      const e = b.indexOf(EMPTY)
      const nbrs = neighbours(e).filter((x) => x !== prev)
      const pick = nbrs[Math.floor(Math.random() * nbrs.length)]
      b = swap(b, e, pick)
      prev = e
    }
    return b.every((v, i) => v === i) ? scramble() : b
  }
  const [board, setBoard] = useState(scramble)
  const [peek, setPeek] = useState(false)
  const done = board.every((v, i) => v === i)
  useReadAloud(done ? tx(lang, 'puzzleWon') : tx(lang, 'slideHint'))
  useEffect(() => setBoard(scramble()), [pic.src]) // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (pos: number) => {
    if (done) return
    const e = board.indexOf(EMPTY)
    if (neighbours(e).includes(pos)) setBoard(swap(board, e, pos))
  }

  return (
    <div>
      <ElderTitle sub={done ? tx(lang, 'puzzleWon') : tx(lang, 'slideHint')}>{tx(lang, 'slidePuzzle')}</ElderTitle>
      <div className="mx-auto grid max-w-md grid-cols-3 gap-1.5 rounded-[18px] bg-ink p-1.5">
        {board.map((piece, pos) => {
          const hidden = piece === EMPTY && !done
          return (
            <button
              key={pos}
              onClick={() => tap(pos)}
              aria-label={hidden ? 'empty space' : `piece ${piece + 1}`}
              className={`aspect-square rounded-[10px] ${hidden ? 'bg-ink' : ''}`}
              style={hidden ? undefined : pieceStyle(pic.src, piece)}
            />
          )
        })}
      </div>
      <p className="mt-3 text-center text-e-sm text-ink2">{pic.name}</p>
      {peek && <img src={pic.src} alt="" className="mx-auto mt-3 aspect-square w-32 rounded-soft border border-line object-cover" />}
      <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3">
        <button className="btn-quiet px-2 text-e-sm" onClick={() => setBoard(scramble())}>
          {tx(lang, 'newGame')}
        </button>
        <button className="btn-quiet col-span-2 px-2 text-e-sm" aria-pressed={peek} onClick={() => setPeek((p) => !p)}>
          {tx(lang, peek ? 'hide' : 'peek')}
        </button>
        <button className="btn-primary px-2 text-e-sm" onClick={next}>
          {tx(lang, 'newPicture')}
        </button>
      </div>
    </div>
  )
}

function neighbours(i: number) {
  const r = Math.floor(i / N)
  const c = i % N
  const out: number[] = []
  if (r > 0) out.push(i - N)
  if (r < N - 1) out.push(i + N)
  if (c > 0) out.push(i - 1)
  if (c < N - 1) out.push(i + 1)
  return out
}
function swap(b: number[], x: number, y: number) {
  const n = [...b]
  ;[n[x], n[y]] = [n[y], n[x]]
  return n
}
