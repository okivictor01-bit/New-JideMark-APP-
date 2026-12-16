import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AddData from './pages/AddData'

function App() {
  const [session, setSession] = useState(null)
  const [currentView, setCurrentView] = useState('dashboard')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (!session) {
    return <Login />
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <div className="flex-1 overflow-y-auto">
        {currentView === 'dashboard' ? <Dashboard /> : <AddData />}
      </div>

      {/* Bottom Navigation */}
      <div className="bg-white border-t border-gray-200 flex justify-around p-3 z-20 shadow-lg">
        <button
          onClick={() => setCurrentView('dashboard')}
          className={`flex flex-col items-center text-xs font-bold ${currentView === 'dashboard' ? 'text-green-700' : 'text-gray-400'}`}
        >
          <span className="text-xl mb-1">📊</span>
          Dashboard
        </button>
        <button
          onClick={() => setCurrentView('add')}
          className={`flex flex-col items-center text-xs font-bold ${currentView === 'add' ? 'text-green-700' : 'text-gray-400'}`}
        >
          <span className="text-xl mb-1">➕</span>
          Add Data
        </button>
      </div>
    </div>
  )
}

export default App
