/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'

import { loginRequest, registerRequest } from '../api/auth.js'
import { getProfile } from '../api/profile.js'

const AuthContext = createContext(null)

function readIdentity() {
  const rawIdentity = localStorage.getItem('wardrobe_identity')

  if (!rawIdentity) {
    return {}
  }

  try {
    return JSON.parse(rawIdentity)
  } catch {
    return {}
  }
}

function storeIdentity(identity) {
  localStorage.setItem('wardrobe_identity', JSON.stringify(identity))
}

function clearStoredSession() {
  localStorage.clear()
}

function extractErrorPayload(error) {
  return (
    error?.response?.data?.error
    || error?.response?.data?.detail
    || error?.message
    || 'Something went wrong.'
  )
}

function buildUser(profile, seedUser = {}) {
  const storedIdentity = readIdentity()

  return {
    username: seedUser.username || storedIdentity.username || '',
    email: seedUser.email || storedIdentity.email || '',
    profile,
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('wardrobe_access_token'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function restoreSession() {
      const savedToken = localStorage.getItem('wardrobe_access_token')

      if (!savedToken) {
        if (isMounted) {
          setToken(null)
          setUser(null)
          setIsLoading(false)
        }
        return
      }

      if (isMounted) {
        setToken(savedToken)
      }

      try {
        const profile = await getProfile()

        if (!isMounted) {
          return
        }

        setUser(buildUser(profile))
      } catch {
        if (!isMounted) {
          return
        }

        clearStoredSession()
        setToken(null)
        setUser(null)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  async function createSession({ access, refresh, seedUser = {} }) {
    localStorage.setItem('wardrobe_access_token', access)
    localStorage.setItem('wardrobe_refresh_token', refresh)
    storeIdentity({
      username: seedUser.username || readIdentity().username || '',
      email: seedUser.email || readIdentity().email || '',
    })

    setToken(access)

    const profile = await getProfile()
    const nextUser = buildUser(profile, seedUser)
    setUser(nextUser)

    return nextUser
  }

  async function login(username, password) {
    setIsLoading(true)

    try {
      const response = await loginRequest({ username, password })
      return await createSession({
        access: response.access,
        refresh: response.refresh,
        seedUser: { username },
      })
    } catch (error) {
      clearStoredSession()
      setToken(null)
      setUser(null)
      throw extractErrorPayload(error)
    } finally {
      setIsLoading(false)
    }
  }

  async function register(username, email, password, password2) {
    setIsLoading(true)

    try {
      const response = await registerRequest({
        username,
        email,
        password,
        password2,
      })

      const payload = response.data || response
      if (payload?.access && payload?.refresh) {
        return await createSession({
          access: payload.access,
          refresh: payload.refresh,
          seedUser: payload.user || { username, email },
        })
      }

      return await login(username, password)
    } catch (error) {
      clearStoredSession()
      setToken(null)
      setUser(null)
      throw extractErrorPayload(error)
    } finally {
      setIsLoading(false)
    }
  }

  function logout() {
    clearStoredSession()
    setToken(null)
    setUser(null)
  }

  const value = {
    user,
    token,
    isLoading,
    isAuthenticated: Boolean(token),
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}
