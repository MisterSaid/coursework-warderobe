import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { getWeather } from '../api/weather.js'
import { useAuth } from '../hooks/useAuth.js'
import { useProfile } from '../hooks/useProfile.js'

function Header() {
  const { logout, user } = useAuth()
  const { profile } = useProfile()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'wardrobe'

  const [weather, setWeather] = useState(null)
  const [isWeatherLoading, setIsWeatherLoading] = useState(false)

  const isAppRoute = location.pathname === '/app'

  useEffect(() => {
    async function fetchWeather() {
      if (profile?.city) {
        setIsWeatherLoading(true)
        try {
          const data = await getWeather(profile.city)
          setWeather(data)
        } catch (error) {
          console.error('Failed to fetch weather in header:', error)
        } finally {
          setIsWeatherLoading(false)
        }
      }
    }
    fetchWeather()
  }, [profile?.city])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navPills = [
    { label: 'Wardrobe', tab: 'wardrobe', path: '/app' },
    { label: 'Saved', tab: 'saved', path: '/app?tab=saved' },
    { label: 'Profile', tab: 'profile', path: '/app?tab=profile' },
  ]

  const firstLetter = user?.username ? user.username.charAt(0).toUpperCase() : '?'

  const getWeatherEmoji = (w) => {
    if (w.is_rainy) return '🌧️'
    if (w.season_hint === 'winter') return '❄️'
    if (w.season_hint === 'summer') return '☀️'
    return '☁️'
  }

  return (
    <header className="fixed top-0 left-0 w-full h-[56px] bg-white border-b border-[#E8E0D5] z-50 px-4 md:px-8 flex items-center justify-between">
      {/* Left side */}
      <div className="flex items-center">
        <Link to="/app" className="text-[14px] font-semibold tracking-[0.15em] text-black">
          WARDROBE
        </Link>
      </div>

      {/* Center navigation */}
      {isAppRoute && (
        <nav className="hidden md:flex items-center gap-6">
          {navPills.map((pill) => {
            const isActive = activeTab === pill.tab
            return (
              <Link
                key={pill.tab}
                to={pill.path}
                className={`text-sm transition-all ${
                  isActive
                    ? 'bg-black text-white rounded-full px-4 py-1'
                    : 'text-slate-500 hover:underline'
                }`}
              >
                {pill.label}
              </Link>
            )
          })}
        </nav>
      )}

      {/* Right side */}
      <div className="flex items-center gap-4">
        {profile?.city && (
          <div className="hidden sm:flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-full border border-slate-100 h-8">
            {isWeatherLoading ? (
              <div className="w-12 h-4 bg-slate-200 animate-pulse rounded" />
            ) : weather ? (
              <span className="text-xs font-medium flex items-center gap-1">
                {getWeatherEmoji(weather)} {weather.min_temp}°
              </span>
            ) : null}
          </div>
        )}

        <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
          <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white text-xs font-bold">
            {firstLetter}
          </div>
          <button
            onClick={handleLogout}
            className="text-xs font-medium text-slate-500 hover:text-black transition-colors"
          >
            Exit
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header
