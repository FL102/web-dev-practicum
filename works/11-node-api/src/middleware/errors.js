import { ApiError } from './apiError.js'

export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Такого адреса в API нет', path: req.originalUrl })
}

// One place where every error becomes a JSON answer with a proper status.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, ...(err.fields && { fields: err.fields }) })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некорректный JSON в теле запроса' })
  }
  switch (err.code) {
    case '23505':
      return res.status(409).json({ error: 'Запись с таким значением уже есть' })
    case '23503':
      return res.status(409).json({ error: 'Нарушена связь между таблицами: указанная запись не существует или используется' })
    case '23514':
    case '22P02':
    case '22007':
    case '22008':
      return res.status(400).json({ error: 'Значение не подходит под ограничения базы данных' })
    case 'ECONNREFUSED':
    case '28P01':
    case '3D000':
      console.error('Нет соединения с PostgreSQL:', err.message)
      return res.status(503).json({ error: 'Сервис базы данных временно недоступен' })
    default:
      console.error(err)
      return res.status(500).json({ error: 'Внутренняя ошибка сервера' })
  }
}
