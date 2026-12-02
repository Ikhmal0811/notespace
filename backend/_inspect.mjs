import pool from './src/config/db.js'

const { rows } = await pool.query(`
  SELECT attrelid::regclass AS table, attname, attidentity
  FROM pg_attribute
  WHERE attname = 'id' AND attrelid IN ('notes'::regclass, 'note_attachments'::regclass)
`)
console.log(rows)
await pool.end()
