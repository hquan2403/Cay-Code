import { Link } from 'react-router'

export default function NotFound() {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
      <p className="font-mono text-7xl font-extrabold text-brand">404</p>
      <h1 className="text-2xl font-extrabold">Trang này không tồn tại</h1>
      <p className="text-mute">Có thể đường dẫn đã đổi hoặc bị gõ nhầm.</p>
      <Link to="/" className="btn btn-brand mt-2">Về trang chủ</Link>
    </div>
  )
}
