import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { completeProfile } from '../api/profile.js'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useProfile } from '../hooks/useProfile.js'

const TOTAL_STEPS = 5
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
const PROGRESS_WIDTH_CLASSES = {
  1: 'w-1/5',
  2: 'w-2/5',
  3: 'w-3/5',
  4: 'w-4/5',
  5: 'w-full',
}

const GENDER_OPTIONS = [
  {
    value: 'male',
    label: 'Male',
    description: 'Menswear silhouettes and sizing.',
  },
  {
    value: 'female',
    label: 'Female',
    description: 'Womenswear silhouettes and sizing.',
  },
  {
    value: 'unisex',
    label: 'Unisex',
    description: 'Mix both and keep it flexible.',
  },
]

const STYLE_OPTIONS = [
  { id: 'casual', label: 'Casual', emoji: '🧥', description: 'Relaxed staples for everyday wear.' },
  { id: 'classic', label: 'Classic', emoji: '🕴️', description: 'Timeless pieces with a polished feel.' },
  { id: 'streetwear', label: 'Streetwear', emoji: '🛹', description: 'Bold, urban looks with attitude.' },
  { id: 'sporty', label: 'Sporty', emoji: '🏃', description: 'Performance-inspired and comfortable.' },
  { id: 'minimalist', label: 'Minimalist', emoji: '◻️', description: 'Clean lines and pared-back outfits.' },
  { id: 'boho', label: 'Boho', emoji: '🌿', description: 'Soft textures and artistic layering.' },
  { id: 'preppy', label: 'Preppy', emoji: '🎓', description: 'Sharp campus-inspired combinations.' },
  { id: 'vintage', label: 'Vintage', emoji: '📻', description: 'Retro cues and collected charm.' },
  { id: 'y2k', label: 'Y2K', emoji: '✨', description: 'Playful early-2000s energy and shine.' },
  { id: 'grunge', label: 'Grunge', emoji: '🎸', description: 'Moody layers with rough texture.' },
  { id: 'romantic', label: 'Romantic', emoji: '🌹', description: 'Soft shapes with delicate details.' },
  { id: 'smart-casual', label: 'Smart-casual', emoji: '🧠', description: 'Balanced between easy and refined.' },
]

const COLOR_SWATCHES = [
  { hex: '#000000', label: 'Black', swatchClass: 'bg-black', textClass: 'text-white' },
  { hex: '#FFFFFF', label: 'White', swatchClass: 'bg-white', textClass: 'text-slate-900' },
  { hex: '#808080', label: 'Gray', swatchClass: 'bg-[#808080]', textClass: 'text-white' },
  { hex: '#C8B89A', label: 'Beige', swatchClass: 'bg-[#C8B89A]', textClass: 'text-slate-900' },
  { hex: '#8B4513', label: 'Brown', swatchClass: 'bg-[#8B4513]', textClass: 'text-white' },
  { hex: '#FF0000', label: 'Red', swatchClass: 'bg-[#FF0000]', textClass: 'text-white' },
  { hex: '#FFA500', label: 'Orange', swatchClass: 'bg-[#FFA500]', textClass: 'text-slate-900' },
  { hex: '#FFFF00', label: 'Yellow', swatchClass: 'bg-[#FFFF00]', textClass: 'text-slate-900' },
  { hex: '#008000', label: 'Green', swatchClass: 'bg-[#008000]', textClass: 'text-white' },
  { hex: '#0000FF', label: 'Blue', swatchClass: 'bg-[#0000FF]', textClass: 'text-white' },
  { hex: '#800080', label: 'Purple', swatchClass: 'bg-[#800080]', textClass: 'text-white' },
  { hex: '#FFC0CB', label: 'Pink', swatchClass: 'bg-[#FFC0CB]', textClass: 'text-slate-900' },
  { hex: '#00FFFF', label: 'Cyan', swatchClass: 'bg-[#00FFFF]', textClass: 'text-slate-900' },
  { hex: '#2F4F4F', label: 'Dark green', swatchClass: 'bg-[#2F4F4F]', textClass: 'text-white' },
]

const SURFACE_CARD_CLASS = [
  'rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)]',
].join(' ')

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function coerceNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function uniqueValues(values) {
  return [...new Set(values)]
}

function formatRubles(value) {
  return `${new Intl.NumberFormat('ru-RU').format(Number(value) || 0).replace(/\u00A0/g, ' ')} ₽`
}

function buildActionProps(action) {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: action,
    onKeyDown: (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        action()
      }
    },
  }
}

function normalizeStoredColors(colors) {
  const paletteByHex = new Map(
    COLOR_SWATCHES.map((swatch) => [swatch.hex.toLowerCase(), swatch.hex]),
  )
  const paletteByName = new Map(
    COLOR_SWATCHES.map((swatch) => [swatch.label.toLowerCase(), swatch.hex]),
  )

  return uniqueValues(
    (colors || [])
      .map((entry) => String(entry).trim().toLowerCase())
      .map((entry) => paletteByHex.get(entry) || paletteByName.get(entry))
      .filter(Boolean),
  )
}

function createInitialFormData(seedProfile) {
  return {
    gender: seedProfile?.gender || '',
    height_cm: clamp(coerceNumber(seedProfile?.height_cm, 170), 140, 210),
    weight_kg: clamp(coerceNumber(seedProfile?.weight_kg, 70), 40, 150),
    clothing_size_top: seedProfile?.clothing_size_top || 'M',
    clothing_size_bottom: seedProfile?.clothing_size_bottom || 'M',
    shoe_size_eu: clamp(coerceNumber(seedProfile?.shoe_size_eu, 42), 35, 48),
    preferred_styles: Array.isArray(seedProfile?.preferred_styles)
      ? seedProfile.preferred_styles.slice(0, 3)
      : [],
    preferred_colors: normalizeStoredColors(seedProfile?.preferred_colors),
    excluded_colors: normalizeStoredColors(seedProfile?.excluded_colors),
    budget_max: clamp(coerceNumber(seedProfile?.budget_max, 10000), 1000, 50000),
    city: seedProfile?.city?.trim() || 'Moscow',
  }
}

function extractErrorMessage(error) {
  if (typeof error === 'string') {
    return error
  }

  if (Array.isArray(error)) {
    return error.join(' ')
  }

  if (error && typeof error === 'object') {
    return Object.values(error)
      .flat()
      .map((entry) => String(entry))
      .join(' ')
  }

  return 'Unable to finish onboarding right now.'
}

function GenderIcon({ variant }) {
  if (variant === 'female') {
    return (
      <svg className="h-16 w-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="12" r="7" className="fill-current" />
        <path d="M32 20v8" className="stroke-current" strokeWidth="4" strokeLinecap="round" />
        <path d="M22 30 32 22l10 8-4 16H26l-4-16Z" className="stroke-current fill-none" strokeWidth="4" strokeLinejoin="round" />
        <path d="M28 46v10M36 46v10M19 32h10M35 32h10" className="stroke-current" strokeWidth="4" strokeLinecap="round" />
      </svg>
    )
  }

  if (variant === 'unisex') {
    return (
      <svg className="h-16 w-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="12" r="7" className="fill-current" />
        <path d="M32 20v14M18 28l14 6 14-6M26 34l-3 22M38 34l3 22" className="stroke-current" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }

  return (
    <svg className="h-16 w-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="12" r="7" className="fill-current" />
      <path d="M32 20v12M18 28h28M26 32l-3 24M38 32l3 24" className="stroke-current" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function OnboardingPage() {
  const navigate = useNavigate()
  const { token, user } = useAuth()
  const { profile, updateProfile, refreshProfile, isLoading } = useProfile()
  const seedProfile = profile || user?.profile || null

  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState(() => createInitialFormData(seedProfile))
  const [cityInput, setCityInput] = useState(() => createInitialFormData(seedProfile).city)
  const [isStepVisible, setIsStepVisible] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const transitionTimeoutRef = useRef(null)
  const hydrationTimeoutRef = useRef(null)
  const hasHydratedProfileRef = useRef(Boolean(seedProfile))

  useEffect(() => {
    return () => {
      window.clearTimeout(transitionTimeoutRef.current)
      window.clearTimeout(hydrationTimeoutRef.current)
    }
  }, [])

  useEffect(() => {
    if (!seedProfile || hasHydratedProfileRef.current) {
      return undefined
    }

    hydrationTimeoutRef.current = window.setTimeout(() => {
      const nextFormData = createInitialFormData(seedProfile)
      setFormData(nextFormData)
      setCityInput(nextFormData.city)
      hasHydratedProfileRef.current = true
    }, 0)

    return () => {
      window.clearTimeout(hydrationTimeoutRef.current)
    }
  }, [seedProfile])

  useEffect(() => {
    const debounceId = window.setTimeout(() => {
      setFormData((current) => (
        current.city === cityInput
          ? current
          : { ...current, city: cityInput }
      ))
    }, 500)

    return () => {
      window.clearTimeout(debounceId)
    }
  }, [cityInput])

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (!seedProfile && isLoading && !isSubmitting) {
    return <LoadingSpinner label="Loading your profile..." />
  }

  if (seedProfile?.onboarding_complete) {
    return <Navigate to="/app" replace />
  }

  function transitionToStep(nextStep) {
    const boundedStep = clamp(nextStep, 1, TOTAL_STEPS)
    if (boundedStep === currentStep) {
      return
    }

    window.clearTimeout(transitionTimeoutRef.current)
    setIsStepVisible(false)

    transitionTimeoutRef.current = window.setTimeout(() => {
      setCurrentStep(boundedStep)
      window.requestAnimationFrame(() => {
        setIsStepVisible(true)
      })
    }, 180)
  }

  function setNumericField(field, value, min, max) {
    setFormData((current) => ({
      ...current,
      [field]: clamp(coerceNumber(value, current[field]), min, max),
    }))
  }

  function setSizeField(field, value) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function toggleStyle(styleId) {
    setErrorMessage('')
    setFormData((current) => {
      if (current.preferred_styles.includes(styleId)) {
        return {
          ...current,
          preferred_styles: current.preferred_styles.filter((style) => style !== styleId),
        }
      }

      if (current.preferred_styles.length >= 3) {
        setErrorMessage('Select up to 3 styles.')
        return current
      }

      return {
        ...current,
        preferred_styles: [...current.preferred_styles, styleId],
      }
    })
  }

  function colorMode(hex) {
    if (formData.preferred_colors.includes(hex)) {
      return 'liked'
    }

    if (formData.excluded_colors.includes(hex)) {
      return 'excluded'
    }

    return 'neutral'
  }

  function cycleColor(hex) {
    setErrorMessage('')
    setFormData((current) => {
      if (current.preferred_colors.includes(hex)) {
        return {
          ...current,
          preferred_colors: current.preferred_colors.filter((value) => value !== hex),
          excluded_colors: uniqueValues([...current.excluded_colors, hex]),
        }
      }

      if (current.excluded_colors.includes(hex)) {
        return {
          ...current,
          excluded_colors: current.excluded_colors.filter((value) => value !== hex),
        }
      }

      return {
        ...current,
        preferred_colors: uniqueValues([...current.preferred_colors, hex]),
        excluded_colors: current.excluded_colors.filter((value) => value !== hex),
      }
    })
  }

  function validateStep(step, normalizedCity) {
    if (step === 1 && !formData.gender) {
      return 'Pick who you are shopping for before continuing.'
    }

    if (step === 5 && !normalizedCity) {
      return 'Please enter a city for weather-based recommendations.'
    }

    return ''
  }

  async function handleFinish() {
    const normalizedCity = cityInput.trim()
    const validationMessage = validateStep(5, normalizedCity)

    if (validationMessage) {
      setErrorMessage(validationMessage)
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    const payload = {
      ...formData,
      city: normalizedCity,
      preferred_styles: formData.preferred_styles,
      preferred_colors: formData.preferred_colors,
      excluded_colors: formData.excluded_colors,
    }

    try {
      await updateProfile(payload)
      await completeProfile()
      await refreshProfile()
      navigate('/app', { replace: true })
    } catch (error) {
      setErrorMessage(extractErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleNext() {
    const validationMessage = validateStep(currentStep, cityInput.trim())

    if (validationMessage) {
      setErrorMessage(validationMessage)
      return
    }

    setErrorMessage('')

    if (currentStep === TOTAL_STEPS) {
      void handleFinish()
      return
    }

    transitionToStep(currentStep + 1)
  }

  function handleBack() {
    if (currentStep === 1 || isSubmitting) {
      return
    }

    setErrorMessage('')
    transitionToStep(currentStep - 1)
  }

  function renderStepContent() {
    if (currentStep === 1) {
      return (
        <div className="mx-auto w-full max-w-5xl">
          <div className={SURFACE_CARD_CLASS}>
            <p className="text-sm font-semibold tracking-[0.24em] text-slate-400 uppercase">
              Step 1
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">
              Who are you shopping for?
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-500">
              Choose the wardrobe direction that fits best. You can still mix styles later.
            </p>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {GENDER_OPTIONS.map((option) => {
                const isSelected = formData.gender === option.value

                return (
                  <div
                    key={option.value}
                    className={`cursor-pointer rounded-[1.75rem] border p-6 transition ${
                      isSelected
                        ? 'border-black bg-slate-50 shadow-[0_20px_50px_rgba(15,23,42,0.08)]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                    aria-pressed={isSelected}
                    {...buildActionProps(() => setSizeField('gender', option.value))}
                  >
                    <div className={`inline-flex rounded-3xl p-4 ${isSelected ? 'bg-black text-white' : 'bg-slate-100 text-slate-700'}`}>
                      <GenderIcon variant={option.value} />
                    </div>
                    <h2 className="mt-8 text-2xl font-semibold text-slate-900">{option.label}</h2>
                    <p className="mt-3 text-sm leading-6 text-slate-500">{option.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )
    }

    if (currentStep === 2) {
      return (
        <div className="mx-auto w-full max-w-5xl">
          <div className={SURFACE_CARD_CLASS}>
            <p className="text-sm font-semibold tracking-[0.24em] text-slate-400 uppercase">
              Step 2
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">
              Your measurements
            </h1>
            <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-8">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">Height</span>
                    <span className="text-lg font-semibold text-slate-900">{formData.height_cm} cm</span>
                  </div>
                  <input
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-black"
                    type="range"
                    min="140"
                    max="210"
                    value={formData.height_cm}
                    onChange={(event) => setNumericField('height_cm', event.target.value, 140, 210)}
                  />
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">Weight</span>
                    <span className="text-lg font-semibold text-slate-900">{formData.weight_kg} kg</span>
                  </div>
                  <input
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-black"
                    type="range"
                    min="40"
                    max="150"
                    value={formData.weight_kg}
                    onChange={(event) => setNumericField('weight_kg', event.target.value, 40, 150)}
                  />
                </div>

                <div>
                  <p className="mb-4 text-sm font-semibold text-slate-700">Top size</p>
                  <div className="flex flex-wrap gap-3">
                    {SIZE_OPTIONS.map((size) => {
                      const isSelected = formData.clothing_size_top === size

                      return (
                        <div
                          key={`top-${size}`}
                          className={`cursor-pointer rounded-full border px-5 py-3 text-sm font-semibold transition ${
                            isSelected
                              ? 'border-black bg-slate-50 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700'
                          }`}
                          aria-pressed={isSelected}
                          {...buildActionProps(() => setSizeField('clothing_size_top', size))}
                        >
                          {size}
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-4 text-sm font-semibold text-slate-700">Bottom size</p>
                  <div className="flex flex-wrap gap-3">
                    {SIZE_OPTIONS.map((size) => {
                      const isSelected = formData.clothing_size_bottom === size

                      return (
                        <div
                          key={`bottom-${size}`}
                          className={`cursor-pointer rounded-full border px-5 py-3 text-sm font-semibold transition ${
                            isSelected
                              ? 'border-black bg-slate-50 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700'
                          }`}
                          aria-pressed={isSelected}
                          {...buildActionProps(() => setSizeField('clothing_size_bottom', size))}
                        >
                          {size}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  Shoe size
                </p>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <p className="text-5xl font-semibold tracking-tight text-slate-900">{formData.shoe_size_eu}</p>
                    <p className="mt-2 text-sm text-slate-500">EU sizing</p>
                  </div>
                </div>

                <input
                  className="mt-8 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-lg text-slate-900 outline-none transition focus:border-black"
                  type="number"
                  min="35"
                  max="48"
                  value={formData.shoe_size_eu}
                  onChange={(event) => setNumericField('shoe_size_eu', event.target.value, 35, 48)}
                />
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (currentStep === 3) {
      return (
        <div className="mx-auto w-full max-w-6xl">
          <div className={SURFACE_CARD_CLASS}>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm font-semibold tracking-[0.24em] text-slate-400 uppercase">
                  Step 3
                </p>
                <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">
                  Your style preferences
                </h1>
                <p className="mt-3 text-base leading-7 text-slate-500">
                  Select up to 3 that feel most like you right now.
                </p>
              </div>
              <div className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">
                {formData.preferred_styles.length} / 3 selected
              </div>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {STYLE_OPTIONS.map((style) => {
                const isSelected = formData.preferred_styles.includes(style.id)

                return (
                  <div
                    key={style.id}
                    className={`cursor-pointer rounded-[1.5rem] border p-5 transition ${
                      isSelected
                        ? 'border-black bg-slate-50 shadow-[0_16px_40px_rgba(15,23,42,0.06)]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                    aria-pressed={isSelected}
                    {...buildActionProps(() => toggleStyle(style.id))}
                  >
                    <div className="text-2xl">{style.emoji}</div>
                    <h2 className="mt-4 text-lg font-semibold text-slate-900">{style.label}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-500">{style.description}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )
    }

    if (currentStep === 4) {
      return (
        <div className="mx-auto w-full max-w-6xl">
          <div className={SURFACE_CARD_CLASS}>
            <p className="text-sm font-semibold tracking-[0.24em] text-slate-400 uppercase">
              Step 4
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">
              Your color palette
            </h1>
            <p className="mt-3 text-base leading-7 text-slate-500">
              Click once = love it. Click twice = avoid it.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {COLOR_SWATCHES.map((swatch) => {
                const mode = colorMode(swatch.hex)

                return (
                  <div
                    key={swatch.hex}
                    className={`relative cursor-pointer rounded-[1.4rem] border p-3 transition ${
                      mode === 'neutral'
                        ? 'border-slate-200 bg-white hover:border-slate-300'
                        : 'border-black bg-slate-50'
                    }`}
                    aria-pressed={mode !== 'neutral'}
                    {...buildActionProps(() => cycleColor(swatch.hex))}
                  >
                    <div className={`flex h-24 items-end rounded-[1rem] p-3 ring-1 ring-inset ring-black/5 ${swatch.swatchClass}`}>
                      <span className={`text-sm font-semibold ${swatch.textClass}`}>{swatch.label}</span>
                    </div>

                    {mode === 'liked' ? (
                      <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-white shadow">
                        ✓
                      </div>
                    ) : null}

                    {mode === 'excluded' ? (
                      <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-rose-500 text-sm font-bold text-white shadow">
                        ✕
                      </div>
                    ) : null}

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">{swatch.label}</span>
                      <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
                        {mode}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="mx-auto w-full max-w-4xl">
        <div className={SURFACE_CARD_CLASS}>
          <p className="text-sm font-semibold tracking-[0.24em] text-slate-400 uppercase">
            Step 5
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">
            Almost done
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-500">
            We&apos;ll use this for weather-based recommendations.
          </p>

          <div className="mt-10 space-y-10">
            <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Budget</p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                    {formatRubles(formData.budget_max)}
                  </p>
                </div>
                <div className="rounded-full bg-white px-4 py-2 text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase">
                  RUB
                </div>
              </div>

              <input
                className="mt-8 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-black"
                type="range"
                min="1000"
                max="50000"
                step="500"
                value={formData.budget_max}
                onChange={(event) => setNumericField('budget_max', event.target.value, 1000, 50000)}
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-700">City</label>
              <input
                className="w-full rounded-[1.4rem] border border-slate-200 bg-white px-5 py-4 text-lg text-slate-900 outline-none transition focus:border-black"
                placeholder="Moscow"
                value={cityInput}
                onChange={(event) => setCityInput(event.target.value)}
              />
              <p className="text-sm text-slate-500">
                We wait 500 ms after you stop typing before syncing the city into your profile data.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8">
        <header className="mx-auto w-full max-w-5xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-[0.24em] text-slate-400 uppercase">
                Personal setup
              </p>
              <p className="mt-2 text-lg font-medium text-slate-600">
                Step {currentStep} of {TOTAL_STEPS}
              </p>
            </div>
            <p className="text-sm text-slate-400">
              Tailoring the wardrobe for {user?.username || 'you'}
            </p>
          </div>

          <div className="mt-5 h-1 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full bg-black transition-all duration-300 ${PROGRESS_WIDTH_CLASSES[currentStep]}`} />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <div
            className={`w-full transition-all duration-200 ease-out ${
              isStepVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
          >
            {renderStepContent()}
          </div>
        </main>

        <footer className="mx-auto w-full max-w-5xl">
          {errorMessage ? (
            <div className="mb-4 rounded-[1.2rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-4">
            <div>
              {currentStep > 1 ? (
                <button
                  type="button"
                  className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={handleBack}
                  disabled={isSubmitting}
                >
                  Back
                </button>
              ) : null}
            </div>

            <button
              type="button"
              className="inline-flex min-w-[140px] items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleNext}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving...
                </span>
              ) : currentStep === TOTAL_STEPS ? (
                'Finish'
              ) : (
                'Next'
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default OnboardingPage
