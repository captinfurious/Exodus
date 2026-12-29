import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import '../styles/toast.css'

const ToastContext = createContext(null)

const KINDS = {
  success: { icon: 'check', label: 'Success' },
  error: { icon: 'warning', label: 'Error' },
  info: { icon: null, label: 'Info' },
}

const AUTO_DISMISS_MS = 3000

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextIdRef = useRef(1)
  const timersRef = useRef(new Map())

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (message, kind = 'info') => {
      if (message === null || message === undefined || message === '') return

      const normalizedKind = KINDS[kind] ? kind : 'info'
      const id = nextIdRef.current
      nextIdRef.current += 1

      setToasts((current) => [...current, { id, message, kind: normalizedKind }])

      const timer = setTimeout(() => dismiss(id), AUTO_DISMISS_MS)
      timersRef.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport">
        {toasts.map((toast) => {
          const config = KINDS[toast.kind]
          return (
            <div
              key={toast.id}
              className={`toast toast--${toast.kind}`}
              role={toast.kind === 'error' ? 'alert' : 'status'}
            >
              <span className="toast-icon" aria-hidden="true">
                {config.icon ? (
                  <Icon name={config.icon} size={16} stroke={2.2} />
                ) : (
                  <span className="toast-icon__letter">i</span>
                )}
              </span>
              <span className="toast-message">{toast.message}</span>
              <button
                type="button"
                className="toast-close toast-dismiss"
                aria-label={`Dismiss ${config.label.toLowerCase()} notification`}
                onClick={() => dismiss(toast.id)}
              >
                <Icon name="close" size={14} stroke={2} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
