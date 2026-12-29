import { useMemo, useState } from 'react';
import { usePortfolio } from '../state/store.jsx';
import { formatUsd, formatPercent } from '../lib/format.js';
import AssetRow from '../components/AssetRow.jsx';
import '../styles/portfolio.css';

const TIMELINE = ['NOW', '1M', '6M', '1Y', 'ALL'];

const TABLE_COLUMNS = [
  { key: 'asset', label: 'Asset Name' },
  { key: 'apy', label: 'APY Rewards' },
  { key: 'price', label: 'Price' },
  { key: 'change', label: '24H Change' },
  { key: 'trend', label: '30 Day Trend' },
  { key: 'balance', label: 'Balance' },
  { key: 'value', label: 'Value' },
  { key: 'share', label: 'Portfolio %' },
];

const PORTFOLIO_AGE_TEXT = '2 Year, 3 Month, 30 Days';

function signedUsd(value) {
  const n = Number.isFinite(value) ? value : 0;
  return n >= 0 ? `+${formatUsd(n)}` : formatUsd(n);
}

function buildRows(assets, holdings) {
  const list = Array.isArray(assets) ? assets : [];
  return list.map((asset) => {
    const raw = holdings ? holdings[asset.id] : undefined;
    const amount = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
    const price = Number.isFinite(asset?.price) ? asset.price : 0;
    return { asset, amount, value: amount * price };
  });
}

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

function arcPath(cx, cy, r, startDeg, endDeg) {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function bestAndWorst(assets) {
  let best = null;
  let worst = null;
  for (const asset of assets) {
    const change = Number.isFinite(asset?.change24h) ? asset.change24h : 0;
    if (best === null || change > best.change) best = { asset, change };
    if (worst === null || change < worst.change) worst = { asset, change };
  }
  return { best, worst };
}

export default function PortfolioScreen({ onNavigate, onOpenAddMoney, assetId }) {
  const { assets, holdings, totalUsd, totalChange24hUsd } = usePortfolio();

  const [withBalance, setWithBalance] = useState(true);
  const [favOnly, setFavOnly] = useState(false);
  const [starred, setStarred] = useState(() => new Set());
  const [timeline, setTimeline] = useState('NOW');
  const [sort, setSort] = useState({ key: 'value', dir: 'desc' });

  const total = Number.isFinite(totalUsd) ? totalUsd : 0;

  const rows = useMemo(() => buildRows(assets, holdings), [assets, holdings]);

  const visible = useMemo(
    () =>
      rows
        .filter((row) => (withBalance ? row.amount > 0 : true))
        .filter((row) => (favOnly ? starred.has(row.asset.id) : true)),
    [rows, withBalance, favOnly, starred],
  );

  const sorted = useMemo(() => {
    const list = [...visible];
    const { key, dir } = sort;
    const valueOf = (row) => {
      switch (key) {
        case 'asset':
          return row.asset?.name ?? '';
        case 'price':
          return Number.isFinite(row.asset?.price) ? row.asset.price : 0;
        case 'change':
          return Number.isFinite(row.asset?.change24h) ? row.asset.change24h : 0;
        case 'balance':
          return row.amount;
        case 'value':
          return row.value;
        case 'share':
          return total > 0 ? (row.value / total) * 100 : 0;
        default:
          return 0;
      }
    };
    list.sort((a, b) => {
      const va = valueOf(a);
      const vb = valueOf(b);
      if (typeof va === 'string' || typeof vb === 'string') {
        if (va === vb) return 0;
        return dir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      if (va < vb) return dir === 'desc' ? 1 : -1;
      if (va > vb) return dir === 'desc' ? -1 : 1;
      return 0;
    });
    return list;
  }, [visible, sort, total]);

  const onSort = (key) => {
    setSort((prev) => {
      if (prev.key === key) {
        return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
      }
      return { key, dir: 'desc' };
    });
  };

  const openAsset = (id) => {
    if (typeof onNavigate === 'function') onNavigate('asset', id);
  };

  // Donut segments: one per held asset, share of holdings value, 2° gaps.
  const heldRows = rows.filter((row) => row.amount > 0);
  const heldTotal = heldRows.reduce((sum, row) => sum + row.value, 0);
  const segments = heldRows.map((row) => ({
    ...row,
    share: heldTotal > 0 ? row.value / heldTotal : 0,
  }));

  let angle = 0;
  const donutPaths = [];
  segments.forEach((seg, i) => {
    const span = seg.share * 360;
    if (span <= 0) return;
    const start = angle;
    let end;
    if (i < segments.length - 1) {
      end = start + span - 2;
      angle = end + 2;
    } else {
      end = start + span;
      angle = end;
    }
    if (end > start) {
      donutPaths.push(
        <path
          key={seg.asset.id}
          d={arcPath(220, 220, 220, start, end)}
          fill="none"
          stroke={seg.asset.color || 'var(--border)'}
          strokeWidth="14"
        />,
      );
    }
  });

  const totalText = formatUsd(total);
  const totalParts = totalText.split('.');
  const totalWhole = totalParts[0] || '$0';
  const totalCents = totalParts.length > 1 ? totalParts[1] : '00';

  const timelineIndex = Math.max(0, TIMELINE.indexOf(timeline));
  const ringPct = ((timelineIndex + 0.5) / TIMELINE.length) * 100;

  const { best, worst } = bestAndWorst(assets || []);
  const stats = [
    { label: '24h Change', value: signedUsd(totalChange24hUsd) },
    { label: 'Highest Balance', value: formatUsd(total) },
    { label: 'Portfolio Age', value: PORTFOLIO_AGE_TEXT },
    {
      label: 'Best 24H Asset',
      value: best ? `${best.asset.name} ${formatPercent(best.change)}` : '—',
    },
    {
      label: 'Worst 24H Asset',
      value: worst ? `${worst.asset.name} ${formatPercent(worst.change)}` : '—',
    },
  ];

  return (
    <div className="portfolio">
      <div className="portfolio__donut">
        <div className="portfolio__donut-chart">
          <svg
            className="portfolio__donut-svg"
            viewBox="0 0 440 440"
            width="440"
            height="440"
            aria-hidden="true"
          >
            <circle
              className="portfolio__donut-track"
              cx="220"
              cy="220"
              r="220"
              fill="none"
              stroke="var(--border)"
              strokeWidth="14"
            />
            {donutPaths}
          </svg>
          <div className="portfolio__donut-center">
            <div className="portfolio__donut-total-line">
              <span className="portfolio__donut-total-whole">{totalWhole}</span>
              <span className="portfolio__donut-total-cents">.{totalCents}</span>
            </div>
            <span className="portfolio__donut-count">{heldRows.length} Assets</span>
          </div>
        </div>
      </div>

      <div className="portfolio__timeline">
        {TIMELINE.map((label) => (
          <button
            key={label}
            type="button"
            className={label === timeline ? 'portfolio__timeline-btn is-active' : 'portfolio__timeline-btn'}
            onClick={() => setTimeline(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="portfolio__timeline-axis">
        <span className="portfolio__timeline-axis-line" />
        <span className="portfolio__timeline-axis-ring" style={{ left: `${ringPct}%` }} />
      </div>

      <div className="portfolio__stats">
        {stats.map((stat) => (
          <div key={stat.label} className="portfolio__stat">
            <span className="portfolio__stat-label">{stat.label}</span>
            <span className="portfolio__stat-value">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="portfolio__table">
        <div className="portfolio__table-toolbar">
          <div className="portfolio__table-tabs">
            <button type="button" className="portfolio__table-tab is-active">
              OVERVIEW
            </button>
            <button type="button" className="portfolio__table-tab" aria-disabled="true">
              PRICE ACTION
            </button>
            <button type="button" className="portfolio__table-tab" aria-disabled="true">
              PORTFOLIO
            </button>
          </div>
          <div className="portfolio__table-filters">
            <label className="portfolio__filter">
              <input
                type="checkbox"
                checked={withBalance}
                onChange={(e) => setWithBalance(e.target.checked)}
              />
              <span>With balance</span>
            </label>
            <label className="portfolio__filter">
              <input
                type="checkbox"
                checked={favOnly}
                onChange={(e) => setFavOnly(e.target.checked)}
              />
              <span>Favorite</span>
            </label>
          </div>
        </div>

        <div className="portfolio__table-head">
          {TABLE_COLUMNS.map((col) => (
            <button key={col.key} type="button" className="portfolio__table-head-cell" onClick={() => onSort(col.key)}>
              {col.label}
              <span className="portfolio__table-head-arrow">↕</span>
            </button>
          ))}
        </div>

        <div className="portfolio__table-body">
          {sorted.map(({ asset, amount }) => (
            <AssetRow
              key={asset.id}
              asset={asset}
              amount={amount}
              onClick={openAsset}
              totalUsd={total}
              showBalance={withBalance}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
