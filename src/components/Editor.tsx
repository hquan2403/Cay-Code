import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { familyOf, loadFont } from '../lib/look.ts'
import { extOf, languageOf, monaco, paintEditor } from '../lib/monaco.ts'
import { playKey } from '../lib/sound.ts'
import type { Kind } from '../lib/types.ts'
import { typingLayer } from '../lib/typing.ts'
import { useStore } from '../store.ts'

export interface EditorHandle {
  setValue: (code: string) => void
  focus: () => void
  goto: (line: number) => void
}
interface Props {
  ref?: Ref<EditorHandle>
  id: string
  kind: Kind
  value: string
  onChange: (v: string) => void
  onRun: () => void
  onSubmit?: () => void
  errorLine?: number
}

export default function Editor({ ref, id, kind, value, onChange, onRun, onSubmit, errorLine }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const sky = useRef<HTMLCanvasElement>(null)
  const ed = useRef<monaco.editor.IStandaloneCodeEditor>(null)
  const cb = useRef({ onChange, onRun, onSubmit })
  const mode = useStore((s) => s.theme)
  const skin = useStore((s) => s.skin)
  const editorTheme = useStore((s) => s.editorTheme)
  const fontSize = useStore((s) => s.fontSize)
  const codeFont = useStore((s) => s.codeFont)
  useEffect(() => void (cb.current = { onChange, onRun, onSubmit }))

  useEffect(() => {
    const uri = monaco.Uri.parse(`file:///${id}.${extOf[kind]}`)
    monaco.editor.getModel(uri)?.dispose()
    const model = monaco.editor.createModel(value, languageOf(kind), uri)
    const e = monaco.editor.create(host.current!, {
      model, fontSize, automaticLayout: true, minimap: { enabled: false }, tabSize: kind === 'python' || kind === 'java' ? 4 : 2, scrollBeyondLastLine: false,
      fontFamily: familyOf(codeFont), fontLigatures: true, lineHeight: 1.6, padding: { top: 12, bottom: 12 },
      smoothScrolling: true, cursorBlinking: 'smooth', cursorSmoothCaretAnimation: 'on', lineNumbersMinChars: 3, folding: false,
      renderLineHighlight: 'line', bracketPairColorization: { enabled: true }, fixedOverflowWidgets: true, wordWrap: 'on',
      stickyScroll: { enabled: false }, unicodeHighlight: { ambiguousCharacters: false, nonBasicASCII: false }, overviewRulerLanes: 0,
      ariaLabel: 'Trình soạn thảo code',
    })
    ed.current = e
    const layer = typingLayer(sky.current!)
    e.onDidChangeModelContent((ev) => {
      cb.current.onChange(e.getValue())
      const { text = '', rangeLength = 0 } = ev.changes[0] ?? {}
      // Chỉ tính phím gõ tay: dán code, đặt lại bài hay hoàn tác thì thôi. Enter kéo theo thụt dòng nên dài hơn một chữ
      const key = /^\r?\n\s*$/.test(text) ? '\n' : text[0] ?? ''
      if (ev.isFlush || ev.isUndoing || ev.isRedoing || !e.hasTextFocus() || (key !== '\n' && text.length > 2) || (!text && !rangeLength)) return
      playKey(key)
      requestAnimationFrame(() => {
        const at = e.getPosition() && e.getScrolledVisiblePosition(e.getPosition()!)
        if (at) layer.hit({ x: at.left, y: at.top, h: at.height, char: key, erase: !text }, useStore.getState().typing)
      })
    })
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => (cb.current.onSubmit ?? cb.current.onRun)())
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Quote, () => cb.current.onRun())
    // Ctrl+S theo thói quen: code đã tự lưu, chỉ cần chặn hộp thoại của trình duyệt
    e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {})
    // Font tải xong mới đo được đúng độ rộng ký tự
    void document.fonts.ready.then(() => monaco.editor.remeasureFonts())
    return () => {
      layer.stop()
      e.dispose()
      model.dispose()
    }
    // Chỉ dựng lại khi đổi bài; value về sau do chính trình soạn thảo quản lý
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, kind])

  useEffect(() => paintEditor(editorTheme, skin, mode), [editorTheme, skin, mode])
  useEffect(() => {
    void loadFont(codeFont).then(() => {
      ed.current?.updateOptions({ fontFamily: familyOf(codeFont) })
      monaco.editor.remeasureFonts()
    })
  }, [codeFont])
  useEffect(() => ed.current?.updateOptions({ fontSize }), [fontSize])
  useEffect(() => {
    const model = ed.current?.getModel()
    if (!model || !errorLine || errorLine > model.getLineCount()) return
    monaco.editor.setModelMarkers(model, 'run', [{
      severity: monaco.MarkerSeverity.Error, message: 'Lỗi xảy ra ở dòng này', startLineNumber: errorLine, endLineNumber: errorLine,
      startColumn: model.getLineFirstNonWhitespaceColumn(errorLine) || 1, endColumn: model.getLineMaxColumn(errorLine),
    }])
    return () => {
      if (!model.isDisposed()) monaco.editor.setModelMarkers(model, 'run', [])
    }
  }, [errorLine])

  useImperativeHandle(ref, () => ({
    setValue: (code) => {
      const e = ed.current!
      e.executeEdits('reset', [{ range: e.getModel()!.getFullModelRange(), text: code }])
    },
    focus: () => ed.current?.focus(),
    goto: (line) => {
      ed.current?.revealLineInCenterIfOutsideViewport(line)
      ed.current?.setPosition({ lineNumber: line, column: 1 })
      ed.current?.focus()
    },
  }))
  return (
    <div className="relative h-full min-h-[320px] w-full overflow-hidden md:min-h-0">
      <div ref={host} className="absolute inset-0" />
      <canvas ref={sky} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
    </div>
  )
}
