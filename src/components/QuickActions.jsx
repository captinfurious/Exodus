import '../styles/quick-actions.css';
import Icon from './Icon.jsx';
import { getAsset } from '../data/assets.js';

export default function QuickActions({ assetId, onNavigate, asset }) {
  const resolved = asset || (assetId ? getAsset(assetId) : undefined);
  const color = resolved?.color || 'var(--accent)';
  const id = resolved?.id || assetId;

  const go = (screen) => {
    if (typeof onNavigate === 'function') onNavigate(screen, id);
  };

  return (
    <div className="quick-actions" aria-label="Asset actions">
      <button
        type="button"
        className="quick-actions__circle"
        style={{ backgroundColor: color }}
        aria-label="Buy"
        onClick={() => go('buy')}
      >
        <Icon name="plus" size={20} stroke={1.8} />
      </button>

      <button
        type="button"
        className="quick-actions__pill"
        style={{ borderColor: color }}
        onClick={() => go('send')}
      >
        <span className="quick-actions__pill-label">Send</span>
      </button>

      <button
        type="button"
        className="quick-actions__pill"
        style={{ borderColor: color }}
        onClick={() => go('receive')}
      >
        <span className="quick-actions__pill-label">Receive</span>
      </button>

      <button
        type="button"
        className="quick-actions__circle"
        style={{ backgroundColor: color }}
        aria-label="Exchange"
        onClick={() => go('swap')}
      >
        <Icon name="swap" size={20} stroke={1.8} />
      </button>
    </div>
  );
}
