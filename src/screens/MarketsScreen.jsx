import React, { useMemo, useState } from 'react'
import { usePortfolio } from '../state/store.jsx'
import Icon from '../components/Icon.jsx'
import PriceChart from '../components/PriceChart.jsx'
import { formatPercent, formatUsd } from '../lib/format.js'
import '../styles/markets.css'

// Placeholder circulating supply factors for market cap estimates.
const SUPPLY_FACTORS = {
  bitcoin: 19_700_000,
  ethereum: 120_200_000,
  solana: 471_000_000,
  'usd-coin': 32_000_000_000,
  tether: 112_000_000_000,
  'binance-coin': 147_000_000,
  ripple: 57_000_000_000,
  cardano: 35_500_000_000,
  dogecoin: 147_000_000_000,
  avalanche: 410_000_000,
  polkadot: 1_500_000_000,
  chainlink: 620_000_000,
  polygon: 9_900_000_000,
  litecoin: 75_000_000,
  uniswap: 600_000_000,
  cosmos: 390_000_000,
  tron: 86_000_000_000,
  stellar: 30_000_000_000,
  monero: 18_400_000,
  'near-protocol': 1_200_000_000,
}

const DEFAULT_SUPPLY = 1_000_000

function marketCap(asset) {
  return asset.price * (SUPPLY_FACTORS[asset.id] ?? DEFAULT_SUPPLY)
}

function sparklinePoints(asset) {
  const seed = asset.id.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9973, 7)
  const count = 16
  const start = 100
  const end = start * (1 + (asset.change24h ?? 0) / 100)
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const drift = start + (end - start) * t
    const wave = (Math.sin((i + seed) * 1.7) * 0.9 + Math.cos((i * 2 + seed) * 0.9) * 0.6)
    return Math.max(1, drift + wave * Math.sin(Math.PI * t))
  })
}

export default function MarketsScreen({ onNavigate }) {
  const { assets } = usePortfolio()
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('cap')

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    const list = assets
      .map((asset) => ({ asset, cap: marketCap(asset), points: sparklinePoints(asset) }))
      .filter(({ asset }) => !term || asset.name.toLowerCase().includes(term) || asset.symbol.toLowerCase().includes(term))

    const sorters = {
      cap: (a, b) => b.cap - a.cap,
      price: (a, b) => b.asset.price - a.asset.price,
      change: (a, b) => b.asset.change24h - a.asset.change24h,
      name: (a, b) => a.asset.name.localeCompare(b.asset.name),
    }
    return list.sort(sorters[sortBy] || sorters.cap)
  }, [assets, query, sortBy])

  const openAsset = (id) => onNavigate('asset', id)

  return (
    <section className="markets">
      <div className="markets-head">
        <div>
          <h1 className="markets-title">
            <Icon name="market" size={22} />
            Markets
          </h1>
          <p className="markets-subtitle">Live prices across 20 assets · market caps are estimates</p>
        </div>
        <label className="markets-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets"
            aria-label="Search markets"
          />
        </label>
      </div>

      <div className="markets-panel">
        <div className="markets-toolbar">
          <span className="markets-count">{rows.length} assets</span>
          <div className="markets-sorts" role="group" aria-label="Sort markets">
            {[
              ['cap', 'Market Cap'],
              ['price', 'Price'],
              ['change', '24h Change'],
              ['name', 'Name'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`markets-sort${sortBy === key ? ' is-active' : ''}`}
                onClick={() => setSortBy(key)}
              >
                {label}
                {sortBy === key && <Icon name="chevronDown" size={14} />}
              </button>
            ))}
          </div>
        </div>

        <div className="markets-table-wrap">
          <table className="markets-table">
            <thead>
              <tr>
                <th scope="col" className="markets-col-rank">#</th>
                <th scope="col" className="markets-col-asset">Asset</th>
                <th scope="col" className="markets-col-price">Price</th>
                <th scope="col" className="markets-col-change">24h</th>
                <th scope="col" className="markets-col-chart">7D Chart</th>
                <th scope="col" className="markets-col-cap">Market Cap</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ asset, cap, points }, rank) => {
                const up = (asset.change24h ?? 0) >= 0
                return (
                  <tr
                    key={asset.id}
                    className="markets-row"
                    tabIndex={0}
                    onClick={() => openAsset(asset.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        openAsset(asset.id)
                      }
                    }}
                    aria-label={`Open ${asset.name} details`}
                  >
                    <td className="markets-col-rank markets-rank">{rank + 1}</td>
                    <td className="markets-col-asset">
                      <div className="markets-asset">
                        <img className="markets-logo" src={asset.logo} alt="" width={32} height={32} />
                        <div className="markets-names">
                          <span className="markets-name">{asset.name}</span>
                          <span className="markets-symbol">{asset.symbol}</span>
                        </div>
                      </div>
                    </td>
                    <td className="markets-col-price markets-price">{formatUsd(asset.price)}</td>
                    <td className="markets-col-change">
                      <span className={`markets-pill ${up ? 'is-up' : 'is-down'}`}>
                        <Icon name={up ? 'arrowUp' : 'arrowDown'} size={12} />
                        {formatPercent(asset.change24h)}
                      </span>
                    </td>
                    <td className="markets-col-chart">
                      <div className="markets-sparkline">
                        <PriceChart asset={asset} points={points} height={36} />
                      </div>
                    </td>
                    <td className="markets-col-cap markets-cap">{formatUsd(cap, { compact: true })}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="markets-empty">No assets match “{query}”.</div>
          )}
        </div>
      </div>
    </section>
  )
}
