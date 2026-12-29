import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { DEFAULT_ASSET } from '../data/assets.js';
import { formatUsd } from '../lib/format.js';
import { usePortfolio } from '../state/store.jsx';
import '../styles/swap-widget.css';

const FALLBACK_TO = 'ethereum';

function resolveAssetId(assets, preferred, fallback) {
  if (assets.some((asset) => asset.id === preferred)) return preferred;
  if (assets.some((asset) => asset.id === fallback)) return fallback;
  return assets[0]?.id || '';
}

function plainNumber(n, digits = 8) {
  const value = Number(n);
  if (!Number.isFinite(value)) return '0';
  return String(Number(value.toPrecision(digits)));
}

export default function SwapWidget({ defaultFrom, defaultTo, onDone }) {
  const { assets, holdings, swap } = usePortfolio();
  const [fromId, setFromId] = useState(() =>
    resolveAssetId(assets, defaultFrom, DEFAULT_ASSET),
  );
  const [toId, setToId] = useState(() =>
    resolveAssetId(assets, defaultTo, FALLBACK_TO),
  );
  const [amount, setAmount] = useState('');
  const [preset, setPreset] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const nextFrom = resolveAssetId(assets, defaultFrom, DEFAULT_ASSET);
    const preferredTo = resolveAssetId(assets, defaultTo, FALLBACK_TO);
    const nextTo =
      preferredTo === nextFrom
        ? assets.find((asset) => asset.id !== nextFrom)?.id || ''
        : preferredTo;

    setFromId(nextFrom);
    setToId(nextTo);
    setAmount('');
    setPreset('');
    setError('');
  }, [assets, defaultFrom, defaultTo]);

  const fromAsset = useMemo(
    () => assets.find((asset) => asset.id === fromId),
    [assets, fromId],
  );
  const toAsset = useMemo(
    () => assets.find((asset) => asset.id === toId),
    [assets, toId],
  );

  const storedBalance = Number(holdings[fromId]);
  const available = Number.isFinite(storedBalance) ? Math.max(0, storedBalance) : 0;
  const numericAmount = Number(amount);
  const hasValidAmount =
    amount !== '' && Number.isFinite(numericAmount) && numericAmount > 0;
  const rate =
    fromAsset && toAsset && toAsset.price > 0 ? fromAsset.price / toAsset.price : 0;
  const receiveAmount = hasValidAmount ? numericAmount * rate : 0;
  const fromUsd = hasValidAmount && fromAsset ? numericAmount * fromAsset.price : 0;
  const receiveUsd = hasValidAmount && toAsset ? receiveAmount * toAsset.price : 0;

  function handleFromChange(event) {
    setFromId(event.target.value);
    setAmount('');
    setPreset('');
    setError('');
  }

  function handleToChange(event) {
    setToId(event.target.value);
    setAmount('');
    setPreset('');
    setError('');
  }

  function handleAmountChange(event) {
    setAmount(event.target.value);
    setPreset('');
    setError('');
  }

  function handleReverse() {
    if (!fromId || !toId) return;
    setFromId(toId);
    setToId(fromId);
    setAmount('');
    setPreset('');
    setError('');
  }

  const half = plainNumber(available / 2);
  const all = plainNumber(available);

  function applyPreset(value, key) {
    setAmount(value);
    setPreset(key);
    setError('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!fromAsset || !toAsset || fromId === toId) {
      setError('Choose two different assets to swap.');
      return;
    }

    if (!hasValidAmount) {
      setError('Enter an amount greater than 0.');
      return;
    }

    try {
      const result = swap(fromId, toId, numericAmount);

      if (!result?.ok) {
        setError(result?.error || 'Swap failed. Try again.');
        return;
      }

      setAmount('');
      setPreset('');
      if (typeof onDone === 'function') onDone();
    } catch {
      setError('Swap failed. Try again.');
    }
  }

  function renderPill(asset, id, onChange, disabledId) {
    return (
      <div className="swap-widget__asset-control">
        <span className="swap-widget__asset-summary" aria-hidden="true">
          {asset && (
            <img
              className="swap-widget__asset-logo"
              src={asset.logo}
              alt=""
              width={36}
              height={36}
            />
          )}
          <span className="swap-widget__asset-symbol">{asset?.symbol || '—'}</span>
        </span>
        <select
          id={`swap-${id}`}
          value={id === 'from' ? fromId : toId}
          onChange={onChange}
          disabled={assets.length === 0}
          aria-label={id === 'from' ? 'Asset to swap from' : 'Asset to swap to'}
        >
          {assets.map((option) => (
            <option
              key={option.id}
              value={option.id}
              disabled={option.id === disabledId}
            >
              {option.symbol} - {option.name}
            </option>
          ))}
        </select>
        <span className="swap-widget__select-icon" aria-hidden="true">
          <Icon name="chevronDown" size={16} />
        </span>
      </div>
    );
  }

  return (
    <section className="swap-widget" aria-label="Exchange">
      <form className="swap-widget__form" onSubmit={handleSubmit} noValidate>
        <div className="swap-widget__half">
          <p className="swap-widget__label">
            I have: {plainNumber(available)} {fromAsset?.name || ''}
          </p>
          <div className="swap-widget__row">
            {renderPill(fromAsset, 'from', handleFromChange, toId)}
            <div className="swap-widget__amount">
              <label className="swap-widget__sr-only" htmlFor="swap-amount">
                Amount to swap
              </label>
              <input
                id="swap-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amount}
                onChange={handleAmountChange}
                style={{ color: fromAsset?.color }}
              />
              <span className="swap-widget__sub">
                {hasValidAmount && fromAsset ? `≈ ${formatUsd(fromUsd)}` : '≈ $0.00'}
              </span>
            </div>
          </div>
        </div>

        <div className="swap-widget__seam">
          <button
            type="button"
            className="swap-widget__reverse"
            onClick={handleReverse}
            disabled={!fromId || !toId}
            aria-label="Reverse swap direction"
          >
            <Icon name="swap" size={16} />
          </button>
        </div>

        <div className="swap-widget__half">
          <p className="swap-widget__label">I want {toAsset?.name || ''}</p>
          <div className="swap-widget__row">
            {renderPill(toAsset, 'to', handleToChange, fromId)}
            <div className="swap-widget__amount">
              <div
                className="swap-widget__output"
                style={{ color: toAsset?.color }}
                aria-live="polite"
              >
                {plainNumber(receiveAmount)}
              </div>
              <span className="swap-widget__sub">
                {hasValidAmount && toAsset ? `≈ ${formatUsd(receiveUsd)}` : '≈ $0.00'}
              </span>
            </div>
          </div>
        </div>

        {hasValidAmount && fromAsset && toAsset && (
          <div className="swap-widget__banner">
            <Icon name="zap" size={14} className="swap-widget__banner-icon" />
            <span>
              You will receive ≈ {formatUsd(receiveUsd)} in {toAsset.symbol}
            </span>
          </div>
        )}

        <div className="swap-widget__segments" role="group" aria-label="Amount presets">
          <button
            type="button"
            className={`swap-widget__segment${preset === 'min' ? ' is-active' : ''}`}
            onClick={() => applyPreset('', 'min')}
          >
            MIN
          </button>
          <button
            type="button"
            className={`swap-widget__segment${preset === 'half' ? ' is-active' : ''}`}
            onClick={() => applyPreset(half, 'half')}
            disabled={available <= 0}
          >
            HALF
          </button>
          <button
            type="button"
            className={`swap-widget__segment${preset === 'all' ? ' is-active' : ''}`}
            onClick={() => applyPreset(all, 'all')}
            disabled={available <= 0}
          >
            ALL
          </button>
        </div>

        {error && (
          <div className="swap-widget__error" role="alert">
            <span aria-hidden="true">
              <Icon name="warning" size={16} />
            </span>
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          className="swap-widget__submit"
          disabled={!fromAsset || !toAsset || fromId === toId}
        >
          EXCHANGE
        </button>

        <p className="swap-widget__rate">
          1 {fromAsset?.symbol || '—'} = {plainNumber(rate)}{' '}
          {toAsset?.symbol || '—'}
        </p>
      </form>
    </section>
  );
}
