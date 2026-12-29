import Icon from '../components/Icon.jsx'
import SwapWidget from '../components/SwapWidget.jsx'
import '../styles/swap-screen.css'

export default function SwapScreen({ onNavigate, assetId }) {
  return (
    <section className="swap-screen">
      <header className="swap-head">
        <span className="swap-head-icon">
          <Icon name="swap" size={22} />
        </span>
        <div className="swap-head-text">
          <h1 className="swap-title">Swap</h1>
          <p className="swap-subtitle">Trade one asset for another at the live market rate.</p>
        </div>
      </header>

      <div className="swap-body">
        <SwapWidget defaultFrom={assetId || undefined} />
      </div>
    </section>
  )
}
