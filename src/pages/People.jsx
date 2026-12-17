import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const genPass = () => 'Jm' + Math.random().toString(36).slice(2, 6) + '@' + Math.floor(1000 + Math.random() * 9000)

// We pass onViewStatement down from App
export default function People({ onViewStatement }) {
  const [tab, setTab] = useState('users')
  const [branches, setBranches] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [showPass, setShowPass] = useState(false)

  const [bName, setBName] = useState(''); const [bLoc, setBLoc] = useState('')
  const [sName, setSName] = useState(''); const [sPhone, setSPhone] = useState('')
  const [sBank, setSBank] = useState(''); const [sAcct, setSAcct] = useState(''); const [sAcctName, setSAcctName] = useState('')
  const [uRole, setURole] = useState('manager')
  const [uName, setUName] = useState(''); const [uEmail, setUEmail] = useState('')
  const [uPhone, setUPhone] = useState(''); const [uPass, setUPass] = useState(genPass())
  const [uBranch, setUBranch] = useState(''); const [uSupplier, setUSupplier] = useState('')

  const SUPABASE_URL = 'https://ahgrlsnxpyanfnxdjhhp.supabase.co'
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoZ3Jsc254cHlhbmZueGRqaGhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDc0MzcsImV4cCI6MjExMjk4MzQzN30.JFUv2TIRXfQO6ffg_LpWgoLqDCzH8tBuXV97M47DidM'

  const load = async () => {
    const { data: b } = await supabase.from('branches').select('id, name').order('name')
    const { data: s } = await supabase.from('suppliers').select('id, full_name').order('full_name')
    const { data: u } = await supabase.from('profiles').select('id, role, full_name, phone, branch:branches(id, name), supplier:suppliers(id, full_name)').order('created_at', { ascending: false })
    if (b) setBranches(b); if (s) setSuppliers(s); if (u) setUsers(u)
  }
  useEffect(() => { load() }, [])

  const addBranch = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    const { error } = await supabase.from('branches').insert([{ name: bName, location: bLoc }])
    if (error) setMessage('Error: ' + error.message); else { setMessage('Branch added!'); setBName(''); setBLoc(''); load() }
    setLoading(false)
  }
  const addSupplier = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    const { error } = await supabase.from('suppliers').insert([{ full_name: sName, phone: sPhone, bank_name: sBank, account_number: sAcct, account_name: sAcctName }])
    if (error) setMessage('Error: ' + error.message); else { setMessage('Supplier added!'); setSName(''); setSPhone(''); setSBank(''); setSAcct(''); setSAcctName(''); load() }
    setLoading(false)
  }

  const addUser = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    if (uRole === 'manager' && !uBranch) { setMessage('Select a branch for the manager'); setLoading(false); return }
    if (uRole === 'supplier' && !uSupplier) { setMessage('Select a supplier'); setLoading(false); return }

    const { data: { session } } = await supabase.auth.getSession()
    try {
      const res = await fetch(SUPABASE_URL + '/functions/v1/create-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (session?.access_token || ''), 'apikey': SUPABASE_ANON_KEY },
        body: JSON.stringify({ email: uEmail, password: uPass, full_name: uName, phone: uPhone, role: uRole, branch_id: uRole === 'manager' ? uBranch : null, supplier_id: uRole === 'supplier' ? uSupplier : null }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) setMessage('Error: ' + (json.error || json.message || ('HTTP ' + res.status)))
      else { setMessage(`Created! Login — Email: ${uEmail} | Password: ${uPass}`); setUName(''); setUEmail(''); setUPass(genPass()); setShowPass(false); load() }
    } catch (err) { setMessage('Network error: ' + err.message) }
    setLoading(false)
  }

  const tabs = [['users', '👥 Users'], ['branch', '🏬 Branches'], ['supplier', '🧑‍🌾 Suppliers']]

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-10"><h1 className="text-xl font-bold text-center">People & Setup</h1></div>
      <div className="p-4 max-w-2xl mx-auto space-y-4">
        <div className="flex bg-white rounded-lg shadow p-1">
          {tabs.map(([v, l]) => (
            <button key={v} onClick={() => { setTab(v); setMessage('') }} className={`flex-1 p-3 rounded-md text-xs font-bold ${tab === v ? 'bg-green-600 text-white' : 'text-gray-600'}`}>{l}</button>
          ))}
        </div>

        {message && <div className={`p-3 rounded-lg text-sm font-medium ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{message}</div>}

        {tab === 'branch' && (
          <div className="space-y-4">
            <form onSubmit={addBranch} className="bg-white p-4 rounded-lg shadow space-y-3">
              <h3 className="font-bold text-gray-700">New Branch</h3>
              <input placeholder="Name" value={bName} onChange={(e) => setBName(e.target.value)} className="w-full p-3 border rounded-lg" required />
              <input placeholder="Location" value={bLoc} onChange={(e) => setBLoc(e.target.value)} className="w-full p-3 border rounded-lg" />
              <button disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Saving…' : 'Save Branch'}</button>
            </form>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <h3 className="font-bold text-gray-700 p-3 border-b">All Branches (Tap to view)</h3>
              {branches.map(b => (
                <div key={b.id} onClick={() => onViewStatement('branch', b.id, b.name)} className="p-3 border-b last:border-0 flex justify-between items-center active:bg-gray-50 cursor-pointer">
                  <div><p className="text-sm font-bold text-gray-800">{b.name}</p><p className="text-xs text-gray-500">{b.location}</p></div>
                  <span className="text-green-600">→</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'supplier' && (
          <div className="space-y-4">
            <form onSubmit={addSupplier} className="bg-white p-4 rounded-lg shadow space-y-3">
              <h3 className="font-bold text-gray-700">New Supplier</h3>
              <input placeholder="Full Name" value={sName} onChange={(e) => setSName(e.target.value)} className="w-full p-3 border rounded-lg" required />
              <input placeholder="Phone" value={sPhone} onChange={(e) => setSPhone(e.target.value)} className="w-full p-3 border rounded-lg" />
              <input placeholder="Bank Name" value={sBank} onChange={(e) => setSBank(e.target.value)} className="w-full p-3 border rounded-lg" />
              <input placeholder="Account Number" value={sAcct} onChange={(e) => setSAcct(e.target.value)} className="w-full p-3 border rounded-lg" />
              <input placeholder="Account Name" value={sAcctName} onChange={(e) => setSAcctName(e.target.value)} className="w-full p-3 border rounded-lg" />
              <button disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Saving…' : 'Save Supplier'}</button>
            </form>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <h3 className="font-bold text-gray-700 p-3 border-b">All Suppliers (Tap to view)</h3>
              {suppliers.map(s => (
                <div key={s.id} onClick={() => onViewStatement('supplier', s.id, s.full_name)} className="p-3 border-b last:border-0 flex justify-between items-center active:bg-gray-50 cursor-pointer">
                  <div><p className="text-sm font-bold text-gray-800">{s.full_name}</p><p className="text-xs text-gray-500">{s.phone}</p></div>
                  <span className="text-green-600">→</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <form onSubmit={addUser} className="bg-white p-4 rounded-lg shadow space-y-3">
            <h3 className="font-bold text-gray-700">Create Login (Manager / Supplier)</h3>
            <div className="flex bg-gray-100 rounded-lg p-1">
              {['manager', 'supplier'].map(r => (
                <button type="button" key={r} onClick={() => setURole(r)} className={`flex-1 p-2 rounded text-xs font-bold uppercase ${uRole === r ? 'bg-green-600 text-white' : 'text-gray-600'}`}>{r}</button>
              ))}
            </div>
            <input placeholder="Full Name" value={uName} onChange={(e) => setUName(e.target.value)} className="w-full p-3 border rounded-lg" required />
            <input type="email" placeholder="Email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} className="w-full p-3 border rounded-lg" required />
            <input placeholder="Phone" value={uPhone} onChange={(e) => setUPhone(e.target.value)} className="w-full p-3 border rounded-lg" />
            {uRole === 'manager' ? (
              <select value={uBranch} onChange={(e) => setUBranch(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
                <option value="">Select Branch *</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            ) : (
              <select value={uSupplier} onChange={(e) => setUSupplier(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
                <option value="">Select Supplier *</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            )}
            <div className="flex gap-2">
              <input type={showPass ? 'text' : 'password'} value={uPass} onChange={(e) => setUPass(e.target.value)} className="flex-1 p-3 border rounded-lg" required />
              <button type="button" onClick={() => setShowPass(!showPass)} className="px-3 bg-gray-200 rounded-lg text-sm">{showPass ? '🙈' : '👁'}</button>
              <button type="button" onClick={() => setUPass(genPass())} className="px-3 bg-green-100 text-green-700 rounded-lg text-sm font-bold">New</button>
            </div>
            <button disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Creating…' : 'Create Login'}</button>
          </form>
        )}
      </div>
    </div>
  )
}
