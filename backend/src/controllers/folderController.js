import pool from '../config/db.js'

const parseId = (raw) => {
  if (!/^\d+$/.test(String(raw))) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

const validateName = (name) => {
  if (typeof name !== 'string' || name.trim().length === 0) {
    return 'name is required and must be a non-empty string'
  }
  return null
}

const handleDbError = (res, error) => {
  if (error.code === '23505') {
    return res.status(400).json({ message: 'a folder with this name already exists' })
  }
  if (error.code === '23514') {
    return res.status(400).json({ message: 'name must not be blank' })
  }
  console.error('Folders API error:', error.message)
  return res.status(500).json({ message: 'internal server error' })
}

export const getFolders = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT f.id, f.name, f.created_at, f.updated_at,
              COUNT(n.id)::int AS note_count
       FROM folders f
       LEFT JOIN notes n ON n.folder_id = f.id AND n.status = 'active'
       GROUP BY f.id
       ORDER BY lower(f.name)`
    )
    res.status(200).json(rows)
  } catch (error) {
    handleDbError(res, error)
  }
}

export const createFolder = async (req, res) => {
  const { name } = req.body ?? {}
  const error = validateName(name)
  if (error) return res.status(400).json({ message: error })

  try {
    const { rows } = await pool.query(
      'INSERT INTO folders (name) VALUES ($1) RETURNING *',
      [name.trim()]
    )
    res.status(201).json({ ...rows[0], note_count: 0 })
  } catch (error) {
    handleDbError(res, error)
  }
}

export const renameFolder = async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' })

  const { name } = req.body ?? {}
  const error = validateName(name)
  if (error) return res.status(400).json({ message: error })

  try {
    const { rows } = await pool.query(
      'UPDATE folders SET name = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
      [id, name.trim()]
    )
    if (rows.length === 0) return res.status(404).json({ message: 'folder not found' })
    res.status(200).json(rows[0])
  } catch (error) {
    handleDbError(res, error)
  }
}

export const deleteFolder = async (req, res) => {
  const id = parseId(req.params.id)
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' })

  try {
    const { rows: assigned } = await pool.query(
      'SELECT count(*)::int AS count FROM notes WHERE folder_id = $1',
      [id]
    )

    const { rows } = await pool.query('DELETE FROM folders WHERE id = $1 RETURNING *', [id])
    if (rows.length === 0) return res.status(404).json({ message: 'folder not found' })

    res.status(200).json({
      message: 'folder deleted',
      folder: rows[0],
      notesUnassigned: assigned[0].count,
    })
  } catch (error) {
    handleDbError(res, error)
  }
}
