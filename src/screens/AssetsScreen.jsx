import { useMemo, useState } from 'react'
import { usePortfolio } from '../state/store.jsx'
import AssetRow from '../components/AssetRow.jsx'
import Icon from '../components/Icon.jsx'
import '../styles/assets.css'

const SORT_OPTIONS = [
  { id: 'value', label: 'Value' },
  { id: 'price', label: 'Price' },
  { id: 'change', label: '24h Change' },
]

function holdingValue(asset, holdings) {
  const amount = holdings[asset.id] || 0
  const value = amount * asset.price
  return Number.isFinite(value) ? value : 0
}

function sortValue(asset, holdings, sort) {
  if (sort === 'value') return holdingValue(asset, holdings)
  if (sort === 'price') return asset.price ?? 0
  return asset.change24h ?? 0
}

export default function AssetsScreen({ onNavigate }) {
  const { assets, holdings } = usePortfolio()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('value')
  const [direction, setDirection] = useState('desc')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = assets.filter((asset) => {
      if (!q) return true
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.symbol.toLowerCase().includes(q) ||
        asset.id.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      const diff = sortValue(a, holdings, sort) - sortValue(b, holdings, sort)
      if (diff !== 0) return direction === 'asc' ? diff : -diff
      return a.name.localeCompare(b.name)
    })
  }, [assets, holdings, query, sort, direction])

  const handleSort = (id) => {
    if (id === sort) {
      setDirection((d) => (d === 'desc' ? 'asc' : 'desc'))
      return
    }
    setSort(id)
    setDirection('desc')
  }

  const clearQuery = () => setQuery('')

  return (
    <section className="assets-screen">
      <div className="assets-head">
        <div>
          <h2 className="assets-title">Assets</h2>
          <p className="assets-subtitle">
            {assets.length} assets · track prices and your holdings
          </p>
        </div>
      </div>

      <div className="assets-toolbar">
        <label className="assets-search">
          <Icon name="search" size={18} className="assets-search-icon" />
          <input
            className="assets-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets by name or symbol"
            aria-label="Search assets"
            spellCheck={false}
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              className="assets-search-clear"
              onClick={clearQuery}
              aria-label="Clear search"
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </label>

        <div className="assets-sort" role="group" aria-label="Sort assets">
          <span className="assets-sort-label">Sort by</span>
          <div className="assets-sort-buttons">
            {SORT_OPTIONS.map((option) => {
              const active = sort === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`assets-sort-btn${active ? ' is-active' : ''}`}
                  onClick={() => handleSort(option.id)}
                  aria-pressed={active}
                  title={
                    active
                      ? `Sorted ${direction === 'asc' ? 'ascending' : 'descending'}`
                      : `Sort by ${option.label}`
                  }
                >
                  <span>{option.label}</span>
                  {active && (
                    <Icon
                      name={direction === 'asc' ? 'arrowUp' : 'arrowDown'}
                      size={14}
                      className="assets-sort-arrow"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="assets-list">
          {filtered.map((asset) => (
            <AssetRow
              key={asset.id}
              asset={asset}
              amount={holdings[asset.id] || 0}
              showValue
              onClick={() => onNavigate?.('asset', asset.id)}
            />
          ))}
        </div>
      ) : (
        <div className="assets-empty">
          <div className="assets-empty-icon">
            <Icon name="search" size={26} />
          </div>
          <h3 className="assets-empty-title">No assets found</h3>
          <p className="assets-empty-text">
            Nothing matches “{query.trim()}”. Try another name or symbol.
          </p>
          <button type="button" className="assets-empty-btn" onClick={clearQuery}>
            Clear search
          </button>
        </div>
      )}
    </section>
  )
}
