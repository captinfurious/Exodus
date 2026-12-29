import { useMemo, useState } from 'react'
import { usePortfolio } from '../state/store.jsx'
import { getAsset } from '../data/assets.js'
import { formatUsd, formatCrypto } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import '../styles/buy.css'

export default function BuyScreen({ onNavigate, assetId }) {
  const { assets, holdings, cashUsd, buyAsset, sellAsset } = usePortfolio()

  const [selectedId, setSelectedId] = useState(() => {
    if (assetId && getAsset(assetId)) return assetId
    return assets[0]?.id || 'bitcoin'
  })
  const [buyUsd, setBuyUsd] = useState('')
  const [sellAmount, setSellAmount] = useState('')
  const [message, setMessage] = useState(null) // { kind: 'success'|'error', text }

  const selected = useMemo(
    () => assets.find((a) => a.id === selectedId) || assets[0],
    [assets, selectedId],
  )

  const holding = holdings[selectedId] || 0

  const buyEstimate = useMemo(() => {
    const n = parseFloat(buyUsd)
    if (!Number.isFinite(n) || n <= 0 || !selected?.price) return null
    return n / selected.price
  }, [buyUsd, selected])

  const sellUsdEstimate = useMemo(() => {
    const n = parseFloat(sellAmount)
    if (!Number.isFinite(n) || n <= 0 || !selected?.price) return null
    return n * selected.price
  }, [sellAmount, selected])

  const flash = (kind, text) => {
    setMessage({ kind, text })
    setTimeout(() => setMessage(null), 3500)
  }

  const handleBuy = () => {
    const usd = parseFloat(buyUsd)
    if (!Number.isFinite(usd) || usd <= 0) {
      flash('error', 'Enter a valid USD amount')
      return
    }
    const result = buyAsset(selectedId, usd)
    if (!result.ok) {
      flash('error', result.error || 'Buy failed')
      return
    }
    flash('success', `Bought ${formatCrypto(result.amount ?? buyEstimate, selected.symbol)}`)
    setBuyUsd('')
  }

  const handleSell = () => {
    const amount = parseFloat(sellAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      flash('error', 'Enter a valid amount to sell')
      return
    }
    const result = sellAsset(selectedId, amount)
    if (!result.ok) {
      flash('error', result.error || 'Sell failed')
      return
    }
    flash('success', `Sold ${formatCrypto(amount, selected.symbol)}`)
    setSellAmount('')
  }

  const selectAsset = (id) => {
    setSelectedId(id)
    setBuyUsd('')
    setSellAmount('')
    setMessage(null)
  }

  return (
    <section className="buy-screen">
      <div className="buy-head">
        <h2 className="buy-title">Buy &amp; Sell</h2>
        <p className="buy-subtitle">
          Trade crypto using your cash balance
        </p>
      </div>

      <div className="buy-cash-bar">
        <div className="buy-cash-info">
          <Icon name="wallet" size={18} className="buy-cash-icon" />
          <span className="buy-cash-label">Cash balance</span>
          <span className="buy-cash-value">{formatUsd(cashUsd)}</span>
        </div>
        <button
          type="button"
          className="buy-add-money"
          onClick={() => onNavigate?.('add-money')}
        >
          <Icon name="plus" size={16} />
          Add money
        </button>
      </div>

      <div className="buy-asset-picker">
        <span className="buy-picker-label">Asset</span>
        <div className="buy-picker-list">
          {assets.map((asset) => {
            const active = asset.id === selectedId
            return (
              <button
                key={asset.id}
                type="button"
                className={`buy-picker-btn${active ? ' is-active' : ''}`}
                onClick={() => selectAsset(asset.id)}
                title={asset.name}
              >
                <img
                  src={asset.logo}
                  alt={asset.symbol}
                  className="buy-picker-logo"
                />
                <span className="buy-picker-symbol">{asset.symbol}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="buy-selected-asset">
        <img src={selected.logo} alt={selected.symbol} className="buy-asset-logo" />
        <div className="buy-asset-meta">
          <span className="buy-asset-name">{selected.name}</span>
          <span className="buy-asset-price">{formatUsd(selected.price)}</span>
        </div>
        <div className="buy-asset-holding">
          <span className="buy-asset-holding-label">Holdings</span>
          <span className="buy-asset-holding-value">
            {formatCrypto(holding, selected.symbol)}
          </span>
        </div>
      </div>

      <div className="buy-panels">
        <div className="buy-panel">
          <h3 className="buy-panel-title">
            <Icon name="arrowDown" size={16} />
            Buy
          </h3>
          <label className="buy-field">
            <span className="buy-field-label">You pay (USD)</span>
            <div className="buy-input-row">
              <span className="buy-input-prefix">$</span>
              <input
                type="number"
                min="0"
                step="any"
                className="buy-input"
                value={buyUsd}
                onChange={(e) => setBuyUsd(e.target.value)}
                placeholder="0.00"
                inputMode="decimal"
              />
            </div>
          </label>
          <div className="buy-estimate">
            <span className="buy-estimate-label">You receive</span>
            <span className="buy-estimate-value">
              {buyEstimate != null
                ? formatCrypto(buyEstimate, selected.symbol)
                : `0 ${selected.symbol}`}
            </span>
          </div>
          <button type="button" className="buy-action buy-action-primary" onClick={handleBuy}>
            <Icon name="buy" size={16} />
            Buy {selected.symbol}
          </button>
        </div>

        <div className="buy-panel">
          <h3 className="buy-panel-title">
            <Icon name="arrowUp" size={16} />
            Sell
          </h3>
          <label className="buy-field">
            <span className="buy-field-label">
              You sell ({selected.symbol})
            </span>
            <div className="buy-input-row">
              <input
                type="number"
                min="0"
                step="any"
                className="buy-input"
                value={sellAmount}
                onChange={(e) => setSellAmount(e.target.value)}
                placeholder="0.00"
                inputMode="decimal"
              />
              <span className="buy-input-suffix">{selected.symbol}</span>
            </div>
          </label>
          <div className="buy-estimate">
            <span className="buy-estimate-label">You receive</span>
            <span className="buy-estimate-value">
              {sellUsdEstimate != null
                ? formatUsd(sellUsdEstimate)
                : '$0.00'}
            </span>
          </div>
          <button type="button" className="buy-action buy-action-secondary" onClick={handleSell}>
            <Icon name="send" size={16} />
            Sell {selected.symbol}
          </button>
        </div>
      </div>

      {message && (
        <div className={`buy-message is-${message.kind}`} role="status">
          <Icon
            name={message.kind === 'error' ? 'warning' : 'check'}
            size={16}
          />
          {message.text}
        </div>
      )}
    </section>
  )
}
