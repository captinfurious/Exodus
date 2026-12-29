import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { formatUsd, formatCrypto } from '../lib/format.js'
import { usePortfolio } from '../state/store.jsx'
import { getAsset } from '../data/assets.js'
import '../styles/transactions.css'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'added', label: 'Added' },
  { id: 'trades', label: 'Trades' },
  { id: 'transfers', label: 'Transfers' },
]

const TYPE_META = {
  'add-money': { icon: 'plus', label: 'Added money', group: 'added', tone: 'pos' },
  'add-asset': { icon: 'plus', label: 'Added crypto', group: 'added', tone: 'pos' },
  buy: { icon: 'buy', label: 'Bought', group: 'trades', tone: 'pos' },
  sell: { icon: 'arrowUp', label: 'Sold', group: 'trades', tone: 'neg' },
  swap: { icon: 'swap', label: 'Swapped', group: 'trades', tone: '' },
  send: { icon: 'send', label: 'Sent', group: 'transfers', tone: 'neg' },
  receive: { icon: 'receive', label: 'Received', group: 'transfers', tone: 'pos' },
  reset: { icon: 'refresh', label: 'Portfolio reset', group: 'other', tone: '' },
}

const FALLBACK_META = { icon: 'history', label: 'Activity', group: 'other', tone: '' }

const NEGATIVE_TYPES = new Set(['sell', 'send'])

function metaFor(tx) {
  return TYPE_META[tx.type] || FALLBACK_META
}

function isCashOnly(tx) {
  return tx.type === 'add-money' || tx.type === 'reset'
}

function txAsset(tx) {
  return tx.assetId ? getAsset(tx.assetId) : null
}

function dayLabel(time) {
  const ts = typeof time === 'number' ? time : Date.parse(time)
  if (!Number.isFinite(ts)) return 'Unknown date'
  const date = new Date(ts)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  const now = new Date()
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function clockTime(time) {
  const ts = typeof time === 'number' ? time : Date.parse(time)
  if (!Number.isFinite(ts)) return ''
  return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function txAmountText(tx, symbol) {
  if (isCashOnly(tx)) return null
  if (typeof tx.amount !== 'number' || !Number.isFinite(tx.amount)) return null
  if (!symbol) return null
  const value = NEGATIVE_TYPES.has(tx.type) ? -Math.abs(tx.amount) : tx.amount
  return formatCrypto(value, symbol)
}

function txUsdText(tx) {
  if (typeof tx.usd !== 'number' || !Number.isFinite(tx.usd)) return null
  const value = NEGATIVE_TYPES.has(tx.type) ? -Math.abs(tx.usd) : tx.usd
  return formatUsd(value)
}

function TxRow({ tx }) {
  const meta = metaFor(tx)
  const asset = txAsset(tx)
  const symbol = asset?.symbol || tx.symbol || ''
  const name = asset?.name || symbol || ''
  const amountText = txAmountText(tx, symbol)
  const usdText = txUsdText(tx)
  const timeText = clockTime(tx.time)
  const note = typeof tx.note === 'string' && tx.note ? tx.note : ''

  const amountClass = meta.tone === 'neg' ? 'neg' : meta.tone === 'pos' ? 'pos' : ''

  return (
    <li className="tx-row">
      <span className={`tx-icon ${meta.tone}`}>
        <Icon name={meta.icon} size={16} />
      </span>
      <span className="tx-main">
        <span className="tx-label">{meta.label}</span>
        <span className="tx-sub">
          {[name, note].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="tx-right">
        {amountText && <span className={`tx-amount ${amountClass}`.trim()}>{amountText}</span>}
        {usdText && <span className="tx-usd">{usdText}</span>}
        {timeText && <span className="tx-time">{timeText}</span>}
      </span>
    </li>
  )
}

export default function TransactionsScreen({ onNavigate }) {
  const { transactions } = usePortfolio()
  const [filter, setFilter] = useState('all')
  const txs = Array.isArray(transactions) ? transactions : []

  const filtered = useMemo(
    () => (filter === 'all' ? txs : txs.filter((tx) => (metaFor(tx).group) === filter)),
    [txs, filter],
  )

  const groups = useMemo(() => {
    const map = new Map()
    for (const tx of filtered) {
      const key = dayLabel(tx.time)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(tx)
    }
    return [...map.entries()]
  }, [filtered])

  const emptyLabel = FILTERS.find((f) => f.id === filter)?.label || 'All'
  const emptyTitle = emptyLabel === 'All'
    ? 'No activity yet'
    : `No ${emptyLabel.toLowerCase()} activity yet`

  return (
    <section className="tx-screen">
      <h1 className="tx-title">Activity</h1>

      <div className="tx-tabs" role="tablist" aria-label="Filter activity">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            className={`tx-tab ${filter === f.id ? 'active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="tx-empty">
          <Icon name="history" size={36} />
          <p className="tx-empty-title">{emptyTitle}</p>
          <p className="tx-empty-sub">Actions like swaps, sends and added funds will show up here.</p>
          {typeof onNavigate === 'function' && (
            <button type="button" className="tx-empty-btn" onClick={() => onNavigate('add-money')}>
              <Icon name="plus" size={16} />
              Add money
            </button>
          )}
        </div>
      ) : (
        groups.map(([day, dayTxs]) => (
          <div key={day} className="tx-day">
            <h2 className="tx-day-label">{day}</h2>
            <ul className="tx-list">
              {dayTxs.map((tx) => (
                <TxRow key={tx.id ?? `${tx.type}-${tx.time}`} tx={tx} />
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  )
}
