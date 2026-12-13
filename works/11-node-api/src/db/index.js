import pg from 'pg'
import 'dotenv/config'

// Connection settings are read only from environment variables.
const missing = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].filter((k) => !process.env[k])
if (missing.length) {
  throw new Error(`В .env не хватает переменных: ${missing.join(', ')}`)
}

// Keep DATE as plain 'YYYY-MM-DD' text.
pg.types.setTypeParser(1082, (v) => v)

export const db = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
})
