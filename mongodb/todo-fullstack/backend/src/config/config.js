export function getConfig() {
  const PORT = process.env.PORT || 5000
  const MONGODB_URI = process.env.MONGODB_URI
  const CORS_ORIGIN = process.env.CORS_ORIGIN || "*"

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is required")
  }

  return { PORT, MONGODB_URI, CORS_ORIGIN }
}
