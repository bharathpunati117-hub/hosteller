import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import adminRoutes from './routes/adminRoutes.js'
import authRoutes from './routes/authRoutes.js'
import hostelRoutes from './routes/hostelRoutes.js'
import ownerRoutes from './routes/ownerRoutes.js'
import studentRoutes from './routes/studentRoutes.js'

const app = express()
const allowedOrigins = new Set([process.env.CLIENT_URL || 'http://localhost:5173'])

if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:5173')
  allowedOrigins.add('http://127.0.0.1:5173')
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true)
      }

      return callback(new Error('Origin is not allowed by CORS'))
    },
  }),
)
app.use(express.json({ limit: '64kb' }))

app.use('/api/auth', authRoutes)
app.use('/api/hostels', hostelRoutes)
app.use('/api/owner', ownerRoutes)
app.use('/api/student', studentRoutes)
app.use('/api/admin', adminRoutes)

app.get('/api/health', (_request, response) => {
  response.json({
    success: true,
    message: 'HOSTELLER API is running',
  })
})

app.use((request, response) => {
  response.status(404).json({
    success: false,
    message: `Route not found: ${request.originalUrl}`,
  })
})

app.use((error, _request, response, _next) => {
  const statusCode =
    error.code === 11000
      ? 409
      : error.name === 'ValidationError' || error.name === 'CastError'
        ? 400
        : error.statusCode || error.status || 500
  const message =
    error.code === 11000
      ? 'An account with this email already exists'
      : statusCode >= 500
        ? 'Internal server error'
        : error.message || 'Request failed'

  if (statusCode >= 500) {
    console.error(error)
  }

  response.status(statusCode).json({
    success: false,
    message,
  })
})

export default app
