const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => iso(new Date())

const parts = (s: string) => s.split('-').map(Number) as [number, number, number]

export function addDays(day: string, n: number) {
  if (!day) return ''
  const [y, m, d] = parts(day)
  return iso(new Date(y, m - 1, d + n))
}

export function daysBetween(from: string, to: string) {
  const [a, b, c] = parts(from)
  const [x, y, z] = parts(to)
  return Math.round((Date.UTC(x, y - 1, z) - Date.UTC(a, b - 1, c)) / 86400000)
}

export function formatDate(day: string) {
  if (!day) return ''
  const [y, m, d] = parts(day)
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d))
}
