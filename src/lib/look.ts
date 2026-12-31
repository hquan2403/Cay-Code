/** Font bán trong cửa hàng. Chỉ tải khi có người dùng đến. */
const FONTS: Record<string, { family: string; load: () => Promise<unknown> }> = {
  'ma-cascadia': { family: "'Cascadia Code Variable'", load: () => import('@fontsource-variable/cascadia-code/index.css') },
  'ma-google': { family: "'Google Sans Code Variable'", load: () => import('@fontsource-variable/google-sans-code/index.css') },
  'ma-victor': { family: "'Victor Mono Variable'", load: () => Promise.all([import('@fontsource-variable/victor-mono/index.css'), import('@fontsource-variable/victor-mono/wght-italic.css')]) },
  'ma-space': { family: "'Space Mono'", load: () => Promise.all([import('@fontsource/space-mono/400.css'), import('@fontsource/space-mono/700.css')]) },
  'ma-pixel': { family: "'VT323 To'", load: () => import('../fonts/vt323.css') },
  'chu-lexend': { family: "'Lexend Variable'", load: () => import('@fontsource-variable/lexend/index.css') },
  'chu-nunito': { family: "'Nunito Variable'", load: () => import('@fontsource-variable/nunito/index.css') },
  'chu-literata': { family: "'Literata Variable'", load: () => import('@fontsource-variable/literata/index.css') },
  'chu-playpen': { family: "'Playpen Sans Variable'", load: () => import('@fontsource-variable/playpen-sans/index.css') },
}
const MONO = "'JetBrains Mono Variable', ui-monospace, monospace"
const SANS = "'Be Vietnam Pro', system-ui, sans-serif"

export const familyOf = (id: string) => {
  const base = id.startsWith('ma-') ? MONO : SANS
  return FONTS[id] ? `${FONTS[id].family}, ${base}` : base
}
/** Tải xong mới trả về, để trình soạn thảo đo đúng độ rộng chữ */
export async function loadFont(id: string) {
  const f = FONTS[id]
  if (!f) return
  await f.load()
  await Promise.all([document.fonts.load(`16px ${f.family}`, 'aệ'), document.fonts.load(`700 16px ${f.family}`, 'aệ')])
}

export function applyLook({ theme, skin, codeFont, pageFont }: { theme: string; skin: string; codeFont: string; pageFont: string }) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.skin = skin
  root.style.setProperty('--mono', familyOf(codeFont))
  root.style.setProperty('--sans', familyOf(pageFont))
  void loadFont(codeFont)
  void loadFont(pageFont)
}

/** Đọc màu của một chủ đề mà không cần đổi cả trang */
export function skinColors<K extends string>(skin: string, theme: string, names: K[]) {
  const el = document.createElement('i')
  el.dataset.skin = skin
  el.dataset.theme = theme
  document.body.append(el)
  const css = getComputedStyle(el)
  const out = Object.fromEntries(names.map((n) => [n, css.getPropertyValue(`--${n}`).trim()])) as Record<K, string>
  el.remove()
  return out
}
