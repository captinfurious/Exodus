import { useMemo, useState } from 'react';
import { usePortfolio } from '../state/store.jsx';
import { ASSETS, getAsset } from '../data/assets.js';
import { formatUsd, formatPercent, formatCrypto } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import PriceChart from '../components/PriceChart.jsx';
import QuickActions from '../components/QuickActions.jsx';
import '../styles/asset-detail.css';

const TIMEFRAMES = ['1D', '1W', '1M', '3M', '6M', '1Y'];
const POINTS_BY_TF = { '1D': 40, '1W': 56, '1M': 60, '3M': 72, '6M': 90, '1Y': 120 };
const DETAIL_TABS = ['ACTIVITY', 'ABOUT', 'VIDEOS', 'NEWS'];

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

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return h;
}

function mulberry32(seed) {
  let t = seed;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeries(assetId, timeframe, change24h) {
  const count = POINTS_BY_TF[timeframe] || 60;
  const seedBase = hashString(`${assetId}|${timeframe}`);
  const rand = mulberry32(seedBase < 0 ? ~seedBase : seedBase);
  const trend = (Number(change24h) || 0) >= 0 ? 0.12 : -0.12;
  const points = [];
  let value = 100 + rand() * 8;
  for (let i = 0; i < count; i += 1) {
    value += trend + (rand() - 0.5) * 2.8;
    if (value < 10) value = 10 + rand() * 2;
    points.push(Number(value.toFixed(4)));
  }
  return points;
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
  return parts.join(' · ');
}

function dateKey(time) {
  const d = new Date(time);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' });
}

function groupByDate(list) {
  const groups = [];
  const index = new Map();
  for (const txn of list) {
    const key = dateKey(txn.time);
    if (!index.has(key)) {
      const group = { key, items: [] };
      index.set(key, group);
      groups.push(group);
    }
    index.get(key).items.push(txn);
  }
  return groups;
}

function FilterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function AssetDetailScreen({ onNavigate, assetId }) {
  const { holdings, transactions } = usePortfolio();
  const [timeframe, setTimeframe] = useState('1M');
  const [chartOpen, setChartOpen] = useState(true);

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

  const groupedTransactions = useMemo(() => groupByDate(assetTransactions), [assetTransactions]);

  const points = useMemo(() => {
    if (!asset) return [];
    return buildSeries(asset.id, timeframe, asset.change24h);
  }, [asset, timeframe]);

  const nav = (screen, id) => {
    if (typeof onNavigate === 'function') onNavigate(screen, id);
  };

  if (!asset) {
    return (
      <div className="asset-detail asset-detail--fullbleed">
        <div className="asset-strip">
          <div className="asset-strip__tools">
            <button type="button" className="asset-strip__tool" aria-label="Filter assets" onClick={() => nav('assets')}>
              <FilterIcon />
            </button>
            <button type="button" className="asset-strip__tool" aria-label="Search assets" onClick={() => nav('assets')}>
              <Icon name="search" size={18} stroke={1.6} />
            </button>
          </div>
          <div className="asset-strip__tabs" role="tablist" aria-label="Assets">
            {ASSETS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={false}
                className="asset-strip__tab"
                onClick={() => nav('asset', item.id)}
              >
                <span className="asset-strip__name">{item.name}</span>
                <span className="asset-strip__balance">{formatCrypto(Number(holdings?.[item.id]) || 0, item.symbol)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="asset-detail__empty">
          <div className="asset-detail__empty-title">Asset not found</div>
          <p className="asset-detail__empty-text">Select an asset from the strip above.</p>
        </div>
      </div>
    );
  }

  const positive = (asset.change24h ?? 0) >= 0;
  const valueUsd = amount * asset.price;

  return (
    <div className="asset-detail asset-detail--fullbleed">
      <div className="asset-strip">
        <div className="asset-strip__tools">
          <button type="button" className="asset-strip__tool" aria-label="Filter assets" onClick={() => nav('assets')}>
            <FilterIcon />
          </button>
          <button type="button" className="asset-strip__tool" aria-label="Search assets" onClick={() => nav('assets')}>
            <Icon name="search" size={18} stroke={1.6} />
          </button>
        </div>

        <div className="asset-strip__tabs" role="tablist" aria-label="Assets">
          {ASSETS.map((item) => {
            const active = item.id === asset.id;
            const itemAmount = Number(holdings?.[item.id]) || 0;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`asset-strip__tab ${active ? 'is-active' : ''}`}
                style={active ? { color: item.color, boxShadow: `inset 0 -2px 0 ${item.color}` } : undefined}
                onClick={() => nav('asset', item.id)}
              >
                <span className="asset-strip__name" style={active ? { color: item.color } : undefined}>{item.name}</span>
                <span className="asset-strip__balance">{formatCrypto(itemAmount, item.symbol)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="asset-detail__body">
        <section className="asset-hero">
          <div className="asset-hero__icon" style={{ backgroundColor: asset.color }}>
            <img src={asset.logo} alt="" className="asset-hero__icon-img" width="38" height="38" />
          </div>

          <div className="asset-hero__balance">
            <span className="asset-hero__amount" style={{ color: asset.color }}>
              {formatCrypto(amount, '')}
            </span>
            <span className="asset-hero__symbol" style={{ color: asset.color }}>
              {asset.symbol}
            </span>
          </div>

          <div className="asset-hero__value">
            <span className="asset-hero__value-usd">{formatUsd(valueUsd)}</span>
            <span className="asset-hero__value-label">USD</span>
          </div>

          <div className="asset-hero__actions">
            <QuickActions assetId={asset.id} onNavigate={onNavigate} asset={asset} />
          </div>
        </section>

        <section className="asset-chart">
          <button
            type="button"
            className="asset-chart__header"
            onClick={() => setChartOpen((open) => !open)}
            aria-expanded={chartOpen}
            aria-controls="asset-chart-panel"
          >
            <span className="asset-chart__title">PRICE CHART</span>
            <span className={`asset-chart__chevron ${chartOpen ? 'is-open' : ''}`}>
              <Icon name="chevronDown" size={16} stroke={1.6} />
            </span>
          </button>

          {chartOpen && (
            <div id="asset-chart-panel" className="asset-chart__panel">
              <div className="asset-chart__meta">
                <div className="asset-chart__price-block">
                  <div className="asset-chart__price">{formatUsd(asset.price)}</div>
                  <div className="asset-chart__price-sub">1 {asset.symbol}</div>
                </div>

                <div className="asset-chart__change-block">
                  <div className={`asset-chart__change ${positive ? 'is-up' : 'is-down'}`}>
                    {formatPercent(asset.change24h)}
                  </div>
                  <div className="asset-chart__change-sub">24h change</div>
                </div>

                <div className="asset-chart__timeframes" aria-label="Timeframe">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      className={`asset-chart__tf ${timeframe === tf ? 'is-active' : ''}`}
                      onClick={() => setTimeframe(tf)}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              <div className="asset-chart__plot">
                <PriceChart
                  asset={asset}
                  points={points}
                  height={280}
                  showAxis
                  color={asset.color}
                />
              </div>
            </div>
          )}
        </section>

        <section className="asset-activity">
          <div className="asset-tabs" role="tablist" aria-label="Asset information">
            {DETAIL_TABS.map((tab) => {
              const active = tab === 'ACTIVITY';
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-disabled={!active}
                  className={`asset-tabs__tab ${active ? 'is-active' : ''}`}
                  disabled={!active}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="asset-activity__list">
            {groupedTransactions.length > 0 ? (
              groupedTransactions.map((group) => (
                <div key={group.key} className="asset-activity__group">
                  <div className="asset-activity__date">{group.key}</div>
                  <ul className="asset-activity__items">
                    {group.items.map((txn) => {
                      const meta = txnMeta(txn.type);
                      const sub = txnSub(txn, asset);
                      return (
                        <li key={txn.id} className="asset-activity__row">
                          <span className={`asset-activity__icon asset-activity__icon--${txn.type || 'other'}`}>
                            <Icon name={meta.icon} size={16} stroke={1.7} />
                          </span>
                          <span className="asset-activity__main">
                            <span className="asset-activity__label">{meta.label}</span>
                            {sub ? <span className="asset-activity__sub">{sub}</span> : null}
                          </span>
                          <span className="asset-activity__amount">{txnAmount(txn, asset)}</span>
                          <span className="asset-activity__chevron">
                            <Icon name="chevronDown" size={14} stroke={1.6} />
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            ) : (
              <div className="asset-activity__empty">
                <p className="asset-activity__empty-title">No activity yet</p>
                <p className="asset-activity__empty-text">Transactions for {asset.name} will appear here.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
