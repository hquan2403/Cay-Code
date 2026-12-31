import type { Card, CodeLesson, Kind, Lesson, Question, Unit } from './types.ts'

/**
 * Mỗi file .md trong src/content/<ngôn ngữ> là một chương. Dòng bắt đầu bằng "@@" mở một phần mới:
 *   @@unit <id> | <track> | <giai đoạn> | <tên chương> | <kind mặc định>
 *   @@summary @@goals @@guide @@project @@docs
 *   @@later: chương để dành, nội dung là khi nào nên quay lại học
 *   @@brief: có phần này thì chương là một dự án. Mỗi bài là một bước, tự nối tiếp bước trước cùng kind:
 *            bỏ trống @@starter, @@html, @@server thì lấy của bước trước, còn @@tests và @@types được cộng dồn.
 *   @@lesson <id> | <tên bài> | easy|medium|hard | <phút> [| kind]
 *   @@theory @@task @@starter @@solution @@tests @@types @@html @@server @@input @@setup @@file @@hints
 *   @@quiz <id> | <tên>
 *   @@cards <id> | <tên>: thẻ phỏng vấn, "? câu hỏi", "= câu trả lời", "> câu hỏi tiếp"
 */
const list = (s: string) =>
  s.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim())

function parseQuiz(body: string): Question[] {
  return body
    .split(/^\? /m)
    .slice(1)
    .map((block) => {
      const q: string[] = []
      const options: Question['options'] = []
      let explain = ''
      let fence = false
      for (const line of block.trimEnd().split('\n')) {
        if (line.startsWith('```')) fence = !fence
        if (!fence && /^[-+] /.test(line)) options.push({ text: line.slice(2), correct: line[0] === '+' })
        else if (!fence && line.startsWith('> ')) explain += (explain ? ' ' : '') + line.slice(2)
        else q.push(line)
      }
      return { q: q.join('\n').trim(), options, explain }
    })
}

function parseCards(body: string): Card[] {
  return body
    .split(/^\? /m)
    .slice(1)
    .map((block) => {
      const at = block.search(/^= /m)
      if (at < 0) return { q: block.trim(), a: '', follow: [] }
      const lines = block.slice(at + 2).trimEnd().split('\n')
      return {
        q: block.slice(0, at).trim(),
        a: lines.filter((l) => !l.startsWith('> ')).join('\n').trim(),
        follow: lines.filter((l) => l.startsWith('> ')).map((l) => l.slice(2)),
      }
    })
}

/** Nối các bước của một dự án lại với nhau */
function linkSteps(unit: Unit) {
  const last: Partial<Record<Kind, CodeLesson>> = {}
  for (const l of unit.lessons) {
    if (l.type !== 'code') continue
    const prev = last[l.kind]
    if (prev) {
      l.from = prev.id
      l.starter ||= prev.solution
      l.html ||= prev.html
      l.input ||= prev.input
      l.file ||= prev.file
      l.setup ||= prev.setup
      l.tests = `${prev.tests}\n${l.tests}`
      l.types = [prev.types, l.types].filter(Boolean).join('\n')
    }
    if (l.kind === 'jsx' || l.kind === 'tsx') {
      l.server ||= prev?.server || last.express?.solution || ''
      l.serverFrom = last.express?.id
    }
    last[l.kind] = l
  }
}

export function parseUnit(raw: string): Unit {
  const parts = raw.replace(/\r\n/g, '\n').split(/^@@/m).slice(1)
  let unit!: Unit
  let kind: Kind = 'js'
  let lesson: Lesson | null = null
  // @@setup viết trước bài đầu tiên thì mọi bài trong chương dùng chung
  let setup = ''
  if (!parts[0]?.startsWith('unit ')) throw new Error('File phải bắt đầu bằng dòng @@unit')
  for (const part of parts) {
    const nl = part.indexOf('\n')
    const head = nl < 0 ? part : part.slice(0, nl)
    const body = nl < 0 ? '' : part.slice(nl + 1).replace(/^\n+|\s+$/g, '')
    const [, name = '', rest = ''] = head.match(/^(\w+)\s*(.*)$/) ?? []
    const args = rest.split('|').map((x) => x.trim())
    if (name === 'unit') {
      const [id, track, stage, title, k] = args
      kind = k as Kind
      unit = {
        id, track, stage, title,
        summary: '', goals: [], guide: [], project: '', later: '', brief: [], docs: [], lessons: [],
      }
    } else if (name === 'lesson') {
      const [id, title, difficulty, minutes, k] = args
      lesson = {
        type: 'code', id, title, unitId: unit.id, track: unit.track, index: unit.lessons.length,
        kind: (k as Kind) || kind, difficulty: difficulty as 'easy', minutes: Number(minutes),
        theory: '', task: '', starter: '', solution: '', tests: '', types: '', html: '', server: '', input: '', setup, file: '', hints: [],
      }
      unit.lessons.push(lesson)
    } else if (name === 'quiz') {
      const questions = parseQuiz(body)
      unit.lessons.push({
        type: 'quiz', id: args[0], title: args[1], unitId: unit.id, track: unit.track,
        index: unit.lessons.length, minutes: Math.max(2, questions.length), questions,
      })
    } else if (name === 'cards') {
      const cards = parseCards(body)
      unit.lessons.push({
        type: 'cards', id: args[0], title: args[1], unitId: unit.id, track: unit.track,
        index: unit.lessons.length, minutes: Math.max(3, Math.round(cards.length * 1.5)), cards,
      })
    } else if (name === 'goals' || name === 'guide' || name === 'brief') unit[name] = list(body)
    else if (name === 'summary' || name === 'project' || name === 'later') unit[name] = body
    else if (name === 'docs')
      unit.docs = list(body).map((l) => {
        const [label, url] = l.split(' | ')
        return { label, url }
      })
    else if (name === 'hints' && lesson) (lesson as { hints: string[] }).hints = list(body)
    else if (name === 'setup' && !lesson) setup = body
    else if (lesson && name in lesson) (lesson as unknown as Record<string, string>)[name] = body
    else throw new Error(`Không hiểu phần @@${head.trim()}${lesson ? '' : '. Các phần của bài phải đứng sau một dòng @@lesson'}`)
  }
  if (unit.brief.length) linkSteps(unit)
  return unit
}
