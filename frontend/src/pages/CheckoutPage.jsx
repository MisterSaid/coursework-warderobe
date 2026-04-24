import { useState, useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import LoadingSpinner from '../components/LoadingSpinner'

function formatCurrency(value) {
  return `${Number(value || 0)} ₽`
}

function CheckoutPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [isProcessing, setIsProcessing] = useState(false)

  const { outfit, totalPrice } = location.state || {}

  useEffect(() => {
    if (!outfit || !totalPrice) {
      navigate('/app', { replace: true })
    }
  }, [outfit, totalPrice, navigate])

  if (!outfit || !totalPrice) return null

  const handleConfirm = () => {
    setIsProcessing(true)
    setTimeout(() => {
      navigate('/order-success', { state: { outfit, totalPrice } })
    }, 2000)
  }

  const items = [
    { label: 'Top', item: outfit.top },
    { label: 'Bottom', item: outfit.bottom },
    { label: 'Shoes', item: outfit.shoes },
    { label: 'Accessory', item: outfit.accessory },
  ].filter(i => i.item)

  return (
    <main className="pt-24 pb-12 min-h-screen bg-slate-50 px-4">
      <div className="max-w-[480px] mx-auto bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-8">
          <h1 className="text-2xl font-bold mb-8">Checkout</h1>

          {/* Section 1: Order Summary */}
          <section className="mb-8">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Your Outfit</h2>
            <div className="space-y-4">
              {items.map(({ label, item }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src={item.image_url} alt={item.name} className="w-12 h-12 rounded-lg object-cover bg-slate-100" />
                    <div>
                      <p className="text-sm font-medium leading-none mb-1">{item.name}</p>
                      <p className="text-[10px] text-slate-400 uppercase">{label}</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium">{formatCurrency(item.price)}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-6 border-t border-slate-100 flex justify-between items-center">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold">{formatCurrency(totalPrice)}</span>
            </div>
          </section>

          {/* Section 2: Delivery */}
          <section className="mb-8">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Delivery details</h2>
            <div className="space-y-3">
              <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                <p className="text-[10px] text-slate-400 uppercase mb-0.5">Name</p>
                <p className="text-sm font-medium">{user?.username}</p>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                <p className="text-[10px] text-slate-400 uppercase mb-0.5">Address</p>
                <p className="text-sm font-medium">Moscow, Russia</p>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                <p className="text-[10px] text-slate-400 uppercase mb-0.5">Delivery</p>
                <p className="text-sm font-medium">3-5 business days — Free</p>
              </div>
            </div>
          </section>

          {/* Section 3: Payment */}
          <section className="mb-8">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Payment</h2>
            <div className="bg-black text-white rounded-2xl p-5 flex justify-between items-end h-24 relative overflow-hidden">
                <div className="relative z-10">
                    <p className="text-[10px] opacity-50 uppercase tracking-widest mb-1">Card Number</p>
                    <p className="font-mono tracking-wider">•••• •••• •••• 4242</p>
                </div>
                <div className="relative z-10 text-right">
                    <p className="text-[10px] opacity-50 uppercase mb-1">Exp</p>
                    <p className="text-sm">12/28</p>
                </div>
                {/* Decorative circles */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-white opacity-5 rounded-full" />
                <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-white opacity-5 rounded-full" />
            </div>
            <p className="text-[10px] text-slate-400 mt-3 text-center">Demo mode — no real payment is processed</p>
          </section>

          {/* Action buttons */}
          <div className="space-y-4">
            <button
              onClick={handleConfirm}
              disabled={isProcessing}
              className="w-full bg-black text-white h-14 rounded-2xl font-bold hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <LoadingSpinner className="w-5 h-5" />
                  <span>Processing...</span>
                </>
              ) : (
                'Confirm Order'
              )}
            </button>
            <button
              onClick={() => navigate(-1)}
              className="w-full text-slate-400 text-sm hover:text-black transition-colors"
            >
              Back to Wardrobe
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

export default CheckoutPage
