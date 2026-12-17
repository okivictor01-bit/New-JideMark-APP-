import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Dashboard() {
  const [transactions, setTransactions] = useState([])
  const [payables, setPayables] = useState(0)
  const [receivables, setReceivables] = useState(0)
  const [me, setMe] = useState({ role: '', name: '', branch: '' })
  const [loading, setLoading] = useState(true)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  useEffect(() => { fetchAll() }, [fromDate, toDate])

  const fetchAll = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: prof } = await supabase.from('profiles')
        .select('role, full_name, branch:branches(name)').eq('id', user.id).single()
      if (prof) setMe({ role: prof.role, name: prof.full_name, branch: prof.branch?.name || '' })
    }

    let q = supabase.from('transactions').select('*, suppliers(full_name), products(name), branches(name)')
      .order('created_at', { ascending: false })
    if (fromDate) q = q.gte('transaction_date', fromDate)
    if (toDate) q = q.lte('transaction_date', toDate)
    const { data: list } = await q.limit(20)
    if (list) setTransactions(list)

    // Net each supplier's account, then sum positives into the two cards
    const { data: all } = await supabase.from('transactions').select('supplier_id, category, total_amount')
    const map = {}
    ;(all || []).forEach(r => {
      if (!r.supplier_id) return
      const m = map[r.supplier_id] || (map[r.supplier_id] = { adv: 0, cash: 0, goods: 0 })
      const amt = Number(r.total_amount) || 0
      if (r.category === 'iou_advance') m.adv += amt
      else if (r.category === 'settlement') m.cash += amt
      else if (r.category === 'purchase') m.goods += amt
    })
    let pay = 0, rec = 0
    Object.values(map).forEach(m => {
      const net = m.adv + m.cash - m.goods
      if (net > 0) rec += net      // supplier owes company (IOU)
      else pay += -net             // company owes supplier
    })
    setPayables(pay)
    setReceivables(rec)
    setLoading(false)
  }

  const del = async (id) => {
    if (!confirm('Delete this transaction?')) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) alert('Failed: ' + error.message); else fetchAll()
  }

  const isAdmin = me.role === 'admin'
  const isSupplier = me.role === 'supplier'
  const title = isAdmin ? 'JideMark Admin' : isSupplier ? 'My Transactions' : (me.branch ? 'JideMark – ' + me.branch : 'JideMark')
  const payLabel = isSupplier ? 'You are owed' : 'Payables (We owe)'
  const recLabel = isSupplier ? 'You owe (IOU)' : 'Receivables (IOU)'

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-green-700 text-white p-4 flex justify-between items-center shadow-md sticky top-0 z-10">
        <h1 className="text-lg font-bold">{title}</h1>
        <button onClick={async () => { await supabase.auth.signOut(); location.reload() }} className="text-sm bg-green-800 px-3 py-1 rounded">Logout</button>
      </div>
      <div className="p-4 space-y-6 max-w-2xl mx-auto">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500"><p className="text-gray-500 text-xs font-medium">{payLabel}</p><p className="text-xl font-bold text-gray-800 mt-1">₦{payables.toLocaleString()}</p></div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-yellow-500"><p className="text-gray-500 text-xs font-medium">{recLabel}</p><p className="text-xl font-bold text-gray-800 mt-1">₦{receivables.toLocaleString()}</p></div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="font-bold mb-3 text-gray-700 text-sm">Search by Date</h3>
          <div className="flex gap-2">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-1/2 p-2 border rounded text-sm" />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-1/2 p-2 border rounded text-sm" />
          </div>
        </div>
        <div>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">Transactions (Last 20)</h3>
          {loading ? <p className="text-center text-gray-500 py-4">Loading…</p> : (
            <div className="space-y-3">
              {transactions.length === 0 && <p className="text-center text-gray-500 py-4 bg-white rounded-lg shadow">No transactions found.</p>}
              {transactions.map(t => (
                <div key={t.id} className="bg-white p-4 rounded-lg shadow border border-gray-100">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-bold text-sm text-gray-800">{t.suppliers?.full_name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500 mt-1">{t.products?.name || 'N/A'} • {t.branches?.name || 'Main'}</p>
                      <p className="text-xs text-gray-400 mt-1">{new Date(t.transaction_date).toLocaleDateString('en-GB')} • {t.category}</p>
                    </div>
                    <div className="text-right ml-3">
                      <p className="font-bold text-green-700 text-sm">₦{Number(t.total_amount).toLocaleString()}</p>
                      <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${t.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{t.payment_status}</span>
                    </div>
                  </div>
                  {isAdmin && <div className="mt-3 pt-2 border-t border-gray-100 flex justify-end"><button onClick={() => del(t.id)} className="text-xs text-red-600 font-bold px-3 py-1 bg-red-50 rounded">🗑 Delete</button></div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
