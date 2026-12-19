import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const genPass = () => 'Jm' + Math.random().toString(36).slice(2, 6) + '@' + Math.floor(1000 + Math.random() * 9000)
const SUPABASE_URL = 'https://ahgrlsnxpyanfnxdjhhp.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoZ3Jsc254cHlhbmZueGRqaGhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDc0MzcsImV4cCI6MjExMjk4MzQzN30.JFUv2TIRXfQO6ffg_LpWgoLqDCzH8tBuXV97M47DidM'
const PER_PAGE = 20

export default function People({ onViewStatement }) {
  const [tab, setTab] = useState('users')
  const [branches, setBranches] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [showInactive, setShowInactive] = useState(false)
  const [editing, setEditing] = useState(null)

  // search + pagination for suppliers
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [bName, setBName] = useState('')
  const [bLoc, setBLoc] = useState('')
  const [sName, setSName] = useState('')
  const [sPhone, setSPhone] = useState('')
  const [sBank, setSBank] = useState('')
  const [sAcct, setSAcct] = useState('')
  const [sAcctName, setSAcctName] = useState('')
  const [uRole, setURole] = useState('manager')
  const [uName, setUName] = useState('')
  const [uEmail, setUEmail] = useState('')
  const [uPhone, setUPhone] = useState('')
  const [uPass, setUPass] = useState(genPass())
  const [uBranch, setUBranch] = useState('')
  const [uSupplier, setUSupplier] = useState('')

  const load = async () => {
    const { data: b } = await supabase.from('branches').select('id, name, location').order('name')
    const { data: s } = await supabase.from('suppliers').select('id, full_name, phone, bank_name, account_number, account_name, is_active').order('full_name')
    const { data: p } = await supabase.from('profiles').select('id, role, full_name, phone, is_active, branch:branches(id,name), supplier:suppliers(id,full_name)').neq('role', 'admin').order('created_at', { ascending: false })
    if (b) setBranches(b)
    if (s) setSuppliers(s)
    if (p) setProfiles(p)
  }
  useEffect(() => { load() }, [])

  const addBranch = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    const { error } = await supabase.from('branches').insert([{ name: bName, location: bLoc }])
    if (error) setMessage('Error: ' + error.message)
    else { setMessage('Branch added!'); setBName(''); setBLoc(''); load() }
    setLoading(false)
  }

  const addSupplier = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    const { error } = await supabase.from('suppliers').insert([{ full_name: sName, phone: sPhone, bank_name: sBank, account_number: sAcct, account_name: sAcctName }])
    if (error) setMessage('Error: ' + error.message)
    else { setMessage('Supplier added!'); setSName(''); setSPhone(''); setSBank(''); setSAcct(''); setSAcctName(''); load() }
    setLoading(false)
  }

  const addUser = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    if (uRole === 'manager' && !uBranch) { setMessage('Select a branch'); setLoading(false); return }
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
      else { setMessage('Created! Email: ' + uEmail + ' | Password: ' + uPass); setUName(''); setUEmail(''); setUPass(genPass()); setShowPass(false); load() }
    } catch (err) { setMessage('Network error: ' + err.message) }
    setLoading(false)
  }

  const startEditSupplier = (s) => setEditing({ kind: 'supplier', id: s.id, full_name: s.full_name, phone: s.phone || '', bank_name: s.bank_name || '', account_number: s.account_number || '', account_name: s.account_name || '' })
  const startEditProfile = (p) => setEditing({ kind: 'profile', id: p.id, role: p.role, full_name: p.full_name, phone: p.phone || '', branch_id: p.branch?.id || '', supplier_id: p.supplier?.id || '' })

  const saveEdit = async (e) => {
    e.preventDefault(); setLoading(true); setMessage('')
    if (editing.kind === 'supplier') {
      const { error } = await supabase.from('suppliers').update({ full_name: editing.full_name, phone: editing.phone, bank_name: editing.bank_name, account_number: editing.account_number, account_name: editing.account_name }).eq('id', editing.id)
      if (error) setMessage('Error: ' + error.message)
      else { setMessage('Supplier updated!'); setEditing(null); load() }
    } else {
      const patch = { full_name: editing.full_name, phone: editing.phone }
      if (editing.role === 'manager') patch.branch_id = editing.branch_id || null
      if (editing.role === 'supplier') patch.supplier_id = editing.supplier_id || null
      const { error } = await supabase.from('profiles').update(patch).eq('id', editing.id)
      if (error) setMessage('Error: ' + error.message)
      else { setMessage('User updated!'); setEditing(null); load() }
    }
    setLoading(false)
  }

  const delSupplier = async (s) => {
    if (!confirm(`Delete supplier "${s.full_name}"? If they have transactions they will be deactivated instead.`)) return
    setLoading(true); setMessage('')
    const { error } = await supabase.from('suppliers').delete().eq('id', s.id)
    if (error) {
      const { error: e2 } = await supabase.from('suppliers').update({ is_active: false }).eq('id', s.id)
      if (e2) setMessage('Error: ' + e2.message)
      else setMessage('Supplier has history — deactivated (hidden) instead of deleted.')
    } else setMessage('Supplier deleted.')
    load(); setLoading(false)
  }
  const reactivateSupplier = async (s) => { await supabase.from('suppliers').update({ is_active: true }).eq('id', s.id); load() }

  const delProfile = async (p) => {
    if (!confirm(`Remove login for ${p.full_name}? Their app access will be revoked.`)) return
    setLoading(true); setMessage('')
    const { error } = await supabase.from('profiles').delete().eq('id', p.id)
    if (error) setMessage('Error: ' + error.message)
    else { setMessage('Login removed. (To fully delete the email account, remove it in Supabase → Authentication → Users.)'); load() }
    setLoading(false)
  }

  // ===== derived supplier list: active filter -> search -> paginate =====
  const activeSuppliers = showInactive ? suppliers : suppliers.filter(s => s.is_active !== false)
  const q = search.trim().toLowerCase()
  const searched = q
    ? activeSuppliers.filter(s => (s.full_name || '').toLowerCase().includes(q) || (s.phone || '').toLowerCase().includes(q))
    : activeSuppliers
  const totalPages = Math.max(1, Math.ceil(searched.length / PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pageItems = searched.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  const tabs = [['users', '👥 Users'], ['branch', '🏬 Branches'], ['supplier', '🧑‍🌾 Suppliers']]

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-10"><h1 className="text-xl font-bold text-center">People & Setup</h1></div>
      <div className="p-4 max-w-2xl mx-auto space-y-4">
        <div className="flex bg-white rounded-lg shadow p-1">
          {tabs.map(([v, l]) => (
            <button key={v} onClick={() => { setTab(v); setMessage(''); setEditing(null); setSearch(''); setPage(1) }} className={`flex-1 p-3 rounded-md text-xs font-bold ${tab === v ? 'bg-green-600 text-white' : 'text-gray-600'}`}>{l}</button>
          ))}
        </div>

        {message && <div className={`p-3 rounded-lg text-sm font-medium ${message.indexOf('Error') === 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{message}</div>}

        {/* USERS */}
        {tab === 'users' && (
          <>
            <form onSubmit={addUser} className="bg-white p-4 rounded-lg shadow space-y-3">
              <h3 className="font-bold text-gray-700">Create Login (Manager / Supplier)</h3>
              <div className="flex bg-gray-100 rounded-lg p-1">
                {['manager', 'supplier'].map((r) => (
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
              <button disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Creating...' : 'Create Login'}</button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <h3 className="font-bold text-gray-700 p-3 border-b">Existing Logins ({profiles.length})</h3>
              {profiles.map((p) => (
                <div key={p.id} className="p-3 border-b last:border-0 flex justify-between items-center">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-gray-800">{p.full_name}</p>
                    <p className="text-xs text-gray-500">{p.role}{p.branch ? ` • ${p.branch.name}` : ''}{p.supplier ? ` • ${p.supplier.full_name}` : ''}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => startEditProfile(p)} className="text-blue-600 text-lg">✏️</button>
                    <button onClick={() => delProfile(p)} className="text-red-600 text-lg">🗑</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* BRANCHES */}
        {tab === 'branch' && (
          <div className="space-y-4">
            <form onSubmit={addBranch} className="bg-white p-4 rounded-lg shadow space-y-3">
              <h3 className="font-bold text-gray-700">New Branch</h3>
              <input placeholder="Name" value={bName} onChange={(e) => setBName(e.target.value)} className="w-full p-3 border rounded-lg" required />
              <input placeholder="Location" value={bLoc} onChange={(e) => setBLoc(e.target.value)} className="w-full p-3 border rounded-lg" />
              <button disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Saving...' : 'Save Branch'}</button>
            </form>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <h3 className="font-bold text-gray-700 p-3 border-b">All Branches (Tap to view)</h3>
              {branches.map((b) => (
                <div key={b.id} onClick={() => onViewStatement('branch', b.id, b.name)} className="p-3 border-b last:border-0 flex justify-between items-center active:bg-gray-50 cursor-pointer">
                  <div><p className="text-sm font-bold text-gray-800">{b.name}</p><p className="text-xs text-gray-500">{b.location}</p></div>
                  <span className="text-green-600">→</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUPPLIERS */}
        {tab === 'supplier' && (
          <div className="space-y-4">
            <form onSubmit={addSupplier} className="bg-white p-4 rounded-lg shadow space-y-3">
              <h3 className="font-bold text-gray-700">New Supplier</h3>
              <input placeholder="Full Name" value={sName} onChange={(e) => setSName(e.target.value)} className="w-full p-3 border rounded-lg" required />
              <input placeholder="Phone" value={sPhone} onChange={(e) => setSPhone(e.target.value)} className="w-full p-3 border rounded-lg" />
              <input placeholder="Bank Name" value={sBank} onChange={(e) => setSBank(e.target.value)} className="w-full p-3 border rounded-lg" />
              <input placeholder="Account Number" value={sAcct} onChange={(e) => setSAcct(e.target.value)} className="w-full p-3 border rounded-lg" />
              <input placeholder="Account Name" value={sAcctName} onChange={(e) => setSAcctName(e.target.value)} className="w-full p-3 border rounded-lg" />
              <button disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Saving...' : 'Save Supplier'}</button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-3 border-b">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-bold text-gray-700">All Suppliers ({searched.length})</h3>
                  <label className="text-xs text-gray-500 flex items-center gap-1"><input type="checkbox" checked={showInactive} onChange={(e) => { setShowInactive(e.target.checked); setPage(1) }} /> Show inactive</label>
                </div>
                <input
                  type="text"
                  placeholder="🔍 Search by name or phone..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="w-full p-3 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              {pageItems.length === 0 ? (
                <p className="text-center text-gray-500 py-6 text-sm">No suppliers found{q ? ` for "${search}"` : ''}.</p>
              ) : (
                pageItems.map((s) => (
                  <div key={s.id} className="p-3 border-b last:border-0 flex justify-between items-center">
                    <div onClick={() => onViewStatement('supplier', s.id, s.full_name)} className="flex-1 cursor-pointer active:bg-gray-50">
                      <p className={`text-sm font-bold ${s.is_active === false ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{s.full_name}</p>
                      <p className="text-xs text-gray-500">{s.phone}</p>
                    </div>
                    <div className="flex gap-2">
                      {s.is_active === false ? (
                        <button onClick={() => reactivateSupplier(s)} className="text-green-600 text-lg" title="Reactivate">♻️</button>
                      ) : (
                        <>
                          <button onClick={() => startEditSupplier(s)} className="text-blue-600 text-lg">✏️</button>
                          <button onClick={() => delSupplier(s)} className="text-red-600 text-lg">🗑</button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {totalPages > 1 && (
                <div className="p-3 border-t flex justify-between items-center">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    className="text-sm font-bold px-3 py-1 rounded bg-gray-100 text-gray-700 disabled:opacity-40"
                  >← Prev</button>
                  <span className="text-xs text-gray-600 font-bold">Page {safePage} of {totalPages}</span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    className="text-sm font-bold px-3 py-1 rounded bg-gray-100 text-gray-700 disabled:opacity-40"
                  >Next →</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {editing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setEditing(null)}>
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-gray-800 mb-4 text-lg">{editing.kind === 'supplier' ? 'Edit Supplier' : 'Edit ' + editing.role}</h3>
            <form onSubmit={saveEdit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-500">Full Name</label>
                <input value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} className="w-full p-3 border rounded-lg" required />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Phone</label>
                <input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} className="w-full p-3 border rounded-lg" />
              </div>
              {editing.kind === 'supplier' && (
                <>
                  <div><label className="text-xs font-bold text-gray-500">Bank Name</label><input value={editing.bank_name} onChange={(e) => setEditing({ ...editing, bank_name: e.target.value })} className="w-full p-3 border rounded-lg" /></div>
                  <div><label className="text-xs font-bold text-gray-500">Account Number</label><input value={editing.account_number} onChange={(e) => setEditing({ ...editing, account_number: e.target.value })} className="w-full p-3 border rounded-lg" /></div>
                  <div><label className="text-xs font-bold text-gray-500">Account Name</label><input value={editing.account_name} onChange={(e) => setEditing({ ...editing, account_name: e.target.value })} className="w-full p-3 border rounded-lg" /></div>
                </>
              )}
              {editing.kind === 'profile' && editing.role === 'manager' && (
                <div>
                  <label className="text-xs font-bold text-gray-500">Branch</label>
                  <select value={editing.branch_id} onChange={(e) => setEditing({ ...editing, branch_id: e.target.value })} className="w-full p-3 border rounded-lg bg-white">
                    <option value="">Select Branch</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}
              {editing.kind === 'profile' && editing.role === 'supplier' && (
                <div>
                  <label className="text-xs font-bold text-gray-500">Linked Supplier</label>
                  <select value={editing.supplier_id} onChange={(e) => setEditing({ ...editing, supplier_id: e.target.value })} className="w-full p-3 border rounded-lg bg-white">
                    <option value="">Select Supplier</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                  </select>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="flex-1 bg-gray-200 text-gray-700 p-3 rounded-lg font-bold">Cancel</button>
                <button type="submit" disabled={loading} className="flex-1 bg-green-600 text-white p-3 rounded-lg font-bold">{loading ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
