export const ASSETS = [
  // exactly these 20, in this order. logo path for each is /assets/coins/<ticker>.svg (lowercase).
  { id: 'bitcoin',       symbol: 'BTC',  name: 'Bitcoin',        price: 97250.42, change24h:  2.14, color: '#F7931A', logo: '/assets/coins/btc.svg' },
  { id: 'ethereum',      symbol: 'ETH',  name: 'Ethereum',       price:  3412.87, change24h:  1.32, color: '#627EEA', logo: '/assets/coins/eth.svg' },
  { id: 'solana',        symbol: 'SOL',  name: 'Solana',         price:   214.63, change24h:  4.71, color: '#9945FF', logo: '/assets/coins/sol.svg' },
  { id: 'usd-coin',      symbol: 'USDC', name: 'USD Coin',       price:     1.00, change24h:  0.01, color: '#2775CA', logo: '/assets/coins/usdc.svg' },
  { id: 'tether',        symbol: 'USDT', name: 'Tether',         price:     1.00, change24h: -0.02, color: '#26A17B', logo: '/assets/coins/usdt.svg' },
  { id: 'binance-coin',  symbol: 'BNB',  name: 'BNB',            price:   712.40, change24h: -0.86, color: '#F3BA2F', logo: '/assets/coins/bnb.svg' },
  { id: 'ripple',        symbol: 'XRP',  name: 'XRP',            price:     2.41, change24h:  3.09, color: '#23292F', logo: '/assets/coins/xrp.svg' },
  { id: 'cardano',       symbol: 'ADA',  name: 'Cardano',        price:     0.94, change24h: -1.44, color: '#0033AD', logo: '/assets/coins/ada.svg' },
  { id: 'dogecoin',      symbol: 'DOGE', name: 'Dogecoin',       price:     0.31, change24h:  6.52, color: '#C2A633', logo: '/assets/coins/doge.svg' },
  { id: 'avalanche',     symbol: 'AVAX', name: 'Avalanche',      price:    38.76, change24h:  2.88, color: '#E84142', logo: '/assets/coins/avax.svg' },
  { id: 'polkadot',      symbol: 'DOT',  name: 'Polkadot',       price:     7.22, change24h: -0.51, color: '#E6007A', logo: '/assets/coins/dot.svg' },
  { id: 'chainlink',     symbol: 'LINK', name: 'Chainlink',      price:    22.84, change24h:  1.95, color: '#2A5ADA', logo: '/assets/coins/link.svg' },
  { id: 'polygon',       symbol: 'MATIC',name: 'Polygon',        price:     0.58, change24h: -2.13, color: '#8247E5', logo: '/assets/coins/matic.svg' },
  { id: 'litecoin',      symbol: 'LTC',  name: 'Litecoin',       price:   104.15, change24h:  0.77, color: '#BFBBBB', logo: '/assets/coins/ltc.svg' },
  { id: 'uniswap',       symbol: 'UNI',  name: 'Uniswap',        price:    12.63, change24h:  3.40, color: '#FF007A', logo: '/assets/coins/uni.svg' },
  { id: 'cosmos',        symbol: 'ATOM', name: 'Cosmos',         price:     7.85, change24h: -0.92, color: '#2E3148', logo: '/assets/coins/atom.svg' },
  { id: 'tron',          symbol: 'TRX',  name: 'TRON',           price:     0.24, change24h:  1.11, color: '#EF0027', logo: '/assets/coins/trx.svg' },
  { id: 'stellar',       symbol: 'XLM',  name: 'Stellar',        price:     0.42, change24h:  0.64, color: '#7D00FF', logo: '/assets/coins/xlm.svg' },
  { id: 'monero',        symbol: 'XMR',  name: 'Monero',         price:   198.30, change24h: -0.38, color: '#FF6600', logo: '/assets/coins/xmr.svg' },
  { id: 'near-protocol', symbol: 'NEAR', name: 'NEAR Protocol',  price:     6.12, change24h:  2.26, color: '#000000', logo: '/assets/coins/near.svg' },
]

export const INITIAL_HOLDINGS = {
  bitcoin: 0.42, ethereum: 3.15, solana: 45, 'usd-coin': 1250, ripple: 3200, chainlink: 120,
}
export const INITIAL_CASH_USD = 2500
export const DEFAULT_ASSET = 'bitcoin'
export function getAsset(id) {
  return ASSETS.find((asset) => asset.id === id)
}
