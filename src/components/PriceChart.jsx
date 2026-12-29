import { useCallback, useId, useMemo, useState } from 'react'
import { formatUsd } from '../lib/format.js'
import '../styles/price-chart.css'

const DEFAULT_POINTS = 40
const VIRTUAL_WIDTH = 1000

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0
  }
  return h
}

function mulberry32(seed) {
  return function next() {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function derivePoints(asset) {
  const seed =
    (hashString(String(asset.id ?? '')) * 31 + hashString(String(asset.price ?? 0))) | 0
  const rand = mulberry32(seed < 0 ? ~seed : seed)
  const trend = (asset.change24h ?? 0) >= 0 ? 0.10 : -0.10
  const points = []
  let value = 100
  for (let i = 0; i < DEFAULT_POINTS; i++) {
    value += trend + (rand() - 0.5) * 2.6
    if (value < 10) value = 10
    points.push(value)
  }
  return points
}

function xOf(index, count, left, right) {
  if (count === 1) return (VIRTUAL_WIDTH - left - right) / 2 + left
  return left + (index / (count - 1)) * (VIRTUAL_WIDTH - left - right)
}

function smoothPath(points, left, right, top, bottom, domMin, domMax) {
  const n = points.length
  if (n === 0) return ''
  const range = domMax - domMin || 1
  const plotHeight = bottom - top
  const yOf = (value) => bottom - ((value - domMin) / range) * plotHeight
  const clamp = (i) => Math.max(0, Math.min(n - 1, i))
  const y = (i) => yOf(points[clamp(i)])
  const step = xOf(1, n, left, right) - xOf(0, n, left, right)
  let d = `M ${xOf(0, n, left, right)} ${y(0)}`
  for (let i = 0; i < n - 1; i++) {
    const cp1x = xOf(i, n, left, right) + step / 6
    const cp1y = y(i) + (y(i + 2) - y(i)) / 6
    const cp2x = xOf(i + 1, n, left, right) - step / 6
    const cp2y = y(i + 1) - (y(i + 3) - y(i + 1)) / 6
    d += ` C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${xOf(i + 1, n, left, right)} ${y(i + 1)}`
  }
  return d
}

export default function PriceChart({
  asset,
  points,
  height = 220,
  showAxis = false,
  bare = false,
  color,
}) {
  const [hoverIndex, setHoverIndex] = useState(null)
  const gradientId = useId()

  const series = useMemo(() => {
    if (Array.isArray(points) && points.length > 0) {
      return points.filter((value) => Number.isFinite(value))
    }
    if (asset) return derivePoints(asset)
    return null
  }, [points, asset])

  if (!series || series.length === 0) {
    return (
      <div className="price-chart" style={{ height }}>
        <div className="price-chart__empty">No data</div>
      </div>
    )
  }

  const last = series[series.length - 1]
  const up = last >= series[0]
  const lineColor = color ?? asset?.color ?? (up ? 'var(--green)' : 'var(--red)')
  const min = Math.min(...series)
  const max = Math.max(...series)
  const pad = Math.max((max - min) * 0.28, 4)
  const domMin = min - pad
  const domMax = max + pad

  const axis = showAxis && !bare
  const leftPad = bare ? 0 : axis ? 64 : 14
  const rightPad = bare ? 0 : 14
  const topPad = bare ? 0 : 10
  const bottomPad = bare ? 0 : axis ? 26 : 10
  const bottomY = height - bottomPad

  const range = domMax - domMin || 1
  const yOf = (value) =>
    bottomY - ((value - domMin) / range) * (bottomY - topPad)

  const d = smoothPath(series, leftPad, rightPad, topPad, bottomY, domMin, domMax)
  const fillD = `${d} L ${xOf(series.length - 1, series.length, leftPad, rightPad)} ${bottomY} L ${xOf(0, series.length, leftPad, rightPad)} ${bottomY} Z`
  const tooltipLeft =
    hoverIndex !== null
      ? (xOf(hoverIndex, series.length, leftPad, rightPad) / VIRTUAL_WIDTH) * 100
      : null

  const handleMouseMove = useCallback(
    (event) => {
      const svg = event.currentTarget
      const rect = svg.getBoundingClientRect()
      const sx = ((event.clientX - rect.left) / rect.width) * VIRTUAL_WIDTH
      const step = (VIRTUAL_WIDTH - leftPad - rightPad) / (series.length - 1) || 0
      let index = Math.round((sx - leftPad) / step)
      index = Math.max(0, Math.min(series.length - 1, index))
      setHoverIndex(index)
    },
    [series.length, leftPad, rightPad]
  )

  const handleMouseLeave = useCallback(() => setHoverIndex(null), [])

  const hoverProps = bare
    ? {}
    : { onMouseMove: handleMouseMove, onMouseLeave: handleMouseLeave }

  return (
    <div className="price-chart" style={{ height }}>
      <svg
        className="price-chart__svg"
        width="100%"
        height={height}
        viewBox={`0 0 ${VIRTUAL_WIDTH} ${height}`}
        preserveAspectRatio="none"
        {...hoverProps}
      >
        <defs>
          <linearGradient id={`price-chart-grad-${gradientId}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={lineColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          className="price-chart__area"
          d={fillD}
          fill={`url(#price-chart-grad-${gradientId})`}
        />
        <path
          className="price-chart__line"
          d={d}
          fill="none"
          stroke={lineColor}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {!bare && hoverIndex !== null && (
          <circle
            className="price-chart__dot"
            cx={xOf(hoverIndex, series.length, leftPad, rightPad)}
            cy={yOf(series[hoverIndex])}
            r="4"
            fill={lineColor}
            stroke="var(--bg)"
            strokeWidth="2"
          />
        )}
        {axis && (
          <g className="price-chart__axis">
            <text
              x={leftPad - 8}
              y={topPad + 10}
              textAnchor="end"
              fontSize="11"
              fill="var(--text-dim)"
            >
              {formatUsd(max)}
            </text>
            <text
              x={leftPad - 8}
              y={bottomY - 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--text-dim)"
            >
              {formatUsd(min)}
            </text>
          </g>
        )}
      </svg>
      {!bare && hoverIndex !== null && (
        <div
          className="price-chart__tooltip price-chart__tooltip--open"
          style={{ left: `${tooltipLeft}%` }}
        >
          {formatUsd(series[hoverIndex])}
        </div>
      )}
    </div>
  )
}
