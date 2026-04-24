import api from './axios.js'

export async function getProfile() {
  const response = await api.get('profile/')
  return response.data.data
}

export async function updateProfile(payload) {
  const response = await api.put('profile/', payload)
  return response.data.data
}

export async function completeProfile() {
  const response = await api.post('profile/complete/')
  return response.data.data
}
