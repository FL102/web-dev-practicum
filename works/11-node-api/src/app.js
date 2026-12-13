import express from 'express'
import cors from 'cors'
import { tasksRouter } from './routes/tasks.js'
import { categoriesRouter } from './routes/categories.js'
import { getStatuses } from './controllers/categoryController.js'
import { errorHandler, notFoundHandler } from './middleware/errors.js'

export const app = express()

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }))
app.use(express.json())

// Request log: method, path, status and time.
app.use((req, res, next) => {
  const start = performance.now()
  res.on('finish', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${(performance.now() - start).toFixed(1)} мс)`)
    }
  })
  next()
})

app.get('/api', (req, res) =>
  res.json({
    service: 'TaskFlow API',
    endpoints: ['/api/tasks', '/api/tasks/stats', '/api/categories', '/api/statuses'],
  }),
)
app.use('/api/tasks', tasksRouter)
app.use('/api/categories', categoriesRouter)
app.get('/api/statuses', getStatuses)

app.use(notFoundHandler)
app.use(errorHandler)
