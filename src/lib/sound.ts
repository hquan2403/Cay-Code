import { useStore } from '../store.ts'

let ctx: AudioContext | null = null
type Wave = OscillatorType

function note(freq: number, at: number, len: number, vol = 0.12, wave: Wave = 'triangle', slideTo?: number) {
  const c = ctx!
  const t = c.currentTime + at
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + len)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(vol, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
  osc.connect(gain).connect(c.destination)
  osc.start(t)
  osc.stop(t + len + 0.02)
}

const C5 = 523.25
const step = (n: number) => C5 * 2 ** (n / 12)

const sounds = {
  tick: () => note(step(12), 0, 0.05, 0.04, 'square'),
  tap: () => note(step(0), 0, 0.06, 0.05),
  pass: () => { note(step(7), 0, 0.12); note(step(12), 0.07, 0.18) },
  fail: () => { note(220, 0, 0.18, 0.1, 'sawtooth', 140); note(165, 0.1, 0.25, 0.08, 'sawtooth', 100) },
  star: () => { note(step(16), 0, 0.25, 0.1); note(step(23), 0.04, 0.3, 0.05, 'sine') },
  win: () => [0, 4, 7, 12, 16].forEach((n, i) => note(step(n), i * 0.085, 0.35, 0.12)),
  level: () => {
    ;[0, 4, 7, 12].forEach((n, i) => note(step(n), i * 0.11, 0.3, 0.12, 'square'))
    ;[12, 16, 19, 24].forEach((n) => note(step(n), 0.5, 0.9, 0.07))
  },
  coin: () => { note(step(11), 0, 0.08, 0.08, 'square'); note(step(16), 0.07, 0.3, 0.08, 'square') },
  chest: () => { note(140, 0, 0.35, 0.12, 'sawtooth', 320); [7, 12, 16, 19, 24].forEach((n, i) => note(step(n), 0.35 + i * 0.07, 0.4, 0.1)) },
}

/** Tiếng lạch cạch: một mẩu tạp âm rất ngắn đi qua bộ lọc */
let noise: AudioBuffer | null = null
function click(freq: number, len: number, vol: number, at = 0) {
  const c = ctx!
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate / 5, c.sampleRate)
    noise.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1))
  }
  const t = c.currentTime + at
  const src = c.createBufferSource()
  const band = c.createBiquadFilter()
  const gain = c.createGain()
  src.buffer = noise
  band.type = 'bandpass'
  band.frequency.value = freq
  band.Q.value = 1.1
  gain.gain.setValueAtTime(vol, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
  src.connect(band).connect(gain).connect(c.destination)
  src.start(t, Math.random() * 0.1, len + 0.01)
}

const wobble = (n: number) => n * (0.92 + Math.random() * 0.16)
const NGU_CUNG = [0, 2, 5, 7, 9, 12, 14, 17]
let string = 3
const keys: Record<string, (key: string) => void> = {
  'tieng-co': (k) => { click(wobble(k === '\n' ? 1300 : 2600), 0.035, 0.5); note(wobble(k === '\n' ? 95 : 150), 0, 0.05, 0.1, 'sine') },
  'tieng-may': (k) => {
    click(wobble(4200), 0.025, 0.55)
    click(wobble(1100), 0.045, 0.4, 0.012)
    if (k === '\n') { note(2093, 0.06, 0.7, 0.06, 'sine'); click(700, 0.12, 0.3, 0.16) }
  },
  'tieng-bong': (k) => note(wobble(k === '\n' ? 260 : 420), 0, 0.09, 0.12, 'sine', wobble(k === '\n' ? 620 : 980)),
  'tieng-dan': (k) => {
    // Đi quanh thang ngũ cung, bước ngắn nên gõ bừa cũng ra giai điệu
    string = k === '\n' ? 0 : Math.max(0, Math.min(NGU_CUNG.length - 1, string + Math.round(Math.random() * 4 - 2)))
    const f = step(NGU_CUNG[string] - 5)
    note(f, 0, 0.55, 0.09)
    note(f * 2, 0, 0.25, 0.025, 'sawtooth')
  },
}
export function playKey(key: string, name = useStore.getState().keySound) {
  if (keys[name]) sing(() => keys[name](key))
}

export const play = (name: keyof typeof sounds) => sing(sounds[name])

function sing(tune: () => void) {
  if (!useStore.getState().sound) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    tune()
  } catch {
    // Trình duyệt chặn âm thanh thì bỏ qua
  }
}
