import '../styles/quick-actions.css'
import Icon from './Icon.jsx'

const ACTIONS = [
  { id: 'send', label: 'Send', icon: 'send' },
  { id: 'receive', label: 'Receive', icon: 'receive' },
  { id: 'swap', label: 'Swap', icon: 'swap' },
  { id: 'buy', label: 'Buy', icon: 'buy' },
]

export default function QuickActions({ assetId, onNavigate }) {
  return (
    <div className="quick-actions" aria-label="Quick actions">
      {ACTIONS.map(({ id, label, icon }) => (
        <button
          key={id}
          type="button"
          className="quick-action"
          onClick={() => onNavigate(id, assetId)}
        >
          <span className="quick-action__icon">
            <Icon name={icon} size={20} stroke={1.8} />
          </span>
          <span className="quick-action__label">{label}</span>
        </button>
      ))}
    </div>
  )
}
