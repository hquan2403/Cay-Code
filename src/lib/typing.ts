/** Hiệu ứng khi gõ phím: vẽ trên một canvas trong suốt phủ lên ô code. */
interface Bit {
  x: number; y: number; vx: number; vy: number
  age: number; life: number; size: number; color: string
  spin: number; text?: string
}
type Draw = (c: CanvasRenderingContext2D, b: Bit, t: number) => void
interface Effect {
  /** Lực kéo xuống, số âm là bay lên */
  g: number
  make: (at: Hit, tools: Tools) => Partial<Bit>[]
  draw: Draw
}
export interface Hit { x: number; y: number; h: number; char: string; erase?: boolean }
interface Tools { brand: string; run: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))

const spark: Draw = (c, b, t) => {
  c.globalAlpha = 1 - t
  c.strokeStyle = b.color
  c.lineWidth = b.size
  c.beginPath()
  c.moveTo(b.x, b.y)
  c.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035)
  c.stroke()
}

const effects: Record<string, Effect> = {
  'go-tia': {
    g: 620, draw: spark,
    make: ({ x, y, h, erase }, { brand }) => many(erase ? 3 : 9, () => ({ x, y: y + h * 0.6, vx: rnd(-150, 150), vy: rnd(-230, -50), life: rnd(0.3, 0.6), size: rnd(1.2, 2.4), color: pick([brand, brand, '#ffd84d', '#ff9d5c']) })),
  },
  'go-chu': {
    g: -20,
    make: ({ x, y, h, char, erase }, { brand }) => [{ x, y: y + h * 0.4, vx: rnd(-14, 14), vy: -62, life: 0.75, size: h * 0.8, spin: rnd(-0.5, 0.5), color: brand, text: erase ? '×' : char.trim() || '␣' }],
    draw(c, b, t) {
      c.globalAlpha = (1 - t) * 0.9
      c.translate(b.x, b.y)
      c.rotate(b.spin * t)
      c.scale(1 + t * 0.7, 1 + t * 0.7)
      c.fillStyle = b.color
      c.fillText(b.text!, 0, 0)
    },
  },
  'go-song': {
    g: 0,
    make: ({ x, y, h }, { brand }) => [0, 1].map((i) => ({ x, y: y + h / 2, life: 0.55 + i * 0.2, size: h * (1.1 + i * 0.7), color: brand })),
    draw(c, b, t) {
      c.globalAlpha = (1 - t) * 0.75
      c.strokeStyle = b.color
      c.lineWidth = 2 * (1 - t) + 0.4
      c.beginPath()
      c.arc(b.x, b.y, b.size * (1 - (1 - t) ** 3), 0, 7)
      c.stroke()
    },
  },
  'go-bong': {
    g: -50,
    make: ({ x, y, h }) => many(3, () => ({ x: x + rnd(-6, 6), y: y + h * 0.4, vx: rnd(-22, 22), vy: rnd(-60, -25), life: rnd(0.8, 1.5), size: rnd(2.5, 6.5), color: pick(['#6cc7f0', '#8fe0c0', '#d9b3f0', '#ff9db5']), spin: rnd(0, 6) })),
    draw(c, b, t) {
      const pop = Math.max(0, (t - 0.88) / 0.12)
      const x = b.x + Math.sin(b.age * 5 + b.spin) * 5
      c.globalAlpha = 1 - pop
      c.strokeStyle = c.fillStyle = b.color
      c.lineWidth = 1.4
      c.beginPath()
      c.arc(x, b.y, b.size * (1 + pop * 0.8), 0, 7)
      c.stroke()
      c.globalAlpha *= 0.18
      c.fill()
      c.globalAlpha = 0.9 * (1 - pop)
      c.beginPath()
      c.arc(x - b.size * 0.35, b.y - b.size * 0.35, b.size * 0.18, 0, 7)
      c.fill()
    },
  },
  'go-dao': {
    g: 60,
    make: ({ x, y, h }) => many(2, () => ({ x: x + rnd(-4, 4), y: y + h * 0.3, vx: rnd(-46, 46), vy: rnd(-50, -5), life: rnd(1.1, 1.9), size: rnd(3.5, 6), color: pick(['#ff9ebb', '#ffc2d4', '#f4739b']), spin: rnd(-4, 4) })),
    draw(c, b, t) {
      c.globalAlpha = Math.min(1, (1 - t) * 2.2)
      c.translate(b.x + Math.sin(b.age * 3 + b.spin) * 8, b.y)
      c.rotate(b.spin * b.age + b.spin)
      c.scale(1, 0.55 + 0.35 * Math.sin(b.age * 5 + b.spin))
      c.fillStyle = b.color
      c.beginPath()
      c.moveTo(0, -b.size)
      c.bezierCurveTo(b.size * 1.1, -b.size * 0.5, b.size * 0.7, b.size, 0, b.size * 0.8)
      c.bezierCurveTo(-b.size * 0.7, b.size, -b.size * 1.1, -b.size * 0.5, 0, -b.size)
      c.fill()
    },
  },
  'go-vong': {
    g: 0,
    make: ({ x, y, h }, { run }) => many(3, (i) => ({ x: x - 5, y: y + h - 1 + i * 2.5, life: 0.9 + i * 0.12, size: 12, color: `hsl(${(run * 14 + i * 32) % 360} 90% 62%)` })),
    draw(c, b, t) {
      c.globalAlpha = 1 - t
      c.fillStyle = b.color
      c.fillRect(b.x - b.size / 2, b.y - 1, b.size, 2.5)
    },
  },
  // Lửa cháy từ mép trên của dòng, để không che chữ vừa gõ
  'go-lua': {
    g: -190,
    make: ({ x, y, h }, { run }) => many(3 + Math.min(15, Math.floor(run / 3)), () => ({ x: x + rnd(-5, 5), y: y - rnd(0, 4), vx: rnd(-24, 24), vy: rnd(-70, -25), life: rnd(0.35, 0.6 + Math.min(run, 60) / 120), size: rnd(3, 6 + Math.min(run, 60) / 14), color: '' })),
    draw(c, b, t) {
      c.globalAlpha = (1 - t) * 0.75
      c.fillStyle = `hsl(${48 - t * 44} 100% ${66 - t * 18}%)`
      c.beginPath()
      c.arc(b.x, b.y, b.size * (1 - t * 0.75), 0, 7)
      c.fill()
    },
  },
}

export interface TypingLayer { hit: (at: Hit, effect: string) => void; stop: () => void }

export function typingLayer(canvas: HTMLCanvasElement): TypingLayer {
  const c = canvas.getContext('2d')!
  let bits: (Bit & { draw: Draw; g: number })[] = []
  let frame = 0
  let before = 0
  // Số phím gõ liền tay, nghỉ quá 1,2 giây thì tính lại
  let run = 0
  let lastHit = 0
  let fire = false

  const loop = (now: number) => {
    // Mốc của khung hình có khi sớm hơn lúc gõ phím, không chặn thì tuổi hạt bị âm
    const dt = Math.max(0, Math.min(0.05, (now - before) / 1000))
    before = now
    const ratio = devicePixelRatio
    const { clientWidth: w, clientHeight: h } = canvas
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    c.lineCap = 'round'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    bits = bits.filter((b) => (b.age += dt) < b.life)
    for (const b of bits) {
      b.vy += b.g * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      c.save()
      if (b.text) c.font = `700 ${b.size}px ${getComputedStyle(canvas).getPropertyValue('--mono')}`
      b.draw(c, b, b.age / b.life)
      c.restore()
    }
    const idle = (now - lastHit) / 1200
    const counting = fire && run >= 10 && idle < 1
    if (counting) {
      const beat = 1 + 0.35 * Math.max(0, 1 - (now - lastHit) / 140)
      c.save()
      c.globalAlpha = Math.min(1, (1 - idle) * 2)
      c.translate(w - 58, 34)
      c.scale(beat, beat)
      c.font = `800 26px ${getComputedStyle(canvas).getPropertyValue('--mono')}`
      c.fillStyle = `hsl(${Math.max(8, 48 - run / 3)} 100% 58%)`
      c.fillText(`×${run}`, 0, 0)
      c.restore()
    }
    frame = bits.length || counting ? requestAnimationFrame(loop) : 0
  }

  return {
    hit(at, name) {
      const fx = effects[name]
      if (!fx || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const now = performance.now()
      run = now - lastHit > 1200 ? 1 : run + Number(!at.erase)
      lastHit = now
      fire = name === 'go-lua'
      const made = fx.make(at, { brand: getComputedStyle(canvas).getPropertyValue('--brand').trim(), run })
      for (const b of made) bits.push({ x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 4, color: '', spin: 0, ...b, draw: fx.draw, g: fx.g })
      if (bits.length > 420) bits = bits.slice(-420)
      if (!frame) {
        before = now
        frame = requestAnimationFrame(loop)
      }
    },
    stop() {
      cancelAnimationFrame(frame)
      bits = []
    },
  }
}
