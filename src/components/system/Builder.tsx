import '@xyflow/react/dist/style.css'
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type DragEvent, type Ref } from 'react'
import { addEdge, Background, Controls, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow, type Connection } from '@xyflow/react'
import { FileCode, MousePointerClick, Play, Power, Trash2, X } from 'lucide-react'
import { FILES, PARTS } from '../../system/parts.ts'
import { fileFits, freshMemory, labelOf, readGraph, send, writeGraph, type Board, type Graph, type RequestKind } from '../../system/engine.ts'
import type { EditorHandle } from '../Editor.tsx'
import { edgeTypes, nodeTypes, PART_W, PartIcon, type FlowNode, type LinkEdge, type PartFlowNode } from './parts.tsx'
import { PlayerBar, usePlayer } from './Player.tsx'

interface Props {
  ref?: Ref<EditorHandle>
  value: string
  board: Board
  onChange?: (yaml: string) => void
  readOnly?: boolean
}

const isPart = (n: FlowNode): n is PartFlowNode => n.type === 'part'
const toNodes = (g: Graph, board: Board, readOnly?: boolean): FlowNode[] => [
  ...board.zones.map((z): FlowNode => ({ id: 'zone:' + z.id, type: 'zone', position: { x: z.at[0], y: z.at[1] }, style: { width: z.size[0], height: z.size[1], pointerEvents: 'none' }, data: { label: z.label, open: z.open }, draggable: false, selectable: false, deletable: false, focusable: false, zIndex: -1 })),
  ...g.parts.map((p): FlowNode => ({ id: p.id, type: 'part', position: { x: p.at[0], y: p.at[1] }, data: { kind: p.type, label: labelOf(g, p.id), files: p.files, fixed: p.fixed }, deletable: !p.fixed && !readOnly })),
]
const link = (a: string, b: string): LinkEdge => ({ id: `${a}->${b}`, source: a, target: b, type: 'link', data: {} })

/** Bảng kéo thả: thả máy vào sơ đồ, thả file vào máy, nối các máy lại rồi gửi thử request */
function Board_({ ref, value, board, onChange, readOnly }: Props) {
  const [first] = useState(() => readGraph(value))
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(toNodes(first, board, readOnly))
  const [edges, setEdges, onEdgesChange] = useEdgesState<LinkEdge>(first.links.map(([a, b]) => link(a, b)))
  const [off, setOff] = useState<string[]>([])
  const [note, setNote] = useState('')
  const { screenToFlowPosition, fitView, updateNodeData } = useReactFlow<FlowNode, LinkEdge>()
  const player = usePlayer()
  const memory = useRef(freshMemory())
  const host = useRef<HTMLDivElement>(null)
  const saved = useRef('')

  // Sơ đồ hiện tại, đọc ra từ những gì đang nằm trên bảng. Máy nằm trong khu nào là tính theo vị trí.
  const graph = useMemo((): Graph => ({
    parts: nodes.filter(isPart).map((n) => {
      const cx = n.position.x + PART_W / 2
      const cy = n.position.y + (n.measured?.height ?? 60) / 2
      const zone = board.zones.find((z) => cx > z.at[0] && cy > z.at[1] && cx < z.at[0] + z.size[0] && cy < z.at[1] + z.size[1])
      return { id: n.id, type: n.data.kind, at: [n.position.x, n.position.y], zone: zone?.id, files: n.data.files, fixed: n.data.fixed }
    }),
    links: edges.map((e) => [e.source, e.target]),
  }), [nodes, edges, board])
  const yaml = useMemo(() => writeGraph(graph), [graph])
  const cb = useRef(onChange)
  useEffect(() => void (cb.current = onChange))
  useEffect(() => {
    if (!saved.current) return void (saved.current = yaml)
    if (saved.current === yaml) return
    saved.current = yaml
    memory.current = freshMemory()
    cb.current?.(yaml)
  }, [yaml])

  useImperativeHandle(ref, () => ({
    setValue: (v) => {
      const g = readGraph(v)
      setNodes(toNodes(g, board, readOnly))
      setEdges(g.links.map(([a, b]) => link(a, b)))
      setOff([])
      player.stop()
      setTimeout(() => void fitView({ padding: '24px', maxZoom: 1 }), 60)
    },
    focus: () => host.current?.focus(),
    goto: () => {},
  }))

  const selected = nodes.filter(isPart).find((n) => n.selected)
  const selectedEdge = edges.find((e) => e.selected)
  const say = (t: string) => setNote(t)
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(''), 4200)
    return () => clearTimeout(t)
  }, [note])

  const addPart = (type: string, at?: { x: number; y: number }) => {
    const ids = new Set(nodes.map((n) => n.id))
    let id = type
    for (let i = 2; ids.has(id); i++) id = type + i
    if (!at) {
      const r = host.current!.getBoundingClientRect()
      at = screenToFlowPosition({ x: r.x + r.width / 2, y: r.y + r.height / 2 })
      while (nodes.some((n) => isPart(n) && Math.abs(n.position.x - at!.x) < 40 && Math.abs(n.position.y - at!.y) < 40)) at = { x: at.x + 34, y: at.y + 34 }
    }
    const node: PartFlowNode = { id, type: 'part', position: { x: at.x - PART_W / 2, y: at.y - 28 }, data: { kind: type, label: PARTS[type].name, files: [] }, selected: true }
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), node])
  }
  const addFile = useCallback((id: string, file: string) => {
    setNodes((ns) => ns.map((n) => {
      if (n.id !== id || !isPart(n)) return n
      if (!fileFits(file, n.data.kind)) {
        say(`${file} không thuộc về ${PARTS[n.data.kind].name}. ${FILES[file]?.does ?? ''}`)
        return n
      }
      return n.data.files.includes(file) ? n : { ...n, data: { ...n.data, files: [...n.data.files, file] } }
    }))
  }, [setNodes])
  const dropFile = (id: string, file: string) => updateNodeData(id, (n) => ({ files: (n as PartFlowNode).data.files.filter((f) => f !== file) }))
  const connect = (c: Connection) => {
    if (c.source === c.target) return
    if (edges.some((e) => e.source === c.source && e.target === c.target)) return
    setEdges((es) => addEdge(link(c.source!, c.target!), es))
  }
  const onDrop = (e: DragEvent) => {
    const type = e.dataTransfer.getData('app/part')
    if (type) addPart(type, screenToFlowPosition({ x: e.clientX, y: e.clientY }))
    else if (e.dataTransfer.getData('app/file')) say('Thả file vào một máy, file không đứng một mình được.')
  }
  const remove = () => {
    if (selected && !selected.data.fixed) {
      setNodes((ns) => ns.filter((n) => n.id !== selected.id))
      setEdges((es) => es.filter((e) => e.source !== selected.id && e.target !== selected.id))
    }
    if (selectedEdge) setEdges((es) => es.filter((e) => e.id !== selectedEdge.id))
  }
  const fire = (name: string, kind: RequestKind) => player.start(send(graph, board, kind, { off, memory: memory.current }), name)

  // Tô sáng theo chặng đang phát
  const shownNodes = nodes.map((n): FlowNode => isPart(n) ? { ...n, data: { ...n.data, label: labelOf(graph, n.id), off: off.includes(n.id), glow: player.glowOf(n.id), editable: !readOnly, onFile: readOnly ? undefined : (f) => addFile(n.id, f) } } : n)
  const shownEdges = edges.map((e) => ({ ...e, data: { move: player.moveOf(e.source, e.target) } }))
  const chip = 'flex shrink-0 items-center gap-2 rounded-lg border border-line bg-panel py-1 pl-1 pr-2.5 text-[13px] font-medium hover:border-brand active:cursor-grabbing'

  return (
    <div className="flex h-full flex-col">
      {!readOnly && board.stock.length + board.files.length > 0 && (
        <div className="grid shrink-0 gap-1.5 border-b border-line bg-bg/60 px-3 py-2">
          {board.stock.length > 0 && <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="w-10 shrink-0 text-[13px] text-mute">Máy</span>
            {board.stock.map((t) => (
              <button key={t} draggable onDragStart={(e) => e.dataTransfer.setData('app/part', t)} onClick={() => addPart(t)} className={`${chip} cursor-grab`} title={PARTS[t].does}>
                <PartIcon type={t} size={24} />{PARTS[t].name}
              </button>
            ))}
          </div>}
          {board.files.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="w-10 shrink-0 text-[13px] text-mute">File</span>
              {board.files.map((f) => (
                <button key={f} draggable onDragStart={(e) => e.dataTransfer.setData('app/file', f)} onClick={() => (selected ? addFile(selected.id, f) : say('Chọn một máy trước, rồi bấm vào file để đặt vào máy đó. Hoặc kéo thả thẳng.'))} className={`${chip} cursor-grab !pl-2 font-mono !text-xs`} title={FILES[f]?.does}>
                  <FileCode size={14} className="text-mute" />{f}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div ref={host} tabIndex={-1} className="relative min-h-[260px] flex-1 outline-none" onDragOver={(e) => { if (e.dataTransfer.types.some((t) => t.startsWith('app/'))) e.preventDefault() }} onDrop={onDrop}>
        <ReactFlow
          nodes={shownNodes} edges={shownEdges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={connect}
          nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView fitViewOptions={{ padding: '24px', maxZoom: 1 }} minZoom={0.3} maxZoom={1.6}
          nodesConnectable={!readOnly} deleteKeyCode={readOnly ? null : ['Delete', 'Backspace']} connectionRadius={40} attributionPosition="top-left"
          style={{ background: 'var(--bg)' }}
        >
          <Background gap={22} color="var(--line)" />
          <Controls showInteractive={false} position="top-right" />
        </ReactFlow>
        {!nodes.some(isPart) && <p className="pointer-events-none absolute inset-0 grid place-items-center text-mute"><span className="flex items-center gap-2"><MousePointerClick size={18} />Kéo một máy từ khay ở trên vào đây</span></p>}
        {(selected || selectedEdge) && !player.now && (
          <div className="panel absolute left-3 top-7 w-60 p-3 text-sm shadow-xl">
            {selected ? (
              <>
                <p className="font-bold">{labelOf(graph, selected.id)}</p>
                <p className="mt-0.5 text-[13px] text-mute">{PARTS[selected.data.kind].does}</p>
                {!readOnly && selected.data.files.length > 0 && (
                  <ul className="mt-2 grid gap-1">{selected.data.files.map((f) => (
                    <li key={f} className="flex items-center gap-1 rounded bg-raise pl-2 font-mono text-xs"><span className="flex-1">{f}</span><button className="grid size-7 place-items-center text-mute hover:text-hard" aria-label={`Bỏ ${f}`} onClick={() => dropFile(selected.id, f)}><X size={13} /></button></li>
                  ))}</ul>
                )}
              </>
            ) : <p><b>{labelOf(graph, selectedEdge!.source)}</b> gọi tới <b>{labelOf(graph, selectedEdge!.target)}</b></p>}
            <div className="mt-2.5 flex gap-1.5">
              {selected && <button className="btn btn-quiet !min-h-8 !px-2.5 !text-[13px]" onClick={() => setOff((o) => (o.includes(selected.id) ? o.filter((x) => x !== selected.id) : [...o, selected.id]))}><Power size={14} />{off.includes(selected.id) ? 'Bật lại' : 'Tắt thử'}</button>}
              {!readOnly && !selected?.data.fixed && <button className="btn btn-quiet !min-h-8 !px-2.5 !text-[13px] text-hard" onClick={remove}><Trash2 size={14} />Xóa</button>}
            </div>
          </div>
        )}
        <div className="absolute inset-x-3 bottom-3">
          {note && <p role="status" className="panel mb-2 border-medium/60 px-3 py-2 text-sm shadow-xl">{note}</p>}
          <PlayerBar player={player} nameOf={(id) => labelOf(graph, id)} />
        </div>
      </div>
      {board.requests.length > 0 && (
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-line px-3 py-2">
          <span className="shrink-0 text-[13px] text-mute">Gửi thử</span>
          {board.requests.map((r) => <button key={r.name} className="btn btn-quiet !min-h-8 !text-[13px]" onClick={() => fire(r.name, r.kind)}><Play size={12} className="fill-current" />{r.name}</button>)}
        </div>
      )}
    </div>
  )
}

export default function Builder(props: Props) {
  return <ReactFlowProvider><Board_ {...props} /></ReactFlowProvider>
}
