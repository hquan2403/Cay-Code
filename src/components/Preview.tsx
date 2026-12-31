import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { ExecResult, CodeError } from '../runner/exec.ts'
import type { LogLine } from '../runner/client.ts'
import type { PreviewIn } from '../preview/main.tsx'

export interface PreviewHandle {
  run: (o: Omit<PreviewIn, 'type' | 'id'>) => Promise<ExecResult>
}
interface Props {
  ref?: Ref<PreviewHandle>
  onLog: (l: LogLine) => void
  onRuntimeError: (e: CodeError) => void
  /** iframe vừa giành con trỏ trong lúc đang chạy code, trả lại cho trình soạn thảo */
  onStealFocus: () => void
}

export default function Preview({ ref, onLog, onRuntimeError, onStealFocus }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const cb = useRef({ onLog, onRuntimeError, onStealFocus })
  useEffect(() => void (cb.current = { onLog, onRuntimeError, onStealFocus }))
  const st = useRef({ seq: 0, ready: false, queue: null as PreviewIn | null, wait: null as ((r: ExecResult) => void) | null })

  useEffect(() => {
    const s = st.current
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      const d = e.data
      if (d.type === 'preview-ready') {
        // Khung sẵn sàng lần thứ hai nghĩa là code vừa làm nó tải lại, lần chạy dở sẽ không bao giờ trả lời
        if (s.ready) s.wait?.({ tests: [], error: { message: 'Trang vừa tự tải lại nên code chưa chạy xong.', tip: 'Tìm chỗ gọi location.reload() hoặc đổi location.' } })
        if (s.ready) s.wait = null
        s.ready = true
        if (s.queue) frame.current!.contentWindow!.postMessage(s.queue, location.origin)
        s.queue = null
      }
      if (d.id !== s.seq) return
      if (d.type === 'log') cb.current.onLog({ level: d.level, text: d.text })
      if (d.type === 'runtime-error') cb.current.onRuntimeError(d.error)
      if (d.type === 'done') {
        s.wait?.(d.result)
        s.wait = null
      }
    }
    const onBlur = () => {
      if (s.wait && document.activeElement === frame.current) cb.current.onStealFocus()
    }
    addEventListener('message', onMessage)
    addEventListener('blur', onBlur)
    return () => {
      removeEventListener('message', onMessage)
      removeEventListener('blur', onBlur)
    }
  }, [])

  useImperativeHandle(ref, () => ({
    run: (o) =>
      new Promise((ok) => {
        const s = st.current
        const msg: PreviewIn = { type: 'run', id: ++s.seq, ...o }
        s.wait?.({ tests: [], error: { message: 'Đã có lần chạy mới hơn.' } })
        s.wait = ok
        if (s.ready) frame.current!.contentWindow!.postMessage(msg, location.origin)
        else s.queue = msg
      }),
  }))
  return <iframe ref={frame} src="./preview.html" title="Xem trước" className="size-full border-0 bg-white" />
}
