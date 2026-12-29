import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { usePortfolio } from '../state/store.jsx'
import { DEFAULT_ASSET, getAsset } from '../data/assets.js'
import { formatUsd, formatCrypto } from '../lib/format.js'
import '../styles/add-money.css'

const CASH_PRESETS = [100, 1000, 10000, 100000]
const CRYPTO_USD_TIERS = [100, 1000, 10000, 100000]
const SUCCESS_DELAY_MS = 700

function sanitizeAmount(value) {
  const cleaned = String(value).replace(/,/g, '').replace(/[^\d.]/g, '')
  const parts = cleaned.split('.')
  if (parts.length <= 1) return cleaned
  return `${parts[0]}.${parts.slice(1).join('')}`
}

function roundToSignificant(value, digits = 3) {
  if (!Number.isFinite(value) || value <= 0) return 0
  const magnitude = Math.floor(Math.log10(value))
  const decimals = Math.min(6, Math.max(0, digits - 1 - magnitude))
  return Number(value.toFixed(decimals))
}

function getCryptoPresets(asset) {
  if (!asset || !Number.isFinite(asset.price) || asset.price <= 0) return []
  const seen = new Set()
  const presets = []
  for (const usd of CRYPTO_USD_TIERS) {
    const amount = roundToSignificant(usd / asset.price, 3)
    if (amount <= 0 || seen.has(amount)) continue
    seen.add(amount)
    presets.push({ amount, usd })
  }
  return presets
}

function isValidAmount(raw) {
  if (!raw || raw === '.') return false
  const n = Number(raw)
  return Number.isFinite(n) && n > 0
}

export default function AddMoneyMenu({ open, onClose }) {
  const { assets = [], cashUsd = 0, totalUsd = 0, addFakeMoney, addFakeAsset } = usePortfolio()
  const [mode, setMode] = useState('cash')
  const [amount, setAmount] = useState('')
  const [assetId, setAssetId] = useState(DEFAULT_ASSET)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const closeTimer = useRef(null)
  const dialogRef = useRef(null)

  const asset = getAsset(assetId) || getAsset(DEFAULT_ASSET) || assets[0]
  const symbol = asset?.symbol || ''
  const selectedAsset = useMemo(
    () => assets.find((item) => item.id === assetId) || asset,
    [assets, assetId, asset],
  )

  const cryptoPresets = useMemo(() => getCryptoPresets(selectedAsset), [selectedAsset])
  const activePresets = mode === 'cash' ? CASH_PRESETS : cryptoPresets.map((p) => p.amount)
  const numericAmount = isValidAmount(amount) ? Number(amount) : NaN

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])

  const requestClose = useCallback(() => {
    clearCloseTimer()
    onClose?.()
  }, [clearCloseTimer, onClose])

  useEffect(() => {
    if (!open) return undefined
    setMode('cash')
    setAmount('')
    setAssetId(DEFAULT_ASSET)
    setError('')
    setSuccess(null)
    clearCloseTimer()

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        requestClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    const focusTimer = setTimeout(() => dialogRef.current?.focus(), 0)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      clearTimeout(focusTimer)
      clearCloseTimer()
    }
  }, [open, requestClose, clearCloseTimer])

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer])

  if (!open) return null

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) requestClose()
  }

  const switchMode = (nextMode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setAmount('')
    setError('')
  }

  const handleAmountChange = (event) => {
    setAmount(sanitizeAmount(event.target.value))
    if (error) setError('')
  }

  const handlePreset = (value) => {
    setAmount(String(value))
    setError('')
  }

  const handleAssetChange = (event) => {
    setAssetId(event.target.value)
    setAmount('')
    setError('')
  }

  const handleConfirm = (event) => {
    event.preventDefault()
    if (success) return
    if (!isValidAmount(amount)) {
      setError(`Enter an amount greater than 0.`)
      return
    }
    const value = Number(amount)
    if (mode === 'crypto' && !selectedAsset) {
      setError('Select an asset first.')
      return
    }
    const result = mode === 'cash'
      ? addFakeMoney?.(value)
      : addFakeAsset?.(selectedAsset.id, value)

    if (result && result.ok === false) {
      setError(result.error || 'Could not add funds.')
      return
    }

    const message = mode === 'cash'
      ? `${formatUsd(value)} added to your cash balance.`
      : `${formatCrypto(value, symbol)} added to your wallet.`
    setSuccess(message)
    setError('')
    clearCloseTimer()
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null
      onClose?.()
    }, SUCCESS_DELAY_MS)
  }

  const confirmLabel = mode === 'cash'
    ? 'Add USD cash'
    : 'Add crypto'
  const amountPrefix = mode === 'cash' ? '$' : symbol

  return (
    <div
      className="add-money__backdrop"
      onMouseDown={handleBackdropClick}
      role="presentation"
    >
      <div
        className="add-money"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-money-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <header className="add-money__header">
          <div className="add-money__heading">
            <span className="add-money__heading-icon" aria-hidden="true">
              <Icon name="plus" size={18} />
            </span>
            <div>
              <h2 className="add-money__title" id="add-money-title">Add money</h2>
              <p className="add-money__subtitle">Add funds to your wallet</p>
            </div>
          </div>
          <button
            type="button"
            className="add-money__close"
            onClick={requestClose}
            aria-label="Close add money menu"
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="add-money__balances">
          <div className="add-money__balance">
            <span className="add-money__balance-label">Cash balance</span>
            <span className="add-money__balance-value">{formatUsd(cashUsd)}</span>
          </div>
          <div className="add-money__balance">
            <span className="add-money__balance-label">Total portfolio</span>
            <span className="add-money__balance-value">{formatUsd(totalUsd)}</span>
          </div>
        </div>

        {success ? (
          <div className="add-money__success" role="status" aria-live="polite">
            <span className="add-money__success-icon" aria-hidden="true">
              <Icon name="check" size={22} />
            </span>
            <p className="add-money__success-title">Funds added</p>
            <p className="add-money__success-message">{success}</p>
          </div>
        ) : (
          <form className="add-money__body" onSubmit={handleConfirm} noValidate>
            <div className="add-money__tabs" role="tablist" aria-label="Add money mode">
              <button
                type="button"
                role="tab"
                id="add-money-tab-cash"
                aria-selected={mode === 'cash'}
                aria-controls="add-money-panel"
                className={`add-money__tab${mode === 'cash' ? ' is-active' : ''}`}
                onClick={() => switchMode('cash')}
              >
                <Icon name="wallet" size={16} />
                Add USD cash
              </button>
              <button
                type="button"
                role="tab"
                id="add-money-tab-crypto"
                aria-selected={mode === 'crypto'}
                aria-controls="add-money-panel"
                className={`add-money__tab${mode === 'crypto' ? ' is-active' : ''}`}
                onClick={() => switchMode('crypto')}
              >
                <Icon name="plus" size={16} />
                Add crypto
              </button>
            </div>

            <div
              className="add-money__panel"
              id="add-money-panel"
              role="tabpanel"
              aria-labelledby={mode === 'cash' ? 'add-money-tab-cash' : 'add-money-tab-crypto'}
            >
              {mode === 'crypto' && (
                <div className="add-money__field">
                  <label className="add-money__label" htmlFor="add-money-asset">Asset</label>
                  <div className="add-money__select-wrap">
                    {selectedAsset?.logo && (
                      <img
                        className="add-money__asset-logo"
                        src={selectedAsset.logo}
                        alt=""
                        width="24"
                        height="24"
                      />
                    )}
                    <select
                      id="add-money-asset"
                      className="add-money__select"
                      value={selectedAsset?.id || assetId}
                      onChange={handleAssetChange}
                    >
                      {assets.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.symbol})
                        </option>
                      ))}
                    </select>
                    <span className="add-money__select-chevron" aria-hidden="true">
                      <Icon name="chevronDown" size={16} />
                    </span>
                  </div>
                </div>
              )}

              <div className="add-money__field">
                <label className="add-money__label" htmlFor="add-money-amount">
                  Amount {mode === 'crypto' && selectedAsset ? `in ${symbol}` : 'in USD'}
                </label>
                <div className={`add-money__input-wrap${error ? ' has-error' : ''}`}>
                  <span className="add-money__prefix">{amountPrefix}</span>
                  <input
                    id="add-money-amount"
                    className="add-money__input"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    value={amount}
                    onChange={handleAmountChange}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'add-money-error' : undefined}
                  />
                </div>
                {error && (
                  <p className="add-money__error" id="add-money-error" role="alert">
                    <Icon name="warning" size={14} />
                    {error}
                  </p>
                )}
              </div>

              <div className="add-money__field">
                <span className="add-money__label">
                  {mode === 'cash' ? 'Quick amounts' : `Quick amounts (${symbol})`}
                </span>
                <div className="add-money__presets">
                  {activePresets.map((value) => {
                    const isActive = Number.isFinite(numericAmount) && numericAmount === value
                    return (
                      <button
                        key={`${mode}-${value}`}
                        type="button"
                        className={`add-money__preset${isActive ? ' is-active' : ''}`}
                        onClick={() => handlePreset(value)}
                      >
                        {mode === 'cash' ? formatUsd(value) : formatCrypto(value, symbol)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {mode === 'crypto' && selectedAsset && (
                <p className="add-money__hint">
                  Presets are based on {formatUsd(selectedAsset.price)} per {symbol}.
                </p>
              )}

              <button type="submit" className="add-money__confirm">
                <Icon name="plus" size={16} />
                {confirmLabel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
