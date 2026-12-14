import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export interface Route { path: string; params: URLSearchParams }

const RouterCtx = createContext<{ route: Route; navigate: (to: string, opts?: { replace?: boolean }) => void } | null>(null)

function parse(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [path, query] = raw.split('?')
  return { path: path || '/', params: new URLSearchParams(query || '') }
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<Route>(parse)
  useEffect(() => {
    const onHash = () => { setRoute(parse()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.history.replaceState(window.history.state, '', '#/')
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    const target = '#' + (to.startsWith('/') ? to : '/' + to)
    if (window.location.hash === target) { window.scrollTo({ top: 0 }); return }
    if (opts?.replace) window.location.replace(target)
    else window.location.hash = target
    setRoute(parse())
    window.scrollTo({ top: 0 })
  }, [])
  const value = useMemo(() => ({ route, navigate }), [route, navigate])
  return <RouterCtx.Provider value={value}>{children}</RouterCtx.Provider>
}

export function useRouter() {
  const ctx = useContext(RouterCtx)
  if (!ctx) throw new Error('useRouter outside provider')
  return ctx
}
