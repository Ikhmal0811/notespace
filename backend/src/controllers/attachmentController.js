import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import pool from '../config/db.js'
import { UPLOAD_DIR } from '../config/uploads.js'
import { validateUpload } from '../utils/media.js'

const parseId = (raw) => {
  if (!/^\d+$/.test(String(raw))) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

const withUrl = (row) => ({ ...row, url: `/uploads/${row.storage_key}` })

const handleDbError = (res, error) => {
  if (error.code === '23503') {
    return res.status(404).json({ message: 'note not found' })
  }
  console.error('Attachments API error:', error.message)
  return res.status(500).json({ message: 'internal server error' })
}

export const listAttachments = async (req, res) => {
  const noteId = parseId(req.params.noteId)
  if (!noteId) return res.status(400).json({ message: 'note id must be a positive integer' })

  try {
    const { rows } = await pool.query(
      `SELECT * FROM note_attachments WHERE note_id = $1
       ORDER BY created_at DESC, id DESC`,
      [noteId]
    )
    res.status(200).json(rows.map(withUrl))
  } catch (error) {
    handleDbError(res, error)
  }
}

export const createAttachment = async (req, res) => {
  const noteId = parseId(req.params.noteId)
  if (!noteId) return res.status(400).json({ message: 'note id must be a positive integer' })

  let file
  try {
    file = validateUpload(req.file)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  try {
    const { rows: notes } = await pool.query('SELECT id FROM notes WHERE id = $1', [noteId])
    if (notes.length === 0) return res.status(404).json({ message: 'note not found' })

    const storageKey = `${randomUUID()}.${file.ext}`
    const filePath = path.join(UPLOAD_DIR, storageKey)
    await mkdir(UPLOAD_DIR, { recursive: true })
    await writeFile(filePath, req.file.buffer, { flag: 'wx' })

    try {
      const { rows } = await pool.query(
        `INSERT INTO note_attachments
           (note_id, original_name, storage_key, mime_type, media_type, file_size)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [noteId, file.originalName, storageKey, file.mime, file.media, req.file.size]
      )
      res.status(201).json(withUrl(rows[0]))
    } catch (error) {
      await unlink(filePath).catch(() => {})
      handleDbError(res, error)
    }
  } catch (error) {
    handleDbError(res, error)
  }
}

export const deleteAttachment = async (req, res) => {
  const noteId = parseId(req.params.noteId)
  const attachmentId = parseId(req.params.attachmentId)
  if (!noteId || !attachmentId) {
    return res.status(400).json({ message: 'note id and attachment id must be positive integers' })
  }

  try {
    const { rows } = await pool.query(
      'DELETE FROM note_attachments WHERE id = $1 AND note_id = $2 RETURNING *',
      [attachmentId, noteId]
    )
    if (rows.length === 0) return res.status(404).json({ message: 'attachment not found' })

    await unlink(path.join(UPLOAD_DIR, rows[0].storage_key)).catch(() => {})
    res.status(200).json({ message: 'attachment deleted', attachment: withUrl(rows[0]) })
  } catch (error) {
    handleDbError(res, error)
  }
}
