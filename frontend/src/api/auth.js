import api from './axios.js'

export async function loginRequest(payload) {
  const response = await api.post('/api/token/', payload)
  return response.data
}

export async function registerRequest(payload) {
  const response = await api.post('/api/auth/register/', payload)
  return response.data
}
