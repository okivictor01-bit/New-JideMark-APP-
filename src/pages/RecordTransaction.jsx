import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function RecordTransaction() {
  const [branches, setBranches] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const [category, setCategory] = useState('purchase')
  const [branchId, setBranchId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [productId, setProductId] = useState('')
  const [quantityKg, setQuantityKg] = useState('')
  const [moisture, setMoisture] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [manualTotal, setManualTotal] = useState(false) 
  const [iouToSettle, setIouToSettle] = useState('') 
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [paymentStatus, setPaymentStatus] = useState('paid')
  const [notes, setNotes] = useState('')
  const [transDate, setTransDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    const fetchData = async () => {
      const { data: b } = await supabase.from('branches').select('id, name')
      const { data: s } = await supabase.from('suppliers').select('id, full_name')
      const { data: p } = await supabase.from('products').select('id, name')
      if (b) setBranches(b)
      if (s) setSuppliers(s)
      if (p) setProducts(p)
    }
    fetchData()
  }, [])

  // Auto-calculate Total ONLY if user hasn't manually typed in the Total box
  useEffect(() => {
    if (!manualTotal) {
      const qty = parseFloat(quantityKg) || 0
      const price = parseFloat(unitPrice) || 0
      setTotalAmount(qty > 0 && price > 0 ? (qty * price).toString() : '')
    }
  }, [quantityKg, unitPrice, manualTotal])

  const showProductBlock = category === 'purchase' || category === 'sale'
  const showAmountOnly = category === 'iou_advance' || category === 'settlement' || category === 'iou_settlement'
  const showPaymentMethod = category !== 'iou_advance'

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!branchId) { setMessage('Please select a branch.'); return }
    setLoading(true); setMessage('')

    const mainPayload = {
      branch_id: branchId,
      supplier_id: supplierId || null,
      product_id: showProductBlock ? (productId || null) : null,
      category,
      payment_status: showProductBlock ? paymentStatus : 'paid',
      quantity_kg: showProductBlock ? (parseFloat(quantityKg) || null) : null,
      moisture_percent: showProductBlock ? (parseFloat(moisture) || null) : null,
      unit_price: showProductBlock ? (parseFloat(unitPrice) || null) : null,
      total_amount: parseFloat(totalAmount) || 0,
      payment_method: showPaymentMethod ? paymentMethod : null,
      notes,
      transaction_date: transDate
    }

    const { error: err1 } = await supabase.from('transactions').insert([mainPayload])
    
    if (err1) {
      setMessage('Error: ' + err1.message)
    } else {
      // If this is a Purchase and user wants to settle IOU, record a second transaction
      if (category === 'purchase' && supplierId && parseFloat(iouToSettle) > 0) {
        const settlePayload = {
          branch_id: branchId,
          supplier_id: supplierId,
          category: 'iou_settlement',
          payment_status: 'paid',
          total_amount: parseFloat(iouToSettle),
          transaction_date: transDate,
          notes: `Settled from purchase of ${quantityKg}kg ${products.find(p=>p.id===productId)?.name || 'goods'}`
        }
        await supabase.from('transactions').insert([settlePayload])
      }

      setMessage('Transaction recorded successfully!')
      setQuantityKg(''); setMoisture(''); setUnitPrice(''); setTotalAmount(''); setNotes(''); setIouToSettle('')
      setManualTotal(false)
    }
    setLoading(false)
  }

  const cats = [
    ['purchase', 'Purchase'],
    ['sale', 'Sale'],
    ['iou_advance', 'IOU (Advance)'],
    ['settlement', 'Pay Supplier'],
    ['iou_settlement', 'Settle IOU'],
  ]

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-10">
        <h1 className="text-xl font-bold text-center">Record Transaction</h1>
      </div>

      <div className="p-4 max-w-2xl mx-auto space-y-4">
        <div className="grid grid-cols-3 gap-2 bg-white p-2 rounded-lg shadow">
          {cats.map(([val, label]) => (
            <button key={val} type="button" onClick={() => setCategory(val)}
              className={`p-2 rounded text-xs font-bold ${category === val ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {label}
            </button>
          ))}
        </div>

        {message && (
          <div className={`p-3 rounded-lg text-sm font-medium ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow space-y-4">
          <div>
            <label className="text-xs font-bold text-gray-500">Branch *</label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full p-3 border rounded-lg bg-white" required>
              <option value="">Select Branch</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500">Supplier</label>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full p-3 border rounded-lg bg-white">
              <option value="">Select Supplier (Optional)</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>

          {showProductBlock && (
            <>
              <div>
                <label className="text-xs font-bold text-gray-500">Product *</label>
                <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full p-3 border rounded-lg bg-white" required>
                  <option value="">Select Product</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-500">Quantity (Kg)</label>
                  <input type="number" step="0.01" value={quantityKg} onChange={(e) => setQuantityKg(e.target.value)} className="w-full p-3 border rounded-lg" required />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500">Moisture (%)</label>
                  <input type="number" step="0.1" value={moisture} onChange={(e) => setMoisture(e.target.value)} className="w-full p-3 border rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-500">Unit Price (₦)</label>
                  <input type="number" value={unitPrice} onChange={(e) => { setUnitPrice(e.target.value); setManualTotal(true) }} className="w-full p-3 border rounded-lg" required />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500">Total (₦)</label>
                  {/* UPDATED: Now calculates Unit Price automatically when Total is typed */}
                  <input 
                    type="number" 
                    value={totalAmount} 
                    onChange={(e) => { 
                      const newTotal = e.target.value;
                      setTotalAmount(newTotal); 
                      setManualTotal(true);
                      // Auto-calculate Unit Price if Quantity is present
                      const qty = parseFloat(quantityKg);
                      if (qty > 0 && newTotal) {
                        setUnitPrice((parseFloat(newTotal) / qty).toString());
                      }
                    }} 
                    className="w-full p-3 border rounded-lg font-bold text-green-700" 
                  />
                </div>
              </div>

              {category === 'purchase' && supplierId && (
                <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                  <label className="text-xs font-bold text-yellow-800">Settle IOU from this delivery (₦)</label>
                  <p className="text-[10px] text-yellow-700 mb-2">If the supplier owes you an advance, enter amount to clear from this purchase.</p>
                  <input type="number" value={iouToSettle} onChange={(e) => setIouToSettle(e.target.value)} placeholder="0.00" className="w-full p-3 border rounded-lg bg-white" />
                </div>
              )}
            </>
          )}

          {showAmountOnly && (
            <div>
              <label className="text-xs font-bold text-gray-500">Amount (₦) *</label>
              <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="w-full p-3 border rounded-lg font-bold text-green-700" required />
            </div>
          )}

          {showPaymentMethod && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500">Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full p-3 border rounded-lg bg-white uppercase">
                  <option value="cash">Cash</option>
                  <option value="bank">Bank</option>
                  <option value="pos">POS</option>
                </select>
              </div>
              {showProductBlock && (
                <div>
                  <label className="text-xs font-bold text-gray-500">Status</label>
                  <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-full p-3 border rounded-lg bg-white uppercase">
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-gray-500">Date</label>
            <input type="date" value={transDate} onChange={(e) => setTransDate(e.target.value)} className="w-full p-3 border rounded-lg" required />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500">Notes (Optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-3 border rounded-lg" rows="2"></textarea>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-green-600 text-white p-4 rounded-lg font-bold text-lg disabled:opacity-50 shadow-lg">
            {loading ? 'Saving...' : 'Save Transaction'}
          </button>
        </form>
      </div>
    </div>
  )
}
