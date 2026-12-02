import pool from '../config/db.js';

const STATUSES = ['active', 'archived', 'trash'];

const parseId = (raw) => {
  if (!/^\d+$/.test(String(raw))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const validateTitle = (title) => {
  if (typeof title !== 'string' || title.trim().length === 0) {
    return 'title is required and must be a non-empty string';
  }
  return null;
};

const validateText = (value, field) => {
  if (value !== undefined && typeof value !== 'string') {
    return `${field} must be a string`;
  }
  return null;
};

const validateBoolean = (value, field) => {
  if (value !== undefined && typeof value !== 'boolean') {
    return `${field} must be a boolean`;
  }
  return null;
};

const validateFolderId = (value) => {
  if (value === undefined || value === null) return null;
  if (!Number.isSafeInteger(value) || value <= 0) {
    return 'folder_id must be a positive integer or null';
  }
  return null;
};

const validateStatus = (value) => {
  if (value !== undefined && !STATUSES.includes(value)) {
    return `status must be one of: ${STATUSES.join(', ')}`;
  }
  return null;
};

const handleDbError = (res, error) => {
  if (error.code === '23503') {
    return res.status(400).json({ message: 'folder_id does not reference an existing folder' });
  }
  if (error.code === '23514') {
    return res.status(400).json({ message: 'value violates a database check constraint' });
  }
  if (error.code === '22P02') {
    return res.status(400).json({ message: 'invalid input syntax' });
  }
  console.error('Notes API error:', error.message);
  return res.status(500).json({ message: 'internal server error' });
};

const TAGS_SELECT = `COALESCE((
  SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)
                  ORDER BY lower(t.name))
  FROM note_tags nt
  JOIN tags t ON t.id = nt.tag_id
  WHERE nt.note_id = n.id
), '[]'::json) AS tags`;

const ATTACHMENTS_SELECT = `COALESCE((
  SELECT json_agg(json_build_object(
           'id', a.id,
           'note_id', a.note_id,
           'original_name', a.original_name,
           'storage_key', a.storage_key,
           'mime_type', a.mime_type,
           'media_type', a.media_type,
           'file_size', a.file_size,
           'created_at', a.created_at,
           'url', '/uploads/' || a.storage_key
         ) ORDER BY a.created_at DESC, a.id DESC)
  FROM note_attachments a WHERE a.note_id = n.id
), '[]'::json) AS attachments`;

const selectNoteWithRelations = async (id, runner = pool) => {
  const { rows } = await runner.query(
    `SELECT n.*, ${TAGS_SELECT}, ${ATTACHMENTS_SELECT} FROM notes n WHERE n.id = $1`,
    [id]
  );
  return rows[0] ?? null;
};

export const getNotes = async (req, res) => {
  try {
    const status = req.query.status === 'archived' || req.query.status === 'trash' ? req.query.status : 'active';
    const { rows } = await pool.query(
      `SELECT n.*, ${TAGS_SELECT}, ${ATTACHMENTS_SELECT} FROM notes n WHERE n.status = $1
       ORDER BY ${status === 'active' ? 'n.is_pinned DESC, ' : ''} n.updated_at DESC, n.id DESC`,
      [status]
    );
    res.status(200).json(rows);
  } catch (error) {
    handleDbError(res, error);
  }
};

export const getNoteCounts = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT status, count(*)::int AS count FROM notes GROUP BY status`
    );
    const counts = { active: 0, archived: 0, trash: 0 };
    for (const { status, count } of rows) counts[status] = count;
    res.status(200).json(counts);
  } catch (error) {
    handleDbError(res, error);
  }
};

export const getNoteById = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' });

  try {
    const note = await selectNoteWithRelations(id);
    if (!note) return res.status(404).json({ message: 'note not found' });
    res.status(200).json(note);
  } catch (error) {
    handleDbError(res, error);
  }
};

export const createNote = async (req, res) => {
  const { title, content, is_pinned, folder_id, status } = req.body ?? {};

  const error =
    validateTitle(title) ??
    validateText(content, 'content') ??
    validateBoolean(is_pinned, 'is_pinned') ??
    validateFolderId(folder_id) ??
    validateStatus(status);
  if (error) return res.status(400).json({ message: error });

  try {
    const { rows } = await pool.query(
      `INSERT INTO notes (title, content, is_pinned, folder_id, status, trashed_at)
       VALUES ($1, $2, $3, $4, $5, CASE WHEN $6 THEN NOW() ELSE NULL END)
       RETURNING *`,
      [
        title.trim(),
        content ?? '',
        is_pinned ?? false,
        folder_id ?? null,
        status ?? 'active',
        (status ?? 'active') === 'trash',
      ]
    );
    res.status(201).json({ ...rows[0], tags: [], attachments: [] });
  } catch (error) {
    handleDbError(res, error);
  }
};

export const updateNote = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' });

  const { title, content, is_pinned, folder_id, status } = req.body ?? {};

  const error =
    (title !== undefined ? validateTitle(title) : null) ??
    validateText(content, 'content') ??
    validateBoolean(is_pinned, 'is_pinned') ??
    validateFolderId(folder_id) ??
    validateStatus(status);
  if (error) return res.status(400).json({ message: error });

  if (![title, content, is_pinned, folder_id, status].some((v) => v !== undefined)) {
    return res.status(400).json({ message: 'no updatable fields provided' });
  }

  try {
    const { rows: existing } = await pool.query('SELECT * FROM notes WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ message: 'note not found' });

    const current = existing[0];
    const nextStatus = status ?? current.status;

    await pool.query(
      `UPDATE notes SET
         title = $2,
         content = $3,
         is_pinned = $4,
         folder_id = $5,
         status = $6,
         trashed_at = CASE WHEN $7 THEN COALESCE(trashed_at, NOW()) ELSE NULL END,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        title !== undefined ? title.trim() : current.title,
        content ?? current.content,
        is_pinned ?? current.is_pinned,
        folder_id !== undefined ? folder_id : current.folder_id,
        nextStatus,
        nextStatus === 'trash',
      ]
    );
    const updated = await selectNoteWithRelations(id);
    res.status(200).json(updated);
  } catch (error) {
    handleDbError(res, error);
  }
};

export const deleteNote = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' });

  try {
    const { rows } = await pool.query(
      `UPDATE notes SET status = 'trash', trashed_at = NOW(), updated_at = NOW()
       WHERE id = $1 AND status <> 'trash'
       RETURNING *`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'note not found' });
    }
    res.status(200).json({ message: 'note moved to trash', note: rows[0] });
  } catch (error) {
    handleDbError(res, error);
  }
};

export const purgeNote = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' });
  try {
    const { rows } = await pool.query('DELETE FROM notes WHERE id = $1 RETURNING *', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'note not found' });
    res.status(200).json({ message: 'note permanently deleted', note: rows[0] });
  } catch (error) {
    handleDbError(res, error);
  }
};

export const setNoteTags = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'id must be a positive integer' });

  const rawTagIds = req.body?.tag_ids;
  if (!Array.isArray(rawTagIds)) {
    return res.status(400).json({ message: 'tag_ids must be an array of tag ids' });
  }

  const tagIds = [...new Set(rawTagIds)];
  if (tagIds.some((tagId) => !Number.isSafeInteger(tagId) || tagId <= 0)) {
    return res.status(400).json({ message: 'tag_ids must contain positive integers' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: noteRows } = await client.query('SELECT id FROM notes WHERE id = $1', [id]);
    if (noteRows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'note not found' });
    }

    if (tagIds.length > 0) {
      const { rows: tagRows } = await client.query(
        'SELECT id FROM tags WHERE id = ANY($1::bigint[])',
        [tagIds]
      );
      if (tagRows.length !== tagIds.length) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'one or more tags do not exist' });
      }
    }

    await client.query('DELETE FROM note_tags WHERE note_id = $1', [id]);
    if (tagIds.length > 0) {
      await client.query(
        `INSERT INTO note_tags (note_id, tag_id)
         SELECT $1, ids.tag_id FROM unnest($2::bigint[]) AS ids(tag_id)`,
        [id, tagIds]
      );
    }

    const { rows } = await client.query(
      `SELECT ${TAGS_SELECT} FROM notes n WHERE n.id = $1`,
      [id]
    );

    await client.query('COMMIT');
    res.status(200).json({ id: String(id), tags: rows[0]?.tags ?? [] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error);
  } finally {
    client.release();
  }
};
