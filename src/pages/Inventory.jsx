import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Inventory() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      // RLS auto-scopes: admin=all, manager=own branch
      const { data } = await supabase.from('transactions')
        .select('branch_id, product_id, quantity_kg, category, branches(name), products(name)')
        .in('category', ['purchase', 'sale'])
      const map = {}
      ;(data || []).forEach(t => {
        if (!t.product_id || !t.branch_id) return
        const key = t.branch_id + '|' + t.product_id
        if (!map[key]) map[key] = { branch: t.branches?.name, product: t.products?.name, kg: 0 }
        const q = Number(t.quantity_kg) || 0
        map[key].kg += t.category === 'purchase' ? q : -q
      })
      setRows(Object.values(map).sort((a, b) => (a.branch || '').localeCompare(b.branch || '')))
      setLoading(false)
    }
    fetch()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-10"><h1 className="text-xl font-bold text-center">Inventory (Stock)</h1></div>
      <div className="p-4 max-w-2xl mx-auto space-y-3">
        {loading ? <p className="text-center text-gray-500 py-4">Loading…</p> :
          rows.length === 0 ? <p className="text-center text-gray-500 py-4 bg-white rounded-lg shadow">No stock yet. Record a purchase first.</p> :
          rows.map((r, i) => (
            <div key={i} className="bg-white p-4 rounded-lg shadow flex justify-between items-center border border-gray-100">
              <div>
                <p className="font-bold text-sm text-gray-800">{r.product}</p>
                <p className="text-xs text-gray-500">{r.branch}</p>
              </div>
              <p className={`font-bold ${r.kg < 0 ? 'text-red-600' : 'text-green-700'}`}>{r.kg.toLocaleString()} Kg</p>
            </div>
          ))}
      </div>
    </div>
  )
}
