import '../styles/price-ticker.css';
import { usePortfolio } from '../state/store.jsx';
import { formatUsd, formatPercent } from '../lib/format.js';

function TickerItem({ asset }) {
  const up = (asset.change24h ?? 0) >= 0;
  return (
    <div className="price-ticker__item">
      <img className="price-ticker__logo" src={asset.logo} alt="" />
      <span className="price-ticker__symbol">{asset.symbol}</span>
      <span className="price-ticker__price">{formatUsd(asset.price)}</span>
      <span className={`price-ticker__change ${up ? 'is-up' : 'is-down'}`}>
        {formatPercent(asset.change24h)}
      </span>
    </div>
  );
}

export default function PriceTicker() {
  const { assets } = usePortfolio();

  return (
    <div className="price-ticker" aria-label="Market prices">
      <div className="price-ticker__track">
        <div className="price-ticker__group">
          {assets.map((asset) => (
            <TickerItem key={asset.id} asset={asset} />
          ))}
        </div>
        <div className="price-ticker__group" aria-hidden="true">
          {assets.map((asset) => (
            <TickerItem key={`dup-${asset.id}`} asset={asset} />
          ))}
        </div>
      </div>
    </div>
  );
}
