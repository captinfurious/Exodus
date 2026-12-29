import React, { useCallback, useEffect, useState } from 'react'
import { PortfolioProvider } from './state/store.jsx'
import { ToastProvider } from './components/Toast.jsx'
import Sidebar from './components/Sidebar.jsx'
import Header from './components/Header.jsx'
import AddMoneyMenu from './components/AddMoneyMenu.jsx'
import PortfolioScreen from './screens/PortfolioScreen.jsx'
import AssetsScreen from './screens/AssetsScreen.jsx'
import AssetDetailScreen from './screens/AssetDetailScreen.jsx'
import MarketsScreen from './screens/MarketsScreen.jsx'
import SwapScreen from './screens/SwapScreen.jsx'
import BuyScreen from './screens/BuyScreen.jsx'
import SendScreen from './screens/SendScreen.jsx'
import ReceiveScreen from './screens/ReceiveScreen.jsx'
import TransactionsScreen from './screens/TransactionsScreen.jsx'
import SettingsScreen from './screens/SettingsScreen.jsx'
import WelcomeScreen from './screens/WelcomeScreen.jsx'
import { ASSETS, DEFAULT_ASSET } from './data/assets.js'
import './styles/app.css'

const WELCOME_KEY = 'exodus-clone-welcomed'

function readWelcomed() {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === '1'
  } catch {
    return false
  }
}

function writeWelcomed() {
  try {
    window.localStorage.setItem(WELCOME_KEY, '1')
  } catch {
    // storage unavailable; keep going in-memory
  }
}

const SCREEN_TITLES = {
  portfolio: 'Portfolio',
  assets: 'Assets',
  markets: 'Markets',
  swap: 'Swap',
  buy: 'Buy / Sell',
  send: 'Send',
  receive: 'Receive',
  transactions: 'Activity',
  settings: 'Settings',
}

function getTitle(screen, assetId) {
  if (screen === 'asset') {
    const asset = ASSETS.find((a) => a.id === assetId)
    return asset ? asset.name : 'Asset'
  }
  return SCREEN_TITLES[screen] || 'Exodus'
}

function renderScreen(screen, assetId, navigate, openAddMoney) {
  switch (screen) {
    case 'portfolio':
      return (
        <PortfolioScreen
          onNavigate={navigate}
          onOpenAddMoney={openAddMoney}
          assetId={assetId}
        />
      )
    case 'assets':
      return <AssetsScreen onNavigate={navigate} assetId={assetId} />
    case 'asset':
      return <AssetDetailScreen onNavigate={navigate} assetId={assetId} />
    case 'markets':
      return <MarketsScreen onNavigate={navigate} assetId={assetId} />
    case 'swap':
      return <SwapScreen onNavigate={navigate} assetId={assetId} />
    case 'buy':
      return <BuyScreen onNavigate={navigate} assetId={assetId} />
    case 'send':
      return <SendScreen onNavigate={navigate} assetId={assetId} />
    case 'receive':
      return <ReceiveScreen onNavigate={navigate} assetId={assetId} />
    case 'transactions':
      return <TransactionsScreen onNavigate={navigate} assetId={assetId} />
    case 'settings':
      return <SettingsScreen onNavigate={navigate} assetId={assetId} />
    default:
      return (
        <PortfolioScreen
          onNavigate={navigate}
          onOpenAddMoney={openAddMoney}
          assetId={assetId}
        />
      )
  }
}

function Shell() {
  const [welcomed, setWelcomed] = useState(readWelcomed)
  const [screen, setScreen] = useState(welcomed ? 'portfolio' : 'welcome')
  const [assetId, setAssetId] = useState(DEFAULT_ASSET)
  const [addMoneyOpen, setAddMoneyOpen] = useState(false)

  const openAddMoney = useCallback(() => setAddMoneyOpen(true), [])
  const closeAddMoney = useCallback(() => setAddMoneyOpen(false), [])

  const navigate = useCallback(
    (next, id) => {
      if (next === 'add-money') {
        setAddMoneyOpen(true)
        return
      }
      if (next === 'welcome') {
        setScreen('welcome')
        return
      }
      if (!welcomed) {
        writeWelcomed()
        setWelcomed(true)
      }
      if (id !== undefined && id !== null) {
        setAssetId(id)
      }
      setScreen(next || 'portfolio')
    },
    [welcomed],
  )

  useEffect(() => {
    if (screen === 'welcome' && !welcomed) return
    if (screen !== 'welcome' && !welcomed) {
      writeWelcomed()
      setWelcomed(true)
    }
  }, [screen, welcomed])

  useEffect(() => {
    document.title = screen === 'welcome' ? 'Exodus' : `${getTitle(screen, assetId)} · Exodus`
  }, [screen, assetId])

  if (screen === 'welcome') {
    return (
      <div className="app-welcome">
        <WelcomeScreen onNavigate={navigate} assetId={assetId} />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Sidebar active={screen} onNavigate={navigate} />
      <div className="app-main">
        <Header title={getTitle(screen, assetId)} onOpenAddMoney={openAddMoney} />
        <main className="app-content" key={screen === 'asset' ? `asset-${assetId}` : screen}>
          {renderScreen(screen, assetId, navigate, openAddMoney)}
        </main>
      </div>
      <AddMoneyMenu open={addMoneyOpen} onClose={closeAddMoney} />
    </div>
  )
}

export default function App() {
  return (
    <PortfolioProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </PortfolioProvider>
  )
}
