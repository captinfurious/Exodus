import { useMemo } from 'react';
import { usePortfolio } from '../state/store.jsx';
import { getAsset } from '../data/assets.js';
import { formatUsd, formatPercent, formatCrypto } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import PriceChart from '../components/PriceChart.jsx';
import QuickActions from '../components/QuickActions.jsx';
import '../styles/asset-detail.css';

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

function matchesAsset(txn, assetId) {
  if (!txn || !assetId) return false;
  return (
    txn.assetId === assetId ||
    txn.fromAssetId === assetId ||
    txn.toAssetId === assetId
  );
}

function txnAmount(txn, asset) {
  if (txn.type === 'swap') {
    if (txn.fromAssetId === asset.id && txn.fromAmount != null && txn.fromSymbol) {
      return `-${formatCrypto(Math.abs(Number(txn.fromAmount)), txn.fromSymbol)}`;
    }
    if (txn.toAssetId === asset.id && txn.toAmount != null && txn.toSymbol) {
      return `+${formatCrypto(Math.abs(Number(txn.toAmount)), txn.toSymbol)}`;
    }
  }

  if (txn.amount != null && (txn.symbol === asset.symbol || txn.assetId === asset.id)) {
    const amount = Number(txn.amount);
    const negative = txn.type === 'send' || txn.type === 'sell';
    const signed = negative ? -Math.abs(amount) : Math.abs(amount);
    const prefix = signed > 0 ? '+' : '';
    return `${prefix}${formatCrypto(signed, asset.symbol)}`;
  }

  if (txn.usd != null && Number.isFinite(Number(txn.usd))) {
    const usd = Number(txn.usd);
    const negative = txn.type === 'send' || txn.type === 'sell';
    const signed = negative ? -Math.abs(usd) : Math.abs(usd);
    return formatUsd(signed);
  }

  return '—';
}

function txnSub(txn, asset) {
  const parts = [];
  if (txn.note) parts.push(txn.note);
  if (txn.type === 'swap') {
    if (txn.fromAssetId === asset.id && txn.toSymbol) parts.push(`to ${txn.toSymbol}`);
    if (txn.toAssetId === asset.id && txn.fromSymbol) parts.push(`from ${txn.fromSymbol}`);
  }
  const time = formatTime(txn.time);
  if (time) parts.push(time);
  return parts.join(' · ') || 'Activity';
}

export default function AssetDetailScreen({ onNavigate, assetId }) {
  const { holdings, transactions } = usePortfolio();
  const asset = useMemo(() => getAsset(assetId), [assetId]);

  const amount = useMemo(() => {
    if (!asset) return 0;
    const value = Number(holdings?.[asset.id]);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }, [asset, holdings]);

  const assetTransactions = useMemo(() => {
    if (!asset) return [];
    const list = Array.isArray(transactions) ? transactions : [];
    return list.filter((txn) => matchesAsset(txn, asset.id));
  }, [asset, transactions]);

  const goBack = () => {
    if (typeof onNavigate === 'function') onNavigate('portfolio');
  };

  if (!asset) {
    return (
      <div className="asset-detail">
        <button type="button" className="asset-detail__back" onClick={goBack}>
          <Icon name="chevronLeft" size={18} />
          <span>Back to Portfolio</span>
        </button>
        <div className="asset-detail__empty">
          <div className="asset-detail__empty-icon">
            <Icon name="warning" size={28} />
          </div>
          <h2 className="asset-detail__empty-title">Asset not found</h2>
          <p className="asset-detail__empty-text">
            The asset you selected is missing or unavailable.
          </p>
          <button type="button" className="asset-detail__empty-btn" onClick={goBack}>
            Go to Portfolio
          </button>
        </div>
      </div>
    );
  }

  const positive = (asset.change24h ?? 0) >= 0;
  const valueUsd = amount * asset.price;

  return (
    <div className="asset-detail">
      <button type="button" className="asset-detail__back" onClick={goBack}>
        <Icon name="chevronLeft" size={18} />
        <span>Back</span>
      </button>

      <section className="asset-detail__hero">
        <div className="asset-detail__hero-top">
          <div className="asset-detail__identity">
            <div className="asset-detail__logo-wrap">
              <img
                src={asset.logo}
                alt=""
                className="asset-detail__logo"
                width="56"
                height="56"
                loading="eager"
              />
            </div>
            <div className="asset-detail__name-block">
              <div className="asset-detail__name-row">
                <h1 className="asset-detail__name">{asset.name}</h1>
                <span className="asset-detail__symbol">{asset.symbol}</span>
              </div>
              <div className="asset-detail__price-row">
                <span className="asset-detail__price">{formatUsd(asset.price)}</span>
                <span className={`asset-detail__change ${positive ? 'is-up' : 'is-down'}`}>
                  <Icon name={positive ? 'arrowUp' : 'arrowDown'} size={14} />
                  {formatPercent(asset.change24h)}
                  <span className="asset-detail__change-window">24h</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="asset-detail__chart">
          <PriceChart asset={asset} height={260} />
        </div>
      </section>

      <div className="asset-detail__grid">
        <section className="asset-detail__panel asset-detail__panel--balance">
          <div className="asset-detail__panel-head">
            <h2 className="asset-detail__panel-title">Your balance</h2>
          </div>
          <div className="asset-detail__balance">
            <div className="asset-detail__balance-main">
              <span className="asset-detail__balance-crypto">
                {formatCrypto(amount, asset.symbol)}
              </span>
              <span className="asset-detail__balance-usd">{formatUsd(valueUsd)}</span>
            </div>
            <div className="asset-detail__balance-meta">
              <span className="asset-detail__balance-label">Current price</span>
              <span className="asset-detail__balance-value">{formatUsd(asset.price)}</span>
            </div>
          </div>
        </section>

        <section className="asset-detail__panel asset-detail__panel--actions">
          <div className="asset-detail__panel-head">
            <h2 className="asset-detail__panel-title">Quick actions</h2>
          </div>
          <QuickActions assetId={asset.id} onNavigate={onNavigate} />
        </section>
      </div>

      <section className="asset-detail__panel asset-detail__panel--txns">
        <div className="asset-detail__panel-head">
          <h2 className="asset-detail__panel-title">Transactions</h2>
          <span className="asset-detail__panel-count">
            {assetTransactions.length}{' '}
            {assetTransactions.length === 1 ? 'transaction' : 'transactions'}
          </span>
        </div>

        {assetTransactions.length > 0 ? (
          <ul className="asset-detail__txns">
            {assetTransactions.map((txn) => {
              const meta = txnMeta(txn.type);
              return (
                <li key={txn.id} className="asset-detail__txn">
                  <span className={`asset-detail__txn-icon asset-detail__txn-icon--${txn.type || 'other'}`}>
                    <Icon name={meta.icon} size={18} />
                  </span>
                  <span className="asset-detail__txn-main">
                    <span className="asset-detail__txn-label">{meta.label}</span>
                    <span className="asset-detail__txn-sub">{txnSub(txn, asset)}</span>
                  </span>
                  <span className="asset-detail__txn-amount">{txnAmount(txn, asset)}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="asset-detail__txns-empty">
            <div className="asset-detail__txns-empty-icon">
              <Icon name="history" size={24} />
            </div>
            <p className="asset-detail__txns-empty-title">No transactions yet</p>
            <p className="asset-detail__txns-empty-text">
              Activity for {asset.name} will appear here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
