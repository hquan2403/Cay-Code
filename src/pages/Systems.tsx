import '@xyflow/react/dist/style.css'
import { useMemo, useRef, useState } from 'react'
import { Background, Controls, ReactFlow, useEdgesState, useNodesState } from '@xyflow/react'
import { ArrowRight, Cable, FileCode, Hand, Play, Power, Wrench } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import Builder from '../components/system/Builder.tsx'
import { edgeTypes, nodeTypes, PartIcon, type FlowNode, type LinkEdge } from '../components/system/parts.tsx'
import { PlayerBar, usePlayer } from '../components/system/Player.tsx'
import { CodeBlock } from '../components/Markdown.tsx'
import { lessonsOf } from '../content/index.ts'
import { useCourse } from '../lib/useCourse.ts'
import { useStore } from '../store.ts'
import { FILES, PARTS } from '../system/parts.ts'
import { freshMemory, labelOf, send, type Board } from '../system/engine.ts'
import { SYSTEMS, type System } from '../system/systems.ts'

const MINE = 'so-do-cua-toi'
const FREE: Board = {
  zones: [{ id: 'rieng', label: 'Mạng riêng', at: [460, 20], size: [560, 420] }],
  stock: Object.keys(PARTS).filter((t) => t !== 'payment'),
  files: Object.keys(FILES),
  requests: [{ name: 'Mở trang', kind: 'page' }, { name: 'Xem ảnh', kind: 'image' }, { name: 'Đọc dữ liệu', kind: 'read' }, { name: 'Ghi dữ liệu', kind: 'write' }, { name: 'Tải ảnh lên', kind: 'upload' }, { name: 'Việc nặng', kind: 'job' }, { name: 'Hỏi AI', kind: 'ai' }, { name: 'git push', kind: 'deploy' }],
}

export default function Systems() {
  const course = useCourse()
  const [params, setParams] = useSearchParams()
  const id = params.get('so') ?? SYSTEMS[1].id
  const system = SYSTEMS.find((s) => s.id === id)
  const lesson = lessonsOf('he-thong')[0]
  const tab = (on: boolean) => `shrink-0 rounded-lg border px-3.5 py-2 text-left transition-colors ${on ? 'border-brand bg-brand/12' : 'border-line bg-panel hover:border-mute'}`
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 md:px-8 md:pb-16">
      <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold leading-tight">Một dự án chạy qua những đâu</h1>
      <p className="mt-2 max-w-[70ch] text-mute">Bấm vào một máy để mở nắp xem bên trong có file gì, cài đặt ra sao. Bấm vào đường nối để biết hai bên nói chuyện thế nào. Gửi thử một request rồi nhìn nó chạy, sau đó tắt một máy và gửi lại.</p>
      <div className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-2" role="tablist" aria-label="Các hệ thống">
        {SYSTEMS.map((s) => (
          <button key={s.id} role="tab" aria-selected={s.id === id} className={tab(s.id === id)} onClick={() => setParams({ so: s.id }, { replace: true })}><b className="block text-sm">{s.name}</b><span className="text-[13px] text-mute">{s.graph.parts.length} máy</span></button>
        ))}
        <button role="tab" aria-selected={!system} className={tab(!system)} onClick={() => setParams({ so: 'tu-dung' }, { replace: true })}><b className="block text-sm">Tự dựng</b><span className="text-[13px] text-mute">Bảng trống</span></button>
      </div>
      {system ? <Explorer key={system.id} system={system} /> : (
        <div className="panel mt-3 h-[max(520px,calc(100vh-310px))] overflow-hidden"><Mine /></div>
      )}
      {lesson && <p className="mt-6 text-mute">Muốn có bài tập và được chấm điểm? <Link className="inline-flex items-center gap-1 font-semibold text-ink underline decoration-brand underline-offset-4" to={`/${course.id}/lo-trinh?chang=he-thong`}>Học chặng Hệ thống<ArrowRight size={16} /></Link></p>}
    </div>
  )
}

/** Bảng tự dựng. Đọc bản đã lưu mỗi lần mở lại, nên xem hệ thống mẫu rồi quay về vẫn còn nguyên */
function Mine() {
  const draft = useStore((s) => s.draft)
  const [value] = useState(() => useStore.getState().drafts[MINE] ?? 'parts:\n  browser: { type: browser, at: [60, 180] }\n')
  return <Builder value={value} board={FREE} onChange={(v) => draft(MINE, v)} />
}

/** Màn hình hẹp: đổi trục để request chạy từ trên xuống, không thì sơ đồ bị thu nhỏ tới mức không đọc được */
function upright(s: System): System {
  const turn = ([x, y]: [number, number]): [number, number] => [y * 1.38, x * 0.8]
  return {
    ...s,
    graph: { ...s.graph, parts: s.graph.parts.map((p) => ({ ...p, at: turn(p.at) })) },
    board: { ...s.board, zones: s.board.zones.map((z) => ({ ...z, at: [z.at[1] * 1.38, z.at[0] * 0.8 - 12], size: [z.size[1] * 1.38 + 50, z.size[0] * 0.8 + 12] })) },
  }
}

const zoneOf = (s: System, id?: string) => s.board.zones.find((z) => z.id === id)
function Explorer({ system: wide }: { system: System }) {
  const [narrow] = useState(() => matchMedia('(max-width: 640px)').matches)
  const system = useMemo(() => (narrow ? upright(wide) : wide), [narrow, wide])
  const { graph, board } = system
  const [nodes, , onNodesChange] = useNodesState<FlowNode>(useMemo(() => [
    ...board.zones.map((z): FlowNode => ({ id: 'zone:' + z.id, type: 'zone', position: { x: z.at[0], y: z.at[1] }, style: { width: z.size[0], height: z.size[1] }, data: { label: z.label, open: z.open }, selectable: false, focusable: false, zIndex: -1 })),
    ...graph.parts.map((p): FlowNode => {
      const z = zoneOf(system, p.zone)
      return { id: p.id, type: 'part', parentId: z && 'zone:' + z.id, extent: z ? 'parent' : undefined, position: { x: p.at[0] - (z?.at[0] ?? 0), y: p.at[1] - (z?.at[1] ?? 0) }, data: { kind: p.type, label: labelOf(graph, p.id), files: p.files } }
    }),
  ], [system, graph, board]))
  const [edges, , onEdgesChange] = useEdgesState<LinkEdge>(useMemo(() => graph.links.map(([a, b]) => ({ id: `${a}->${b}`, source: a, target: b, type: 'link', data: {} })), [graph]))
  const [off, setOff] = useState<string[]>([])
  const [picked, setPicked] = useState<{ part?: string; wire?: string }>({})
  const memory = useRef(freshMemory())
  const player = usePlayer()
  const toggle = (id: string) => setOff((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  const nameOf = (id: string) => labelOf(graph, id)

  const shownNodes = nodes.map((n): FlowNode => (n.type === 'part' ? { ...n, data: { ...n.data, off: off.includes(n.id), glow: player.glowOf(n.id) } } : n))
  const shownEdges = edges.map((e) => ({ ...e, data: { move: player.moveOf(e.source, e.target) } }))
  return (
    <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0">
        <div className="panel overflow-hidden">
          <div className="relative h-[min(560px,64vh)] min-h-[380px] max-sm:h-[560px]">
            <ReactFlow
              nodes={shownNodes} edges={shownEdges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
              onNodeClick={(_, n) => n.type === 'part' && setPicked({ part: n.id })} onEdgeClick={(_, e) => setPicked({ wire: e.id })} onPaneClick={() => setPicked({})}
              fitView fitViewOptions={{ padding: narrow ? '14px' : '28px', maxZoom: 1.1 }} minZoom={0.3} maxZoom={1.6} nodesConnectable={false} deleteKeyCode={null} attributionPosition="top-left" preventScrolling={false} zoomOnScroll={false} style={{ background: 'var(--bg)' }}
            >
              <Background gap={22} color="var(--line)" />
              <Controls showInteractive={false} position="top-right" />
            </ReactFlow>
            <div className="absolute inset-x-3 bottom-3"><PlayerBar player={player} nameOf={nameOf} /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line p-3">
            <span className="text-sm text-mute">Gửi thử</span>
            {board.requests.map((r) => <button key={r.name} className="btn btn-quiet" onClick={() => player.start(send(graph, board, r.kind, { off, memory: memory.current }), r.name)}><Play size={13} className="fill-current" />{r.name}</button>)}
            {off.length > 0 && <button className="btn ml-auto text-hard hover:bg-raise" onClick={() => setOff([])}><Power size={15} />Bật lại hết</button>}
          </div>
        </div>
      </div>
      <aside className="panel max-h-[calc(min(560px,64vh)+62px)] min-h-[320px] overflow-y-auto p-5" aria-live="polite">
        {picked.part ? <PartInfo key={picked.part} system={system} id={picked.part} off={off.includes(picked.part)} toggle={() => toggle(picked.part!)} />
          : picked.wire ? <WireInfo system={system} id={picked.wire} />
          : (
            <>
              <h2 className="text-xl font-extrabold">{system.name}</h2>
              <p className="mt-2">{system.about}</p>
              <dl className="mt-4 grid gap-3 text-sm">
                <div><dt className="text-mute">Hợp với</dt><dd className="font-medium">{system.fits}</dd></div>
                <div><dt className="text-mute">Chi phí</dt><dd className="font-medium">{system.cost}</dd></div>
              </dl>
              <p className="mt-5 flex gap-2.5 rounded-lg bg-raise p-3 text-sm"><Hand size={18} className="mt-0.5 shrink-0 text-brand" />Máy nào cũng kéo đi được. Bấm vào một máy hoặc một đường nối để xem chi tiết ở đây.</p>
            </>
          )}
      </aside>
    </div>
  )
}

function PartInfo({ system, id, off, toggle }: { system: System; id: string; off: boolean; toggle: () => void }) {
  const part = system.graph.parts.find((p) => p.id === id)!
  const t = PARTS[part.type]
  const d = system.parts[id]
  const [open, setOpen] = useState(d.inside[0]?.path)
  const h = 'mb-2 mt-5 flex items-center gap-2 font-bold'
  return (
    <>
      <div className="flex items-center gap-3">
        <PartIcon type={part.type} size={44} />
        <div className="min-w-0 flex-1"><h2 className="text-xl font-extrabold leading-tight">{labelOf(system.graph, id)}</h2><p className="text-sm text-mute">{t.port ? `Nghe ở cổng ${t.port}` : 'Không mở cổng nào'}</p></div>
        <button className={`btn ${off ? 'btn-brand' : 'btn-quiet'}`} aria-pressed={off} onClick={toggle}><Power size={15} />{off ? 'Bật lại' : 'Tắt'}</button>
      </div>
      <p className="mt-3">{d.role}</p>
      <h3 className={h}><FileCode size={17} className="text-brand" />Bên trong có gì</h3>
      <ul className="grid gap-1.5">
        {d.inside.map((x) => (
          <li key={x.path} className="overflow-hidden rounded-lg border border-line">
            <button className="block w-full px-3 py-2 text-left font-mono text-[13px] font-medium hover:bg-raise" aria-expanded={open === x.path} onClick={() => setOpen(open === x.path ? '' : x.path)}>{x.path}</button>
            {open === x.path && <div className="border-t border-line p-3 pb-0"><p className="mb-2.5 text-sm">{x.why}</p><CodeBlock code={x.text} info={x.lang} /></div>}
          </li>
        ))}
      </ul>
      <h3 className={h}><Wrench size={17} className="text-brand" />Cài đặt</h3>
      <CodeBlock code={d.setup} info={/^(\/\/|const )/.test(d.setup) ? 'js' : 'bash'} />
      <h3 className={h}><Power size={17} className="text-hard" />Nếu nó chết</h3>
      <p>{d.down}</p>
    </>
  )
}

function WireInfo({ system, id }: { system: System; id: string }) {
  const [a, b] = id.split('->')
  const w = system.wires[id]
  return (
    <>
      <h2 className="flex items-center gap-2 text-xl font-extrabold"><Cable size={22} className="text-brand" />{labelOf(system.graph, a)} → {labelOf(system.graph, b)}</h2>
      <p className="mt-1 text-sm text-mute">{labelOf(system.graph, a)} là bên chủ động gọi.</p>
      <dl className="mt-4 grid gap-4">
        <div><dt className="text-sm text-mute">Cách nói chuyện</dt><dd className="font-medium">{w.how}</dd></div>
        <div><dt className="text-sm text-mute">Mang theo gì</dt><dd>{w.carries}</dd></div>
        <div>
          <dt className="mb-1.5 text-sm text-mute">Cấu hình nằm ở</dt>
          {w.config.map((c) => <dd key={c.where + c.line} className="mb-2"><span className="text-sm font-medium">{c.where}</span><pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded-lg bg-bg px-3 py-2 font-mono text-[13px]">{c.line}</pre></dd>)}
        </div>
        <div><dt className="text-sm text-mute">Khi đứt</dt><dd>{w.breaks}</dd></div>
      </dl>
    </>
  )
}
