import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import RecordTransaction from './pages/RecordTransaction'
import Inventory from './pages/Inventory'
import People from './pages/People'

function App() {
  const [session, setSession] = useState(null)
  const [role, setRole] = useState('')
  const [view, setView] = useState('home')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session?.user) {
      supabase.from('profiles').select('role').eq('id', session.user.id).single().then(({ data }) => {
        if (data) setRole(data.role)
      })
    }
  }, [session])

  if (!session) return <Login />

  const NavItem = ({ id, icon, label }) => (
    <button onClick={() => setView(id)} className={`flex flex-col items-center text-xs font-bold flex-1 ${view === id ? 'text-green-700' : 'text-gray-400'}`}>
      <span className="text-xl mb-1">{icon}</span>{label}
    </button>
  )

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <div className="flex-1 overflow-y-auto">
        {view === 'home' && <Dashboard />}
        {view === 'record' && <RecordTransaction />}
        {view === 'stock' && <Inventory />}
        {view === 'people' && <People />}
      </div>
      <div className="bg-white border-t border-gray-200 flex justify-around p-2 z-20 shadow-lg">
        <NavItem id="home" icon="📊" label="Home" />
        {role === 'admin' && <NavItem id="record" icon="💰" label="Record" />}
        {(role === 'admin' || role === 'manager') && <NavItem id="stock" icon="📦" label="Stock" />}
        {role === 'admin' && <NavItem id="people" icon="👥" label="People" />}
      </div>
    </div>
  )
}

export default App
