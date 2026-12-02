# NoteSpace

A modern, dark-first note management web application.

## Tech Stack

- **Frontend:** Vue 3, JavaScript, Vite, Tailwind CSS 4, Lucide Vue icons
- **Backend:** Node.js, Express (ESM)
- **Database:** PostgreSQL (via `pg`)
- **File storage:** Local `uploads/` folder, served statically at `/uploads`
- **Ports:** Backend `5000`, Frontend `5173` (proxies `/api` and `/uploads` to backend)

## Project Structure

```text
NoteSpace/
├── frontend/            # Vue 3 + Vite frontend
│   ├── src/
│   │   ├── assets/
│   │   ├── components/  # app/, notes/
│   │   ├── composables/ # useNotes, useFolders, useTags, useTheme
│   │   ├── services/    # API clients (http, notes, folders, tags, attachments)
│   │   ├── views/       # NotesView
│   │   ├── App.vue
│   │   ├── main.js
│   │   └── style.css
│   ├── dist/            # Production build
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── src/
│   │   ├── config/      # db (pg Pool), uploads dir
│   │   ├── controllers/ # notes, folders, tags, attachments
│   │   ├── middleware/  # multer upload
│   │   ├── routes/      # Express routers
│   │   ├── utils/       # media validation (magic bytes)
│   │   └── app.js       # Express app entry point
│   ├── uploads/         # Uploaded files (ignored by Git)
│   ├── .env             # Local env (ignored by Git)
│   ├── .gitignore
│   └── package.json
└── README.md
```

## Prerequisites

- Node.js (v18+) and npm
- PostgreSQL server running locally

## Database Setup

Create the `noteSpace` database and schema. Example:

```sql
CREATE DATABASE noteSpace;

\c noteSpace

CREATE TABLE folders (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name varchar NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tags (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name varchar NOT NULL,
  color varchar NOT NULL DEFAULT '#7770F5',
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notes (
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

CREATE TABLE note_tags (
  note_id bigint NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag_id bigint NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (note_id, tag_id)
);

CREATE TABLE note_attachments (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  note_id bigint NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  original_name varchar NOT NULL,
  storage_key text NOT NULL,
  mime_type varchar NOT NULL,
  media_type varchar NOT NULL,
  file_size bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

> The `folders.id` and `tags.id` columns require an auto-generated default (identity/sequence) for the `createFolder` and `createTag` endpoints to work.

## Environment Configuration

Create `backend/.env` (ignored by Git, never commit it):

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=noteSpace
DB_USER=your_postgresql_username
DB_PASSWORD=your_postgresql_password
```

## How to Run

**Backend** (one terminal):

```bash
cd backend
npm install
npm run dev          # nodemon, http://localhost:5000
# or: npm start
```

**Frontend** (another terminal):

```bash
cd frontend
npm install
npm run dev          # Vite, http://localhost:5173
```

The frontend proxies `/api` and `/uploads` to `http://localhost:5000`.

Verify the backend is healthy:

```bash
curl http://localhost:5000/api/health
# => {"status":"ok","database":"connected",...}
```

## Implemented Features

- **Notes:** create, read, update, soft-delete to trash, pin/unpin, assign to folder
- **Folders:** create, list (with active note count), rename, delete
- **Tags:** create, list (with note count), rename, delete, hex-color validation
- **Tagging:** assign/replace tags on a note
- **Attachments:** upload images/videos (magic-byte type validation), list, delete, static serving
  - Images: JPG, PNG, GIF, WebP, AVIF (≤10 MB)
  - Video: MP4, MOV, WebM (≤100 MB)
- **Frontend UI:** notes grid/list, search, filters (all/pinned/media), sorting, folder & tag filtering, note editor, dark/light theme, responsive sidebar
- **API health check** including database connectivity

## Current Status

All backend API endpoints and the full Vue frontend are implemented and verified. The frontend has been production-built (`frontend/dist`). The project is not under version control (no `.git` repository).
