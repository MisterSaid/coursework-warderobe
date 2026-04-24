import api from './axios.js'

export async function getWeather(city) {
  const response = await api.get('/api/weather/', {
    params: { city },
  })

  return response.data.data
}
