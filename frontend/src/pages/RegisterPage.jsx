import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth.js'

const inputClassName = [
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900',
  'outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100',
].join(' ')

function RegisterPage() {
  const navigate = useNavigate()
  const { register, isLoading } = useAuth()
  const [formValues, setFormValues] = useState({
    username: '',
    email: '',
    password: '',
    password2: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})

  function updateField(field, value) {
    setFormValues((current) => ({
      ...current,
      [field]: value,
    }))
    setFieldErrors((current) => ({
      ...current,
      [field]: '',
      non_field_errors: '',
    }))
  }

  async function handleSubmit() {
    setFieldErrors({})

    try {
      await register(
        formValues.username,
        formValues.email,
        formValues.password,
        formValues.password2,
      )
      navigate('/onboarding', { replace: true })
    } catch (error) {
      if (typeof error === 'string') {
        setFieldErrors({ non_field_errors: error })
        return
      }

      setFieldErrors(error || { non_field_errors: 'Unable to register right now.' })
    }
  }

  function renderError(field) {
    if (!fieldErrors?.[field]) {
      return null
    }

    return (
      <p className="text-sm text-rose-600">
        {Array.isArray(fieldErrors[field]) ? fieldErrors[field][0] : fieldErrors[field]}
      </p>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg rounded-[2rem] border border-white/70 bg-white/90 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="mb-8 space-y-3 text-left">
          <p className="text-sm font-semibold tracking-[0.22em] text-emerald-700 uppercase">
            Wardrobe Register
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
            Create your style space
          </h1>
          <p className="text-sm leading-6 text-slate-500">
            Start with an account, then we&apos;ll shape your profile and preferences.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-1">
            <label className="text-sm font-medium text-slate-700">Username</label>
            <input
              className={inputClassName}
              value={formValues.username}
              onChange={(event) => updateField('username', event.target.value)}
              placeholder="stylepilot"
            />
            {renderError('username')}
          </div>

          <div className="space-y-2 md:col-span-1">
            <label className="text-sm font-medium text-slate-700">Email</label>
            <input
              className={inputClassName}
              value={formValues.email}
              onChange={(event) => updateField('email', event.target.value)}
              placeholder="hello@example.com"
            />
            {renderError('email')}
          </div>

          <div className="space-y-2 md:col-span-1">
            <label className="text-sm font-medium text-slate-700">Password</label>
            <input
              className={inputClassName}
              type="password"
              value={formValues.password}
              onChange={(event) => updateField('password', event.target.value)}
              placeholder="At least 8 characters"
            />
            {renderError('password')}
          </div>

          <div className="space-y-2 md:col-span-1">
            <label className="text-sm font-medium text-slate-700">Repeat password</label>
            <input
              className={inputClassName}
              type="password"
              value={formValues.password2}
              onChange={(event) => updateField('password2', event.target.value)}
              placeholder="Repeat password"
            />
            {renderError('password2')}
          </div>
        </div>

        {renderError('non_field_errors')}

        <button
          type="button"
          className="mt-6 w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={() => void handleSubmit()}
          disabled={isLoading}
        >
          {isLoading ? 'Creating account...' : 'Register'}
        </button>

        <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link className="font-semibold text-emerald-700 transition hover:text-emerald-800" to="/login">
            Go to login
          </Link>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
