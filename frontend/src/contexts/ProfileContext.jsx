/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'

import { getProfile, updateProfile as updateProfileRequest } from '../api/profile.js'
import { useAuth } from './AuthContext.jsx'

const ProfileContext = createContext(null)

function extractErrorPayload(error) {
  return (
    error?.response?.data?.error
    || error?.response?.data?.detail
    || error?.message
    || 'Something went wrong.'
  )
}

export function ProfileProvider({ children }) {
  const { token, user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadProfile() {
      if (!token) {
        if (isMounted) {
          setProfile(null)
          setIsLoading(false)
        }
        return
      }

      if (user?.profile) {
        if (isMounted) {
          setProfile(user.profile)
          setIsLoading(false)
        }
        return
      }

      if (isMounted) {
        setIsLoading(true)
      }

      try {
        const nextProfile = await getProfile()

        if (isMounted) {
          setProfile(nextProfile)
        }
      } catch {
        if (isMounted) {
          setProfile(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      isMounted = false
    }
  }, [token, user])

  async function refreshProfile() {
    if (!token) {
      setProfile(null)
      return null
    }

    setIsLoading(true)

    try {
      const nextProfile = await getProfile()
      setProfile(nextProfile)
      return nextProfile
    } catch (error) {
      throw extractErrorPayload(error)
    } finally {
      setIsLoading(false)
    }
  }

  async function updateProfile(data) {
    setIsLoading(true)

    try {
      const nextProfile = await updateProfileRequest(data)
      setProfile(nextProfile)
      return nextProfile
    } catch (error) {
      throw extractErrorPayload(error)
    } finally {
      setIsLoading(false)
    }
  }

  const value = {
    profile,
    isLoading,
    isOnboarded: Boolean(profile?.onboarding_complete),
    updateProfile,
    refreshProfile,
  }

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const context = useContext(ProfileContext)

  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider')
  }

  return context
}
