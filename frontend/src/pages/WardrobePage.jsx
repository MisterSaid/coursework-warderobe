import { useEffect, useState } from 'react'

import { generateOutfits, getSavedOutfits, likeOutfit, saveOutfit } from '../api/outfits.js'
import { getWeather } from '../api/weather.js'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useProfile } from '../hooks/useProfile.js'

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function OutfitPreview({ item }) {
  if (!item?.id) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-400">
        No accessory
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      {item.image_url ? (
        <img
          alt={item.name}
          className="mb-4 h-36 w-full rounded-xl object-cover"
          src={item.image_url}
        />
      ) : (
        <div className="mb-4 flex h-36 w-full items-center justify-center rounded-xl bg-slate-200 text-sm text-slate-500">
          No image
        </div>
      )}
      <p className="text-xs font-semibold tracking-[0.18em] text-slate-400 uppercase">
        {item.category || 'item'}
      </p>
      <h3 className="mt-2 text-sm font-semibold text-slate-900">{item.name}</h3>
      <p className="mt-1 text-sm text-slate-500">{formatCurrency(item.price)}</p>
    </div>
  )
}

function ScorePill({ label, value }) {
  return (
    <div className="rounded-2xl bg-amber-50 px-3 py-2">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-amber-700 uppercase">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  )
}

function WardrobePage() {
  const { logout, user } = useAuth()
  const { profile, isLoading: isProfileLoading } = useProfile()
  const [occasion, setOccasion] = useState('casual')
  const [weather, setWeather] = useState(null)
  const [generatedOutfits, setGeneratedOutfits] = useState([])
  const [savedOutfits, setSavedOutfits] = useState([])
  const [pageError, setPageError] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isWeatherLoading, setIsWeatherLoading] = useState(false)
  const [isSavedLoading, setIsSavedLoading] = useState(true)
  const [savingScore, setSavingScore] = useState(null)
  const [likingId, setLikingId] = useState(null)

  useEffect(() => {
    let isMounted = true

    async function loadWeather() {
      if (!profile?.city) {
        return
      }

      setIsWeatherLoading(true)

      try {
        const weatherData = await getWeather(profile.city)

        if (isMounted) {
          setWeather(weatherData)
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            error?.response?.data?.error || 'Unable to fetch weather right now.',
          )
        }
      } finally {
        if (isMounted) {
          setIsWeatherLoading(false)
        }
      }
    }

    void loadWeather()

    return () => {
      isMounted = false
    }
  }, [profile?.city])

  useEffect(() => {
    let isMounted = true

    async function loadSaved() {
      setIsSavedLoading(true)

      try {
        const data = await getSavedOutfits()

        if (isMounted) {
          setSavedOutfits(data.outfits || [])
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            error?.response?.data?.error || 'Unable to load saved outfits.',
          )
        }
      } finally {
        if (isMounted) {
          setIsSavedLoading(false)
        }
      }
    }

    void loadSaved()

    return () => {
      isMounted = false
    }
  }, [])

  async function handleGenerate() {
    setPageError('')
    setIsGenerating(true)

    try {
      const data = await generateOutfits({
        occasion,
        lockedSlots: {},
      })

      setGeneratedOutfits(data.outfits || [])
      setWeather(data.weather || null)
    } catch (error) {
      setPageError(error?.response?.data?.error || 'Unable to generate outfits.')
    } finally {
      setIsGenerating(false)
    }
  }

  async function handleSave(outfit) {
    setSavingScore(outfit.total_score)

    try {
      await saveOutfit({
        outfit,
        occasion,
        totalScore: outfit.total_score,
      })

      const data = await getSavedOutfits()
      setSavedOutfits(data.outfits || [])
    } catch (error) {
      setPageError(error?.response?.data?.error || 'Unable to save this outfit.')
    } finally {
      setSavingScore(null)
    }
  }

  async function handleLike(outfitId) {
    setLikingId(outfitId)

    try {
      const data = await likeOutfit(outfitId)
      setSavedOutfits((current) =>
        current.map((outfit) =>
          outfit.id === outfitId
            ? { ...outfit, liked: data.liked }
            : outfit,
        ),
      )
    } catch (error) {
      setPageError(error?.response?.data?.error || 'Unable to update like status.')
    } finally {
      setLikingId(null)
    }
  }

  if (isProfileLoading && !profile) {
    return <LoadingSpinner label="Loading wardrobe..." />
  }

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-[0.22em] text-amber-700 uppercase">
              Wardrobe Studio
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">
              Outfit planning for {user?.username || 'you'}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Generate weather-aware looks, keep the best ones, and build a saved outfit library around your profile.
            </p>
          </div>

          <button
            type="button"
            className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            onClick={logout}
          >
            Logout
          </button>
        </div>

        {pageError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {pageError}
          </div>
        ) : null}

        <div className="grid gap-8 xl:grid-cols-[340px_minmax(0,1fr)_320px]">
          <aside className="space-y-6">
            <div className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
              <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
                Profile Snapshot
              </p>
              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span>City</span>
                  <span className="font-semibold text-slate-900">{profile?.city}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Budget</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(profile?.budget_max)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Top size</span>
                  <span className="font-semibold text-slate-900">{profile?.clothing_size_top}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Bottom size</span>
                  <span className="font-semibold text-slate-900">{profile?.clothing_size_bottom}</span>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
              <p className="text-sm font-semibold tracking-[0.2em] text-sky-700 uppercase">
                Today&apos;s Weather
              </p>
              {isWeatherLoading ? (
                <div className="mt-6 flex justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-sky-500" />
                </div>
              ) : weather ? (
                <div className="mt-5 space-y-3 text-sm text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>City</span>
                    <span className="font-semibold text-slate-900">{weather.city}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Range</span>
                    <span className="font-semibold text-slate-900">
                      {weather.min_temp}° to {weather.max_temp}°
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Season hint</span>
                    <span className="font-semibold capitalize text-slate-900">
                      {weather.season_hint}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Conditions</span>
                    <span className="font-semibold text-slate-900">
                      {weather.is_rainy ? 'Rainy' : 'Dry'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-5 text-sm text-slate-500">
                  Weather will appear once your city is available.
                </p>
              )}
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-slate-900 p-6 text-white shadow-[0_24px_80px_rgba(15,23,42,0.14)]">
              <label className="text-sm font-semibold tracking-[0.2em] text-amber-300 uppercase">
                Occasion
              </label>
              <select
                className="mt-4 w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-300 focus:ring-4 focus:ring-amber-300/20"
                value={occasion}
                onChange={(event) => setOccasion(event.target.value)}
              >
                <option value="casual">Casual</option>
                <option value="work">Work</option>
                <option value="date">Date</option>
                <option value="party">Party</option>
                <option value="sport">Sport</option>
                <option value="formal">Formal</option>
                <option value="home">Home</option>
              </select>

              <button
                type="button"
                className="mt-5 w-full rounded-2xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => void handleGenerate()}
                disabled={isGenerating}
              >
                {isGenerating ? 'Generating looks...' : 'Generate outfits'}
              </button>
            </div>
          </aside>

          <main className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold tracking-[0.2em] text-slate-500 uppercase">
                  Generated Looks
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                  {generatedOutfits.length ? `${generatedOutfits.length} outfit ideas` : 'No outfits yet'}
                </h2>
              </div>
            </div>

            {!generatedOutfits.length ? (
              <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/70 p-10 text-center text-slate-500">
                Generate a batch and we&apos;ll list your best-scoring outfits here.
              </div>
            ) : (
              <div className="space-y-6">
                {generatedOutfits.map((outfit) => (
                  <article
                    key={`${outfit.top.id}-${outfit.bottom.id}-${outfit.shoes.id}-${outfit.accessory?.id || 'none'}`}
                    className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <p className="text-sm font-semibold tracking-[0.18em] text-amber-700 uppercase">
                          Score {outfit.total_score}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                          Total price {formatCurrency(outfit.total_price)}
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                        <ScorePill label="Color" value={outfit.color_score} />
                        <ScorePill label="Style" value={outfit.style_score} />
                        <ScorePill label="Formality" value={outfit.formality_score} />
                        <ScorePill label="Trend" value={outfit.trend_score} />
                        <ScorePill label="Occasion" value={outfit.occasion_score} />
                      </div>
                    </div>

                    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                      <OutfitPreview item={outfit.top} />
                      <OutfitPreview item={outfit.bottom} />
                      <OutfitPreview item={outfit.shoes} />
                      <OutfitPreview item={outfit.accessory} />
                    </div>

                    <button
                      type="button"
                      className="mt-6 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => void handleSave(outfit)}
                      disabled={savingScore === outfit.total_score}
                    >
                      {savingScore === outfit.total_score ? 'Saving...' : 'Save outfit'}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </main>

          <aside className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold tracking-[0.2em] text-emerald-700 uppercase">
                  Saved Outfits
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                  {savedOutfits.length} saved
                </h2>
              </div>
            </div>

            {isSavedLoading ? (
              <div className="mt-8 flex justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
              </div>
            ) : !savedOutfits.length ? (
              <p className="mt-6 text-sm leading-6 text-slate-500">
                Save a generated outfit and it will appear here for quick reuse.
              </p>
            ) : (
              <div className="mt-6 space-y-4">
                {savedOutfits.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {outfit.top.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          with {outfit.bottom.name} and {outfit.shoes.name}
                        </p>
                        <p className="mt-3 text-sm text-slate-600">
                          Score {outfit.total_score} · {formatCurrency(outfit.total_price)}
                        </p>
                      </div>

                      <button
                        type="button"
                        className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
                          outfit.liked
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-700'
                        }`}
                        onClick={() => void handleLike(outfit.id)}
                        disabled={likingId === outfit.id}
                      >
                        {likingId === outfit.id ? '...' : outfit.liked ? 'Liked' : 'Like'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

export default WardrobePage
