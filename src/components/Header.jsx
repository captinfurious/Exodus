import '../styles/header.css';
import Icon from '../components/Icon.jsx';
import { usePortfolio } from '../state/store.jsx';
import { formatUsd } from '../lib/format.js';

export default function Header({ title = 'Portfolio', onOpenAddMoney }) {
  const portfolio = usePortfolio();
  const rawCash = portfolio?.cashUsd;
  const cashUsd = Number.isFinite(rawCash) ? rawCash : 0;
  const formattedCash = formatUsd(cashUsd);

  function handleAddMoney() {
    if (typeof onOpenAddMoney !== 'function') return;
    onOpenAddMoney();
  }

  return (
    <header className="ex-header">
      <div className="ex-header__title-group">
        <h1 className="ex-header__title">{title}</h1>
      </div>

      <div className="ex-header__actions">
        <div
          className="ex-header__cash-chip"
          aria-label={`USD cash balance: ${formattedCash}`}
          title="Available USD cash balance"
        >
          <span className="ex-header__cash-icon" aria-hidden="true">
            <Icon name="wallet" size={16} stroke={1.8} />
          </span>
          <span className="ex-header__cash-label">Cash</span>
          <span className="ex-header__cash-value">{formattedCash}</span>
        </div>

        <button
          type="button"
          className="ex-header__add-btn"
          onClick={handleAddMoney}
        >
          <Icon name="plus" size={16} stroke={2.2} className="ex-header__add-icon" />
          <span>Add Money</span>
        </button>
      </div>
    </header>
  );
}
