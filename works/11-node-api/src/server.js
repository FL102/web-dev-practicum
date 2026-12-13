import { app } from './app.js'
import { db } from './db/index.js'

const port = Number(process.env.PORT) || 4000

// Check the database before accepting requests.
try {
  await db.query('SELECT 1')
} catch (err) {
  console.error('Не удалось подключиться к PostgreSQL:', err.message)
  process.exit(1)
}

app.listen(port, () => console.log(`TaskFlow API слушает порт ${port}: http://localhost:${port}/api`))
