import { useState } from 'react'
import Icon from './Icon.jsx'
import { formatUsd, formatCrypto, formatPercent } from '../lib/format.js'
import '../styles/asset-row.css'

export default function AssetRow({ asset, amount, onClick, showValue = true }) {
  const [logoFailed, setLogoFailed] = useState(false)
  if (!asset) return null

  const change = asset.change24h ?? 0
  const isUp = change >= 0
  const holding = Number.isFinite(amount) && amount > 0 ? amount : 0
  const holdingValue = holding * (asset.price ?? 0)

  return (
    <button
      type="button"
      className={`asset-row${onClick ? ' asset-row--clickable' : ''}`}
      onClick={onClick ? () => onClick(asset.id) : undefined}
    >
      <span className="asset-row__logo">
        {logoFailed || !asset.logo ? (
          <span
            className="asset-row__logo-fallback"
            style={{ background: asset.color || 'var(--panel-2)' }}
          >
            {asset.symbol}
          </span>
        ) : (
          <img
            src={asset.logo}
            alt={`${asset.name} logo`}
            width={32}
            height={32}
            loading="lazy"
            onError={() => setLogoFailed(true)}
          />
        )}
      </span>

      <span className="asset-row__ident">
        <span className="asset-row__name">{asset.name}</span>
        <span className="asset-row__symbol">{asset.symbol}</span>
      </span>

      <span className="asset-row__price">
        <span className="asset-row__price-value">{formatUsd(asset.price ?? 0)}</span>
        <span className={`asset-row__pill ${isUp ? 'asset-row__pill--up' : 'asset-row__pill--down'}`}>
          <Icon name={isUp ? 'arrowUp' : 'arrowDown'} size={11} stroke={2.4} />
          {formatPercent(change)}
        </span>
      </span>

      {holding > 0 && (
        <span className="asset-row__holding">
          {showValue ? (
            <>
              <span className="asset-row__holding-value">{formatUsd(holdingValue)}</span>
              <span className="asset-row__holding-amount">
                {formatCrypto(holding, asset.symbol)}
              </span>
            </>
          ) : (
            <span className="asset-row__holding-value">
              {formatCrypto(holding, asset.symbol)}
            </span>
          )}
        </span>
      )}
    </button>
  )
}
