import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { DEFAULT_ASSET, getAsset } from '../data/assets.js';
import { formatCrypto, formatUsd } from '../lib/format.js';
import { usePortfolio } from '../state/store.jsx';
import '../styles/receive.css';

const QR_SIZE = 25;
const BECH32 = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const HEX = '0123456789abcdef';
const EVM_IDS = new Set(['ethereum', 'polygon', 'binance-coin', 'avalanche', 'uniswap', 'chainlink']);

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deriveAddress(asset) {
  if (!asset) return '';
  const rng = createRng(hashSeed(`exodus-clone:${asset.id}:${asset.symbol}`));
  const pick = (chars, count) => {
    let out = '';
    for (let i = 0; i < count; i += 1) out += chars[Math.floor(rng() * chars.length)];
    return out;
  };
  if (asset.id === 'bitcoin') return `bc1q${pick(BECH32, 38)}`;
  if (EVM_IDS.has(asset.id)) return `0x${pick(HEX, 40)}`;
  return pick(BASE58, 44);
}

function inFinderPattern(x, y) {
  const zones = [
    { x0: 0, y0: 0 },
    { x0: QR_SIZE - 7, y0: 0 },
    { x0: 0, y0: QR_SIZE - 7 },
  ];
  for (const zone of zones) {
    const dx = x - zone.x0;
    const dy = y - zone.y0;
    if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) {
      const border = dx === 0 || dx === 6 || dy === 0 || dy === 6;
      const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
      return border || core;
    }
  }
  return null;
}

function deriveQrCells(assetId, address) {
  const rng = createRng(hashSeed(`qr:${assetId}:${address}`));
  const cells = [];
  for (let y = 0; y < QR_SIZE; y += 1) {
    for (let x = 0; x < QR_SIZE; x += 1) {
      const finder = inFinderPattern(x, y);
      cells.push(finder !== null ? finder : rng() < 0.42);
    }
  }
  return cells;
}

export default function ReceiveScreen({ onNavigate, assetId }) {
  const { assets, holdings, receive } = usePortfolio();
  const assetList = useMemo(
    () => (Array.isArray(assets) && assets.length ? assets : []),
    [assets],
  );
  const [selectedId, setSelectedId] = useState(() => {
    if (assetId && assetList.some((a) => a.id === assetId)) return assetId;
    if (assetId && getAsset(assetId)) return assetId;
    return DEFAULT_ASSET || assetList[0]?.id || assetId || 'bitcoin';
  });
  const [amount, setAmount] = useState('1');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const copyTimer = useRef(null);

  const prevAssetIdRef = useRef(assetId);
  useEffect(() => {
    if (assetId === prevAssetIdRef.current) return;
    prevAssetIdRef.current = assetId;
    if (assetId && getAsset(assetId)) setSelectedId(assetId);
  }, [assetId]);

  useEffect(() => {
    setCopied(false);
    setCopyError('');
    setFeedback(null);
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, [selectedId]);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  const asset = getAsset(selectedId) || assetList.find((a) => a.id === selectedId) || assetList[0];
  const address = useMemo(() => deriveAddress(asset), [asset]);
  const qrCells = useMemo(
    () => (asset ? deriveQrCells(asset.id, address) : []),
    [asset, address],
  );
  const balance = asset ? holdings?.[asset.id] || 0 : 0;
  const parsedAmount = Number(amount);
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const estimatedUsd = asset && amountValid ? asset.price * parsedAmount : null;

  async function handleCopy() {
    setCopyError('');
    try {
      if (!navigator?.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(address);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyError('Copy failed — select the address and copy manually.');
    }
  }

  function handleSimulate() {
    if (!asset) return;
    if (!amountValid) {
      setFeedback({ kind: 'error', message: 'Enter an amount greater than 0.' });
      return;
    }
    const result = receive(asset.id, parsedAmount);
    if (result && result.ok === false) {
      setFeedback({ kind: 'error', message: result.error || 'Could not record this payment.' });
      return;
    }
    setFeedback({
      kind: 'success',
      message: `Received ${formatCrypto(parsedAmount, asset.symbol)}. Balance updated.`,
    });
  }

  if (!asset) {
    return (
      <div className="recv-page">
        <p className="recv-empty">No assets available.</p>
      </div>
    );
  }

  return (
    <div className="recv-page">
      {onNavigate && (
        <button type="button" className="recv-back" onClick={() => onNavigate('portfolio')}>
          <Icon name="chevronLeft" size={18} />
          <span>Back</span>
        </button>
      )}

      <header className="recv-header">
        <h1>Receive</h1>
        <p>Share your address to receive {asset.name} ({asset.symbol}).</p>
      </header>

      <section className="recv-card">
        <label className="recv-label" htmlFor="recv-asset">Asset</label>
        <div className="recv-select-row">
          <img src={asset.logo} alt="" className="recv-asset-logo" />
          <div className="recv-select-wrap">
            <select
              id="recv-asset"
              className="recv-select"
              value={asset.id}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {assetList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.symbol})
                </option>
              ))}
            </select>
            <span className="recv-select-icon" aria-hidden="true">
              <Icon name="chevronDown" size={18} />
            </span>
          </div>
        </div>
        <p className="recv-balance">
          Current balance: <strong>{formatCrypto(balance, asset.symbol)}</strong>
        </p>

        <div className="recv-qr-wrap">
          <div
            className="recv-qr"
            role="img"
            aria-label={`QR code for ${asset.symbol} address`}
            style={{ gridTemplateColumns: `repeat(${QR_SIZE}, 1fr)` }}
          >
            {qrCells.map((on, i) => (
              <span key={i} className={on ? 'recv-qr-cell is-on' : 'recv-qr-cell'} />
            ))}
            <span className="recv-qr-center">
              <img src={asset.logo} alt="" />
            </span>
          </div>
        </div>
        <p className="recv-qr-note">QR code for your wallet address</p>

        <label className="recv-label" htmlFor="recv-address">Wallet address</label>
        <div className="recv-address-row">
          <code id="recv-address" className="recv-address">{address}</code>
          <button
            type="button"
            className={copied ? 'recv-copy-btn is-copied' : 'recv-copy-btn'}
            onClick={handleCopy}
            aria-live="polite"
          >
            <Icon name={copied ? 'check' : 'copy'} size={18} />
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        {copyError && <p className="recv-error" role="alert">{copyError}</p>}

        <p className="recv-warning">
          <Icon name="warning" size={16} />
          <span>Only send {asset.symbol} to this address.</span>
        </p>
      </section>

      <section className="recv-card">
        <h2 className="recv-section-title">Incoming payment</h2>
        <p className="recv-section-sub">Record a payment you received in {asset.symbol}.</p>

        <label className="recv-label" htmlFor="recv-amount">Amount ({asset.symbol})</label>
        <div className="recv-amount-row">
          <input
            id="recv-amount"
            className="recv-amount-input"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setFeedback(null); }}
          />
          <span className="recv-amount-symbol">{asset.symbol}</span>
        </div>
        {estimatedUsd !== null && (
          <p className="recv-estimate">≈ {formatUsd(estimatedUsd)}</p>
        )}

        <div className="recv-presets" aria-label="Amount presets">
          {['0.1', '1', '10'].map((preset) => (
            <button
              key={preset}
              type="button"
              className={amount === preset ? 'recv-preset is-active' : 'recv-preset'}
              onClick={() => { setAmount(preset); setFeedback(null); }}
            >
              {preset} {asset.symbol}
            </button>
          ))}
        </div>

        <button type="button" className="recv-simulate-btn" onClick={handleSimulate}>
          <Icon name="receive" size={20} />
          <span>Record incoming payment</span>
        </button>

        {feedback && (
          <p
            className={feedback.kind === 'error' ? 'recv-feedback is-error' : 'recv-feedback is-success'}
            role={feedback.kind === 'error' ? 'alert' : 'status'}
          >
            <Icon name={feedback.kind === 'error' ? 'warning' : 'check'} size={16} />
            <span>{feedback.message}</span>
            {feedback.kind === 'success' && onNavigate && (
              <button type="button" className="recv-feedback-link" onClick={() => onNavigate('asset', asset.id)}>
                View asset
              </button>
            )}
          </p>
        )}
      </section>
    </div>
  );
}
