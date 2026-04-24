import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth.js'

const inputClassName = [
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900',
  'outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100',
].join(' ')

function LoginPage() {
  const navigate = useNavigate()
  const { login, isLoading } = useAuth()
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
  })
  const [errorMessage, setErrorMessage] = useState('')

  function updateField(field, value) {
    setCredentials((current) => ({
      ...current,
      [field]: value,
    }))
  }

  async function handleSubmit() {
    setErrorMessage('')

    try {
      const nextUser = await login(credentials.username, credentials.password)
      navigate(nextUser?.profile?.onboarding_complete ? '/app' : '/onboarding', {
        replace: true,
      })
    } catch (error) {
      setErrorMessage(
        typeof error === 'string'
          ? error
          : 'Unable to log in with those credentials.',
      )
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/90 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="mb-8 space-y-3 text-left">
          <p className="text-sm font-semibold tracking-[0.22em] text-amber-700 uppercase">
            Wardrobe Login
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="text-sm leading-6 text-slate-500">
            Sign in to keep building outfits around your profile and today&apos;s weather.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Username</label>
            <input
              className={inputClassName}
              value={credentials.username}
              onChange={(event) => updateField('username', event.target.value)}
              placeholder="your-name"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Password</label>
            <input
              className={inputClassName}
              type="password"
              value={credentials.password}
              onChange={(event) => updateField('password', event.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button
            type="button"
            className="mt-3 w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void handleSubmit()}
            disabled={isLoading}
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>

          {errorMessage ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </p>
          ) : null}
        </div>

        <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-500">
          No account yet?{' '}
          <Link className="font-semibold text-amber-700 transition hover:text-amber-800" to="/register">
            Create one
          </Link>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
