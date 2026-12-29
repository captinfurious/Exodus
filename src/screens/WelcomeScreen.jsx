import Icon from '../components/Icon.jsx'
import '../styles/welcome.css'

export default function WelcomeScreen({ onNavigate }) {
  return (
    <div className="welcome-screen">
      <main className="welcome-card">
        <img
          className="welcome-logo"
          src="/assets/exodus-logo.svg"
          alt="Exodus"
          width="184"
          height="41"
        />

        <h1 className="welcome-title">Your crypto, all in one place.</h1>
        <p className="welcome-tagline">
          Hold, send, swap and grow your portfolio in a wallet that is yours alone.
          Start fresh or bring an existing wallet with you.
        </p>

        <div className="welcome-actions">
          <button
            type="button"
            className="welcome-btn welcome-btn--primary"
            onClick={() => onNavigate?.('portfolio')}
          >
            <Icon name="plus" size={18} />
            Create a new wallet
          </button>
          <button
            type="button"
            className="welcome-btn welcome-btn--secondary"
            onClick={() => onNavigate?.('portfolio')}
          >
            <Icon name="wallet" size={18} />
            Import wallet
          </button>
        </div>

        <p className="welcome-points">Self-custodial · 20 assets · Instant swaps</p>
        <p className="welcome-footnote">Self-custodial · Your keys, your crypto</p>
      </main>
    </div>
  )
}
