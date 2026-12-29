import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { DEFAULT_ASSET } from '../data/assets.js';
import { formatCrypto, formatUsd } from '../lib/format.js';
import { usePortfolio } from '../state/store.jsx';
import '../styles/swap-widget.css';

const FALLBACK_TO = 'ethereum';

function resolveAssetId(assets, preferred, fallback) {
  if (assets.some((asset) => asset.id === preferred)) return preferred;
  if (assets.some((asset) => asset.id === fallback)) return fallback;
  return assets[0]?.id || '';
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
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
    setError('');
    setSuccess('');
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
  const available = Number.isFinite(storedBalance)
    ? Math.max(0, storedBalance)
    : 0;
  const numericAmount = Number(amount);
  const hasValidAmount =
    amount !== '' && Number.isFinite(numericAmount) && numericAmount > 0;
  const rate =
    fromAsset && toAsset && toAsset.price > 0
      ? fromAsset.price / toAsset.price
      : 0;
  const receiveAmount = hasValidAmount ? numericAmount * rate : 0;
  const fromUsd = hasValidAmount && fromAsset ? numericAmount * fromAsset.price : 0;

  function clearFeedback() {
    setError('');
    setSuccess('');
  }

  function handleFromChange(event) {
    setFromId(event.target.value);
    setAmount('');
    clearFeedback();
  }

  function handleToChange(event) {
    setToId(event.target.value);
    setAmount('');
    clearFeedback();
  }

  function handleAmountChange(event) {
    setAmount(event.target.value);
    clearFeedback();
  }

  function handleReverse() {
    if (!fromId || !toId) return;
    setFromId(toId);
    setToId(fromId);
    setAmount('');
    clearFeedback();
  }

  function handleMax() {
    setAmount(String(available));
    clearFeedback();
  }

  function handleSubmit(event) {
    event.preventDefault();
    clearFeedback();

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

      setSuccess(
        `Swapped ${formatCrypto(numericAmount, fromAsset.symbol)} for ${formatCrypto(receiveAmount, toAsset.symbol)}.`,
      );
      setAmount('');
      if (typeof onDone === 'function') onDone();
    } catch {
      setError('Swap failed. Try again.');
    }
  }

  return (
    <section className="swap-widget" aria-labelledby="swap-widget-title">
      <div className="swap-widget__header">
        <div>
          <h2 id="swap-widget-title">Swap assets</h2>
          <p>Exchange one asset for another at the current rate.</p>
        </div>
        <span className="swap-widget__mark" aria-hidden="true">
          <Icon name="swap" size={22} />
        </span>
      </div>

      <form className="swap-widget__form" onSubmit={handleSubmit} noValidate>
        <div className="swap-widget__field">
          <div className="swap-widget__label-row">
            <label htmlFor="swap-from">From</label>
            <span className="swap-widget__balance">
              Available balance:{' '}
              <strong>{formatCrypto(available, fromAsset?.symbol || '')}</strong>
            </span>
          </div>

          <div className="swap-widget__asset-control">
            <div className="swap-widget__asset-summary" aria-hidden="true">
              {fromAsset && (
                <img
                  className="swap-widget__asset-logo"
                  src={fromAsset.logo}
                  alt=""
                  width={32}
                  height={32}
                />
              )}
              <span>
                <strong>{fromAsset?.symbol || 'Select asset'}</strong>
                <small>{fromAsset?.name || 'No asset selected'}</small>
              </span>
            </div>
            <select
              id="swap-from"
              value={fromId}
              onChange={handleFromChange}
              disabled={assets.length === 0}
            >
              {assets.map((asset) => (
                <option
                  key={asset.id}
                  value={asset.id}
                  disabled={asset.id === toId}
                >
                  {asset.symbol} - {asset.name}
                </option>
              ))}
            </select>
            <span className="swap-widget__select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={18} />
            </span>
          </div>

          <div className="swap-widget__amount-row">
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
              aria-describedby="swap-amount-help"
            />
            <span className="swap-widget__amount-symbol">
              {fromAsset?.symbol || ''}
            </span>
          </div>

          <div className="swap-widget__field-footer">
            <span id="swap-amount-help">
              {hasValidAmount && fromAsset
                ? formatUsd(fromUsd)
                : 'Enter an amount'}
            </span>
            <button
              type="button"
              className="swap-widget__max"
              onClick={handleMax}
              disabled={available <= 0}
            >
              Max
            </button>
          </div>
        </div>

        <div className="swap-widget__direction">
          <span aria-hidden="true" />
          <button
            type="button"
            className="swap-widget__reverse"
            onClick={handleReverse}
            disabled={!fromId || !toId}
            aria-label="Reverse swap direction"
          >
            <Icon name="swap" size={18} />
          </button>
          <span aria-hidden="true" />
        </div>

        <div className="swap-widget__field">
          <div className="swap-widget__label-row">
            <label htmlFor="swap-to">To</label>
            <span className="swap-widget__balance">Estimated receive amount</span>
          </div>

          <div className="swap-widget__asset-control">
            <div className="swap-widget__asset-summary" aria-hidden="true">
              {toAsset && (
                <img
                  className="swap-widget__asset-logo"
                  src={toAsset.logo}
                  alt=""
                  width={32}
                  height={32}
                />
              )}
              <span>
                <strong>{toAsset?.symbol || 'Select asset'}</strong>
                <small>{toAsset?.name || 'No asset selected'}</small>
              </span>
            </div>
            <select
              id="swap-to"
              value={toId}
              onChange={handleToChange}
              disabled={assets.length === 0}
            >
              {assets.map((asset) => (
                <option
                  key={asset.id}
                  value={asset.id}
                  disabled={asset.id === fromId}
                >
                  {asset.symbol} - {asset.name}
                </option>
              ))}
            </select>
            <span className="swap-widget__select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={18} />
            </span>
          </div>

          <div className="swap-widget__output" aria-live="polite">
            <strong>{formatCrypto(receiveAmount, toAsset?.symbol || '')}</strong>
            <small>
              {hasValidAmount && fromAsset && toAsset
                ? formatUsd(fromUsd)
                : 'Enter an amount to see the estimate'}
            </small>
          </div>
        </div>

        <div className="swap-widget__rate">
          <span>Rate</span>
          <strong>
            {fromAsset && toAsset
              ? `1 ${fromAsset.symbol} = ${formatCrypto(rate, toAsset.symbol)}`
              : 'Choose assets'}
          </strong>
        </div>

        {error && (
          <div
            className="swap-widget__message swap-widget__message--error"
            role="alert"
          >
            <span aria-hidden="true">
              <Icon name="warning" size={18} />
            </span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            className="swap-widget__message swap-widget__message--success"
            role="status"
          >
            <span aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          className="swap-widget__submit"
          disabled={!fromAsset || !toAsset || fromId === toId}
        >
          <span aria-hidden="true">
            <Icon name="swap" size={20} />
          </span>
          Swap
        </button>
        <p className="swap-widget__disclaimer">
          Rates are locked at the time of the swap.
        </p>
      </form>
    </section>
  );
}
