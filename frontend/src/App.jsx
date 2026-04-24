import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import Header from './components/Header.jsx'
import LoadingSpinner from './components/LoadingSpinner.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { useAuth } from './hooks/useAuth.js'
import { useProfile } from './hooks/useProfile.js'
import LoginPage from './pages/LoginPage.jsx'
import OnboardingPage from './pages/OnboardingPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import WardrobePage from './pages/WardrobePage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import OrderSuccessPage from './pages/OrderSuccessPage.jsx'

function PublicRoute({ children }) {
  const { token, isLoading } = useAuth()
  const { isLoading: isProfileLoading, isOnboarded } = useProfile()

  if (isLoading || (token && isProfileLoading)) {
    return <LoadingSpinner label="Restoring your wardrobe..." />
  }

  if (token) {
    return <Navigate to={isOnboarded ? '/app' : '/onboarding'} replace />
  }

  return children
}

function App() {
  const location = useLocation()
  const noHeaderRoutes = ['/login', '/register']
  const showHeader = !noHeaderRoutes.includes(location.pathname)

  return (
    <>
      {showHeader && <Header />}
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <RegisterPage />
            </PublicRoute>
          }
        />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute skipOnboardingCheck>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <WardrobePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/order-success"
          element={
            <ProtectedRoute>
              <OrderSuccessPage />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </>
  )
}

export default App
