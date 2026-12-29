import { useMemo } from 'react';
import { usePortfolio } from '../state/store.jsx';
import { formatUsd, formatPercent, formatCrypto } from '../lib/format.js';
import PriceTicker from '../components/PriceTicker.jsx';
import PriceChart from '../components/PriceChart.jsx';
import AssetRow from '../components/AssetRow.jsx';
import Icon from '../components/Icon.jsx';
import '../styles/portfolio.css';

const TXN_META = {
  'add-money': { label: 'Added money', icon: 'plus' },
  'add-asset': { label: 'Added crypto', icon: 'plus' },
  buy: { label: 'Bought', icon: 'buy' },
  sell: { label: 'Sold', icon: 'arrowUp' },
  swap: { label: 'Swapped', icon: 'swap' },
  send: { label: 'Sent', icon: 'send' },
  receive: { label: 'Received', icon: 'receive' },
  reset: { label: 'Portfolio reset', icon: 'refresh' },
};

function txnMeta(type) {
  return TXN_META[type] || { label: 'Activity', icon: 'history' };
}

function formatTime(time) {
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  if (diff < 0) return date.toLocaleDateString();
  if (diff < 60 * 1000) return 'Just now';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function txnAmount(txn) {
  if (txn.usd != null && Number.isFinite(Number(txn.usd))) {
    const usd = Number(txn.usd);
    const signed = txn.type === 'send' || txn.type === 'sell' ? -Math.abs(usd) : usd;
    return formatUsd(signed);
  }
  if (txn.amount != null && txn.symbol) {
    const amount = Number(txn.amount);
    const signed = txn.type === 'send' || txn.type === 'sell' ? -Math.abs(amount) : amount;
    return formatCrypto(signed, txn.symbol);
  }
  return '—';
}

export default function PortfolioScreen({ onNavigate, onOpenAddMoney, assetId }) {
  const { assets, holdings, cashUsd, transactions, totalUsd, totalChange24hUsd, totalChange24hPct } =
    usePortfolio();

  const holdingsList = useMemo(() => {
    return assets
      .map((asset) => ({ asset, amount: Number(holdings?.[asset.id]) || 0 }))
      .filter((row) => row.amount > 0)
      .sort((a, b) => b.amount * b.asset.price - a.amount * a.asset.price);
  }, [assets, holdings]);

  const recent = useMemo(() => {
    const list = Array.isArray(transactions) ? transactions : [];
    return list.slice(0, 5);
  }, [transactions]);

  const positive = (totalChange24hPct ?? 0) >= 0;
  const openAddMoney = () => {
    if (typeof onOpenAddMoney === 'function') onOpenAddMoney();
    else if (typeof onNavigate === 'function') onNavigate('add-money');
  };

  return (
    <div className="portfolio">
      <div className="portfolio__ticker">
        <PriceTicker />
      </div>

      <section className="portfolio__hero">
        <div className="portfolio__hero-top">
          <div className="portfolio__balance-block">
            <span className="portfolio__label">Total portfolio value</span>
            <span className="portfolio__balance">{formatUsd(totalUsd)}</span>
            <div className={`portfolio__change ${positive ? 'is-up' : 'is-down'}`}>
              <Icon name={positive ? 'arrowUp' : 'arrowDown'} size={16} />
              <span className="portfolio__change-pct">{formatPercent(totalChange24hPct)}</span>
              <span className="portfolio__change-usd">
                {formatUsd(totalChange24hUsd)} <span className="portfolio__change-window">24h</span>
              </span>
            </div>
          </div>

          <div className="portfolio__hero-actions">
            <div className="portfolio__cash">
              <span className="portfolio__cash-label">Cash balance</span>
              <span className="portfolio__cash-value">{formatUsd(cashUsd)}</span>
            </div>
            <button type="button" className="portfolio__cta" onClick={openAddMoney}>
              <Icon name="plus" size={18} />
              Add money
            </button>
          </div>
        </div>

        <div className="portfolio__chart">
          <PriceChart
            asset={{ id: 'portfolio', change24h: totalChange24hPct, price: totalUsd }}
            height={200}
            points={undefined}
          />
        </div>
      </section>

      <div className="portfolio__grid">
        <section className="portfolio__panel">
          <div className="portfolio__panel-head">
            <h2 className="portfolio__panel-title">Holdings</h2>
            <span className="portfolio__panel-count">
              {holdingsList.length} {holdingsList.length === 1 ? 'asset' : 'assets'}
            </span>
          </div>

          {holdingsList.length > 0 ? (
            <div className="portfolio__holdings">
              {holdingsList.map(({ asset, amount }) => (
                <AssetRow
                  key={asset.id}
                  asset={asset}
                  amount={amount}
                  onClick={(id) => onNavigate('asset', id ?? asset.id)}
                />
              ))}
            </div>
          ) : (
            <div className="portfolio__empty">
              <Icon name="portfolio" size={28} />
              <p className="portfolio__empty-title">No holdings yet</p>
              <p className="portfolio__empty-text">
                Add money or crypto to start tracking your portfolio.
              </p>
              <button type="button" className="portfolio__empty-btn" onClick={openAddMoney}>
                <Icon name="plus" size={16} />
                Add money
              </button>
            </div>
          )}
        </section>

        <section className="portfolio__panel portfolio__panel--activity">
          <div className="portfolio__panel-head">
            <h2 className="portfolio__panel-title">Recent activity</h2>
            <button
              type="button"
              className="portfolio__link"
              onClick={() => onNavigate('transactions')}
            >
              View all
              <Icon name="chevronRight" size={16} />
            </button>
          </div>

          {recent.length > 0 ? (
            <ul className="portfolio__txns">
              {recent.map((txn) => {
                const meta = txnMeta(txn.type);
                return (
                  <li key={txn.id}>
                    <button
                      type="button"
                      className="portfolio__txn"
                      onClick={() => onNavigate('transactions')}
                    >
                      <span className={`portfolio__txn-icon portfolio__txn-icon--${txn.type || 'other'}`}>
                        <Icon name={meta.icon} size={18} />
                      </span>
                      <span className="portfolio__txn-main">
                        <span className="portfolio__txn-label">{meta.label}</span>
                        <span className="portfolio__txn-sub">
                          {txn.note || txn.symbol || formatTime(txn.time)}
                          {txn.note && txn.time ? ` · ${formatTime(txn.time)}` : ''}
                        </span>
                      </span>
                      <span className="portfolio__txn-amount">{txnAmount(txn)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="portfolio__empty portfolio__empty--sm">
              <Icon name="history" size={26} />
              <p className="portfolio__empty-title">No activity yet</p>
              <p className="portfolio__empty-text">Your transactions will show up here.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
