import axios from 'axios'

const envBase = import.meta.env.VITE_API_BASE_URL
const baseURL = envBase ? `${envBase}/api` : '/api'

export const api = axios.create({
  baseURL
})
