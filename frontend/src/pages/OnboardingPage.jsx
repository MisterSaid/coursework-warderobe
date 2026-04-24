import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useProfile } from '../hooks/useProfile.js'

const inputClassName = [
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900',
  'outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100',
].join(' ')

function parseList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function createFormValues(profile) {
  return {
    gender: profile?.gender || 'unisex',
    height_cm: profile?.height_cm || 170,
    weight_kg: profile?.weight_kg || 70,
    clothing_size_top: profile?.clothing_size_top || 'M',
    clothing_size_bottom: profile?.clothing_size_bottom || 'M',
    shoe_size_eu: profile?.shoe_size_eu || 42,
    preferred_styles: (profile?.preferred_styles || []).join(', '),
    preferred_colors: (profile?.preferred_colors || []).join(', '),
    excluded_colors: (profile?.excluded_colors || []).join(', '),
    budget_max: profile?.budget_max || 10000,
    city: profile?.city || 'Moscow',
  }
}

function OnboardingPage() {
  const navigate = useNavigate()
  const { token, user } = useAuth()
  const { profile, updateProfile, isLoading } = useProfile()
  const [draftValues, setDraftValues] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const formValues = draftValues || createFormValues(profile)

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (!profile && isLoading) {
    return <LoadingSpinner label="Loading your profile..." />
  }

  if (profile?.onboarding_complete) {
    return <Navigate to="/app" replace />
  }

  function updateField(field, value) {
    setDraftValues((current) => ({
      ...(current || createFormValues(profile)),
      [field]: value,
    }))
  }

  async function handleSubmit() {
    setErrorMessage('')

    try {
      await updateProfile({
        gender: formValues.gender,
        height_cm: Number(formValues.height_cm),
        weight_kg: Number(formValues.weight_kg),
        clothing_size_top: formValues.clothing_size_top,
        clothing_size_bottom: formValues.clothing_size_bottom,
        shoe_size_eu: Number(formValues.shoe_size_eu),
        preferred_styles: parseList(formValues.preferred_styles),
        preferred_colors: parseList(formValues.preferred_colors),
        excluded_colors: parseList(formValues.excluded_colors),
        budget_max: Number(formValues.budget_max),
        city: formValues.city,
        onboarding_complete: true,
      })

      navigate('/app', { replace: true })
    } catch (error) {
      setErrorMessage(typeof error === 'string' ? error : 'Unable to save your profile.')
    }
  }

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[2rem] border border-white/70 bg-slate-900 p-8 text-white shadow-[0_24px_80px_rgba(15,23,42,0.14)]">
          <p className="text-sm font-semibold tracking-[0.24em] text-teal-300 uppercase">
            Onboarding
          </p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight">
            Tune the wardrobe to you
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
            A few profile details help the outfit engine choose better fits, budgets, and weather-aware picks for {user?.username || 'you'}.
          </p>

          <div className="mt-8 space-y-4 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
            <div>
              <p className="text-xs tracking-[0.2em] text-slate-400 uppercase">What we use</p>
              <p className="mt-2 text-sm text-slate-200">
                Sizes, city, style preferences, and color rules drive recommendations and weather matching.
              </p>
            </div>
            <div>
              <p className="text-xs tracking-[0.2em] text-slate-400 uppercase">Quick tip</p>
              <p className="mt-2 text-sm text-slate-200">
                Separate styles and colors with commas, like <span className="font-semibold text-teal-300">casual, minimalist</span>.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white/90 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Gender</label>
              <select
                className={inputClassName}
                value={formValues.gender}
                onChange={(event) => updateField('gender', event.target.value)}
              >
                <option value="unisex">Unisex</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">City</label>
              <input
                className={inputClassName}
                value={formValues.city}
                onChange={(event) => updateField('city', event.target.value)}
                placeholder="Moscow"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Height (cm)</label>
              <input
                className={inputClassName}
                type="number"
                value={formValues.height_cm}
                onChange={(event) => updateField('height_cm', event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Weight (kg)</label>
              <input
                className={inputClassName}
                type="number"
                value={formValues.weight_kg}
                onChange={(event) => updateField('weight_kg', event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Top size</label>
              <input
                className={inputClassName}
                value={formValues.clothing_size_top}
                onChange={(event) => updateField('clothing_size_top', event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Bottom size</label>
              <input
                className={inputClassName}
                value={formValues.clothing_size_bottom}
                onChange={(event) => updateField('clothing_size_bottom', event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Shoe size (EU)</label>
              <input
                className={inputClassName}
                type="number"
                value={formValues.shoe_size_eu}
                onChange={(event) => updateField('shoe_size_eu', event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Budget max</label>
              <input
                className={inputClassName}
                type="number"
                value={formValues.budget_max}
                onChange={(event) => updateField('budget_max', event.target.value)}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Preferred styles</label>
              <input
                className={inputClassName}
                value={formValues.preferred_styles}
                onChange={(event) => updateField('preferred_styles', event.target.value)}
                placeholder="casual, minimalist, classic"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Preferred colors</label>
              <input
                className={inputClassName}
                value={formValues.preferred_colors}
                onChange={(event) => updateField('preferred_colors', event.target.value)}
                placeholder="navy, white, beige"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-slate-700">Excluded colors</label>
              <input
                className={inputClassName}
                value={formValues.excluded_colors}
                onChange={(event) => updateField('excluded_colors', event.target.value)}
                placeholder="lime, neon pink"
              />
            </div>
          </div>

          {errorMessage ? (
            <p className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </p>
          ) : null}

          <button
            type="button"
            className="mt-6 w-full rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void handleSubmit()}
            disabled={isLoading}
          >
            {isLoading ? 'Saving profile...' : 'Finish onboarding'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default OnboardingPage
