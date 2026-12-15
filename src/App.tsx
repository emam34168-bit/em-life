import React from 'react'
import { AppProvider, useApp } from './store'
import { RouterProvider, useRouter } from './router'
import { Layout } from './components/Layout'
import { ConfirmHost, Toaster } from './components/ui'
import Dashboard from './pages/Dashboard'
import Finance from './pages/Finance'
import Tasks from './pages/Tasks'
import Work from './pages/Work'
import Bills from './pages/Bills'
import Attendance from './pages/Attendance'
import Fitness from './pages/Fitness'
import Deen from './pages/Deen'
import Goals from './pages/Goals'
import CalendarPage from './pages/Calendar'
import Settings from './pages/Settings'
import Onboarding from './pages/Onboarding'
import GymStreak from './pages/GymStreak'
import DailyTasks from './pages/DailyTasks'
import { DeviceReminderSync } from './components/DeviceReminders'
import { ChatTaskInboxProvider } from './components/ChatTaskInbox'

function LegacyTasksRedirect() {
  const { route, navigate } = useRouter()
  React.useEffect(() => {
    const query = route.params.toString()
    navigate(route.params.get('new') === 'task' ? '/work/tasks?' + query : '/gym', { replace: true })
  }, [navigate, route.params])
  return null
}

function Routes() {
  const { state, ready } = useApp()
  const { route } = useRouter()

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-[var(--accent)]" />
      </div>
    )
  }

  if (!state.settings.onboarded) return <Onboarding />

  const page = (() => {
    switch (route.path) {
      case '/finance': return <Finance />
      case '/tasks': return route.params.get('new') === 'task' ? <LegacyTasksRedirect /> : <DailyTasks />
      case '/gym': return <GymStreak />
      case '/work/tasks': return <Tasks />
      case '/work': return <Work />
      case '/bills': return <Bills />
      case '/attendance': return <Attendance />
      case '/fitness': return <Fitness />
      case '/deen': return <Deen />
      case '/goals': return <Goals />
      case '/calendar': return <CalendarPage />
      case '/settings': return <Settings />
      default: return <Dashboard />
    }
  })()

  return (
    <Layout>
      {page}
    </Layout>
  )
}

export default function App() {
  return (
    <AppProvider>
      <RouterProvider>
        <ChatTaskInboxProvider><DeviceReminderSync /><Routes /></ChatTaskInboxProvider>
        <Toaster />
        <ConfirmHost />
      </RouterProvider>
    </AppProvider>
  )
}
