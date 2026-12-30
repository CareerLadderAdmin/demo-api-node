import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mysql from 'mysql2/promise'

const app = express()
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json())

const localDb = process.env.DB_SSL === 'false'

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Cloud databases use a secure connection. DB_SSL=false is only for MySQL in local Docker.
  ssl: localDb ? undefined : { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  allowPublicKeyRetrieval: localDb,
})

// Check the data sent by the website
function readStudent(req, res, next) {
  const { name, email, courseId } = req.body ?? {}
  if (!name?.trim?.() || !email?.trim?.() || !Number.isInteger(courseId)) {
    return res.status(400).json({ error: 'Name, email and course are required' })
  }
  req.student = [name.trim(), email.trim(), courseId]
  next()
}

app.get('/health', (req, res) => res.json({ status: 'ok', backend: 'Node' }))

app.get('/courses', async (req, res) => {
  const [rows] = await db.query('SELECT id, name FROM courses ORDER BY id')
  res.json(rows)
})

// READ
app.get('/students', async (req, res) => {
  const [rows] = await db.query(
    `SELECT s.id, s.name, s.email, s.course_id AS courseId, c.name AS course
     FROM students s JOIN courses c ON s.course_id = c.id ORDER BY s.id`
  )
  res.json(rows)
})

// CREATE
app.post('/students', readStudent, async (req, res) => {
  await db.execute('INSERT INTO students (name, email, course_id) VALUES (?, ?, ?)', req.student)
  res.status(201).json({ message: 'Student added' })
})

// UPDATE
app.put('/students/:id', readStudent, async (req, res) => {
  const [found] = await db.execute('SELECT id FROM students WHERE id = ?', [req.params.id])
  if (found.length === 0) return res.status(404).json({ error: 'Student not found' })
  await db.execute('UPDATE students SET name = ?, email = ?, course_id = ? WHERE id = ?', [
    ...req.student,
    req.params.id,
  ])
  res.json({ message: 'Student updated' })
})

// DELETE
app.delete('/students/:id', async (req, res) => {
  const [result] = await db.execute('DELETE FROM students WHERE id = ?', [req.params.id])
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Student not found' })
  res.json({ message: 'Student deleted' })
})

// All errors arrive here
app.use((err, req, res, next) => {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email already exists' })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

const port = process.env.PORT || 3000
app.listen(port, '0.0.0.0', () => console.log(`Node API running on port ${port}`))
