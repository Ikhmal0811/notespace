-- NoteSpace Database Schema
-- PostgreSQL
-- Run against the `noteSpace` database.

CREATE TABLE IF NOT EXISTS folders (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name varchar NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tags (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name varchar NOT NULL,
  color varchar NOT NULL DEFAULT '#7770F5',
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notes (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title varchar NOT NULL,
  content text NOT NULL DEFAULT '',
  is_pinned boolean NOT NULL DEFAULT false,
  status varchar NOT NULL DEFAULT 'active',
  folder_id bigint REFERENCES folders(id),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  trashed_at timestamptz
);

CREATE TABLE IF NOT EXISTS note_tags (
  note_id bigint NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag_id bigint NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (note_id, tag_id)
);

CREATE TABLE IF NOT EXISTS note_attachments (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  note_id bigint NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  original_name varchar NOT NULL,
  storage_key text NOT NULL,
  mime_type varchar NOT NULL,
  media_type varchar NOT NULL,
  file_size bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
