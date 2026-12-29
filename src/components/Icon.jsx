const PATHS = {
  send: (
    <>
      <path d="M22 2 11 13" />
      <path d="m22 2-7 20-4-9-9-4Z" />
    </>
  ),
  receive: (
    <>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </>
  ),
  swap: (
    <>
      <path d="M7 16V4" />
      <path d="m3 8 4-4 4 4" />
      <path d="M17 8v12" />
      <path d="m21 16-4 4-4-4" />
    </>
  ),
  buy: (
    <>
      <polygon points="6,1 18,1 23,12 18,23 6,23 1,12" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </>
  ),
  navPortfolio: (
    <>
      <circle cx="12" cy="12" r="9" fill="none" stroke="#F7931A" strokeWidth="4" strokeDasharray="12.6 43.95" transform="rotate(-90 12 12)" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="#8B5CF6" strokeWidth="4" strokeDasharray="12.6 43.95" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="#3FA9F5" strokeWidth="4" strokeDasharray="12.6 43.95" transform="rotate(90 12 12)" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="#2EBD5A" strokeWidth="4" strokeDasharray="12.6 43.95" transform="rotate(180 12 12)" />
    </>
  ),
  navWallet: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" fill="#7B5CFF" stroke="none" />
      <circle cx="16.5" cy="14" r="2" fill="#F5A623" stroke="none" />
    </>
  ),
  navExchange: (
    <>
      <path d="M2.5 5.5H12.5V2L21.5 7.2 12.5 12.4V9H2.5Z" fill="#F5A623" stroke="none" />
      <path d="M21.5 18.5H11.5V22L2.5 16.8 11.5 11.6V15H21.5Z" fill="#3FA9F5" stroke="none" />
    </>
  ),
  navBuy: (
    <>
      <defs>
        <linearGradient id="navBuyGrad" x1="1" y1="1" x2="23" y2="23" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3FA9F5" />
          <stop offset="1" stopColor="#7B3FE4" />
        </linearGradient>
      </defs>
      <polygon points="6,1 18,1 23,12 18,23 6,23 1,12" fill="none" stroke="url(#navBuyGrad)" />
      <path d="M12 8v8" stroke="#FFFFFF" />
      <path d="M8 12h8" stroke="#FFFFFF" />
    </>
  ),
  navMarkets: (
    <>
      <defs>
        <linearGradient id="navMarketsGrad" x1="3" y1="12" x2="21" y2="12" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3FA9F5" />
          <stop offset="1" stopColor="#F5A623" />
        </linearGradient>
      </defs>
      <path d="m3 18 6-6 4 3 8-9" fill="none" stroke="url(#navMarketsGrad)" />
      <path d="M15.5 6H21v5.5" fill="none" stroke="url(#navMarketsGrad)" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  support: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="m5.64 5.64 3.54 3.54" />
      <path d="m14.83 9.17 3.53-3.53" />
      <path d="m14.83 14.83 3.53 3.53" />
      <path d="m9.17 14.83-3.53 3.53" />
    </>
  ),
  zap: (
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  ),
  portfolio: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M12 11v6" />
      <path d="M9 14h6" />
    </>
  ),
  assets: (
    <>
      <circle cx="8" cy="8" r="5" />
      <circle cx="16" cy="16" r="5" />
      <path d="M13.5 5.5a5 5 0 0 1 5 5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  close: (
    <>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </>
  ),
  chevronRight: <path d="m9 18 6-6-6-6" />,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  copy: (
    <>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  arrowUp: (
    <>
      <path d="M12 19V5" />
      <path d="m5 12 7-7 7 7" />
    </>
  ),
  arrowDown: (
    <>
      <path d="M12 5v14" />
      <path d="m19 12-7 7-7-7" />
    </>
  ),
  wallet: (
    <>
      <path d="M20 7H5a2 2 0 0 1 0-4h13v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1" />
      <path d="M16 14h.01" />
    </>
  ),
  market: (
    <>
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  warning: (
    <>
      <path d="m10.29 3.86-8.2 14.2A2 2 0 0 0 3.82 21h16.36a2 2 0 0 0 1.73-2.94l-8.2-14.2a2 2 0 0 0-3.42 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  external: (
    <>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <path d="m2 2 20 20" />
    </>
  ),
  refresh: (
    <>
      <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
      <path d="M3 21v-5h5" />
      <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
      <path d="M21 3v5h-5" />
    </>
  ),
  star: (
    <path d="m12 3 2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.77l-5.8 3.05 1.11-6.46-4.7-4.58 6.49-.94L12 3Z" />
  ),
}

const ALIASES = {
  markets: 'market',
  transactions: 'history',
  activity: 'history',
}

export default function Icon({ name, size = 20, stroke = 1.8, className }) {
  const key = ALIASES[name] || name
  const content = PATHS[key] || <circle cx="12" cy="12" r="3" />

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {content}
    </svg>
  )
}
