import confetti from 'canvas-confetti'
import { useStore } from '../store.ts'

const COLORS = ['#ff7a2f', '#f2d024', '#3f8fe0', '#4fd1e8', '#56c271', '#ff4d6d']
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const base = { colors: COLORS, zIndex: 100, disableForReducedMotion: true }

const styles: Record<string, () => void> = {
  classic() {
    for (const [x, angle] of [[0, 60], [1, 120]])
      confetti({ ...base, particleCount: 90, angle, spread: 65, startVelocity: 62, origin: { x, y: 0.75 } })
    setTimeout(() => confetti({ ...base, particleCount: 80, spread: 110, origin: { y: 0.45 } }), 220)
  },
  code() {
    const shapes = ['{ }', '=>', '</>', '&&', '???', '[ ]'].map((text, i) =>
      confetti.shapeFromText({ text, scalar: 2.4, color: COLORS[i], fontFamily: 'JetBrains Mono Variable, monospace' }))
    for (let i = 0; i < 4; i++)
      setTimeout(() => confetti({ ...base, shapes, scalar: 2.4, particleCount: 22, spread: 120, startVelocity: 42, ticks: 260, origin: { x: 0.2 + i * 0.2, y: 0.45 } }), i * 160)
  },
  fireworks() {
    for (let i = 0; i < 9; i++)
      setTimeout(() => confetti({
        ...base, colors: [COLORS[i % 6], '#ffffff'], particleCount: 60, spread: 360, startVelocity: 28, gravity: 0.7, ticks: 90, scalar: 0.8,
        origin: { x: 0.12 + ((i * 0.37) % 0.78), y: 0.15 + ((i * 0.23) % 0.35) },
      }), i * 190)
  },
  stars() {
    for (let i = 0; i < 5; i++)
      setTimeout(() => {
        for (const [x, angle] of [[0, 55], [1, 125]])
          confetti({ ...base, shapes: ['star'], colors: ['#ffd84d', '#ffb800', '#fff3b8'], particleCount: 22, angle, spread: 40, startVelocity: 70, scalar: 1.3, ticks: 170, origin: { x, y: 0.7 } })
      }, i * 170)
  },
}

export function celebrate(style = useStore.getState().confetti) {
  if (!calm()) (styles[style] ?? styles.classic)()
}
export function burst(el: Element | null) {
  if (!el || calm()) return
  const r = el.getBoundingClientRect()
  confetti({
    ...base, particleCount: 36, spread: 80, startVelocity: 24, ticks: 70, scalar: 0.8,
    origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight },
  })
}
