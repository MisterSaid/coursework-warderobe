import api from './axios.js'

export async function loginRequest(payload) {
  const response = await api.post('token/', payload)
  return response.data
}

export async function registerRequest(payload) {
  const response = await api.post('auth/register/', payload)
  return response.data
}
