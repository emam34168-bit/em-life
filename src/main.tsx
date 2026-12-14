import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => {
      /* offline support unavailable — the app still works */
    })
  })
}

 // Capacitor Android hardware back: preserve hash navigation.
type NativeApp = {
  addListener: (event: 'backButton', listener: (event: { canGoBack: boolean }) => void) => Promise<unknown>
  exitApp: () => Promise<void>
}
const native = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { App?: NativeApp } } }).Capacitor
if (native?.isNativePlatform?.()) {
  const app = native.Plugins?.App ?? (native as unknown as { registerPlugin?: (name: string) => NativeApp }).registerPlugin?.('App')
  app?.addListener('backButton', ({ canGoBack }) => {
    const hash = window.location.hash
    if (hash && hash !== '#/') {
      if (canGoBack) window.history.back()
      else window.location.hash = '#/'
    } else if (window.confirm(document.documentElement.lang === 'ar' ? 'هل تريد الخروج من التطبيق؟' : 'Exit EM Life?')) {
      void app.exitApp()
    }
  })
}
