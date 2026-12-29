import { useState } from 'react'
import PriceChart from './PriceChart.jsx'
import { formatUsd, formatCrypto, formatPercent } from '../lib/format.js'
import '../styles/asset-row.css'

const APY_BY_ASSET = { ethereum: '1.8% APY' }
const TREND_POINTS = 30

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0
  }
  return h
}

function mulberry32(seed) {
  let t = seed
  return function rand() {
    t = (t + 0x6d2b79f5) | 0
    let r = Math.imul(t ^ (t >>> 15), t | 1)
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function trendPoints(asset) {
  const seed = hashString(String(asset.id ?? 'asset'))
  const rand = mulberry32(seed < 0 ? ~seed : seed)
  const trend = (asset.change24h ?? 0) >= 0 ? 0.9 : -0.9
  const points = []
  let value = 100
  for (let i = 0; i < TREND_POINTS; i++) {
    value += trend + (rand() - 0.5) * 4
    if (value < 5) value = 5
    points.push(value)
  }
  return points
}

function formatPortfolioPercent(value, totalUsd) {
  if (!Number.isFinite(totalUsd) || totalUsd <= 0) return '—'
  const pct = (value / totalUsd) * 100
  if (!Number.isFinite(pct)) return '—'
  const fixed = pct.toFixed(1)
  const trimmed = fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed
  return `${trimmed}%`
}

export default function AssetRow({ asset, amount, onClick, totalUsd, showBalance = true }) {
  const [logoFailed, setLogoFailed] = useState(false)
  if (!asset) return null

  const change = Number.isFinite(asset.change24h) ? asset.change24h : 0
  const isUp = change >= 0
  const price = Number.isFinite(asset.price) ? asset.price : 0
  const holding = Number.isFinite(amount) && amount > 0 ? amount : 0
  const value = holding * price
  const apy = APY_BY_ASSET[asset.id]

  return (
    <button
      type="button"
      className={`asset-row${onClick ? ' asset-row--clickable' : ''}`}
      onClick={onClick ? () => onClick(asset.id) : undefined}
    >
      <span className="asset-row__ident">
        <span className="asset-row__icon" style={{ background: asset.color || 'var(--panel-2)' }}>
          {logoFailed || !asset.logo ? (
            <span className="asset-row__icon-fallback">{asset.symbol}</span>
          ) : (
            <img
              src={asset.logo}
              alt={`${asset.name} icon`}
              width={22}
              height={22}
              loading="lazy"
              onError={() => setLogoFailed(true)}
            />
          )}
        </span>
        <span className="asset-row__ident-text">
          <span className="asset-row__name">{asset.name}</span>
          <span className="asset-row__symbol">{asset.symbol}</span>
        </span>
      </span>

      <span className="asset-row__cell asset-row__apy">
        {apy ? <span className="asset-row__apy-pill">{apy}</span> : <span className="asset-row__dash">—</span>}
      </span>

      <span className="asset-row__cell asset-row__price">{formatUsd(price)} USD</span>

      <span
        className={`asset-row__cell asset-row__change ${isUp ? 'asset-row__change--up' : 'asset-row__change--down'}`}
      >
        {formatPercent(change)}
      </span>

      <span className="asset-row__cell asset-row__trend">
        <PriceChart
          asset={asset}
          points={trendPoints(asset)}
          height={36}
          showAxis={false}
          bare
          color={asset.color}
        />
      </span>

      <span className="asset-row__cell asset-row__balance">
        {showBalance && holding > 0 ? (
          <span style={{ color: asset.color || 'var(--text)' }}>
            {formatCrypto(holding, asset.symbol)}
          </span>
        ) : (
          <span className="asset-row__dash">—</span>
        )}
      </span>

      <span className="asset-row__cell asset-row__value">{formatUsd(value)}</span>

      <span className="asset-row__cell asset-row__share">
        {formatPortfolioPercent(value, totalUsd)}
      </span>
    </button>
  )
}
