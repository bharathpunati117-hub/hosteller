import app from './app.js'
import { connectDatabase } from './config/database.js'

const port = process.env.PORT || 5000

const startServer = async () => {
  await connectDatabase()
  app.listen(port, () => {
    console.log(`HOSTELLER API running on port ${port}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start server:', error.message)
  process.exit(1)
})
