import { Navigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth.js'
import { useProfile } from '../hooks/useProfile.js'
import LoadingSpinner from './LoadingSpinner.jsx'

function ProtectedRoute({ children, skipOnboardingCheck = false }) {
  const { token, isLoading } = useAuth()
  const {
    isLoading: isProfileLoading,
    isOnboarded,
  } = useProfile()

  if (isLoading || (token && isProfileLoading)) {
    return <LoadingSpinner label="Preparing your wardrobe..." />
  }

  if (!token) {
    return <Navigate to="/login" replace />
  }

  if (!skipOnboardingCheck && !isOnboarded) {
    return <Navigate to="/onboarding" replace />
  }

  return children
}

export default ProtectedRoute
