import SwapWidget from '../components/SwapWidget.jsx'
import '../styles/swap-screen.css'

export default function SwapScreen({ onNavigate, assetId }) {
  return (
    <section className="swap-screen">
      <SwapWidget defaultFrom={assetId || undefined} />
    </section>
  )
}
