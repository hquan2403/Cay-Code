import { hmac } from '@noble/hashes/hmac.js'
import { sha256 } from '@noble/hashes/sha2.js'

/** jsonwebtoken thu nhỏ: HS256, đồng bộ, cùng tên lỗi với thư viện thật. */
const enc = new TextEncoder()
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (s: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))
const signature = (data: string, secret: string) => b64(hmac(sha256, enc.encode(secret), enc.encode(data)))

export class JsonWebTokenError extends Error {
  name = 'JsonWebTokenError'
}
export class TokenExpiredError extends JsonWebTokenError {
  name = 'TokenExpiredError'
}

const UNIT: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400, w: 604800, y: 31557600 }
function seconds(v: string | number) {
  if (typeof v === 'number') return v
  const m = v.match(/^(-?\d+)\s*(ms|[smhdwy])?/)
  if (!m) throw new Error('"expiresIn" should be a number of seconds or string representing a timespan')
  return !m[2] || m[2] === 'ms' ? Math.floor(Number(m[1]) / 1000) : Number(m[1]) * UNIT[m[2]]
}

export function sign(payload: object | string, secret: string, o: { expiresIn?: string | number } = {}) {
  if (!secret) throw new Error('secretOrPrivateKey must have a value')
  const iat = Math.floor(Date.now() / 1000)
  const claims = typeof payload === 'string' ? payload
    : { ...payload, iat, ...(o.expiresIn !== undefined ? { exp: iat + seconds(o.expiresIn) } : {}) }
  const data = [{ alg: 'HS256', typ: 'JWT' }, claims].map((x) => b64(enc.encode(JSON.stringify(x)))).join('.')
  return `${data}.${signature(data, secret)}`
}

export function decode(token: string) {
  try {
    return JSON.parse(unb64(token.split('.')[1]))
  } catch {
    return null
  }
}

export function verify(token: string, secret: string) {
  if (!token) throw new JsonWebTokenError('jwt must be provided')
  const [h, p, s] = token.split('.')
  if (!s) throw new JsonWebTokenError('jwt malformed')
  if (signature(`${h}.${p}`, secret) !== s) throw new JsonWebTokenError('invalid signature')
  const claims = decode(token)
  if (claims?.exp && claims.exp <= Date.now() / 1000) throw new TokenExpiredError('jwt expired')
  return claims
}

export default { sign, verify, decode, JsonWebTokenError, TokenExpiredError }
