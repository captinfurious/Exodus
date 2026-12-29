import { useEffect, useMemo, useState } from 'react'
import { usePortfolio } from '../state/store.jsx'
import { DEFAULT_ASSET } from '../data/assets.js'
import { formatCrypto, formatUsd, shortAddress } from '../lib/format.js'
import Icon from '../components/Icon.jsx'
import '../styles/send.css'

function fakeAddressFor(assetId) {
  const hex = '0123456789abcdef'
  let seed = 0
  for (const char of assetId || 'exodus') {
    seed = (seed * 31 + char.charCodeAt(0)) % 1000003
  }
  let out = '0x'
  for (let i = 0; i < 40; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    out += hex[seed % hex.length]
  }
  return out
}

export default function SendScreen({ onNavigate, assetId }) {
  const { assets, holdings, send } = usePortfolio()

  const initialAssetId = assetId || DEFAULT_ASSET
  const [selectedId, setSelectedId] = useState(initialAssetId)
  const [amount, setAmount] = useState('')
  const [address, setAddress] = useState(() => fakeAddressFor(initialAssetId))
  const [status, setStatus] = useState({ kind: 'idle', message: '' })

  useEffect(() => {
    if (!assetId) return
    setSelectedId(assetId)
    setAddress(fakeAddressFor(assetId))
    setStatus({ kind: 'idle', message: '' })
  }, [assetId])

  const asset = useMemo(
    () => assets.find((item) => item.id === selectedId) || assets[0],
    [assets, selectedId],
  )

  const available = Number.isFinite(holdings[asset.id]) ? holdings[asset.id] : 0
  const availableUsd = available * (asset.price || 0)

  const handleAssetChange = (event) => {
    const nextId = event.target.value
    setSelectedId(nextId)
    setAddress(fakeAddressFor(nextId))
    setStatus({ kind: 'idle', message: '' })
  }

  const handleMax = () => {
    if (available <= 0) return
    setAmount(String(available))
    setStatus({ kind: 'idle', message: '' })
  }

  const handleSend = () => {
    const value = Number(amount)

    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setStatus({ kind: 'error', message: 'Enter a valid amount greater than zero.' })
      return
    }

    if (!address.trim()) {
      setStatus({ kind: 'error', message: 'Enter a recipient address.' })
      return
    }

    const result = send(asset.id, value, address.trim())

    if (result?.ok) {
      setStatus({
        kind: 'success',
        message: `Sent ${formatCrypto(value, asset.symbol)} to ${shortAddress(address.trim())}.`,
      })
      setAmount('')
      return
    }

    setStatus({
      kind: 'error',
      message: result?.error || 'The send failed. Check the amount and try again.',
    })
  }

  return (
    <section className="send-screen">
      <header className="send-head">
        <div className="send-head-icon">
          <Icon name="send" size={22} />
        </div>
        <div>
          <h2 className="send-title">Send</h2>
          <p className="send-subtitle">Transfer crypto from your wallet</p>
        </div>
      </header>

      <div className="send-card">
        <div className="send-field">
          <label className="send-label" htmlFor="send-asset">
            Asset
          </label>
          <div className="send-select-wrap">
            <img className="send-asset-logo" src={asset.logo} alt="" />
            <select
              id="send-asset"
              className="send-select"
              value={asset.id}
              onChange={handleAssetChange}
            >
              {assets.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.symbol})
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={18} className="send-select-icon" />
          </div>
        </div>

        <div className="send-balance">
          <span className="send-balance-label">Available</span>
          <span className="send-balance-value">{formatCrypto(available, asset.symbol)}</span>
          <span className="send-balance-usd">{formatUsd(availableUsd)}</span>
        </div>

        <div className="send-field">
          <label className="send-label" htmlFor="send-amount">
            Amount
          </label>
          <div className="send-amount">
            <input
              id="send-amount"
              className="send-input"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value)
                setStatus({ kind: 'idle', message: '' })
              }}
              autoComplete="off"
              spellCheck={false}
            />
            <span className="send-amount-symbol">{asset.symbol}</span>
            <button type="button" className="send-max" onClick={handleMax} disabled={available <= 0}>
              Max
            </button>
          </div>
        </div>

        <div className="send-field">
          <label className="send-label" htmlFor="send-address">
            Recipient address
          </label>
          <input
            id="send-address"
            className="send-input send-input-address"
            type="text"
            value={address}
            onChange={(event) => {
              setAddress(event.target.value)
              setStatus({ kind: 'idle', message: '' })
            }}
            placeholder="0x..."
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <button type="button" className="send-submit" onClick={handleSend}>
          <Icon name="send" size={18} />
          <span>Send</span>
        </button>

        {status.kind !== 'idle' && (
          <div className={`send-result is-${status.kind}`} role="status">
            <Icon name={status.kind === 'success' ? 'check' : 'warning'} size={18} />
            <span>{status.message}</span>
          </div>
        )}
      </div>

      <p className="send-hint">
        Double-check the address before sending.{' '}
        <button type="button" className="send-link" onClick={() => onNavigate?.('transactions')}>
          View activity
        </button>
      </p>
    </section>
  )
}
