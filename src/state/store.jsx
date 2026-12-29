import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ASSETS,
  INITIAL_HOLDINGS,
  INITIAL_CASH_USD,
  getAsset,
} from '../data/assets.js';

const STORAGE_KEY = 'exodus-clone-state-v1';
const TRANSACTION_TYPES = new Set([
  'add-money',
  'add-asset',
  'buy',
  'sell',
  'swap',
  'send',
  'receive',
  'reset',
]);

const PortfolioContext = createContext(null);
let transactionSequence = 0;

function createInitialState() {
  return {
    cashUsd: INITIAL_CASH_USD,
    holdings: { ...INITIAL_HOLDINGS },
    transactions: [],
  };
}

function isStoredAmount(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isStoredTransaction(transaction) {
  if (!transaction || typeof transaction !== 'object' || Array.isArray(transaction)) {
    return false;
  }

  if (
    typeof transaction.id !== 'string' ||
    !TRANSACTION_TYPES.has(transaction.type) ||
    !Number.isFinite(transaction.time)
  ) {
    return false;
  }

  return ['amount', 'usd', 'fromAmount', 'toAmount'].every(
    (key) => transaction[key] === undefined || isStoredAmount(transaction[key]),
  );
}

function loadState() {
  const initialState = createInitialState();

  if (typeof window === 'undefined') return initialState;

  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) return initialState;

    const saved = JSON.parse(serialized);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return initialState;
    if (!isStoredAmount(saved.cashUsd)) return initialState;
    if (!saved.holdings || typeof saved.holdings !== 'object' || Array.isArray(saved.holdings)) {
      return initialState;
    }
    if (!Array.isArray(saved.transactions)) return initialState;

    const holdings = {};
    for (const [assetId, amount] of Object.entries(saved.holdings)) {
      if (!getAsset(assetId) || !isStoredAmount(amount)) return initialState;
      holdings[assetId] = amount;
    }

    return {
      cashUsd: saved.cashUsd,
      holdings,
      transactions: saved.transactions
        .filter(isStoredTransaction)
        .sort((a, b) => b.time - a.time),
    };
  } catch {
    return initialState;
  }
}

function positiveNumber(value) {
  if (value === '' || value === null || typeof value === 'boolean') return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function balanceOf(holdings, assetId) {
  const balance = holdings[assetId];
  return isStoredAmount(balance) ? balance : 0;
}

function assetOrError(assetId) {
  const asset = getAsset(assetId);
  return asset ? { asset } : { error: 'Unknown asset.' };
}

function pricedAssetOrError(assetId) {
  const result = assetOrError(assetId);
  if (result.error) return result;
  if (!Number.isFinite(result.asset.price) || result.asset.price <= 0) {
    return { error: 'Asset price is unavailable.' };
  }
  return result;
}

function usdValue(asset, amount) {
  const value = amount * asset.price;
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function createTransaction(type, details = {}) {
  transactionSequence += 1;
  const id = globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${transactionSequence.toString(36)}`;

  return {
    id,
    type,
    time: Date.now(),
    ...details,
  };
}

function optionalNote(note) {
  return typeof note === 'string' && note.trim() ? { note: note.trim() } : {};
}

function failure(error) {
  return { ok: false, error };
}

export function PortfolioProvider({ children }) {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);

  const commit = useCallback((nextState) => {
    stateRef.current = nextState;
    setState(nextState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable in private or restricted browsing contexts.
    }
  }, [state]);

  const addFakeMoney = useCallback((amountUsd, note) => {
    const amount = positiveNumber(amountUsd);
    if (amount === null) return failure('Enter a valid amount greater than zero.');

    const current = stateRef.current;
    const cashUsd = current.cashUsd + amount;
    if (!Number.isFinite(cashUsd)) return failure('Amount is too large.');

    const transaction = createTransaction('add-money', {
      amount,
      usd: amount,
      ...optionalNote(note),
    });

    commit({
      cashUsd,
      holdings: current.holdings,
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const addFakeAsset = useCallback((assetId, amountValue, note) => {
    const { asset, error } = pricedAssetOrError(assetId);
    if (error) return failure(error);

    const amount = positiveNumber(amountValue);
    if (amount === null) return failure('Enter a valid amount greater than zero.');

    const usd = usdValue(asset, amount);
    if (usd === null) return failure('Amount is too large.');

    const current = stateRef.current;
    const nextAmount = balanceOf(current.holdings, assetId) + amount;
    if (!Number.isFinite(nextAmount)) return failure('Amount is too large.');

    const transaction = createTransaction('add-asset', {
      assetId,
      symbol: asset.symbol,
      amount,
      usd,
      ...optionalNote(note),
    });

    commit({
      cashUsd: current.cashUsd,
      holdings: { ...current.holdings, [assetId]: nextAmount },
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const resetPortfolio = useCallback(() => {
    const initialState = createInitialState();
    const transaction = createTransaction('reset', {
      note: 'Portfolio reset to initial balances.',
    });

    commit({ ...initialState, transactions: [transaction] });
    return { ok: true };
  }, [commit]);

  const swap = useCallback((fromId, toId, fromAmountValue) => {
    if (fromId === toId) return failure('Choose two different assets.');

    const fromResult = pricedAssetOrError(fromId);
    if (fromResult.error) return failure(fromResult.error);
    const toResult = pricedAssetOrError(toId);
    if (toResult.error) return failure(toResult.error);

    const fromAmount = positiveNumber(fromAmountValue);
    if (fromAmount === null) return failure('Enter a valid amount greater than zero.');

    const current = stateRef.current;
    const fromBalance = balanceOf(current.holdings, fromId);
    if (fromAmount > fromBalance) return failure('Insufficient asset balance.');

    const usd = usdValue(fromResult.asset, fromAmount);
    const toAmount = usd === null ? NaN : usd / toResult.asset.price;
    if (usd === null || !Number.isFinite(toAmount) || toAmount <= 0) {
      return failure('Unable to calculate this swap.');
    }

    const toBalance = balanceOf(current.holdings, toId);
    const nextToBalance = toBalance + toAmount;
    if (!Number.isFinite(nextToBalance)) return failure('Amount is too large.');

    const transaction = createTransaction('swap', {
      assetId: fromId,
      symbol: fromResult.asset.symbol,
      amount: fromAmount,
      usd,
      fromAssetId: fromId,
      fromSymbol: fromResult.asset.symbol,
      fromAmount,
      toAssetId: toId,
      toSymbol: toResult.asset.symbol,
      toAmount,
      note: `${fromResult.asset.symbol} to ${toResult.asset.symbol}`,
    });

    commit({
      cashUsd: current.cashUsd,
      holdings: {
        ...current.holdings,
        [fromId]: fromBalance - fromAmount,
        [toId]: nextToBalance,
      },
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const send = useCallback((assetId, amountValue, address) => {
    const { asset, error } = pricedAssetOrError(assetId);
    if (error) return failure(error);

    const amount = positiveNumber(amountValue);
    if (amount === null) return failure('Enter a valid amount greater than zero.');
    if (typeof address !== 'string' || !address.trim()) {
      return failure('Enter a destination address.');
    }

    const usd = usdValue(asset, amount);
    if (usd === null) return failure('Amount is too large.');

    const current = stateRef.current;
    const balance = balanceOf(current.holdings, assetId);
    if (amount > balance) return failure('Insufficient asset balance.');

    const transaction = createTransaction('send', {
      assetId,
      symbol: asset.symbol,
      amount,
      usd,
      address: address.trim(),
      note: `Sent to ${address.trim()}`,
    });

    commit({
      cashUsd: current.cashUsd,
      holdings: { ...current.holdings, [assetId]: balance - amount },
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const receive = useCallback((assetId, amountValue) => {
    const { asset, error } = pricedAssetOrError(assetId);
    if (error) return failure(error);

    const amount = positiveNumber(amountValue);
    if (amount === null) return failure('Enter a valid amount greater than zero.');

    const usd = usdValue(asset, amount);
    if (usd === null) return failure('Amount is too large.');

    const current = stateRef.current;
    const nextAmount = balanceOf(current.holdings, assetId) + amount;
    if (!Number.isFinite(nextAmount)) return failure('Amount is too large.');

    const transaction = createTransaction('receive', {
      assetId,
      symbol: asset.symbol,
      amount,
      usd,
    });

    commit({
      cashUsd: current.cashUsd,
      holdings: { ...current.holdings, [assetId]: nextAmount },
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const buyAsset = useCallback((assetId, usdAmountValue) => {
    const { asset, error } = pricedAssetOrError(assetId);
    if (error) return failure(error);

    const usdAmount = positiveNumber(usdAmountValue);
    if (usdAmount === null) return failure('Enter a valid amount greater than zero.');

    const current = stateRef.current;
    if (usdAmount > current.cashUsd) return failure('Insufficient USD cash balance.');

    const amount = usdAmount / asset.price;
    if (!Number.isFinite(amount) || amount <= 0) return failure('Unable to calculate this purchase.');

    const nextAmount = balanceOf(current.holdings, assetId) + amount;
    if (!Number.isFinite(nextAmount)) return failure('Amount is too large.');

    const transaction = createTransaction('buy', {
      assetId,
      symbol: asset.symbol,
      amount,
      usd: usdAmount,
    });

    commit({
      cashUsd: current.cashUsd - usdAmount,
      holdings: { ...current.holdings, [assetId]: nextAmount },
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const sellAsset = useCallback((assetId, amountValue) => {
    const { asset, error } = pricedAssetOrError(assetId);
    if (error) return failure(error);

    const amount = positiveNumber(amountValue);
    if (amount === null) return failure('Enter a valid amount greater than zero.');

    const current = stateRef.current;
    const balance = balanceOf(current.holdings, assetId);
    if (amount > balance) return failure('Insufficient asset balance.');

    const usd = usdValue(asset, amount);
    if (usd === null) return failure('Amount is too large.');

    const cashUsd = current.cashUsd + usd;
    if (!Number.isFinite(cashUsd)) return failure('Amount is too large.');

    const transaction = createTransaction('sell', {
      assetId,
      symbol: asset.symbol,
      amount,
      usd,
    });

    commit({
      cashUsd,
      holdings: { ...current.holdings, [assetId]: balance - amount },
      transactions: [transaction, ...current.transactions],
    });
    return { ok: true };
  }, [commit]);

  const totals = useMemo(() => {
    let holdingsUsd = 0;
    let previousHoldingsUsd = 0;

    for (const asset of ASSETS) {
      const amount = balanceOf(state.holdings, asset.id);
      const value = usdValue(asset, amount);
      if (value === null) continue;

      holdingsUsd += value;
      const changeRate = 1 + asset.change24h / 100;
      const previousValue = Number.isFinite(changeRate) && changeRate > 0
        ? value / changeRate
        : value;
      previousHoldingsUsd += Number.isFinite(previousValue) ? previousValue : value;
    }

    const totalChange24hUsd = holdingsUsd - previousHoldingsUsd;
    const totalChange24hPct = previousHoldingsUsd > 0
      ? (totalChange24hUsd / previousHoldingsUsd) * 100
      : 0;
    const totalUsd = state.cashUsd + holdingsUsd;

    return {
      totalUsd: Number.isFinite(totalUsd) ? totalUsd : 0,
      totalChange24hUsd: Number.isFinite(totalChange24hUsd) ? totalChange24hUsd : 0,
      totalChange24hPct: Number.isFinite(totalChange24hPct) ? totalChange24hPct : 0,
    };
  }, [state.cashUsd, state.holdings]);

  const value = useMemo(() => ({
    assets: ASSETS,
    holdings: state.holdings,
    cashUsd: state.cashUsd,
    transactions: state.transactions,
    ...totals,
    addFakeMoney,
    addFakeAsset,
    resetPortfolio,
    swap,
    send,
    receive,
    buyAsset,
    sellAsset,
  }), [
    state,
    totals,
    addFakeMoney,
    addFakeAsset,
    resetPortfolio,
    swap,
    send,
    receive,
    buyAsset,
    sellAsset,
  ]);

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error('usePortfolio must be used within a PortfolioProvider.');
  return context;
}
