import { memo } from 'react'
import { BaseEdge, EdgeLabelRenderer, getBezierPath, Handle, Position, useInternalNode, type Edge, type InternalNode, type EdgeProps, type Node, type NodeProps } from '@xyflow/react'
import { Archive, BookOpen, Cog, CreditCard, Database, GitBranch, Globe, Hexagon, Laptop, ListOrdered, Lock, MemoryStick, Package, PowerOff, Server, Sparkles, Split, Workflow, Zap, type LucideIcon } from 'lucide-react'
import { PARTS } from '../../system/parts.ts'

const ICONS: Record<string, LucideIcon> = { Archive, BookOpen, Cog, CreditCard, Database, GitBranch, Globe, Hexagon, Laptop, ListOrdered, MemoryStick, Package, Server, Sparkles, Split, Workflow, Zap }

export type Glow = 'hot' | 'bad' | null
export type PartData = {
  kind: string; label: string; files: string[]; off?: boolean; glow?: Glow; editable?: boolean; fixed?: boolean
  onFile?: (file: string) => void
}
export type PartFlowNode = Node<PartData, 'part'>
export type ZoneFlowNode = Node<{ label: string; open?: boolean }, 'zone'>
export type FlowNode = PartFlowNode | ZoneFlowNode
export type Move = { key: number; back?: boolean; bad?: boolean; say: string }
export type LinkEdge = Edge<{ move?: Move | null; label?: string }, 'link'>

export function PartIcon({ type, size = 34 }: { type: string; size?: number }) {
  const t = PARTS[type]
  const Icon = ICONS[t.icon]
  return <span className="grid shrink-0 place-items-center rounded-lg text-[#141210]" style={{ background: t.color, width: size, height: size }}><Icon size={size * 0.58} /></span>
}

export const PART_W = 176

const PartNode = memo(function PartNode({ data, selected }: NodeProps<PartFlowNode>) {
  const t = PARTS[data.kind]
  const ring = data.glow === 'bad' ? '0 0 0 3px var(--hard)' : data.glow === 'hot' ? `0 0 0 3px ${t.color}, 0 0 26px ${t.color}88` : selected ? '0 0 0 2px var(--brand)' : 'none'
  const handle = `!size-3.5 !border-2 !border-panel !bg-mute hover:!bg-brand ${data.editable ? '' : '!opacity-0'}`
  return (
    <div
      className={`rounded-xl border border-line bg-panel p-2.5 text-left transition-[box-shadow,opacity,filter] duration-200 ${data.off ? 'opacity-55 grayscale' : ''}`}
      style={{ width: PART_W, boxShadow: ring }}
      onDragOver={(e) => data.onFile && e.dataTransfer.types.includes('app/file') && (e.preventDefault(), e.stopPropagation())}
      onDrop={(e) => {
        const f = e.dataTransfer.getData('app/file')
        if (!f || !data.onFile) return
        e.preventDefault()
        e.stopPropagation()
        data.onFile(f)
      }}
    >
      <Handle type="target" position={Position.Left} className={handle} />
      <Handle type="source" position={Position.Right} className={handle} />
      <div className="flex items-center gap-2.5">
        <PartIcon type={data.kind} />
        <span className="min-w-0 flex-1">
          <b className="block text-[14px] leading-tight">{data.label}</b>
          <span className="block text-xs text-mute">{data.off ? 'Đã tắt' : t.port ? `cổng ${t.port}` : 'không mở cổng'}</span>
        </span>
        {data.off && <PowerOff size={15} className="text-hard" />}
      </div>
      {data.files.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {data.files.map((f) => <code key={f} className="rounded bg-raise px-1.5 py-0.5 font-mono text-[11px]">{f}</code>)}
        </div>
      )}
    </div>
  )
})

const ZoneNode = memo(function ZoneNode({ data }: NodeProps<ZoneFlowNode>) {
  return (
    <div className="size-full rounded-2xl border-2 border-dashed" style={{ borderColor: data.open ? 'var(--line)' : 'color-mix(in oklab, var(--ok) 55%, transparent)', background: data.open ? 'color-mix(in oklab, var(--raise) 45%, transparent)' : 'color-mix(in oklab, var(--ok) 8%, transparent)' }}>
      <p className="flex items-center gap-1.5 px-3 pt-2 text-[13px] font-semibold text-mute">{!data.open && <Lock size={13} className="text-ok" />}{data.label}</p>
    </div>
  )
})

/** Cạnh gần máy bên kia nhất, để đường nối không phải vòng ra sau lưng */
function dock(from: InternalNode, to: InternalNode) {
  const box = (n: InternalNode) => ({ x: n.internals.positionAbsolute.x, y: n.internals.positionAbsolute.y, w: n.measured.width ?? PART_W, h: n.measured.height ?? 60 })
  const [a, b] = [box(from), box(to)]
  const gapX = b.x > a.x ? b.x - (a.x + a.w) : a.x - (b.x + b.w)
  if (gapX > 24) return b.x > a.x ? { x: a.x + a.w, y: a.y + a.h / 2, side: Position.Right } : { x: a.x, y: a.y + a.h / 2, side: Position.Left }
  return b.y > a.y ? { x: a.x + a.w / 2, y: a.y + a.h, side: Position.Bottom } : { x: a.x + a.w / 2, y: a.y, side: Position.Top }
}

/** Đường nối. Khi có request đi qua thì một gói tin chạy dọc theo nó, trả lời thì chạy ngược về. */
const Link = memo(function Link({ data, selected, ...p }: EdgeProps<LinkEdge>) {
  const [from, to] = [useInternalNode(p.source), useInternalNode(p.target)]
  if (!from || !to) return null
  const [s, t] = [dock(from, to), dock(to, from)]
  const [path, x, y] = getBezierPath({ sourceX: s.x, sourceY: s.y, sourcePosition: s.side, targetX: t.x, targetY: t.y, targetPosition: t.side })
  const move = data?.move
  const color = move?.bad ? 'var(--hard)' : 'var(--brand)'
  return (
    <>
      <BaseEdge id={p.id} path={path} interactionWidth={26} style={{ stroke: move ? color : selected ? 'var(--brand)' : 'var(--mute)', strokeWidth: move || selected ? 3 : 2, opacity: move || selected ? 1 : 0.55 }} />
      {move && (
        <g key={move.key} className="motion-reduce:hidden">
          <circle r="8" fill={color}>
            <animateMotion dur="0.85s" fill="freeze" path={path} keyPoints={move.back ? '1;0' : move.bad ? '0;0.72' : '0;1'} keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.3 1" />
          </circle>
        </g>
      )}
      {data?.label && !move && (
        <EdgeLabelRenderer>
          <span className={`pointer-events-none absolute rounded bg-bg/90 px-1.5 text-[11px] font-medium ${selected ? 'text-ink' : 'text-mute'}`} style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}>{data.label}</span>
        </EdgeLabelRenderer>
      )}
    </>
  )
})

export const nodeTypes = { part: PartNode, zone: ZoneNode }
export const edgeTypes = { link: Link }
