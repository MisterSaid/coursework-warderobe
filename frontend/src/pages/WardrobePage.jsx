import { useEffect, useState } from 'react'

import { generateOutfits, getSavedOutfits, saveOutfit, likeOutfit } from '../api/outfits.js'
import { getWeather } from '../api/weather.js'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import MannequinSVG from '../components/MannequinSVG.jsx'
import { useProfile } from '../hooks/useProfile.js'

function formatCurrency(value) {
  return `${Number(value || 0)} ₽`
}

function getWeatherEmoji(weather) {
  if (weather.is_rainy) return '🌧️'
  if (weather.season_hint === 'winter') return '❄️'
  if (weather.season_hint === 'summer') return '☀️'
  return '☁️'
}

function OutfitCard({ outfit, isActive, onSelect, onSave, onLike }) {
  const totalPrice = (outfit.top?.price || 0) + (outfit.bottom?.price || 0) + (outfit.shoes?.price || 0) + (outfit.accessory?.price || 0)

  return (
    <div
      className={`rounded-2xl border-2 p-4 cursor-pointer transition-opacity duration-500 ${isActive ? 'border-black' : 'border-slate-200'}`}
      onClick={onSelect}
    >
      <div className="grid grid-cols-2 gap-2 mb-4">
        <img src={outfit.top?.image_url} alt="top" className="w-full h-16 object-cover rounded" />
        <img src={outfit.bottom?.image_url} alt="bottom" className="w-full h-16 object-cover rounded" />
        <img src={outfit.shoes?.image_url} alt="shoes" className="w-full h-16 object-cover rounded" />
        <img src={outfit.accessory?.image_url} alt="accessory" className="w-full h-16 object-cover rounded" />
      </div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-semibold">{formatCurrency(totalPrice)}</span>
        <span className="bg-black text-white px-2 py-1 rounded text-xs">{outfit.total_score}%</span>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-xs text-slate-500">{outfit.occasion}</span>
        <div>
          <button onClick={(e) => { e.stopPropagation(); onSave(); }} className="mr-2 text-xs">💾</button>
          <button onClick={(e) => { e.stopPropagation(); onLike(); }} className="text-xs">{outfit.liked ? '❤️' : '🤍'}</button>
        </div>
      </div>
    </div>
  )
}

function WardrobePage() {
  const { profile } = useProfile()
  const [currentOutfit, setCurrentOutfit] = useState(null)
  const [outfitList, setOutfitList] = useState([])
  const [lockedSlots, setLockedSlots] = useState({})
  const [selectedOccasion, setSelectedOccasion] = useState('casual')
  const [isGenerating, setIsGenerating] = useState(false)
  const [weather, setWeather] = useState(null)
  const [activeSlot, setActiveSlot] = useState(null)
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

  useEffect(() => {
    // Auto-generate on mount with casual
    handleGenerate()
  }, [])

  const handleSlotClick = (slotName) => {
    if (!lockedSlots[slotName]) {
      setActiveSlot(slotName)
    }
    setLockedSlots(prev => ({
      ...prev,
      [slotName]: !prev[slotName]
    }))
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const lockedItems = {}
      Object.keys(lockedSlots).forEach(slot => {
        if (lockedSlots[slot] && currentOutfit?.[slot]) {
          lockedItems[slot] = currentOutfit[slot]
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
  }

  const handleOutfitSelect = (outfit) => {
    setCurrentOutfit(outfit)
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
      // Update liked status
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
    <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr_1.5fr] gap-4 p-4">
      {/* Left panel */}
      <div className="hidden md:block">
        <h2 className="text-lg font-semibold mb-4">Saved</h2>
        <div className="grid grid-cols-2 gap-2">
          {savedOutfits.slice(0, 4).map(outfit => (
            <div key={outfit.id} className="grid grid-cols-2 gap-1 cursor-pointer" onClick={() => setCurrentOutfit(outfit)}>
              <img src={outfit.top?.image_url} alt="top" className="w-full h-8 object-cover" />
              <img src={outfit.bottom?.image_url} alt="bottom" className="w-full h-8 object-cover" />
              <img src={outfit.shoes?.image_url} alt="shoes" className="w-full h-8 object-cover" />
              <img src={outfit.accessory?.image_url} alt="accessory" className="w-full h-8 object-cover" />
            </div>
          ))}
        </div>
      </div>

      {/* Center panel */}
      <div className="space-y-4">
        {/* Top bar */}
        <div className="flex flex-wrap gap-2">
          {occasions.map(occ => (
            <button
              key={occ}
              className={`px-4 py-2 rounded ${selectedOccasion === occ ? 'bg-black text-white' : 'border border-slate-300 bg-white'}`}
              onClick={() => setSelectedOccasion(occ)}
            >
              {occ}
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center">
          {weather && (
            <div className="bg-slate-100 px-4 py-2 rounded">
              {weather.min_temp}° - {weather.max_temp}° {getWeatherEmoji(weather)}
            </div>
          )}
          <div>Budget: {formatCurrency(profile.budget_max)}</div>
        </div>

        {/* Mannequin */}
        <div className="flex justify-center">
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

        {/* Hovered item */}
        <div className="text-center">
          {hoveredItem ? `${hoveredItem.name} - ${formatCurrency(hoveredItem.price)}` : ''}
        </div>

        {/* Generate button */}
        <button
          className="w-full bg-black text-white py-4 rounded"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? <LoadingSpinner /> : 'Generate'}
        </button>
      </div>

      {/* Right panel */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Outfits ({outfitList.length})</h2>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {outfitList.map((outfit, idx) => (
            <OutfitCard
              key={`outfit-${idx}-${outfit.top?.id}-${outfit.bottom?.id}-${outfit.shoes?.id}-${outfit.accessory?.id || 'none'}`}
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
  )
}

export default WardrobePage
