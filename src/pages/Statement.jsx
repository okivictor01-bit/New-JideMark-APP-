import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const naira = (n) => '₦' + Number(n || 0).toLocaleString()
const kg = (n) => Number(n || 0).toLocaleString() + ' Kg'

export default function Statement({ type, id, name, onBack }) {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [s, setS] = useState({ goodsKg: 0, goodsAmt: 0, salesAmt: 0, cashPaid: 0, iouGiven: 0, iouSet: 0, owesUs: 0, weOwe: 0 })

  useEffect(() => {
    const fetchStatement = async () => {
      setLoading(true)
      let query = supabase.from('transactions')
        .select('*, products(name), branches(name), suppliers(full_name)')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })
      if (type === 'supplier') query = query.eq('supplier_id', id)
      else query = query.eq('branch_id', id)
      const { data } = await query
      const rows = data || []
      setTransactions(rows)

      let goodsKg = 0, goodsAmt = 0, salesAmt = 0, cashPaid = 0, iouGiven = 0, iouSet = 0
      rows.forEach(t => {
        const amt = Number(t.total_amount) || 0
        if (t.category === 'purchase') { goodsKg += Number(t.quantity_kg) || 0; goodsAmt += amt }
        if (t.category === 'sale') salesAmt += amt
        if (t.category === 'iou_advance') iouGiven += amt
        if (t.category === 'settlement') cashPaid += amt
        if (t.category === 'iou_settlement') iouSet += amt
      })

      // ONE netted balance: money out (advances + cash) vs goods in
      const net = iouGiven + cashPaid - goodsAmt
      setS({
        goodsKg, goodsAmt, salesAmt, cashPaid, iouGiven, iouSet,
        owesUs: net > 0 ? net : 0,
        weOwe: net < 0 ? -net : 0,
      })
      setLoading(false)
    }
    fetchStatement()
  }, [type, id])

  const catLabel = (c) => ({ purchase:'Purchase', sale:'Sale', iou_advance:'IOU Advance', settlement:'Payment to Supplier', iou_settlement:'IOU Repaid' }[c] || c)

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-green-700 text-white p-4 flex items-center shadow-md sticky top-0 z-10">
        <button onClick={onBack} className="text-2xl mr-4">←</button>
        <div>
          <h1 className="text-lg font-bold">{name}</h1>
          <p className="text-xs opacity-80 uppercase">{type === 'supplier' ? 'Supplier Statement' : 'Branch Statement'}</p>
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-2xl mx-auto">
        {type === 'supplier' && (
          <div className="bg-white p-4 rounded-lg shadow flex justify-between items-center border-l-4 border-blue-500">
            <div><p className="text-gray-500 text-xs">Goods Supplied</p><p className="text-lg font-bold text-gray-800">{kg(s.goodsKg)}</p></div>
            <p className="text-sm text-gray-500">Value: {naira(s.goodsAmt)}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500"><p className="text-gray-500 text-xs font-medium">Owes Company (IOU)</p><p className="text-xl font-bold text-red-600 mt-1">{naira(s.owesUs)}</p></div>
          <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500"><p className="text-gray-500 text-xs font-medium">To Receive</p><p className="text-xl font-bold text-green-700 mt-1">{naira(s.weOwe)}</p></div>
        </div>

        {type === 'supplier' && (
          <div className="bg-gray-100 p-3 rounded-lg text-xs text-gray-600 leading-relaxed">
            <p className="font-bold text-gray-700 mb-1">How it balances (single account):</p>
            Advances {naira(s.iouGiven)} + Cash paid {naira(s.cashPaid)} − Goods {naira(s.goodsAmt)} = <span className="font-bold text-gray-800">{naira(s.iouGiven + s.cashPaid - s.goodsAmt)}</span><br />
            <span className="text-[11px]">Positive = he owes you (IOU). Negative = you owe him (To Receive). They cancel to one number.</span>
          </div>
        )}

        <div>
          <h3 className="font-bold mb-3 text-gray-700 text-sm">Transaction History</h3>
          {loading ? <p className="text-center text-gray-500 py-4">Loading…</p> : (
            <div className="space-y-3">
              {transactions.length === 0 && <p className="text-center text-gray-500 py-4 bg-white rounded-lg shadow">No history found.</p>}
              {transactions.map((t) => {
                const showQty = (t.category === 'purchase' || t.category === 'sale') && t.quantity_kg
                return (
                  <div key={t.id} className="bg-white p-4 rounded-lg shadow border border-gray-100">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="font-bold text-sm text-gray-800">{t.products?.name || (t.category === 'iou_advance' ? 'Cash Advance' : t.category === 'settlement' ? 'Payment' : t.category === 'iou_settlement' ? 'IOU Repayment' : '—')}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{new Date(t.transaction_date).toLocaleDateString('en-GB')}</p>
                        {showQty && <p className="text-xs text-gray-600 mt-1 font-medium">{kg(t.quantity_kg)} @ {naira(t.unit_price)}{t.moisture_percent ? ` • ${t.moisture_percent}% moist` : ''}</p>}
                        <span className="inline-block mt-1 text-[10px] uppercase font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{catLabel(t.category)}</span>
                      </div>
                      <div className="text-right ml-3">
                        <p className="font-bold text-green-700 text-sm">{naira(t.total_amount)}</p>
                        <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${t.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{t.payment_status}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
