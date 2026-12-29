import Icon from './Icon.jsx'
import '../styles/sidebar.css'

const NAV_ITEMS = [
  { id: 'portfolio', label: 'Portfolio', icon: 'portfolio' },
  { id: 'assets', label: 'Assets', icon: 'assets' },
  { id: 'markets', label: 'Markets', icon: 'markets' },
  { id: 'swap', label: 'Swap', icon: 'swap' },
  { id: 'buy', label: 'Buy/Sell', icon: 'buy' },
  { id: 'send', label: 'Send', icon: 'send' },
  { id: 'receive', label: 'Receive', icon: 'receive' },
  { id: 'transactions', label: 'Activity', icon: 'transactions' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

export default function Sidebar({ active, onNavigate }) {
  return (
    <aside className="sidebar">
      <button
        className="sidebar-brand"
        type="button"
        aria-label="Exodus home"
        onClick={() => onNavigate('portfolio')}
      >
        <img
          src="/assets/exodus-logo.svg"
          alt="Exodus"
          width="160"
          height="36"
        />
      </button>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, icon }) => {
          const isActive = active === id

          return (
            <button
              className={`sidebar-link${isActive ? ' is-active' : ''}`}
              type="button"
              key={id}
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon name={icon} size={19} />
              <span>{label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <span className="sidebar-fake-badge">Main Wallet</span>
      </div>
    </aside>
  )
}
