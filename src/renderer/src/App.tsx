import { useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import RouteFinder from './pages/RouteFinder'
import RouteDetailPage from './pages/RouteDetail'
import AircraftSettings from './pages/AircraftSettings'
import LiveDataSettings from './pages/LiveDataSettings'
import Logbook from './pages/Logbook'
import ScenerySettings from './pages/ScenerySettings'
import SimConnectBadge from './components/SimConnectBadge'
import Onboarding from './components/Onboarding'

const navLinkClass = ({ isActive }: { isActive: boolean }): string =>
  `px-4 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
  }`

function App(): JSX.Element {
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [checkedOnboarding, setCheckedOnboarding] = useState(false)

  useEffect(() => {
    window.api.settings.get().then((s) => {
      setShowOnboarding(!s.onboardingComplete)
      setCheckedOnboarding(true)
    })
  }, [])

  if (!checkedOnboarding) return <div className="min-h-screen" />

  return (
    <div className="min-h-screen flex flex-col">
      {showOnboarding && <Onboarding onDone={() => setShowOnboarding(false)} />}
      <header className="border-b border-slate-800 px-6 py-4 flex items-center gap-6">
        <h1 className="text-lg font-semibold tracking-tight text-sky-400">MSFS Route Finder</h1>
        <nav className="flex gap-2">
          <NavLink to="/" end className={navLinkClass}>
            Route Finder
          </NavLink>
          <NavLink to="/aircraft" className={navLinkClass}>
            My Aircraft
          </NavLink>
          <NavLink to="/live-data" className={navLinkClass}>
            Live Data
          </NavLink>
          <NavLink to="/logbook" className={navLinkClass}>
            Logbook
          </NavLink>
          <NavLink to="/scenery" className={navLinkClass}>
            Scenery
          </NavLink>
        </nav>
        <div className="ml-auto">
          <SimConnectBadge />
        </div>
      </header>
      <main className="flex-1 px-6 py-6">
        <Routes>
          <Route path="/" element={<RouteFinder />} />
          <Route path="/routes/:id" element={<RouteDetailPage />} />
          <Route path="/aircraft" element={<AircraftSettings />} />
          <Route path="/live-data" element={<LiveDataSettings />} />
          <Route path="/logbook" element={<Logbook />} />
          <Route path="/scenery" element={<ScenerySettings />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
