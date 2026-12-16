import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function RecordTransaction() {
  const [branches, setBranches] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  // Form State
  const [category, setCategory] = useState('purchase') // purchase, sale, iou_advance, settlement
  const [branchId, setBranchId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [productId, setProductId] = useState('')
  const [quantityKg, setQuantityKg] = useState('')
  const [moisture, setMoisture] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash') // cash, bank, pos
  const [paymentStatus, setPaymentStatus] = useState('paid') // paid, unpaid
  const [notes, setNotes] = useState('')
  const [transDate, setTransDate] = useState(new Date().toISOString().split('T')[0])

  // Fetch dropdown data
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

  // Auto-calculate Total Amount
  useEffect(() => {
    const qty = parseFloat(quantityKg) || 0
    const price = parseFloat(unitPrice) || 0
    if (qty > 0 && price > 0) {
      setTotalAmount((qty * price).toString())
    } else {
      setTotalAmount('')
    }
  }, [quantityKg, unitPrice])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!branchId) { setMessage('Please select a branch.'); return }
    
    setLoading(true)
    setMessage('')

    const payload = {
      branch_id: branchId,
      supplier_id: supplierId || null,
      product_id: (category === 'purchase' || category === 'sale') ? productId : null,
      category: category,
      payment_status: paymentStatus,
      quantity_kg: (category === 'purchase' || category === 'sale') ? parseFloat(quantityKg) : null,
      moisture_percent: (category === 'purchase' || category === 'sale') ? parseFloat(moisture) : null,
      unit_price: (category === 'purchase' || category === 'sale') ? parseFloat(unitPrice) : null,
      total_amount: parseFloat(totalAmount) || 0,
      payment_method: (category === 'iou_advance' || category === 'settlement') ? null : paymentMethod,
      notes: notes,
      transaction_date: transDate
    }

    const { error } = await supabase.from('transactions').insert([payload])

    if (error) setMessage('Error: ' + error.message)
    else {
      setMessage('Transaction recorded successfully!')
      // Reset form
      setQuantityKg(''); setMoisture(''); setUnitPrice(''); setTotalAmount(''); setNotes('')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-10">
        <h1 className="text-xl font-bold text-center">Record Transaction</h1>
      </div>

      <div className="p-4 max-w-2xl mx-auto space-y-4">
        {/* Category Tabs */}
        <div className="grid grid-cols-2 gap-2 bg-white p-2 rounded-lg shadow">
          {['purchase', 'sale', 'iou_advance', 'settlement'].map(cat => (
            <button key={cat} onClick={() => setCategory(cat)}
              className={`p-2 rounded text-xs font-bold uppercase ${category === cat ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {cat === 'iou_advance' ? 'IOU (Advance)' : cat}
            </button>
          ))}
        </div>

        {message && (
          <div className={`p-3 rounded-lg text-sm font-medium ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow space-y-4">
          {/* Branch & Supplier */}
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

          {/* Product & Metrics (Only for Purchase/Sale) */}
          {(category === 'purchase' || category === 'sale') && (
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
                  <input type="number" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="w-full p-3 border rounded-lg" required />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500">Total Amount (₦)</label>
                  <input type="number" value={totalAmount} readOnly className="w-full p-3 border rounded-lg bg-gray-100 font-bold text-green-700" />
                </div>
              </div>
            </>
          )}

          {/* Amount Only (For IOU / Settlement) */}
          {(category === 'iou_advance' || category === 'settlement') && (
            <div>
              <label className="text-xs font-bold text-gray-500">Amount (₦) *</label>
              <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="w-full p-3 border rounded-lg font-bold text-green-700" required />
            </div>
          )}

          {/* Payment Details */}
          {(category === 'purchase' || category === 'sale') && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500">Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full p-3 border rounded-lg bg-white uppercase">
                  <option value="cash">Cash</option>
                  <option value="bank">Bank</option>
                  <option value="pos">POS</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-full p-3 border rounded-lg bg-white uppercase">
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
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
