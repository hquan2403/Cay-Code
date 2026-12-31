import { motion } from 'motion/react'
import { useNavigate } from 'react-router'
import { coreOf } from '../content/index.ts'
import type { Course } from '../lib/types.ts'
import { shadeOf, TrackGlyph } from './TrackIcon.tsx'

/** Phép chiếu nghiêng: x chạy xuống bên phải, y chạy xuống bên trái, z đi lên. Một đơn vị là một cạnh thửa ruộng. */
const S = 100
const K = 0.866
type V = [number, number, number?]
const at = (x: number, y: number, z = 0): [number, number] => [(x - y) * K * S, (x + y) * 0.5 * S - z * S]
const face = (...v: V[]) => 'M' + v.map((p) => at(...p).map((n) => n.toFixed(1)).join(' ')).join('L') + 'z'
/** Vẽ một hình phẳng lên mặt đứng quay về bên trái, gốc ở điểm cho trước */
const wall = (x: number, y: number, z: number, k = 1) => { const [a, b] = at(x, y, z); return `matrix(${K * k} ${0.5 * k} 0 ${k} ${a} ${b})` }

const Box = ({ x, y, z = 0, w, d, h, c }: { x: number; y: number; z?: number; w: number; d: number; h: number; c: [top: string, left: string, right: string] }) => {
  const [X, Y, Z] = [x + w, y + d, z + h]
  return (
    <>
      <path d={face([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z])} fill={c[0]} />
      <path d={face([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z])} fill={c[1]} />
      <path d={face([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z])} fill={c[2]} />
    </>
  )
}

// Khoảng cách và cỡ biển vừa đủ để biển của thửa trước không che tên của thửa sau
const GAP = 1.34
const ROWS = [0.56, 0.72, 0.88]
const COLS = 6
const PLANTS = ROWS.length * COLS

const rand = (i: number) => { const n = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return n - Math.floor(n) }

const Tree = ({ x, y, s = 1, pine }: { x: number; y: number; s?: number; pine?: boolean }) => {
  const [a, b] = at(x, y, -0.16)
  return (
    <g transform={`translate(${a} ${b}) scale(${s})`}>
      <ellipse cx="9" cy="1" rx="24" ry="9" fill="#0b2a18" opacity=".35" />
      <path d="M-3.5-16h7V1h-7z" fill="#5b3820" />
      {pine ? <><path d="M0-78 17-46H9l14 26h-46l14-26h-8z" fill="#3f9a58" /><path d="M0-78 17-46H9l14 26H0z" fill="#25693d" /></>
        : <><circle cy="-34" r="22" fill="#4aa552" /><circle cx="8" cy="-29" r="17" fill="#2f7d40" /><circle cx="-7" cy="-41" r="12" fill="#79c763" /></>}
    </g>
  )
}

function House({ x, y }: { x: number; y: number }) {
  const [w, d, h, r, z] = [0.86, 0.6, 0.34, 0.68, -0.16]
  return (
    <>
      <path d={face([x, y, z], [x + w + 0.35, y, z], [x + w + 0.35, y + d, z], [x, y + d, z])} fill="#0b2a18" opacity=".3" />
      <Box x={x} y={y} z={z} w={w} d={d} h={h - z} c={['#ffe9c9', '#fff1da', '#dcb583']} />
      <path d={face([x + w, y, h], [x + w, y + d, h], [x + w, y + d / 2, r])} fill="#dcb583" />
      <path d={face([x - 0.07, y + d + 0.09, h - 0.06], [x + w + 0.07, y + d + 0.09, h - 0.06], [x + w + 0.07, y + d / 2, r + 0.02], [x - 0.07, y + d / 2, r + 0.02])} fill="#e2552b" />
      <path d={face([x + w + 0.07, y - 0.09, h - 0.06], [x + w + 0.07, y - 0.03, h - 0.06], [x + w + 0.07, y + d / 2, r - 0.05], [x + w + 0.07, y + d + 0.03, h - 0.06], [x + w + 0.07, y + d + 0.09, h - 0.06], [x + w + 0.07, y + d / 2, r + 0.02])} fill="#a33613" />
      <g transform={wall(x, y + d, h)}><path d="M12 14h18v36H12z" fill="#8a4a22" /><circle cx="26" cy="33" r="1.6" fill="#ffd257" /><path d="M48 16h24v17H48z" fill="#3f7f96" /><path d="M60 16v17M48 24.5h24" stroke="#fff1da" strokeWidth="2.2" /></g>
    </>
  )
}

/** Máy cày, đầu quay theo chiều x */
function Tractor({ x, y }: { x: number; y: number }) {
  const wheel = (cx: number, r: number, dy: number) => (
    <g transform={wall(x + cx, y + 0.2 + dy, r)}><circle r={r * 100} fill="#17110d" /><circle r={r * 58} fill="#ffc93a" /><circle r={r * 22} fill="#17110d" /></g>
  )
  return (
    <g className="animate-bob" style={{ animationDuration: '0.7s' }}>
      <path d={face([x - 0.02, y + 0.02], [x + 0.6, y + 0.02], [x + 0.6, y + 0.28], [x - 0.02, y + 0.28])} fill="#1c0e06" opacity=".4" />
      {/* Bánh phía bên kia */}
      {wheel(0.44, 0.08, -0.19)}
      <Box x={x + 0.22} y={y + 0.03} z={0.1} w={0.32} d={0.15} h={0.13} c={['#ff9a52', '#f26b1d', '#c04a0a']} />
      <g transform={wall(x + 0.3, y + 0.18, 0.2)}><path d="M0 0h18M0 3.6h18" stroke="#8f3405" strokeWidth="1.6" /></g>
      <Box x={x + 0.02} y={y + 0.02} z={0.1} w={0.22} d={0.17} h={0.1} c={['#ff9a52', '#f26b1d', '#c04a0a']} />
      <Box x={x + 0.04} y={y + 0.03} z={0.2} w={0.18} d={0.15} h={0.17} c={['#bfe9f2', '#8fd3e4', '#5aa9c0']} />
      <Box x={x + 0.02} y={y + 0.01} z={0.37} w={0.22} d={0.19} h={0.035} c={['#fff3df', '#f3d9b0', '#d0ab78']} />
      <Box x={x + 0.42} y={y + 0.08} z={0.23} w={0.03} d={0.03} h={0.13} c={['#444', '#2e2723', '#17110d']} />
      {[0, 1, 2].map((i) => { const [a, b] = at(x + 0.43, y + 0.09, 0.4); return <circle key={i} cx={a} cy={b} r="4.5" fill="#fff" opacity="0" style={{ animation: `puff 1.8s ${i * 0.6}s ease-out infinite`, transformBox: 'fill-box', transformOrigin: 'center' }} /> })}
      {wheel(0.12, 0.13, 0)}
      {wheel(0.44, 0.08, 0)}
    </g>
  )
}

const Plant = ({ x, y, grown }: { x: number; y: number; grown: boolean }) => { const [a, b] = at(x, y); return <use href={grown ? '#cay' : '#mam'} x={a} y={b} /> }

/**
 * Cánh đồng trên trang chủ: mỗi thửa ruộng là một chặng, cây mọc theo số bài đã xong,
 * máy cày đứng ở chặng đang học.
 */
export default function Field({ course, now, done }: { course: Course; now: number; done: number[] }) {
  const nav = useNavigate()
  const { tracks } = course
  const cols = tracks.length < 2 ? 1 : Math.ceil(Math.sqrt(tracks.length * 1.33))
  const rows = Math.ceil(tracks.length / cols)
  // Đi kiểu con rắn từ góc trái sang góc phải, nên hai chặng liền nhau luôn là hai thửa kề nhau
  const cell = (i: number) => { const r = Math.floor(i / cols); return { gx: r % 2 ? cols - 1 - (i % cols) : i % cols, gy: rows - 1 - r } }
  const [X, Y] = [cols * GAP, rows * GAP]
  /** Khóa mới ít thửa thì nhà và cây vẫn cần đủ chỗ */
  const B = Math.max(X, 4.6)
  const plots = tracks.map((t, i) => ({ t, i, ...cell(i) })).sort((a, b) => a.gx + a.gy - b.gx - b.gy)
  const [left, top] = [at(0, Y)[0] - 24, -96]
  const [width, height] = [at(X, 0)[0] - left + 24, at(X, Y)[1] - top + 26]
  const here = cell(now)
  const hereX = (at(here.gx * GAP + 0.5, here.gy * GAP + 0.5)[0] - left) / width

  return (
    <div className="relative max-lg:h-[370px]" style={{ '--x': hereX } as React.CSSProperties}>
      <svg
        viewBox={`${left} ${top} ${width} ${height}`} role="group" aria-label="Cánh đồng của bạn, mỗi thửa ruộng là một chặng"
        className={`block overflow-visible ${tracks.length > 4 ? 'max-lg:absolute max-lg:left-[clamp(100%-700px,50%-var(--x)*700px,0px)] max-lg:top-[calc(50%-225px)] max-lg:w-[700px] max-lg:max-w-none lg:w-full' : 'mx-auto h-full max-h-[330px]'}`}
      >
        <defs>
          <g id="mam"><path d="M0 1C-1-4-4-6-7.5-5.5-7-2-4 1 0 1zM0 1C1-5 4-8 7.5-7.5 7-3 4 1 0 1z" fill="#9ada5f" /></g>
          <g id="cay"><path d="M0 1v-15" stroke="#4f9a36" strokeWidth="2.4" /><path d="M0-2C-2-7-6-8-9-7-8-3-4-1 0-2zM0-4C2-9 6-10 9-9 8-5 4-3 0-4z" fill="#74c043" /><circle cy="-17" r="5.6" fill="currentColor" stroke="#2a1508" strokeOpacity=".35" /><circle cx="-1.5" cy="-18.5" r="2.2" fill="#fff" opacity=".75" /></g>
        </defs>

        {/* Cỏ mọc rải rác, vị trí cố định để không nhảy mỗi lần vẽ lại */}
        <g fill="none" stroke="#8fd36a" strokeOpacity=".38" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 76 }, (_, i) => [left - 50 + rand(i) * (width + 470), top - 30 + rand(i + 500) * (height + 80)]).map(([x, y]) => <path key={x} d={`M${x.toFixed()} ${y.toFixed()}l-3-7m3 7v-10m0 10 4-7`} />)}
        </g>
        <Tree x={B * 0.18} y={-0.62} s={0.8} pine /><Tree x={B * 0.32} y={-0.75} pine /><Tree x={B * 0.43} y={-0.5} s={0.8} /><House x={B * 0.52} y={-1.1} /><Tree x={B * 0.79} y={-0.66} s={0.95} /><Tree x={B * 0.9} y={-0.8} pine /><Tree x={B * 1.02} y={-0.55} s={0.75} />

        {plots.map(({ t, i, gx, gy }, order) => {
          const [ox, oy] = [gx * GAP, gy * GAP]
          const grown = done[i] ? Math.max(1, Math.round(done[i] * PLANTS)) : 0
          const mine = i === now
          // Trồng từ luống ngoài cùng vào trong, để lúc mới học máy cày không che mất biển
          const row = Math.max(0, ROWS.length - 1 - Math.floor(grown / COLS))
          const tx = Math.min(0.42, ((grown % COLS) / COLS) * 0.7)
          const next = i + 1 < tracks.length ? cell(i + 1) : null
          const prev = i ? cell(i - 1) : null
          // Cầu gỗ sang thửa kề phía trước mặt, để không bị thửa sau che
          const links = [next, prev].filter((c) => c && c.gx + c.gy > gx + gy)
          const total = coreOf(t.id).length
          const signTop = at(ox + 0.5, oy + 0.4, 0.58)
          return (
            <motion.g key={t.id} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: order * 0.05, type: 'spring', stiffness: 220, damping: 20 }}>
              <path d={face([ox - 0.02, oy + 0.06, -0.16], [ox + 1.13, oy + 0.02, -0.16], [ox + 1.13, oy + 1.12, -0.16], [ox - 0.02, oy + 1.12, -0.16])} fill="#0b2a18" opacity=".32" />
              {links.map((c) => c!.gx > gx
                ? <Box key="x" x={ox + 0.98} y={oy + 0.4} z={-0.07} w={GAP - 0.98} d={0.2} h={0.04} c={['#d9a566', '#a87339', '#8a5a28']} />
                : <Box key="y" x={ox + 0.4} y={oy + 0.98} z={-0.07} w={0.2} d={GAP - 0.98} h={0.04} c={['#d9a566', '#a87339', '#8a5a28']} />)}
              <a href={`#/${course.id}/lo-trinh?chang=${t.id}`} onClick={(e) => { e.preventDefault(); nav(`/${course.id}/lo-trinh?chang=${t.id}`) }} aria-label={`${t.name}, xong ${Math.round(done[i] * total)} trên ${total} bài`} className="group/plot outline-none">
                <title>{`${t.name}: ${Math.round(done[i] * total)}/${total} bài`}</title>
                <g className="transition-transform duration-200 ease-out group-hover/plot:-translate-y-2 group-focus-visible/plot:-translate-y-2">
                  <Box x={ox} y={oy} z={-0.16} w={1} d={1} h={0.16} c={[mine ? '#9a5f36' : '#84502d', '#54301a', '#3e2111']} />
                  {done[i] === 1 && <path d={face([ox, oy], [ox + 1, oy], [ox + 1, oy + 1], [ox, oy + 1])} fill="none" stroke="#ffc93a" strokeWidth="2.5" strokeLinejoin="round" />}
                  {[0.12, 0.28, ...ROWS].map((y) => <path key={y} d={face([ox + 0.05, oy + y - 0.05, 0], [ox + 0.95, oy + y - 0.05, 0], [ox + 0.95, oy + y + 0.05, 0], [ox + 0.05, oy + y + 0.05, 0])} fill="#5d3519" />)}
                  <text transform={wall(ox + 0.055, oy + 1, -0.058)} y="4.5" fontSize="11.5" fontWeight="700" fill="#ffeeda" fontFamily="var(--font-sans)" className="group-focus-visible/plot:underline">{t.name}</text>

                  {[0.32, 0.63].map((x) => <Box key={x} x={ox + x} y={oy + 0.36} w={0.05} d={0.04} h={0.12} c={['#d9a566', '#a87339', '#8a5a28']} />)}
                  {[4, 3, 2, 1].map((n) => <rect key={n} width="40" height="40" rx="10" transform={wall(ox + 0.25, oy + 0.4 - n * 0.018, 0.58, 1.25)} style={{ fill: shadeOf(t.id) }} />)}
                  <g transform={wall(ox + 0.25, oy + 0.4, 0.58, 1.25)}><TrackGlyph track={t.id} /></g>

                  <g style={{ color: t.color }}>
                    {ROWS.map((y, r) => (
                      <g key={y}>
                        {Array.from({ length: COLS }, (_, c) => {
                          const px = 0.11 + c * 0.156
                          if (mine && r === row && px > tx - 0.05 && px < tx + 0.62) return null
                          return <Plant key={c} x={ox + px} y={oy + y} grown={(ROWS.length - 1 - r) * COLS + c < grown} />
                        })}
                        {mine && r === row && <Tractor x={ox + tx} y={oy + y - 0.14} />}
                      </g>
                    ))}
                  </g>
                </g>
              </a>
              {mine && <g transform={`translate(${signTop[0]} ${signTop[1]})`} pointerEvents="none"><g className="animate-bob"><path d="M0-4C-4-12-13-17-13-26a13 13 0 0 1 26 0C13-17 4-12 0-4z" fill="#ff7a2f" stroke="#fff" strokeWidth="2.5" /><circle cy="-26" r="4.8" fill="#fff" /></g></g>}
            </motion.g>
          )
        })}

        {/* Ao sen và hàng cây phía trước */}
        <g pointerEvents="none">
          <g transform={`translate(${at(X + 0.28, Math.min(Y, 2.6) * 0.62)[0]} ${at(X + 0.28, Math.min(Y, 2.6) * 0.62)[1] + 34})`}>
            <ellipse rx="78" ry="34" fill="#123f3a" opacity=".5" cy="4" /><ellipse rx="74" ry="31" fill="#3fa9b8" /><path d="M-50-8h34M8 14h40" stroke="#c9f3f5" strokeWidth="2.5" strokeLinecap="round" opacity=".8" />
            {[[-26, 9], [22, -8], [40, 2]].map(([a, b]) => <path key={a} d={`M${a} ${b}l12-3a13 6 0 1 0-3 5.5z`} fill="#69bd55" />)}
            <path d="M22-10c-7-1-9-6-8-10 3 0 5 1 6 3 0-3 1-5 3-7 2 2 3 4 3 7 1-2 3-3 6-3 1 4-3 9-10 10z" fill="#ff9ec2" />
          </g>
          <Tree x={B * 0.62} y={Y + 0.42} s={0.85} /><Tree x={B * 0.2} y={Y + 0.42} s={0.8} pine /><Tree x={B * 0.34} y={Y + 0.6} />
        </g>
        <g fill="#04140a" opacity=".1" pointerEvents="none" style={{ animation: 'drift 26s ease-in-out infinite alternate' }}>
          <path d="M-330 210c10-34 60-46 98-34 24-32 92-32 112 4 40-8 74 12 66 38-10 30-260 32-276-8zM110 330c8-26 48-36 78-26 20-26 74-24 90 4 32-6 58 10 52 30-8 24-208 24-220-8z" />
        </g>
      </svg>
    </div>
  )
}
