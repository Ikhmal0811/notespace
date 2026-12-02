import pool from '../config/db.js'

const validateName = (name) => {
  if (typeof name !== 'string' || name.trim().length === 0) {
    return 'name is required and must be a non-empty string'
  }
  return null
}

const COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/

const validateColor = (color) => {
  if (color !== undefined && (typeof color !== 'string' || !COLOR_PATTERN.test(color))) {
    return 'color must be a hex value like #7770F5'
  }
  return null
}

const parseId = (raw) => {
  if (!/^\d+$/.test(String(raw))) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

const handleDbError = (res, error) => {
  if (error.code === '23505') {
    return res.status(400).json({ message: 'a tag with this name already exists' })
  }
  if (error.code === '23514') {
    return res.status(400).json({ message: 'tag name or color is invalid' })
  }
  console.error('Tags API error:', error.message)
  return res.status(500).json({ message: 'internal server error' })
}

export const getTags = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.name, t.color, t.created_at,
              COUNT(n.id)::int AS note_count
       FROM tags t
       LEFT JOIN note_tags nt ON nt.tag_id = t.id
       LEFT JOIN notes n ON n.id = nt.note_id AND n.status = 'active'
       GROUP BY t.id
       ORDER BY lower(t.name)`
    )
    res.status(200).json(rows)
  } catch (error) {
    handleDbError(res, error)
  }
}

export const createTag = async (req, res) => {
  const { name, color } = req.body ?? {}
  const error = validateName(name) ?? validateColor(color)
  if (error) return res.status(400).json({ message: error })

  try {
    const { rows } = await pool.query(
      `INSERT INTO tags (name, color) VALUES ($1, COALESCE($2, '#7770F5')) RETURNING *`,
      [name.trim(), color ?? null]
    )
    res.status(201).json({ ...rows[0], note_count: 0 })
  } catch (error) {
    handleDbError(res, error)
  }
}

export const updateTag = async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' })

  const { name, color } = req.body ?? {}
  const error = validateName(name) ?? validateColor(color)
  if (error) return res.status(400).json({ message: error })

  try {
    const { rows } = await pool.query(
      `UPDATE tags SET name = $2, color = COALESCE($3, color)
       WHERE id = $1 RETURNING *`,
      [id, name.trim(), color ?? null]
    )
    if (rows.length === 0) return res.status(404).json({ message: 'tag not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    handleDbError(res, error)
  }
}

export const deleteTag = async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' })

  try {
    const { rows: linked } = await pool.query(
      'SELECT count(*)::int AS count FROM note_tags WHERE tag_id = $1',
      [id]
    )
    const { rows } = await pool.query('DELETE FROM tags WHERE id = $1 RETURNING *', [id])
    if (rows.length === 0) return res.status(404).json({ message: 'tag not found' })

    res.status(200).json({
      message: 'tag deleted',
      tag: rows[0],
      notesUntagged: linked[0].count,
    })
  } catch (error) {
    handleDbError(res, error)
  }
}
