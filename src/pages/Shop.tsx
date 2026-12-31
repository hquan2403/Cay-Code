import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { useSearchParams } from 'react-router'
import { motion } from 'motion/react'
import { Check, Gem, Keyboard, Music, Palette, PartyPopper, Snowflake, SquareTerminal, Type, VolumeX } from 'lucide-react'
import { FREEZE_MAX, shop, type ShopItem } from '../lib/game.ts'
import { celebrate } from '../lib/confetti.ts'
import { familyOf, loadFont } from '../lib/look.ts'
import { play, playKey } from '../lib/sound.ts'
import { typingLayer, type TypingLayer } from '../lib/typing.ts'
import { owns, slotOf, useStore } from '../store.ts'
import { Page } from '../components/ui.tsx'

type Kind = ShopItem['kind']
const EDITOR: Record<string, [string, string, string, string]> = {
  default: ['var(--panel)', 'var(--kw)', 'var(--str)', 'var(--ink)'], hoian: ['#241712', '#ff8552', '#ffd27a', '#f3dfc8'],
  rung: ['#17211c', '#8fd694', '#e4d98a', '#d9e6da'], bien: ['#0f2029', '#ff8f7a', '#8fe0c0', '#d8e8ee'],
}
const TABS: { id: string; name: string; icon: typeof Gem; groups: { kind: Kind; title: string }[] }[] = [
  { id: 'chu-de', name: 'Chủ đề', icon: Palette, groups: [{ kind: 'skin', title: 'Chủ đề cho cả trang' }] },
  { id: 'font', name: 'Font', icon: Type, groups: [{ kind: 'codeFont', title: 'Font code' }, { kind: 'pageFont', title: 'Font của trang' }] },
  { id: 'khi-go', name: 'Khi gõ', icon: Keyboard, groups: [{ kind: 'typing', title: 'Hiệu ứng gõ' }, { kind: 'keySound', title: 'Tiếng gõ' }] },
  { id: 'mau-code', name: 'Màu code', icon: SquareTerminal, groups: [{ kind: 'editor', title: 'Màu trình soạn thảo' }] },
  { id: 'an-mung', name: 'Ăn mừng', icon: PartyPopper, groups: [{ kind: 'confetti', title: 'Hiệu ứng khi xong bài' }] },
  { id: 'giu-chuoi', name: 'Giữ chuỗi', icon: Snowflake, groups: [{ kind: 'freeze', title: 'Giữ chuỗi' }] },
]

const Code = ({ c = EDITOR.default, className = '', style }: { c?: [string, string, string, string]; className?: string; style?: CSSProperties }) => (
  <pre className={`font-mono text-[13px] leading-relaxed ${className}`} style={{ background: c[0], color: c[3], ...style }} aria-hidden><span style={{ color: c[1] }}>const</span> vui = <span style={{ color: c[1] }}>true</span>{'\n'}<span style={{ color: c[1] }}>if</span> (vui) học(<span style={{ color: c[2] }}>'tiếp'</span>)</pre>
)

/** Trang thu nhỏ, bên trái là bản tối, bên phải là bản sáng */
const SkinArt = ({ id }: { id: string }) => (
  <div className="grid grid-cols-2" aria-hidden>
    {['dark', 'light'].map((mode) => (
      <div key={mode} data-skin={id} data-theme={mode} className="nen bg-bg p-3 pb-0 text-ink">
        <div className="panel !rounded-b-none border-b-0 p-2.5">
          <p className="flex items-center gap-1.5 text-[13px] font-bold"><i className="size-2.5 rounded-full bg-brand" />Bài 12</p>
          <p className="mb-2 text-xs text-mute">Vòng lặp for</p>
          <pre className="font-mono text-[11.5px] leading-snug"><span className="text-[var(--kw)]">let</span> ok = <span className="text-[var(--num)]">1</span>{'\n'}<span className="text-[var(--type)]">log</span>(<span className="text-[var(--str)]">'chào'</span>)</pre>
          <span className="mt-2 block w-max rounded bg-brand px-2 py-0.5 text-[11px] font-bold text-brand-ink">Nộp bài</span>
        </div>
      </div>
    ))}
  </div>
)

function FontArt({ id, code }: { id: string; code: boolean }) {
  useEffect(() => void loadFont(id), [id])
  const style = { fontFamily: familyOf(id) }
  return code ? (
    <div className="border-b border-line bg-bg p-4"><Code className="!bg-transparent" style={style} /><p className="font-mono text-[13px] italic text-mute" style={style}>// 0O 1lI {'=>'} !==</p></div>
  ) : (
    <div className="border-b border-line bg-bg p-4" style={style}><p className="text-xl font-extrabold leading-snug">Học mỗi ngày một ít</p><p className="text-sm">Vòng lặp chạy đến khi điều kiện sai.</p></div>
  )
}

const LINE = "học('mỗi ngày')"
/** Tự gõ một dòng để xem hiệu ứng: một lần lúc mở trang, rồi mỗi khi rê chuột vào thẻ */
function TypingArt({ id, turn }: { id: string; turn: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const caret = useRef<HTMLElement>(null)
  const layer = useRef<TypingLayer>(null)
  const timer = useRef(0)
  const [n, setN] = useState(LINE.length)
  const run = () => {
    clearInterval(timer.current)
    let i = 0
    setN(0)
    timer.current = window.setInterval(() => {
      setN(++i)
      requestAnimationFrame(() => {
        const [a, b] = [caret.current?.getBoundingClientRect(), canvas.current?.getBoundingClientRect()]
        if (a && b) layer.current?.hit({ x: a.left - b.left, y: a.top - b.top, h: a.height, char: LINE[i - 1] }, id)
      })
      if (i >= LINE.length) clearInterval(timer.current)
    }, 95)
  }
  useEffect(() => {
    layer.current = typingLayer(canvas.current!)
    const first = setTimeout(run, 500 + turn * 450)
    return () => {
      clearTimeout(first)
      clearInterval(timer.current)
      layer.current?.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="relative grid h-24 place-items-center overflow-hidden border-b border-line bg-bg" onPointerEnter={run} aria-hidden>
      <p className="whitespace-pre font-mono text-[15px]">{LINE.slice(0, n)}<i ref={caret} className="inline-block h-[1.2em] w-0.5 translate-y-[3px] bg-brand" /><span className="opacity-0">{LINE.slice(n)}</span></p>
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" />
    </div>
  )
}

/** Ô gõ thử: dùng được cả món chưa mua */
function Bench({ effect, sound, ref }: { effect: ShopItem; sound: ShopItem; ref: Ref<HTMLInputElement> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<TypingLayer>(null)
  const muted = useStore((s) => !s.sound)
  useEffect(() => {
    layer.current = typingLayer(canvas.current!)
    return () => layer.current?.stop()
  }, [])
  const hit = (el: HTMLInputElement, char: string, erase = false) => {
    playKey(char, sound.id)
    const css = getComputedStyle(el)
    const pen = document.createElement('canvas').getContext('2d')!
    pen.font = `${css.fontSize} ${css.fontFamily}`
    const x = parseFloat(css.paddingLeft) + pen.measureText(el.value.slice(0, el.selectionStart ?? 0)).width - el.scrollLeft
    const h = parseFloat(css.fontSize) * 1.3
    layer.current?.hit({ x, y: (el.clientHeight - h) / 2, h, char, erase }, effect.id)
  }
  return (
    <div className="mt-6">
      <div className="panel relative overflow-hidden focus-within:!border-brand">
        <input
          ref={ref} aria-label="Ô gõ thử" placeholder="Gõ thử ở đây" spellCheck={false} autoComplete="off"
          className="h-28 w-full bg-transparent px-5 font-mono text-xl outline-none placeholder:text-mute"
          onChange={(e) => {
            const kind = (e.nativeEvent as InputEvent).inputType ?? ''
            if (kind.startsWith('insert') && !kind.includes('Paste')) hit(e.target, e.target.value[(e.target.selectionStart ?? 1) - 1] ?? '')
            else if (kind.startsWith('delete')) hit(e.target, '', true)
          }}
          onKeyDown={(e) => e.key === 'Enter' && hit(e.currentTarget, '\n')}
        />
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      </div>
      <p className="mt-2 text-sm text-mute" role="status">Đang thử hiệu ứng <b className="text-ink">{effect.name}</b>, tiếng <b className="text-ink">{sound.name}</b>. Bấm Thử ở món bất kỳ để đổi, chưa mua cũng thử được.</p>
      {muted && sound.price > 0 && <p className="mt-1 text-sm"><button className="inline-flex min-h-6 items-center gap-1.5 font-semibold text-brand underline underline-offset-4" onClick={() => useStore.getState().set({ sound: true })}><VolumeX size={16} />Âm thanh đang tắt, bấm để bật</button></p>}
    </div>
  )
}

export default function Shop() {
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.id === params.get('muc')) ?? TABS[0]
  const [shake, setShake] = useState('')
  const [trying, setTrying] = useState<{ typing?: string; keySound?: string }>({})
  const bench = useRef<HTMLInputElement>(null)
  const item = (kind: Kind, id: string) => shop.find((i) => i.id === id) ?? shop.find((i) => i.kind === kind)!

  const buy = (i: ShopItem) => {
    if (s.buy(i.id)) {
      play('coin')
      if (i.kind === 'confetti') celebrate(i.id)
    } else {
      play('fail')
      setShake(i.id + Date.now())
    }
  }
  const tryOn = (i: ShopItem) => {
    setTrying((t) => ({ ...t, [i.kind]: i.id }))
    bench.current?.focus()
    if (i.kind === 'keySound') [...'chào bạn', '\n'].forEach((k, n) => setTimeout(() => playKey(k, i.id), n * 110))
  }

  const art = (i: ShopItem, n: number): ReactNode => {
    switch (i.kind) {
      case 'skin': return <SkinArt id={i.id} />
      case 'codeFont': case 'pageFont': return <FontArt id={i.id} code={i.kind === 'codeFont'} />
      case 'typing': return <TypingArt id={i.id} turn={n} />
      case 'keySound': return null
      case 'editor': return <Code c={EDITOR[i.id]} className="border-b border-line p-4" />
      case 'confetti': return <button className="grid h-20 w-full place-items-center bg-raise font-semibold hover:bg-line" onClick={() => { celebrate(i.id); play('pass') }}><span className="flex items-center gap-2"><PartyPopper size={22} className="text-brand" />Xem thử</span></button>
      case 'freeze': return <div className="flex h-20 items-center gap-3 bg-gem/15 px-4">{Array.from({ length: FREEZE_MAX }, (_, k) => <Snowflake key={k} size={38} className={k < s.freezes ? 'text-gem' : 'text-mute/50'} />)}<b>Đang có {s.freezes}/{FREEZE_MAX}</b></div>
    }
  }

  return (
    <Page wide>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-tight">Cửa hàng</h1><p className="mt-1 text-mute">Kiếm ngọc bằng cách làm bài, xong nhiệm vụ, mở rương và lên cấp.</p></div>
        <p className="flex items-center gap-2 text-3xl font-extrabold tabular-nums"><Gem size={28} className="text-gem" />{s.gems}</p>
      </div>
      <nav aria-label="Các quầy" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} aria-pressed={t === tab} className={`btn ${t === tab ? 'btn-brand' : 'btn-quiet'}`} onClick={() => setParams({ muc: t.id }, { replace: true })}><t.icon size={17} />{t.name}</button>
        ))}
      </nav>
      {tab.id === 'khi-go' && <Bench ref={bench} effect={item('typing', trying.typing ?? s.typing)} sound={item('keySound', trying.keySound ?? s.keySound)} />}
      {tab.groups.map(({ kind, title }) => (
        <section key={kind}>
          <h2 className="mb-3 mt-8 text-xl font-extrabold">{title}</h2>
          <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${kind === 'skin' ? '' : 'xl:grid-cols-4'}`}>
            {shop.filter((i) => i.kind === kind).map((i, n) => {
              const owned = kind !== 'freeze' && owns(s, i)
              const active = kind !== 'freeze' && s[slotOf[kind]] === i.id
              const maxed = kind === 'freeze' && s.freezes >= FREEZE_MAX
              const canTry = kind === 'typing' || kind === 'keySound'
              return (
                <motion.li key={i.id} animate={shake.startsWith(i.id) ? { x: [0, -8, 8, -5, 5, 0] } : {}} className={`panel flex flex-col overflow-hidden ${active ? '!border-brand' : ''}`}>
                  {art(i, n)}
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="flex items-center gap-2 font-bold">{kind === 'keySound' && <Music size={17} className="text-brand" />}{i.name}</h3><p className="mb-4 text-sm text-mute">{i.desc}</p>
                    <div className="mt-auto flex flex-wrap gap-2">
                      {active ? <span className="btn !px-0 text-ok"><Check size={17} />Đang dùng</span>
                        : owned ? <button className="btn btn-quiet" onClick={() => { s.equip(i.id); play('tap') }}>Dùng</button>
                        : <button className="btn btn-brand" disabled={maxed || s.gems < i.price} onClick={() => buy(i)}>{maxed ? 'Đã đủ' : <><Gem size={15} />{i.price}{s.gems < i.price && ` (thiếu ${i.price - s.gems})`}</>}</button>}
                      {canTry && <button className="btn btn-quiet" aria-label={`Thử ${i.name}`} onClick={() => tryOn(i)}>Thử</button>}
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </ul>
        </section>
      ))}
    </Page>
  )
}
