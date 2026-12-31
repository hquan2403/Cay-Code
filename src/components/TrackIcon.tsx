import type { ReactNode } from 'react'
import { trackById } from '../content/index.ts'

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const letters = (t: string, c: string) => <text x="35" y="33" textAnchor="end" fontFamily="var(--font-sans)" fontWeight="800" fontSize="20" letterSpacing="-.6" fill={c}>{t}</text>
const SNAKE = 'M19.5 5.5c-4.5 0-5.8 1.9-5.8 4.3V13H20v1.2h-9c-2.8 0-4.5 2-4.5 5s1.7 5 4.3 5H13v-3.3c0-2.3 1.9-4.2 4.2-4.2h6.1c1.9 0 3.2-1.5 3.2-3.3V9.8c0-2.5-2-4.3-7-4.3z'

/** Hình của từng chặng, vẽ trong khung 40 x 40, tâm ở khoảng (20, 18.5). bg: màu nền riêng, bỏ trống thì lấy màu của chặng. */
const ICONS: Record<string, { bg?: string; art: ReactNode }> = {
  js: { art: letters('JS', '#241f02') },
  ts: { art: letters('TS', '#fff') },
  react: {
    bg: '#143642',
    art: <g {...line} stroke="#4fd1e8" strokeWidth="2.2">{[0, 60, 120].map((r) => <ellipse key={r} cx="20" cy="18.5" rx="14.5" ry="5.6" transform={`rotate(${r} 20 18.5)`} />)}<circle cx="20" cy="18.5" r="2.9" fill="#fff" stroke="none" /></g>,
  },
  // Lục giác của Node.js, bên trong là request đi và response về
  express: {
    art: <><path d="M20 4.5 32.1 11.5v14L20 32.5 7.9 25.5v-14z" fill="#0d3b22" /><g {...line} strokeWidth="2.8"><path d="M14 14.8h11.5m-3.2-3.2 3.2 3.2-3.2 3.2" stroke="#fff" /><path d="M26 22.2H14.5m3.2-3.2-3.2 3.2 3.2 3.2" stroke="#7df0a3" /></g></>,
  },
  sql: {
    art: <>{[['#ffd257', 23], ['#c3f3e8', 16.5], ['#fff', 10]].map(([c, y]) => <path key={y} d={`M9 ${y}v4.3c0 2.2 4.9 4 11 4s11-1.8 11-4V${y}z`} fill={c as string} stroke="#0c5348" strokeWidth="1.6" />)}<ellipse cx="20" cy="10" rx="11" ry="4" fill="#fff" stroke="#0c5348" strokeWidth="1.6" /></>,
  },
  server: {
    art: <><path d="M20 26v6M11.5 32h17" {...line} stroke="#6b2f0a" strokeWidth="2.6" />{[6, 17].map((y, i) => <g key={y}><rect x="7" y={y} width="26" height="9.5" rx="2.8" fill="#fff6ea" /><circle cx="12.5" cy={y + 4.75} r="1.9" fill={i ? '#e8452c' : '#1f9d55'} /><path d={`M19 ${y + 4.75}h9`} {...line} stroke="#6b2f0a" strokeWidth="2.2" /></g>)}</>,
  },
  'he-thong': {
    art: <><path d="M16 18.5h4.5m4-8h-4v16h4" {...line} stroke="#1f2763" strokeWidth="2.6" /><rect x="5.5" y="12.5" width="12" height="12" rx="3" fill="#fff" /><rect x="23.5" y="5.5" width="11" height="10" rx="2.8" fill="#ffd257" /><rect x="23.5" y="21.5" width="11" height="10" rx="2.8" fill="#8ff0b4" /></>,
  },
  dsa: {
    art: <><path d="M20 8.5 11.5 18.5 7.5 28M11.5 18.5 16 28" {...line} stroke="#33420a" strokeWidth="2.4" /><path d="m20 8.5 8.5 10 4 9.5" {...line} stroke="#d8401f" strokeWidth="2.8" />{[[11.5, 18.5], [7.5, 28], [16.5, 28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.7" fill="#33420a" />)}{[[20, 8.5], [28.5, 18.5], [32.5, 28]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.2" fill="#fff" stroke="#d8401f" strokeWidth="2.2" />)}</>,
  },
  pattern: {
    art: <path transform="translate(-1 -1)" d="M9 13h5.6a3.7 3.7 0 1 1 6.8 0H27v5.6a3.7 3.7 0 1 1 0 6.8V31h-5.6a3.7 3.7 0 1 0-6.8 0H9v-5.6a3.7 3.7 0 1 0 0-6.8z" fill="#fff" stroke="#3d2390" strokeWidth="1.8" strokeLinejoin="round" />,
  },
  devops: {
    art: <g {...line} strokeWidth="4.4"><path d="M20 18.5c3-4.3 5-6.3 7.9-6.3a6.3 6.3 0 0 1 0 12.6c-2.9 0-4.9-2-7.9-6.3" stroke="#ffd98a" /><path d="M20 18.5c-3-4.3-5-6.3-7.9-6.3a6.3 6.3 0 0 0 0 12.6c2.9 0 4.9-2 7.9-6.3" stroke="#fff" /></g>,
  },
  cloud: {
    art: <><path d="M12.5 28a7 7 0 0 1-1-13.9 9.2 9.2 0 0 1 17.7-.6A7.3 7.3 0 0 1 28 28z" fill="#fff" /><path d="M20 24.5v-8.5m-3.7 3.7L20 16l3.7 3.7" {...line} stroke="#e8631c" strokeWidth="2.8" /></>,
  },
  'phong-van': {
    art: <><path d="M20 5h10a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5v4l-4.5-4H20a5 5 0 0 1-5-5v-5a5 5 0 0 1 5-5z" fill="#7d1649" /><path d="M10 12.5h11a5 5 0 0 1 5 5v4.5a5 5 0 0 1-5 5h-6L10 31.5V27a5 5 0 0 1-5-5v-4.5a5 5 0 0 1 5-5z" fill="#fff" />{[10.5, 15.5, 20.5].map((x) => <circle key={x} cx={x} cy="19.8" r="1.7" fill="#7d1649" />)}</>,
  },
  'py-co-ban': {
    bg: '#20344d',
    art: <><path d={SNAKE} fill="#6fb1e4" /><circle cx="17" cy="9.5" r="1.3" fill="#20344d" /><g transform="rotate(180 20 18.5)"><path d={SNAKE} fill="#ffd54a" /><circle cx="17" cy="9.5" r="1.3" fill="#20344d" /></g></>,
  },
  'jv-co-ban': {
    art: <><path d="M26 18h2.5a3.6 3.6 0 0 1 0 7.2H26" {...line} stroke="#fff" strokeWidth="2.4" /><path d="M9 15.5h18V22a6.5 6.5 0 0 1-6.5 6.5h-5A6.5 6.5 0 0 1 9 22z" fill="#fff" /><path d="M9 32h18M15 12c-2-2.5 2-4 0-6.5M21 12c-2-2.5 2-4 0-6.5" {...line} stroke="#5a1f0c" strokeWidth="2.2" /></>,
  },
}

/** Màu cạnh tối phía dưới và phía sau của icon */
export const shadeOf = (track: string) => `color-mix(in srgb, ${ICONS[track]?.bg ?? trackById[track].color} 68%, #000)`

/** Phần hình của icon, đặt được vào bất kỳ svg nào. Chặng mới chưa có hình thì hiện chữ viết tắt trong course.ts. */
export function TrackGlyph({ track }: { track: string }) {
  const { color, badge, ink = '#1d1a05' } = trackById[track]
  const { bg = color, art } = ICONS[track] ?? {
    art: <text x="20" y="25" textAnchor="middle" fontFamily="var(--font-mono)" fontWeight="800" fontSize={badge.length > 2 ? 14 : 18} fill={ink}>{badge}</text>,
  }
  return (
    <>
      <rect width="40" height="40" rx="10" style={{ fill: shadeOf(track) }} />
      <rect width="40" height="37" rx="10" fill={bg} />
      {art}
    </>
  )
}

export default function TrackIcon({ track, size = 28, className = '' }: { track: string; size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className={`shrink-0 ${className}`}><TrackGlyph track={track} /></svg>
}
