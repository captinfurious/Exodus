function safeNumber(n) {
  return typeof n === 'number' && Number.isFinite(n) ? n : 0
}

function addThousands(str) {
  const [whole, frac] = str.split('.')
  const sign = whole.startsWith('-') ? '-' : ''
  const digits = sign ? whole.slice(1) : whole
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const signed = sign + grouped
  return frac === undefined ? signed : `${signed}.${frac}`
}

const SUFFIXES = [
  { value: 1e12, suffix: 'T' },
  { value: 1e9, suffix: 'B' },
  { value: 1e6, suffix: 'M' },
  { value: 1e3, suffix: 'K' },
]

function compactParts(n, decimals) {
  const abs = Math.abs(n)
  for (const { value, suffix } of SUFFIXES) {
    if (abs >= value) {
      return { number: n / value, suffix, decimals }
    }
  }
  return { number: n, suffix: '', decimals }
}

export function formatUsd(n, { compact = false } = {}) {
  const value = safeNumber(n)
  if (compact) {
    const { number, suffix, decimals } = compactParts(value, 2)
    const sign = number < 0 ? '-' : ''
    return `${sign}$${Math.abs(number).toFixed(decimals)}${suffix}`
  }
  const sign = value < 0 ? '-' : ''
  const fixed = Math.abs(value).toFixed(2)
  return `${sign}$${addThousands(fixed)}`
}

export function formatCrypto(n, symbol) {
  const value = safeNumber(n)
  const text = Number(value.toPrecision(5)).toString()
  return symbol ? `${text} ${symbol}` : text
}

export function formatPercent(n) {
  const value = safeNumber(n)
  const sign = value > 0 ? '+' : value < 0 ? '-' : ''
  return `${sign}${Math.abs(value).toFixed(2)}%`
}

export function formatCompact(n) {
  const value = safeNumber(n)
  const { number, suffix } = compactParts(value, 1)
  const sign = number < 0 ? '-' : ''
  return `${sign}${Math.abs(number).toFixed(1)}${suffix}`
}

export function shortAddress(addr) {
  if (typeof addr !== 'string' || addr.length === 0) return ''
  if (addr.length <= 10) return addr
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}
