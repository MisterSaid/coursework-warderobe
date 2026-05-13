import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { generateOutfits, getSavedOutfits, saveOutfit, likeOutfit } from '../api/outfits.js'
import { getWeather } from '../api/weather.js'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import MannequinSVG from '../components/MannequinSVG.jsx'
import { getClothingImage } from '../utils/clothingImage.js'
import { useProfile } from '../hooks/useProfile.js'
import { useAuth } from '../hooks/useAuth.js'

function formatCurrency(value) {
  return `${Number(value || 0)} ₽`
}

function getWeatherEmoji(weather) {
  if (weather.is_rainy) return '🌧️'
  if (weather.season_hint === 'winter') return '❄️'
  if (weather.season_hint === 'summer') return '☀️'
  return '☁️'
}

function OutfitCard({ outfit, isActive, onSelect, onSave, onLike, size = 'small' }) {
  const navigate = useNavigate()
  const totalPrice = (outfit.top?.price || 0) + (outfit.bottom?.price || 0) + (outfit.shoes?.price || 0) + (outfit.accessory?.price || 0)

  const getPreviewUrl = (item) => {
    if (!item) return ''
    const color = item.color_hex || '#BDC3C7'
    return getClothingImage(item.name || 'item', color)
  }

  const handleBuy = (e) => {
    e.stopPropagation()
    navigate('/checkout', { state: { outfit, totalPrice } })
  }

  return (
    <div
      className={`rounded-2xl border-2 p-4 cursor-pointer transition-all duration-300 ${isActive ? 'border-black' : 'border-slate-200'} hover:border-slate-400 flex flex-col`}
      onClick={onSelect}
    >
      <div className={`grid grid-cols-2 gap-2 mb-4 ${size === 'large' ? 'h-48' : 'h-32'}`}>
        <img src={getPreviewUrl(outfit.top)} alt="top" className="w-full h-full object-cover rounded bg-slate-100" />
        <img src={getPreviewUrl(outfit.bottom)} alt="bottom" className="w-full h-full object-cover rounded bg-slate-100" />
        <img src={getPreviewUrl(outfit.shoes)} alt="shoes" className="w-full h-full object-cover rounded bg-slate-100" />
        <img src={getPreviewUrl(outfit.accessory)} alt="accessory" className="w-full h-full object-cover rounded bg-slate-100" />
      </div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-semibold">{formatCurrency(totalPrice)}</span>
        <span className="bg-black text-white px-2 py-1 rounded text-xs">{outfit.total_score}%</span>
      </div>
      <div className="flex justify-between items-center mb-4">
        <span className="text-xs text-slate-500">{outfit.occasion}</span>
        <div className="flex items-center gap-2">
          {onSave && (
            <button
              onClick={(e) => { e.stopPropagation(); onSave(); }}
              className="p-1 hover:bg-slate-100 rounded transition-colors"
              title="Save outfit"
            >
              💾
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onLike(); }}
            className="p-1 hover:bg-slate-100 rounded transition-colors text-sm"
            title="Like outfit"
          >
            {outfit.liked ? '❤️' : '🤍'}
          </button>
        </div>
      </div>
      
      <button
        onClick={handleBuy}
        className="w-full border-2 border-black bg-white text-black py-2 rounded-xl text-xs font-bold hover:bg-black hover:text-white transition-all uppercase tracking-wider"
      >
        Buy this outfit
      </button>
    </div>
  )
}

function WardrobePage() {
  const { profile } = useProfile()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'wardrobe'

  const [currentOutfit, setCurrentOutfit] = useState(null)
  const [outfitList, setOutfitList] = useState([])
  const [lockedSlots, setLockedSlots] = useState({})
  const [selectedOccasion, setSelectedOccasion] = useState('casual')
  const [isGenerating, setIsGenerating] = useState(false)
  const [weather, setWeather] = useState(null)
  const [activeSlot, setActiveSlot] = useState(null)

  const lockedSlotsRef = useRef(lockedSlots)
  const currentOutfitRef = useRef(currentOutfit)

  useEffect(() => {
    lockedSlotsRef.current = lockedSlots
  }, [lockedSlots])

  useEffect(() => {
    currentOutfitRef.current = currentOutfit
  }, [currentOutfit])
  const [savedOutfits, setSavedOutfits] = useState([])
  const [hoveredItem, setHoveredItem] = useState(null)

  useEffect(() => {
    async function loadWeather() {
      if (!profile?.city) return
      try {
        const data = await getWeather(profile.city)
        setWeather(data)
      } catch (error) {
        console.error('Failed to fetch weather:', error)
      }
    }
    loadWeather()
  }, [profile?.city])

  useEffect(() => {
    async function loadSaved() {
      try {
        const data = await getSavedOutfits()
        setSavedOutfits(Array.isArray(data) ? data : (data.outfits || []))
      } catch (error) {
        console.error('Failed to load saved outfits:', error)
      }
    }
    loadSaved()
  }, [])

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    try {
      const lockedItems = {}
      Object.keys(lockedSlotsRef.current).forEach(slot => {
        if (lockedSlotsRef.current[slot] && currentOutfitRef.current?.[slot]) {
          lockedItems[slot] = currentOutfitRef.current[slot]
        }
      })
      const data = await generateOutfits({ occasion: selectedOccasion, lockedSlots: lockedItems })
      setOutfitList(data.outfits || [])
      if (data.outfits && data.outfits.length > 0) {
        setCurrentOutfit(data.outfits[0])
      }
    } catch (error) {
      console.error('Failed to generate outfits:', error)
    } finally {
      setIsGenerating(false)
    }
  }, [selectedOccasion])

  useEffect(() => {
    if (activeTab === 'wardrobe') {
      handleGenerate()
    }
  }, [activeTab, handleGenerate])

  const handleSlotClick = (slotName) => {
    if (!lockedSlots[slotName]) {
      setActiveSlot(slotName)
    }
    setLockedSlots(prev => ({
      ...prev,
      [slotName]: !prev[slotName]
    }))
  }

  const handleOutfitSelect = (outfit) => {
    setCurrentOutfit(outfit)
    if (activeTab === 'saved') {
      // Potentially navigate back to wardrobe to view it on mannequin?
      // For now just keep it selected
    }
  }

  const handleSave = async (outfit) => {
    try {
      await saveOutfit({ outfit, occasion: selectedOccasion, totalScore: outfit.total_score })
      const data = await getSavedOutfits()
      setSavedOutfits(Array.isArray(data) ? data : (data.outfits || []))
    } catch (error) {
      console.error('Failed to save outfit:', error)
    }
  }

  const handleLike = async (outfitId) => {
    if (!outfitId) return
    try {
      await likeOutfit(outfitId)
      setSavedOutfits(prev => {
        if (!Array.isArray(prev)) return prev
        return prev.map(o => o.id === outfitId ? { ...o, liked: !o.liked } : o)
      })
    } catch (error) {
      console.error('Failed to like outfit:', error)
    }
  }

  const occasions = ['casual', 'work', 'date', 'party', 'sport', 'formal']

  if (!profile) {
    return <LoadingSpinner />
  }

  return (
    <main className="pt-14 min-h-screen bg-white">
      {activeTab === 'wardrobe' && (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr_1.5fr] gap-4 p-4 max-w-[1440px] mx-auto">
          {/* Left panel: Quick view of saved */}
          <div className="hidden md:block">
            <h2 className="text-lg font-semibold mb-4">Last Saved</h2>
            <div className="grid grid-cols-2 gap-2">
              {savedOutfits.slice(0, 4).map(outfit => (
                <div key={outfit.id} className="grid grid-cols-2 gap-1 cursor-pointer border border-slate-100 p-1 rounded hover:border-slate-300" onClick={() => handleOutfitSelect(outfit)}>
                  <img src={outfit.top?.image_url} alt="top" className="w-full h-8 object-cover" />
                  <img src={outfit.bottom?.image_url} alt="bottom" className="w-full h-8 object-cover" />
                  <img src={outfit.shoes?.image_url} alt="shoes" className="w-full h-8 object-cover" />
                  <img src={outfit.accessory?.image_url} alt="accessory" className="w-full h-8 object-cover" />
                </div>
              ))}
            </div>
            <button 
              onClick={() => navigate('/app?tab=saved')}
              className="w-full mt-4 text-sm text-slate-500 hover:text-black underline"
            >
              View all saved
            </button>
          </div>

          {/* Center panel: Generator */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {occasions.map(occ => (
                <button
                  key={occ}
                  className={`px-4 py-2 rounded-full text-sm transition-colors ${selectedOccasion === occ ? 'bg-black text-white' : 'border border-slate-200 bg-white hover:bg-slate-50'}`}
                  onClick={() => setSelectedOccasion(occ)}
                >
                  {occ}
                </button>
              ))}
            </div>
            
            <div className="flex justify-between items-center text-sm text-slate-600 px-1">
              {weather && (
                <div className="flex items-center gap-2">
                  {getWeatherEmoji(weather)} {weather.min_temp}° - {weather.max_temp}°
                </div>
              )}
              <div>Budget: <span className="font-semibold text-black">{formatCurrency(profile.budget_max)}</span></div>
            </div>

            <div className="flex justify-center bg-slate-50 rounded-3xl py-8 relative overflow-hidden">
              <MannequinSVG
                gender={profile.gender || 'unisex'}
                heightCm={profile.height_cm || 170}
                weightKg={profile.weight_kg || 70}
                lockedSlots={lockedSlots}
                activeSlot={activeSlot}
                onSlotClick={handleSlotClick}
                onSlotHover={(slot) => { setActiveSlot(slot); setHoveredItem(slot ? currentOutfit?.[slot] || null : null) }}
                outfit={currentOutfit || {}}
              />
            </div>

            <div className="h-6 text-center text-sm font-medium">
              {hoveredItem ? `${hoveredItem.name} • ${formatCurrency(hoveredItem.price)}` : ''}
            </div>

            <button
              className="w-full bg-black text-white py-4 rounded-2xl font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              {isGenerating ? 'Curating...' : 'Generate Outfit'}
            </button>
          </div>

          {/* Right panel: Generation history */}
          <div className="flex flex-col h-[calc(100vh-100px)]">
            <h2 className="text-lg font-semibold mb-4">Results ({outfitList.length})</h2>
            <div className="space-y-4 overflow-y-auto pr-2 flex-1">
              {outfitList.map((outfit, idx) => (
                <OutfitCard
                  key={`outfit-${idx}`}
                  outfit={outfit}
                  isActive={currentOutfit === outfit}
                  onSelect={() => handleOutfitSelect(outfit)}
                  onSave={() => handleSave(outfit)}
                  onLike={() => handleLike(outfit.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="max-w-[1000px] mx-auto p-8">
          <h2 className="text-2xl font-bold mb-8">Saved Outfits</h2>
          {savedOutfits.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
              <p className="text-slate-500">No outfits saved yet. Start generating!</p>
              <button onClick={() => navigate('/app')} className="mt-4 bg-black text-white px-6 py-2 rounded-full">Go to Wardrobe</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {savedOutfits.map(outfit => (
                <OutfitCard
                  key={outfit.id}
                  outfit={outfit}
                  size="large"
                  onSelect={() => {
                    setCurrentOutfit(outfit)
                    navigate('/app')
                  }}
                  onLike={() => handleLike(outfit.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-[600px] mx-auto p-8">
          <h2 className="text-2xl font-bold mb-8">My Profile</h2>
          <div className="bg-white border border-[#E8E0D5] rounded-3xl p-8 shadow-sm">
            <div className="flex items-center gap-6 mb-8">
              <div className="w-20 h-20 rounded-full bg-black flex items-center justify-center text-white text-3xl font-bold">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="text-xl font-bold">{user?.username}</h3>
                <p className="text-slate-500">{user?.email}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-y-6 gap-x-4 border-t border-slate-100 pt-8">
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider">Gender</label>
                <p className="font-medium capitalize">{profile.gender}</p>
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider">City</label>
                <p className="font-medium">{profile.city}</p>
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider">Height / Weight</label>
                <p className="font-medium">{profile.height_cm} cm / {profile.weight_kg} kg</p>
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider">Budget Max</label>
                <p className="font-medium">{formatCurrency(profile.budget_max)}</p>
              </div>
            </div>

            <button
              onClick={() => navigate('/onboarding')}
              className="w-full mt-10 border border-black text-black py-3 rounded-xl font-semibold hover:bg-slate-50 transition-colors"
            >
              Edit Profile
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

export default WardrobePage
