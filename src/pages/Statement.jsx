import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Statement({ type, id, name, onBack }) {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [totalIn, setTotalIn] = useState(0)
  const [totalOut, setTotalOut] = useState(0)

  useEffect(() => {
    const fetchStatement = async () => {
      setLoading(true)
      let query = supabase.from('transactions')
        .select('*, products(name), branches(name), suppliers(full_name)')
        .order('transaction_date', { ascending: false })

      if (type === 'supplier') query = query.eq('supplier_id', id)
      else if (type === 'branch') query = query.eq('branch_id', id)

      const { data } = await query
      if (data) {
        setTransactions(data)
        // Simple calculation for the statement
        let inVal = 0, outVal = 0
        data.forEach(t => {
          if (t.category === 'purchase') inVal += Number(t.total_amount) // We bought from them (or branch bought)
          if (t.category === 'sale') outVal += Number(t.total_amount)
        })
        setTotalIn(inVal)
        setTotalOut(outVal)
      }
      setLoading(false)
    }
    fetchStatement()
  }, [type, id])

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-green-700 text-white p-4 flex items-center shadow-md sticky top-0 z-10">
        <button onClick={onBack} className="text-2xl mr-4">←</button>
        <div>
          <h1 className="text-lg font-bold">{name}</h1>
          <p className="text-xs opacity-80 uppercase">{type === 'supplier' ? 'Supplier Statement' : 'Branch Statement'}</p>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-2xl mx-auto">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-blue-500">
            <p className="text-gray-500 text-xs">Total Purchases</p>
            <p className="text-xl font-bold text-gray-800">₦{totalIn.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500">
            <p className="text-gray-500 text-xs">Total Sales</p>
            <p className="text-xl font-bold text-gray-800">₦{totalOut.toLocaleString()}</p>
          </div>
        </div>

        {/* Transaction List */}
        <div>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">History</h3>
          {loading ? <p className="text-center text-gray-500 py-4">Loading...</p> : (
            <div className="space-y-3">
              {transactions.length === 0 && <p className="text-center text-gray-500 py-4 bg-white rounded-lg shadow">No history found.</p>}
              {transactions.map((t) => (
                <div key={t.id} className="bg-white p-4 rounded-lg shadow border border-gray-100 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-sm text-gray-800">{t.suppliers?.full_name || 'Internal'}</p>
                    <p className="text-xs text-gray-500">{t.products?.name} • {new Date(t.transaction_date).toLocaleDateString('en-GB')}</p>
                    <p className="text-xs text-gray-400 uppercase">{t.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-700 text-sm">₦{Number(t.total_amount).toLocaleString()}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${t.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {t.payment_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
