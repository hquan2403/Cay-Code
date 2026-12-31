import type { ReactNode } from 'react'
import { trackById, unitById } from '../content/index.ts'

/** Tranh minh họa thành phẩm của từng dự án. Đặt trong phần tử có lớp `group` để có chuyển động khi rê chuột. */
const move = 'transition-transform duration-500 ease-out [transform-box:fill-box]'
const T = ({ x, y, s = 9, c = '#2a2622', w = 600, a, mono, children }: { x: number; y: number; s?: number; c?: string; w?: number; a?: 'middle' | 'end'; mono?: boolean; children: ReactNode }) => (
  <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} fontFamily={mono ? 'var(--font-mono)' : 'var(--font-sans)'}>{children}</text>
)

const SEATS = ['ooxxooooo', 'oxxoooxxo', 'ooosssoox', 'xooooooxo']
const TILE: Record<number, string> = { 2: '#f3e7d8', 4: '#efdcbb', 8: '#f5b277', 16: '#f79560', 32: '#f67d5f', 64: '#f35e37', 256: '#eccb5c', 2048: '#e8b923' }
const BOARD = [[2048, 256, 8, 2], [64, 32, 4, 0], [16, 4, 0, 0], [2, 0, 0, 2]]

const MAZE = ['....##.......', '.#....####...', '.#.##.#....#.', '...##.##.#...', '.#.##....#.#.', '.#....##...#.', '...#.....#...']

const ART: Record<string, { bg: string; art: ReactNode }> = {
  'da-chi-tieu': {
    bg: '#f2d024',
    art: (
      <>
        <rect x="42" y="26" width="138" height="170" rx="10" fill="#fff" />
        <T x={56} y={48} c="#6d6459">Đã chi</T><T x={56} y={68} s={18} w={800}>1.245.000đ</T>
        {[['Tiền nhà', '900.000', '#3f8fe0'], ['Ăn trưa', '45.000', '#f0661a'], ['Xe buýt', '200.000', '#2f9d58'], ['Cà phê', '100.000', '#f0661a']].map(([a, b, c], i) => (
          <g key={a}><circle cx="61" cy={90 + i * 23} r="5" fill={c} /><T x={73} y={93 + i * 23}>{a}</T><T x={168} y={93 + i * 23} a="end" w={700}>{b}</T></g>
        ))}
        <rect x="194" y="46" width="92" height="104" rx="10" fill="#2a2622" />
        {[62, 34, 48, 20].map((h, i) => <rect key={i} x={207 + i * 18} y={138 - h} width="12" height={h} rx="2" fill={['#3f8fe0', '#f0661a', '#2f9d58', '#f2d024'][i]} className={`${move} origin-bottom ${i % 2 ? 'group-hover:scale-y-[1.35]' : 'group-hover:scale-y-75'}`} />)}
      </>
    ),
  },
  'da-markdown': {
    bg: '#3b4a8c',
    art: (
      <>
        <rect x="30" y="28" width="126" height="170" rx="10" fill="#1c2142" />
        {[['# Nhật ký', '#ffc46b'], ['Hôm nay **vui**', '#dfe3ff'], ['và *hơi mệt*.', '#dfe3ff'], ['', ''], ['- Học regex', '#8fd6a5'], ['- Chặn XSS', '#8fd6a5'], ['', ''], ['`npm start`', '#ff9d8a']].map(([t, c], i) => <T key={i} x={42} y={50 + i * 16} c={c} w={500} mono>{t}</T>)}
        <g className={`${move} group-hover:-translate-x-2`}>
          <rect x="166" y="28" width="126" height="170" rx="10" fill="#fff" />
          <T x={180} y={56} s={17} w={800}>Nhật ký</T><T x={180} y={76} w={400}>Hôm nay <tspan fontWeight="800">vui</tspan></T><T x={180} y={90} w={400}>và <tspan fontStyle="italic">hơi mệt</tspan>.</T>
          <circle cx="184" cy="110" r="2" fill="#2a2622" /><T x={191} y={113} w={400}>Học regex</T><circle cx="184" cy="126" r="2" fill="#2a2622" /><T x={191} y={129} w={400}>Chặn XSS</T>
          <rect x="178" y="142" width="62" height="17" rx="4" fill="#e8e4dd" /><T x={184} y={154} w={500} mono>npm start</T>
        </g>
      </>
    ),
  },
  'da-dat-ve': {
    bg: '#3a1746',
    art: (
      <>
        <path d="M70 34Q160 18 250 34L232 58Q160 46 88 58z" fill="#ffe9c9" /><path d="M88 58Q160 46 232 58L290 180H30z" fill="#ffe9c9" opacity=".09" />
        {SEATS.flatMap((row, r) => [...row].map((k, c) => (
          <path key={`${r}${c}`} d={`M${72 + c * 20} ${78 + r * 21}h14v9a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z`} fill={k === 's' ? '#ff7a2f' : k === 'x' ? '#5d3a6b' : '#e9c8f2'} className={k === 's' ? `${move} group-hover:-translate-y-1.5` : ''} />
        )))}
      </>
    ),
  },
  'da-2048': {
    bg: '#8d7b6b',
    art: BOARD.flatMap((row, r) => row.map((n, c) => {
      const x = 84 + c * 39
      const y = 14 + r * 39
      return (
        <g key={`${r}${c}`}>
          <rect x={x} y={y} width="35" height="35" rx="5" fill="#a39282" />
          {n > 0 && <g className={`${move} origin-center ${n > 32 ? 'group-hover:scale-115' : ''}`}><rect x={x} y={y} width="35" height="35" rx="5" fill={TILE[n]} /><T x={x + 17.5} y={y + (n > 999 ? 21.5 : 23)} s={n > 999 ? 12 : n > 99 ? 14 : 16} w={800} a="middle" c={n > 4 && n !== 2048 && n !== 256 ? '#3d1204' : '#40362c'}>{n}</T></g>}
        </g>
      )
    })),
  },
  'da-cua-hang': {
    bg: '#a9dde3',
    art: (
      <>
        {[['Đèn bàn', '320.000đ'], ['Ghế gỗ', '890.000đ'], ['Cốc sứ', '75.000đ']].map(([a, b], i) => (
          <g key={a} className={`${move} ${['group-hover:-translate-y-1', 'group-hover:-translate-y-3', 'group-hover:-translate-y-2'][i]}`}>
            <rect x={28 + i * 90} y="50" width="82" height="112" rx="9" fill="#fff" /><rect x={35 + i * 90} y="57" width="68" height="62" rx="5" fill={['#ffe3a8', '#e7d9f5', '#d3ecd7'][i]} />
            <T x={36 + i * 90} y={133}>{a}</T><T x={36 + i * 90} y={149} s={10.5} w={800} c="#c24a08">{b}</T>
          </g>
        ))}
        <g pointerEvents="none">
          <path d="M57 80l10-14h6l10 14z" fill="#f0661a" /><path d="M70 80v26m-10 2h20" stroke="#4a3b2c" strokeWidth="3" strokeLinecap="round" />
          <path d="M149 66v22h22V66m-22 22-3 22m25-22 3 22m-25-36h22" stroke="#7a4d9c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M237 74h24v24a7 7 0 0 1-7 7h-10a7 7 0 0 1-7-7z" fill="#2f9d58" /><path d="M261 80h4a6 6 0 0 1 0 13h-4" stroke="#2f9d58" strokeWidth="3.5" fill="none" />
        </g>
        <rect x="28" y="20" width="176" height="20" rx="10" fill="#fff" /><T x={41} y={33.5} c="#6d6459" w={500}>Tìm sản phẩm</T>
        <rect x="214" y="20" width="76" height="20" rx="10" fill="#17434a" /><T x={252} y={33.5} c="#fff" a="middle">Giỏ hàng (3)</T>
      </>
    ),
  },
  'da-rut-gon': {
    bg: '#1d5b3c',
    art: (
      <>
        <T x={160} y={42} a="middle" c="#a7d8ba" w={500} mono s={8.5}>https://shop.vn/khuyen-mai/tet?nguon=fb&amp;ma=88</T>
        <path d="M160 52v20m-6-6 6 7 6-7" stroke="#a7d8ba" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" className={`${move} group-hover:translate-y-1`} />
        <rect x="74" y="80" width="172" height="40" rx="20" fill="#fff" /><T x={160} y={106} a="middle" s={18} w={800} c="#1d5b3c" mono>ngan.vn/tet</T>
        {[14, 22, 17, 30, 26, 38, 33, 46].map((h, i) => <rect key={i} x={74 + i * 22} y={182 - h} width="16" height={h} fill="#56c271" className={`${move} origin-bottom group-hover:scale-y-[1.2]`} style={{ transitionDelay: `${i * 35}ms` }} />)}
      </>
    ),
  },
  'da-bang-tin': {
    bg: '#ff7a2f',
    art: (
      <>
        <rect x="22" y="38" width="132" height="150" rx="10" fill="#211c19" />
        {[['POST', '/api/login', '200'], ['GET', '/api/posts', '200'], ['POST', '/api/posts', '201'], ['PUT', '/like', '200'], ['DELETE', '/posts/7', '403']].map(([m, u, s], i) => (
          <g key={i}><T x={33} y={61 + i * 20} s={7.5} c="#6cc7e6" mono>{m}</T><T x={65} y={61 + i * 20} s={7.5} c="#f1efec" w={400} mono>{u}</T><T x={143} y={61 + i * 20} s={7.5} a="end" c={s === '403' ? '#ff8a9e' : '#7fdc9b'} mono>{s}</T></g>
        ))}
        <rect x="166" y="22" width="132" height="166" rx="10" fill="#fff" /><T x={178} y={42} s={12} w={800} c="#c24a08">Xóm Code</T>
        {[['lan', 'Vừa deploy xong!', 12], ['minh', 'Ai rảnh review giúp?', 5]].map(([n, t, k], i) => (
          <g key={n}>
            <rect x="174" y={52 + i * 62} width="116" height="54" rx="7" fill="#f6f1ec" /><circle cx="187" cy={65 + i * 62} r="6" fill={i ? '#3f8fe0' : '#2f9d58'} />
            <T x={198} y={68 + i * 62} w={800}>{n}</T><T x={181} y={84 + i * 62} w={400}>{t}</T>
            <path d={`M186 ${99 + i * 62}l-5-5a3.200 3.200 0 0 1 5-4 3.200 3.200 0 0 1 5 4z`} fill="#e5304f" className={`${move} origin-center group-hover:scale-150`} /><T x={196} y={98 + i * 62} s={8} c="#6d6459">{k}</T>
          </g>
        ))}
      </>
    ),
  },
  'da-thanh-toan': {
    bg: '#5b45a8',
    art: (
      <>
        <rect x="26" y="26" width="112" height="172" rx="10" fill="#fff" />
        <T x={38} y={48} c="#6d6459">Đơn #1024</T><T x={38} y={68} s={17} w={800}>350.000đ</T>
        {[['Ví điện tử', '#a78bfa'], ['Thẻ', '#d9d3cb'], ['Chuyển khoản', '#d9d3cb']].map(([a, c], i) => (
          <g key={a}><circle cx="43" cy={89 + i * 19} r="4.5" fill="none" stroke={c} strokeWidth="3" /><T x={54} y={92 + i * 19} w={i ? 500 : 700}>{a}</T></g>
        ))}
        <rect x="38" y="142" width="88" height="22" rx="6" fill="#5b45a8" /><T x={82} y={156.5} c="#fff" a="middle" w={700}>Thanh toán</T>
        <path d="M138 96h26" stroke="#c9bdf2" strokeWidth="3" /><path d="M164 96C190 96 178 60 204 60" stroke="#c9bdf2" strokeWidth="3" strokeDasharray="4 5" fill="none" /><path d="M164 96C190 96 178 132 204 132" stroke="#7fe3a6" strokeWidth="3.5" fill="none" />
        <g><rect x="204" y="38" width="90" height="44" rx="9" fill="#3b2b78" /><T x={216} y={57} c="#cfc4f5">Cổng chính</T><T x={216} y={71} s={8} c="#ff9d9d" w={500}>Hết giờ chờ</T><path d="m277 55 9 9m0-9-9 9" stroke="#ff8a8a" strokeWidth="3" strokeLinecap="round" /></g>
        <g className={`${move} group-hover:-translate-y-1.5`}><rect x="204" y="110" width="90" height="44" rx="9" fill="#fff" /><T x={216} y={129}>Dự phòng</T><T x={216} y={143} s={8} c="#1f7a45" w={700}>Đã nhận tiền</T><path d="m275 131 5 5 8-10" stroke="#2f9d58" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
      </>
    ),
  },
  'da-trien-khai': {
    bg: '#16323f',
    art: (
      <>
        <path d="M46 56h228" stroke="#3d6476" strokeWidth="4" />
        {['Lint, test', 'Build', 'Quét', 'Staging', 'Duyệt'].map((t, i) => (
          <g key={t}>
            <circle cx={46 + i * 57} cy="56" r="13" fill={i < 4 ? '#56c271' : '#f2c14e'} className={`${move} origin-center group-hover:scale-110`} style={{ transitionDelay: `${i * 60}ms` }} />
            {i < 4 ? <path d={`m${40 + i * 57} 56 4.5 4.5 8-9`} stroke="#0d2a18" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M270 50v12m8-12v12" stroke="#4a3500" strokeWidth="3.5" strokeLinecap="round" />}
            <T x={46 + i * 57} y={84} a="middle" c="#cfe2ea">{t}</T>
          </g>
        ))}
        <path d="M0 160q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v40H0z" fill="#2f7f93" />
        <g className={`${move} group-hover:translate-x-3`}>
          {[[96, 134, '#f0605d'], [124, 134, '#f2c14e'], [152, 134, '#56c271'], [110, 119, '#6cc7e6'], [138, 119, '#a78bfa']].map(([x, y, c]) => <path key={`${x}${y}`} d={`M${x} ${y}h26v14h-26zm6.5 3v8m6.5-8v8m6.5-8v8`} fill={c as string} stroke="#16323f" strokeWidth="1.2" />)}
          <path d="M190 122h22v26h-22z" fill="#fff" /><path d="M195 127h12v7h-12z" fill="#16323f" /><path d="M80 148h148l-14 22H94z" fill="#d8402f" />
        </g>
        <path d="M0 170q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v30H0z" fill="#4da3b5" />
      </>
    ),
  },
  'da-anh': {
    bg: '#c3d5ea',
    art: (
      <>
        {[[30, 48, 116, 87, 1], [196, 22, 88, 66, 0], [196, 100, 56, 42, 0], [262, 100, 28, 21, 0]].map(([x, y, w, h, goc]) => (
          <g key={`${x}${y}`} className={goc ? '' : `${move} group-hover:translate-x-1.5`}>
            <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx="6" fill="#fff" />
            <svg x={x} y={y} width={w} height={h} viewBox="0 0 116 87"><path d="M0 0h116v87H0z" fill="#ffcf8a" /><circle cx="82" cy="27" r="12" fill="#fff3d6" /><path d="M0 70 36 30l26 32 16-17 38 36v6H0z" fill="#3b6f9c" /><path d="M0 76q30-13 58-3t58-4v18H0z" fill="#23496b" /></svg>
          </g>
        ))}
        <path d="M156 92h22m-7-7 7 7-7 7" stroke="#23496b" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <T x={88} y={158} a="middle" c="#23496b" mono>4000 × 3000</T>
        <rect x="191" y="156" width="104" height="18" rx="9" fill="#23496b" /><T x={243} y={168} a="middle" c="#fff">3 cỡ, xong</T>
      </>
    ),
  },
  'da-csdl': {
    bg: '#0f6e74',
    art: (
      <>
        <path d="M112 62C140 62 134 48 206 48M112 84C150 84 150 132 206 132" stroke="#8fe0dc" strokeWidth="2.5" fill="none" />
        {[[26, 40, 'bai', ['id', 'nguoi_id', 'noi_dung', 'tao_luc'], ''], [206, 22, 'nguoi', ['id', 'ten_dn'], 'group-hover:-translate-y-1'], [206, 100, 'thich', ['bai_id', 'nguoi_id', 'tao_luc'], 'group-hover:translate-y-1']].map(([x, y, ten, cot, m]) => (
          <g key={ten as string} className={`${move} ${m}`}>
            <rect x={x as number} y={y as number} width="88" height={24 + (cot as string[]).length * 15} rx="6" fill="#fff" /><path d={`M${x} ${(y as number) + 18}v-12a6 6 0 0 1 6-6h76a6 6 0 0 1 6 6v12z`} fill="#f2c14e" />
            <T x={(x as number) + 9} y={(y as number) + 13} w={800} mono>{ten as string}</T>
            {(cot as string[]).map((c, i) => <T key={c} x={(x as number) + 9} y={(y as number) + 31 + i * 15} s={8.5} w={i ? 400 : 700} c={i ? '#544c44' : '#0f6e74'} mono>{c}</T>)}
          </g>
        ))}
        <rect x="26" y="142" width="152" height="22" rx="6" fill="#0a3f43" /><T x={36} y={156.5} c="#c9f3f0" w={500} mono s={8.5}>select count(*) from thich</T>
      </>
    ),
  },
  'da-len-mang': {
    bg: '#e4553a',
    art: (
      <>
        <rect x="24" y="24" width="176" height="136" rx="10" fill="#1e1512" />
        {[['$ ssh deploy@web-1', '#ffb59f'], ['$ systemctl status app', '#ffb59f'], ['● active (running)', '#7fdc9b'], ['$ nginx -t', '#ffb59f'], ['syntax is ok', '#e8dfda'], ['$ certbot --nginx', '#ffb59f'], ['Đã có HTTPS', '#7fdc9b']].map(([t, c], i) => <T key={i} x={36} y={46 + i * 16} c={c} w={500} mono>{t}</T>)}
        <g className={`${move} group-hover:-translate-y-2`}>
          {[0, 1, 2].map((i) => <g key={i}><rect x="216" y={44 + i * 32} width="80" height="27" rx="5" fill="#fff" /><circle cx="229" cy={57.5 + i * 32} r="4" fill={i === 2 ? '#f2c14e' : '#2f9d58'} /><path d={`M242 ${57.5 + i * 32}h42`} stroke="#d9cfc9" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 9" /></g>)}
        </g>
      </>
    ),
  },
  'da-tim-duong': {
    bg: '#25345e',
    art: (
      <>
        {Array.from({ length: 7 }, (_, r) => Array.from({ length: 13 }, (_, c) => {
          const tuong = MAZE[r][c] === '#'
          const loang = !tuong && Math.abs(r - 3) + c < 9
          return <rect key={`${r}-${c}`} x={31 + c * 20} y={21 + r * 20} width="18" height="18" rx="3" fill={tuong ? '#101831' : loang ? '#5f86d8' : '#3c4f85'} />
        }))}
        <path d="M40 90H80V50H140V110H200V70H240V90H280" stroke="#ffd23f" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" className="transition-[stroke-dashoffset] duration-700 [stroke-dashoffset:0] group-hover:[stroke-dashoffset:.35]" />
        <circle cx="40" cy="90" r="8" fill="#56c271" /><circle cx="280" cy="90" r="8" fill="#ff6b5e" />
      </>
    ),
  },
  'da-bang-tinh': {
    bg: '#1f8a4c',
    art: (
      <>
        <rect x="28" y="22" width="264" height="22" rx="6" fill="#fff" /><T x={39} y={36.5} w={800} c="#1f8a4c" mono>C4</T><T x={66} y={36.5} w={500} mono>=SUM(C1:C3)*1.1</T>
        <rect x="28" y="52" width="264" height="140" fill="#fff" />
        {['A', 'B', 'C'].map((c, i) => <g key={c}><rect x={56 + i * 79} y="52" width="78" height="17" fill={i === 2 ? '#bfe5cd' : '#e9efe9'} /><T x={95 + i * 79} y={64} a="middle" c="#4d5a50">{c}</T></g>)}
        {[['Cà phê', '2', '58.000'], ['Bánh mì', '3', '75.000'], ['Nước cam', '1', '35.000'], ['Tổng', '', '184.800']].map((d, r) => (
          <g key={r}><path d={`M28 ${69 + r * 25}h264`} stroke="#d5ddd6" /><T x={42} y={85 + r * 25} a="middle" c="#4d5a50">{r + 1}</T>{d.map((t, i) => <T key={i} x={i ? 126 + i * 79 : 64} y={85 + r * 25} a={i ? 'end' : undefined} w={r === 3 ? 800 : 500}>{t}</T>)}</g>
        ))}
        <rect x="214" y="69" width="78" height="75" fill="#2f7fe0" opacity=".13" className={`${move} origin-bottom group-hover:opacity-40`} />
        <rect x="214" y="144" width="78" height="25" fill="none" stroke="#1f8a4c" strokeWidth="2.5" />
      </>
    ),
  },
  'da-go-phim': {
    bg: '#ffb3c4',
    art: (
      <>
        <T x={160} y={42} a="middle" s={17} w={700}><tspan fill="#1d7a45">Trăm năm </tspan><tspan fill="#c3203f" textDecoration="underline">tr</tspan><tspan fill="#8c5a66">ong cõi</tspan></T>
        <T x={160} y={62} a="middle" c="#6d2f3d">62 từ/phút, đúng 97%</T>
        <rect x="26" y="76" width="268" height="120" rx="12" fill="#5c1f2f" />
        {['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row, r) => [...row].map((k, i) => {
          const x = 35 + i * 25.2 + r * 10
          const bam = k === 'O'
          return <g key={k} className={bam ? `${move} group-hover:translate-y-1` : ''}><rect x={x} y={86 + r * 27} width="22" height="23" rx="5" fill={bam ? '#ffd23f' : '#fff2f5'} /><T x={x + 11} y={101 + r * 27} a="middle" w={700}>{k}</T></g>
        }))}
        <rect x="92" y="167" width="136" height="20" rx="5" fill="#fff2f5" />
      </>
    ),
  },
  'da-dat-lich': {
    bg: '#f4a340',
    art: (
      <>
        <rect x="26" y="24" width="268" height="172" rx="10" fill="#fff" />
        {['T2', 'T3', 'T4', 'T5', 'T6'].map((t, i) => <T key={t} x={85 + i * 45} y={42} a="middle" c="#6d6459">{t}</T>)}
        {['09:00', '10:00', '11:00', '12:00', '13:00'].map((t, i) => <g key={t}><T x={35} y={60 + i * 27} s={8} c="#6d6459" w={500}>{t}</T><path d={`M64 ${50 + i * 27}h222`} stroke="#ece5dc" /></g>)}
        {[[0, 0, 40, '#3f8fe0'], [0, 2, 27, '#2f9d58'], [1, 1, 54, '#e5304f'], [2, 0, 27, '#2f9d58'], [2, 3, 27, '#3f8fe0'], [3, 2, 54, '#e5304f'], [4, 0, 54, '#3f8fe0']].map(([c, r, h, m]) => <rect key={`${c}${r}`} x={65 + (c as number) * 45} y={52 + (r as number) * 27} width="40" height={(h as number) - 4} rx="4" fill={m as string} />)}
        <g className={`${move} group-hover:-translate-y-1.5`}><rect x="200" y="54" width="40" height="23" rx="4" fill="#fff" stroke="#c96a00" strokeWidth="2" strokeDasharray="4 3" /><T x={220} y={69} a="middle" c="#a85500">Trống</T></g>
      </>
    ),
  },
}

/** Dự án chưa có tranh riêng thì dùng tranh chung: cửa sổ code mang màu và huy hiệu của chặng */
function plain(id: string) {
  const { color, badge } = trackById[unitById.get(id)!.track]
  return {
    bg: color,
    art: (
      <>
        <rect x="52" y="30" width="216" height="170" rx="10" fill="#211c19" />
        {['#ff6b5e', '#f2c14e', '#56c271'].map((c, i) => <circle key={c} cx={68 + i * 13} cy="45" r="4" fill={c} />)}
        {[[0, 70], [12, 104], [12, 58], [24, 88], [24, 120], [12, 46], [0, 64]].map(([x, w], i) => <rect key={i} x={68 + x} y={64 + i * 15} width={w} height="6" rx="3" fill={i % 3 === 1 ? color : '#6d6459'} className={`${move} origin-left ${i % 2 ? 'group-hover:scale-x-110' : 'group-hover:scale-x-90'}`} />)}
        <T x={236} y={174} s={40} w={800} c={color} a="middle" mono>{badge}</T>
      </>
    ),
  }
}

export default function ProjectArt({ id, className = '' }: { id: string; className?: string }) {
  const { bg, art } = ART[id] ?? plain(id)
  return <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={`block w-full ${className}`} style={{ background: bg }} aria-hidden>{art}</svg>
}
