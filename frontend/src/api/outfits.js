import api from './axios.js'

export async function generateOutfits({ occasion, lockedSlots = {} }) {
  const response = await api.post('/api/outfits/generate/', {
    occasion,
    locked_slots: lockedSlots,
  })

  return response.data.data
}

export async function saveOutfit({ outfit, occasion, totalScore }) {
  const response = await api.post('/api/outfits/save/', {
    outfit,
    occasion,
    total_score: totalScore,
  })

  return response.data.data
}

export async function getSavedOutfits() {
  const response = await api.get('/api/outfits/saved/')
  return response.data.data
}

export async function likeOutfit(outfitId) {
  const response = await api.post(`/api/outfits/${outfitId}/like/`)
  return response.data.data
}
