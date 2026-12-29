import { useEffect, useRef, useState } from 'react'
import { usePortfolio } from '../state/store.jsx'
import Icon from '../components/Icon.jsx'
import { formatCrypto, formatUsd } from '../lib/format.js'
import '../styles/settings.css'

const SETTINGS_KEY = 'exodus-clone-settings-v1'
const DISPLAY_UNITS = ['USD', 'BTC', 'ETH']
const PERSONALIZE_OPTIONS = ['None', 'Midnight', 'Nebula']
const PERSONALIZE_ROWS = [
  { key: 'colors', label: 'Colors', note: 'Tint the app background.' },
  { key: 'textures', label: 'Textures', note: 'Layer a texture over the background.' },
  { key: 'skins', label: 'Skins', note: 'Apply a full visual theme.' },
]
const DEFAULT_SETTINGS = {
  label: 'Main Wallet',
  unit: 'USD',
  hideBalances: false,
  colors: 'None',
  textures: 'None',
  skins: 'None',
  advancedMode: false,
}

function readStoredSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS }
    return {
      label: typeof parsed.label === 'string' ? parsed.label : DEFAULT_SETTINGS.label,
      unit: DISPLAY_UNITS.includes(parsed.unit) ? parsed.unit : DEFAULT_SETTINGS.unit,
      hideBalances: Boolean(parsed.hideBalances),
      colors: PERSONALIZE_OPTIONS.includes(parsed.colors) ? parsed.colors : DEFAULT_SETTINGS.colors,
      textures: PERSONALIZE_OPTIONS.includes(parsed.textures) ? parsed.textures : DEFAULT_SETTINGS.textures,
      skins: PERSONALIZE_OPTIONS.includes(parsed.skins) ? parsed.skins : DEFAULT_SETTINGS.skins,
      advancedMode: Boolean(parsed.advancedMode),
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function storeSettings(next) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  } catch {
    /* storage can be blocked, the choice still holds for this session */
  }
}

function fnv1a(text) {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash >>> 0
}

// Stable wallet address.
function demoAddress() {
  const seed = 'exodus-clone-demo-wallet'
  let out = '1'
  for (let i = 0; i < 5; i += 1) {
    out += fnv1a(`${seed}:${i}`).toString(16).padStart(8, '0')
  }
  return out.slice(0, 40)
}

const WALLET_ADDRESS = demoAddress()

export default function SettingsScreen({ onNavigate }) {
  const { assets, holdings, cashUsd, transactions, totalUsd, resetPortfolio } = usePortfolio()

  const [settings, setSettings] = useState(readStoredSettings)
  const [confirming, setConfirming] = useState(false)
  const [copyState, setCopyState] = useState('idle')
  const [status, setStatus] = useState('')

  const confirmButtonRef = useRef(null)
  const copyTimerRef = useRef(null)

  const { label, unit, hideBalances, advancedMode } = settings

  const update = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    storeSettings(next)
  }

  useEffect(() => {
    if (confirming && confirmButtonRef.current) confirmButtonRef.current.focus()
  }, [confirming])

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  useEffect(() => {
    if (!confirming) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setConfirming(false)
        setStatus('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirming])

  const priceOf = (id) => {
    const asset = assets.find((item) => item.id === id)
    return asset && asset.price > 0 ? asset.price : 0
  }

  const unitPrice = unit === 'BTC' ? priceOf('bitcoin') : unit === 'ETH' ? priceOf('ethereum') : 0

  const formatValue = (usd) => {
    if (hideBalances) return '••••••'
    if (unit === 'USD' || !unitPrice) return formatUsd(usd)
    return formatCrypto(usd / unitPrice, unit)
  }

  const usdOf = (usd) => (hideBalances ? '••••••' : formatUsd(usd))

  const heldCount = Object.values(holdings).filter((amount) => amount > 0).length
  const unitNote = {
    USD: 'Changes how amounts are shown here. The portfolio still keeps USD.',
    BTC: `Shown at market price: 1 BTC = ${usdOf(priceOf('bitcoin'))}`,
    ETH: `Shown at market price: 1 ETH = ${usdOf(priceOf('ethereum'))}`,
  }[unit]

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(WALLET_ADDRESS)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2200)
  }

  const confirmReset = () => {
    try {
      resetPortfolio()
      setConfirming(false)
      setStatus('Portfolio reset. The starting balances are back.')
    } catch {
      setStatus('Reset did not go through. Try again.')
    }
  }

  const copyLabel = copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy'

  return (
    <div className="settings-page">
      <p className="settings-lead">
        Wallet settings. Everything here stays on this device.
      </p>

      <div className="settings-grid">
        <section className="settings-panel" aria-labelledby="settings-wallet-title">
          <header className="settings-panel-head">
            <Icon name="wallet" size={17} className="settings-panel-icon" />
            <h2 className="settings-panel-title" id="settings-wallet-title">
              Wallet
            </h2>
            <span className="settings-panel-meta">{advancedMode ? 'Advanced' : 'Standard'}</span>
          </header>

          <div className="settings-rows">
            <div className="settings-row settings-row--stack">
              <div className="settings-row-main">
                <label className="settings-row-title" htmlFor="settings-wallet-label">
                  Wallet label
                </label>
                <span className="settings-row-note">Name it so you can find it later.</span>
              </div>
              <div className="settings-row-aside">
                <input
                  id="settings-wallet-label"
                  className="settings-input"
                  type="text"
                  maxLength={28}
                  value={label}
                  placeholder="Main Wallet"
                  onChange={(event) => update({ label: event.target.value })}
                />
              </div>
            </div>

            <div className="settings-row settings-row--address">
              <div className="settings-row-head">
                <span className="settings-row-title">Wallet address</span>
                <button type="button" className="settings-btn" onClick={copyAddress}>
                  <Icon name={copyState === 'copied' ? 'check' : 'copy'} size={15} />
                  {copyLabel}
                </button>
              </div>
              <code className="settings-address">{WALLET_ADDRESS}</code>
              <span className="settings-row-note">
                Your wallet address
              </span>
            </div>

            <div className="settings-row">
              <div className="settings-row-main">
                <span className="settings-row-title" id="settings-advanced-label">
                  Advanced Wallet Mode
                </span>
                <span className="settings-row-note">
                  Vertical wallet layout with a menu of advanced features.
                </span>
              </div>
              <div className="settings-row-aside">
                <button
                  type="button"
                  role="switch"
                  className="settings-switch"
                  aria-checked={advancedMode}
                  aria-labelledby="settings-advanced-label"
                  onClick={() => update({ advancedMode: !advancedMode })}
                >
                  <span className="settings-switch-track" aria-hidden="true">
                    <span className="settings-switch-knob" />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {copyState === 'failed' && (
            <p className="settings-hint">Select the address above and copy it by hand.</p>
          )}
        </section>

        <section className="settings-panel" aria-labelledby="settings-personalize-title">
          <header className="settings-panel-head">
            <h2 className="settings-panel-title" id="settings-personalize-title">
              Personalize
            </h2>
          </header>

          <div className="settings-rows">
            {PERSONALIZE_ROWS.map(({ key, label: rowLabel, note }) => (
              <div className="settings-row" key={key}>
                <div className="settings-row-main">
                  <label className="settings-row-title" htmlFor={`settings-${key}`}>
                    {rowLabel}
                  </label>
                  <span className="settings-row-note">{note}</span>
                </div>
                <div className="settings-row-aside">
                  <span className="settings-select-wrap">
                    <select
                      id={`settings-${key}`}
                      className="settings-select"
                      value={settings[key]}
                      onChange={(event) => update({ [key]: event.target.value })}
                    >
                      {PERSONALIZE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevronDown" size={14} className="settings-select-icon" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="settings-panel" aria-labelledby="settings-display-title">
          <header className="settings-panel-head">
            <Icon name="eye" size={17} className="settings-panel-icon" />
            <h2 className="settings-panel-title" id="settings-display-title">
              Display
            </h2>
          </header>

          <div className="settings-rows">
            <div className="settings-row settings-row--stack">
              <div className="settings-row-main">
                <span className="settings-row-title" id="settings-unit-label">
                  Display in
                </span>
                <span className="settings-row-note">{unitNote}</span>
              </div>
              <div className="settings-row-aside">
                <div className="settings-segmented" role="group" aria-labelledby="settings-unit-label">
                  {DISPLAY_UNITS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="settings-segment"
                      aria-pressed={unit === option}
                      onClick={() => update({ unit: option })}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="settings-row">
              <div className="settings-row-main">
                <span className="settings-row-title" id="settings-hide-label">
                  Hide balances
                </span>
                <span className="settings-row-note">Mask the amounts on this screen.</span>
              </div>
              <div className="settings-row-aside">
                <button
                  type="button"
                  role="switch"
                  className="settings-switch"
                  aria-checked={hideBalances}
                  aria-labelledby="settings-hide-label"
                  onClick={() => update({ hideBalances: !hideBalances })}
                >
                  <span className="settings-switch-track" aria-hidden="true">
                    <span className="settings-switch-knob" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="settings-panel settings-panel--wide" aria-labelledby="settings-portfolio-title">
          <header className="settings-panel-head">
            <Icon name="portfolio" size={17} className="settings-panel-icon" />
            <h2 className="settings-panel-title" id="settings-portfolio-title">
              Portfolio
            </h2>
            <span className="settings-panel-meta">Wallet balances</span>
          </header>

          <div className="settings-stats">
            <div className="settings-stat">
              <span className="settings-stat-label">
                <Icon name="portfolio" size={14} />
                Total value
              </span>
              <span className="settings-stat-value">{formatValue(totalUsd)}</span>
              {unit !== 'USD' && <span className="settings-stat-sub">{usdOf(totalUsd)} in USD</span>}
            </div>
            <div className="settings-stat">
              <span className="settings-stat-label">
                <Icon name="wallet" size={14} />
                Cash balance
              </span>
              <span className="settings-stat-value">{formatValue(cashUsd)}</span>
            </div>
            <div className="settings-stat">
              <span className="settings-stat-label">
                <Icon name="assets" size={14} />
                Coins held
              </span>
              <span className="settings-stat-value">{heldCount}</span>
              <span className="settings-stat-sub">
                {heldCount > 0 ? `of ${assets.length} tracked` : 'no coins yet'}
              </span>
            </div>
            <div className="settings-stat">
              <span className="settings-stat-label">
                <Icon name="history" size={14} />
                Activity
              </span>
              <span className="settings-stat-value">{transactions.length}</span>
              <span className="settings-stat-sub">
                {transactions.length > 0 ? 'entries' : 'list is empty'}
              </span>
            </div>
          </div>

          <div className="settings-reset">
            <div className="settings-row-main">
              <span className="settings-row-title">Reset portfolio</span>
              <span className="settings-row-note">
                Puts the starting balances back and clears the activity list.
              </span>
            </div>

            {!confirming && (
              <div className="settings-reset-actions">
                <button
                  type="button"
                  className="settings-btn settings-btn--danger"
                  onClick={() => {
                    setStatus('')
                    setConfirming(true)
                  }}
                >
                  <Icon name="refresh" size={15} />
                  Reset portfolio
                </button>
              </div>
            )}

            {confirming && (
              <div className="settings-confirm">
                <Icon name="warning" size={18} className="settings-confirm-icon" />
                <div className="settings-confirm-body">
                  <h3 className="settings-confirm-title">Reset your portfolio?</h3>
                  <p className="settings-confirm-note">
                    This restores the starting cash and coins and deletes the activity list. It
                    cannot be undone.
                  </p>
                  <div className="settings-confirm-actions">
                    <button type="button" className="settings-btn" onClick={() => setConfirming(false)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      ref={confirmButtonRef}
                      className="settings-btn settings-btn--confirm"
                      onClick={confirmReset}
                    >
                      Reset everything
                    </button>
                  </div>
                </div>
              </div>
            )}

            <p className="settings-status" role="status">
              {status}
            </p>
          </div>
        </section>

        <section className="settings-panel settings-panel--wide" aria-labelledby="settings-about-title">
          <header className="settings-panel-head">
            <h2 className="settings-panel-title" id="settings-about-title">
              About
            </h2>
          </header>

          <div className="settings-rows">
            <div className="settings-row">
              <div className="settings-row-main">
                <span className="settings-row-title">Version</span>
              </div>
              <div className="settings-row-aside">
                <span className="settings-row-note">Version 0.1.0</span>
              </div>
            </div>
            <div className="settings-row">
              <div className="settings-row-main">
                <span className="settings-row-title">Storage</span>
              </div>
              <div className="settings-row-aside">
                <span className="settings-row-note">Stored on this device</span>
              </div>
            </div>
            <div className="settings-row">
              <div className="settings-row-main">
                <span className="settings-row-title">Prices</span>
              </div>
              <div className="settings-row-aside">
                <span className="settings-row-note">Market data</span>
              </div>
            </div>
            <div className="settings-row">
              <div className="settings-row-main">
                <span className="settings-row-title">Network</span>
              </div>
              <div className="settings-row-aside">
                <span className="settings-row-note">No account required.</span>
              </div>
            </div>
          </div>

          <div className="settings-about">
            <p className="settings-about-note">
              Exodus wallet.
            </p>
            <a
              className="settings-link"
              href="https://exodus.com"
              target="_blank"
              rel="noreferrer noopener"
            >
              Learn more at exodus.com
              <Icon name="external" size={14} />
            </a>
          </div>
        </section>
      </div>

      <div className="settings-footer">
        <button type="button" className="settings-btn" onClick={() => onNavigate && onNavigate('portfolio')}>
          <Icon name="chevronLeft" size={15} />
          Back to portfolio
        </button>
      </div>
    </div>
  )
}
