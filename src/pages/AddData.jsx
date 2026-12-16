import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AddData() {
  const [activeTab, setActiveTab] = useState('branch')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const [branchName, setBranchName] = useState('')
  const [branchLocation, setBranchLocation] = useState('')

  const [supName, setSupName] = useState('')
  const [supPhone, setSupPhone] = useState('')
  const [supBank, setSupBank] = useState('')
  const [supAcctNo, setSupAcctNo] = useState('')
  const [supAcctName, setSupAcctName] = useState('')

  const handleAddBranch = async (e) => {
    e.preventDefault()
    setLoading(true); setMessage('')
    const { error } = await supabase.from('branches').insert([{ name: branchName, location: branchLocation }])
    if (error) setMessage('Error: ' + error.message)
    else { setMessage('Branch added successfully!'); setBranchName(''); setBranchLocation('') }
    setLoading(false)
  }

  const handleAddSupplier = async (e) => {
    e.preventDefault()
    setLoading(true); setMessage('')
    const { error } = await supabase.from('suppliers').insert([{
      full_name: supName, phone: supPhone, bank_name: supBank,
      account_number: supAcctNo, account_name: supAcctName
    }])
    if (error) setMessage('Error: ' + error.message)
    else {
      setMessage('Supplier added successfully!')
      setSupName(''); setSupPhone(''); setSupBank(''); setSupAcctNo(''); setSupAcctName('')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-green-700 text-white p-4 shadow-md sticky top-0 z-10">
        <h1 className="text-xl font-bold text-center">Add New Data</h1>
      </div>

      <div className="p-4 max-w-2xl mx-auto">
        <div className="flex bg-white rounded-lg shadow mb-6 p-1">
          <button onClick={() => setActiveTab('branch')}
            className={`flex-1 p-3 rounded-md text-sm font-bold ${activeTab === 'branch' ? 'bg-green-600 text-white' : 'text-gray-600'}`}>
            Branch
          </button>
          <button onClick={() => setActiveTab('supplier')}
            className={`flex-1 p-3 rounded-md text-sm font-bold ${activeTab === 'supplier' ? 'bg-green-600 text-white' : 'text-gray-600'}`}>
            Supplier
          </button>
        </div>

        {message && (
          <div className={`p-3 rounded-lg mb-4 text-sm font-medium ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        {activeTab === 'branch' && (
          <form onSubmit={handleAddBranch} className="bg-white p-4 rounded-lg shadow space-y-4">
            <h3 className="font-bold text-gray-700">Create New Branch</h3>
            <input type="text" placeholder="Branch Name (e.g. Lagos Main)" value={branchName} onChange={(e) => setBranchName(e.target.value)} className="w-full p-3 border rounded-lg" required />
            <input type="text" placeholder="Location (e.g. Ikeja)" value={branchLocation} onChange={(e) => setBranchLocation(e.target.value)} className="w-full p-3 border rounded-lg" required />
            <button type="submit" disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Branch'}
            </button>
          </form>
        )}

        {activeTab === 'supplier' && (
          <form onSubmit={handleAddSupplier} className="bg-white p-4 rounded-lg shadow space-y-4">
            <h3 className="font-bold text-gray-700">Create New Supplier</h3>
            <input type="text" placeholder="Full Name" value={supName} onChange={(e) => setSupName(e.target.value)} className="w-full p-3 border rounded-lg" required />
            <input type="text" placeholder="Phone Number" value={supPhone} onChange={(e) => setSupPhone(e.target.value)} className="w-full p-3 border rounded-lg" required />
            <input type="text" placeholder="Bank Name" value={supBank} onChange={(e) => setSupBank(e.target.value)} className="w-full p-3 border rounded-lg" />
            <input type="text" placeholder="Account Number" value={supAcctNo} onChange={(e) => setSupAcctNo(e.target.value)} className="w-full p-3 border rounded-lg" />
            <input type="text" placeholder="Account Name" value={supAcctName} onChange={(e) => setSupAcctName(e.target.value)} className="w-full p-3 border rounded-lg" />
            <button type="submit" disabled={loading} className="w-full bg-green-600 text-white p-3 rounded-lg font-bold disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Supplier'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
