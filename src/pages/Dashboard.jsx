import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Dashboard() {
  const [transactions, setTransactions] = useState([])
  const [payables, setPayables] = useState(0)
  const [receivables, setReceivables] = useState(0)
  const [loading, setLoading] = useState(true)
  
  // Date filters
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    
    // 1. Fetch last 20 transactions
    let query = supabase
      .from('transactions')
      .select('*, suppliers(full_name), products(name), branches(name)')
      .order('created_at', { ascending: false })
      .limit(20)

    // Apply date filters if selected
    if (fromDate) query = query.gte('transaction_date', fromDate)
    if (toDate) query = query.lte('transaction_date', toDate)

    const { data: transData, error } = await query
    if (!error) setTransactions(transData)

    // 2. Calculate Payables (Unpaid Purchases - money we owe suppliers)
    const { data: payData } = await supabase
      .from('transactions')
      .select('total_amount')
      .eq('category', 'purchase')
      .eq('payment_status', 'unpaid')
    
    // 3. Calculate Receivables (Unpaid IOUs - advances we gave suppliers)
    const { data: recData } = await supabase
      .from('transactions')
      .select('total_amount')
      .eq('category', 'iou_advance')
      .eq('payment_status', 'unpaid')

    const totalPay = payData ? payData.reduce((sum, item) => sum + Number(item.total_amount), 0) : 0
    const totalRec = recData ? recData.reduce((sum, item) => sum + Number(item.total_amount), 0) : 0

    setPayables(totalPay)
    setReceivables(totalRec)
    setLoading(false)
  }

  const handleSearch = () => fetchDashboardData()
  const handleClear = () => { setFromDate(''); setToDate(''); fetchDashboardData() }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.reload()
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-green-700 text-white p-4 flex justify-between items-center shadow-md sticky top-0 z-10">
        <h1 className="text-xl font-bold">JideMark Admin</h1>
        <button onClick={handleLogout} className="text-sm bg-green-800 px-3 py-1 rounded hover:bg-green-900">Logout</button>
      </div>

      <div className="p-4 space-y-6 max-w-2xl mx-auto">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500">
            <p className="text-gray-500 text-xs font-medium">Payables (We owe)</p>
            <p className="text-xl font-bold text-gray-800 mt-1">₦{payables.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-yellow-500">
            <p className="text-gray-500 text-xs font-medium">Receivables (IOU)</p>
            <p className="text-xl font-bold text-gray-800 mt-1">₦{receivables.toLocaleString()}</p>
          </div>
        </div>

        {/* Date Search */}
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="font-bold mb-3 text-gray-700 text-sm">Search by Date</h3>
          <div className="flex gap-2 mb-3">
            <input 
              type="date" 
              value={fromDate} 
              onChange={(e) => setFromDate(e.target.value)} 
              className="w-1/2 p-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-500" 
            />
            <input 
              type="date" 
              value={toDate} 
              onChange={(e) => setToDate(e.target.value)} 
              className="w-1/2 p-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-500" 
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleSearch} className="flex-1 bg-green-600 text-white p-2 rounded text-sm font-bold hover:bg-green-700">Search</button>
            <button onClick={handleClear} className="flex-1 bg-gray-200 text-gray-700 p-2 rounded text-sm font-bold hover:bg-gray-300">Clear</button>
          </div>
        </div>

        {/* Recent Transactions List */}
        <div>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">Recent Transactions (Last 20)</h3>
          {loading ? (
            <p className="text-center text-gray-500 py-4">Loading data...</p>
          ) : (
            <div className="space-y-3">
              {transactions.length === 0 && (
                <p className="text-center text-gray-500 py-4 bg-white rounded-lg shadow">No transactions found.</p>
              )}
              {transactions.map((t) => (
                <div key={t.id} className="bg-white p-4 rounded-lg shadow flex justify-between items-center border border-gray-100">
                  <div className="flex-1">
                    <p className="font-bold text-sm text-gray-800">{t.suppliers?.full_name || 'Unknown Supplier'}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {t.products?.name || 'N/A'} • {t.branches?.name || 'Main'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(t.transaction_date).toLocaleDateString('en-GB')} • {t.category}
                    </p>
                  </div>
                  <div className="text-right ml-3">
                    <p className="font-bold text-green-700 text-sm">₦{Number(t.total_amount).toLocaleString()}</p>
                    <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                      t.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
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
