import { useLayoutEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

function OrderSuccessPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { outfit, totalPrice } = location.state || {}

  useLayoutEffect(() => {
    if (!outfit) {
      navigate('/app', { replace: true })
    }
  }, [outfit, navigate])

  const confetti = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      // eslint-disable-next-line react-hooks/purity
      left: `${Math.random() * 100}%`,
      // eslint-disable-next-line react-hooks/purity
      delay: `${Math.random() * 3}s`,
      // eslint-disable-next-line react-hooks/purity
      color: ['#C8B89A', '#000000', '#E8E0D5', '#3b82f6'][Math.floor(Math.random() * 4)],
      // eslint-disable-next-line react-hooks/purity
      duration: `${3 + Math.random() * 2}s`
    }))
  }, [])

  if (!outfit) return null

  const items = [outfit.top, outfit.bottom, outfit.shoes, outfit.accessory].filter(Boolean)

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Confetti Effect */}
      {confetti.map(c => (
        <div
          key={c.id}
          className="absolute top-[-20px] w-2 h-2 rounded-full pointer-events-none z-0 animate-fall"
          style={{
            left: c.left,
            backgroundColor: c.color,
            animationDelay: c.delay,
            animationDuration: c.duration,
          }}
        />
      ))}

      <style>{`
        @keyframes fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
        }
        .animate-fall {
          animation-name: fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes draw {
          to { stroke-dashoffset: 0; }
        }
        .path-draw {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: draw 0.8s ease-in-out forwards 0.5s;
        }
      `}</style>

      <div className="relative z-10 text-center max-w-sm w-full">
        <div className="mb-6 flex justify-center">
          <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" className="path-draw" />
            </svg>
          </div>
        </div>

        <h1 className="text-[24px] font-bold mb-2">Order Placed!</h1>
        <p className="text-slate-500 mb-8">Your outfit is on its way</p>

        <div className="bg-slate-50 rounded-3xl p-6 mb-8">
            <p className="text-sm font-semibold mb-4">Total charged: {totalPrice} ₽</p>
            <div className="flex justify-center gap-3">
                {items.map((item, idx) => (
                    <img 
                        key={idx} 
                        src={item.image_url} 
                        alt="item" 
                        className="w-12 h-12 rounded-lg object-cover bg-white shadow-sm border border-slate-100" 
                    />
                ))}
            </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate('/app')}
            className="flex-1 bg-black text-white h-12 rounded-xl font-semibold hover:bg-zinc-800 transition-colors"
          >
            Shop Again
          </button>
          <button
            onClick={() => navigate('/app?tab=saved')}
            className="flex-1 bg-white text-black border border-slate-200 h-12 rounded-xl font-semibold hover:bg-slate-50 transition-colors"
          >
            View Saved
          </button>
        </div>
      </div>
    </div>
  )
}

export default OrderSuccessPage
