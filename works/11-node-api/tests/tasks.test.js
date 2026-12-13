// Tests run on the taskflow_test database; it is recreated before the run.
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.DB_NAME = process.env.TEST_DB_NAME || 'taskflow_test'
const { app } = await import('../src/app.js')
const { db } = await import('../src/db/index.js')

const sql = (name) => readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8')
before(async () => {
  await db.query(sql('schema'))
  await db.query(sql('seed'))
})
after(() => db.end())

describe('GET /api/tasks', () => {
  it('отдаёт все задачи с категорией и статусом', async () => {
    const res = await request(app).get('/api/tasks').expect(200)
    assert.equal(res.body.total, 12)
    assert.ok(res.body.tasks[0].category)
    assert.ok(res.body.tasks[0].status_name)
  })

  it('ищет по названию и фильтрует по статусу', async () => {
    const res = await request(app).get('/api/tasks?search=практическая&status=in_progress').expect(200)
    assert.deepEqual(res.body.tasks.map((t) => t.title), ['Практическая работа №11'])
  })

  it('сортирует по приоритету', async () => {
    const res = await request(app).get('/api/tasks?sort=priority&order=desc').expect(200)
    assert.equal(res.body.tasks[0].priority, 'high')
    assert.equal(res.body.tasks.at(-1).priority, 'low')
  })

  it('показывает только просроченные', async () => {
    const res = await request(app).get('/api/tasks?overdue=true').expect(200)
    assert.equal(res.body.total, 2)
    assert.ok(res.body.tasks.every((t) => t.is_overdue))
  })

  it('отклоняет неизвестный статус в фильтре', async () => {
    await request(app).get('/api/tasks?status=archived').expect(400)
  })
})

describe('CRUD задачи', () => {
  let id

  it('POST создаёт задачу', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Сдать ПР №11', priority: 'high', due_date: '2030-01-15', category_id: 1 })
      .expect(201)
    id = res.body.id
    assert.equal(res.body.status, 'new')
    assert.equal(res.body.category, 'Учёба')
  })

  it('POST с пустым названием и чужим приоритетом — 400', async () => {
    const res = await request(app).post('/api/tasks').send({ title: ' ', priority: 'urgent' }).expect(400)
    assert.deepEqual(Object.keys(res.body.fields).sort(), ['priority', 'title'])
  })

  it('POST с несуществующей категорией — 409', async () => {
    await request(app).post('/api/tasks').send({ title: 'Задача', category_id: 99 }).expect(409)
  })

  it('PUT заменяет задачу целиком', async () => {
    const res = await request(app)
      .put(`/api/tasks/${id}`)
      .send({ title: 'Сдать ПР №11 и №12', priority: 'medium', due_date: '2030-01-20', category_id: 2, status: 'in_progress' })
      .expect(200)
    assert.equal(res.body.title, 'Сдать ПР №11 и №12')
    assert.equal(res.body.status, 'in_progress')
  })

  it('PATCH status=done ставит время выполнения, возврат его убирает', async () => {
    const done = await request(app).patch(`/api/tasks/${id}/status`).send({ status: 'done' }).expect(200)
    assert.ok(done.body.completed_at)
    const back = await request(app).patch(`/api/tasks/${id}/status`).send({ status: 'new' }).expect(200)
    assert.equal(back.body.completed_at, null)
  })

  it('DELETE удаляет, потом 404', async () => {
    await request(app).delete(`/api/tasks/${id}`).expect(204)
    const res = await request(app).get(`/api/tasks/${id}`).expect(404)
    assert.match(res.body.error, /не найдена/)
  })

  it('ID не число — 400', async () => {
    await request(app).get('/api/tasks/first').expect(400)
  })
})

describe('Категории и статистика', () => {
  it('статистика по задачам', async () => {
    const res = await request(app).get('/api/tasks/stats').expect(200)
    assert.deepEqual(
      { total: res.body.total, done: res.body.done, active: res.body.active, overdue: res.body.overdue },
      { total: 12, done: 4, active: 8, overdue: 2 },
    )
  })

  it('категорию с задачами удалить нельзя', async () => {
    const res = await request(app).delete('/api/categories/1').expect(409)
    assert.match(res.body.error, /нельзя удалить/)
  })

  it('дубликат категории — 409', async () => {
    await request(app).post('/api/categories').send({ name: 'Учёба' }).expect(409)
  })

  it('битый JSON — 400', async () => {
    await request(app).post('/api/tasks').set('Content-Type', 'application/json').send('{title:').expect(400)
  })
})
