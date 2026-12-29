import { Fragment } from 'react'
import Icon from './Icon.jsx'
import { usePortfolio } from '../state/store.jsx'
import { formatUsd } from '../lib/format.js'
import '../styles/sidebar.css'

export default function Sidebar({ active, assetId, onNavigate, onOpenAddMoney }) {
  const { totalUsd } = usePortfolio()

  const tiles = [
    { id: 'portfolio', label: 'Portfolio', icon: 'navPortfolio', onClick: () => onNavigate('portfolio') },
    { id: 'asset', label: 'Wallet', icon: 'navWallet', onClick: () => onNavigate('asset', assetId) },
    { id: 'swap', label: 'Exchange', icon: 'navExchange', onClick: () => onNavigate('swap') },
    { id: 'buy', label: 'Buy', icon: 'navBuy', onClick: () => onNavigate('buy') },
    { id: 'markets', label: 'Markets', icon: 'navMarkets', onClick: () => onNavigate('markets') },
  ]

  return (
    <header className="sidebar">
      <button
        className="sidebar-brand"
        type="button"
        aria-label="Portfolio"
        onClick={() => onNavigate('portfolio')}
      >
        <img src="/assets/exodus-icon.svg" alt="" width="30" height="30" />
        <span className="sidebar-total">{formatUsd(totalUsd)}</span>
      </button>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {tiles.map(({ id, label, icon, onClick }, i) => {
          const isActive = active === id
          return (
            <Fragment key={id}>
              {i === 2 && <span className="sidebar-divider" aria-hidden="true" />}
              <span className="sidebar-nav-item">
                <button
                  className={`sidebar-tile${isActive ? ' is-active' : ''}`}
                  type="button"
                  onClick={onClick}
                  aria-label={label}
                  title={label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon name={icon} size={20} />
                </button>
              </span>
            </Fragment>
          )
        })}
      </nav>

      <div className="sidebar-actions">
        <button className="sidebar-add" type="button" onClick={onOpenAddMoney}>
          Add Money
        </button>
        <button
          className="sidebar-icon-btn"
          type="button"
          aria-label="Lock"
          title="Lock"
          onClick={() => onNavigate('welcome')}
        >
          <Icon name="lock" size={20} />
        </button>
        <button
          className="sidebar-icon-btn"
          type="button"
          aria-label="Activity"
          title="Activity"
          onClick={() => onNavigate('transactions')}
        >
          <Icon name="history" size={20} />
        </button>
        <button
          className="sidebar-icon-btn"
          type="button"
          aria-label="Support"
          title="Support"
          onClick={() => onNavigate('settings')}
        >
          <Icon name="support" size={20} />
        </button>
        <button
          className="sidebar-icon-btn"
          type="button"
          aria-label="Settings"
          title="Settings"
          onClick={() => onNavigate('settings')}
        >
          <Icon name="settings" size={20} />
        </button>
        <button
          className="sidebar-profile"
          type="button"
          aria-label="Profile"
          title="Profile"
          onClick={() => onNavigate('settings')}
        >
          <img src="/assets/exodus-icon.svg" alt="" width="18" height="18" />
        </button>
      </div>
    </header>
  )
}
