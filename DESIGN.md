# NoteSpace Design

## Overview
NoteSpace is a dark-first note management web application. Users create notes, organize them into folders, tag them, and attach images/videos. The frontend (Vue 3 + Vite) consumes a REST API (Node + Express) backed by PostgreSQL.

## Architecture
- **Frontend:** Vue 3 (`<script setup>` SFCs), Vite dev server, Tailwind CSS 4, Lucide Vue icons.
- **Backend:** Node.js Express (ESM), `pg` connection pool, Multer (memory storage) for uploads.
- **Database:** PostgreSQL. Tables: `folders`, `tags`, `notes`, `note_tags`, `note_attachments`.
- **File storage:** Uploaded files written to `backend/uploads/` and served statically at `/uploads`.

## Data model
- `notes`: title, content, is_pinned, status (active/archived/trash), optional folder_id, trashed_at.
- `folders`: name; notes reference via `notes.folder_id`.
- `tags`: name, color (hex); many-to-many with notes via `note_tags`.
- `note_attachments`: belongs to a note; stores original_name, storage_key, mime_type, media_type, file_size.

## API
Base path `/api`.
- `GET/POST/PUT/DELETE /api/notes` — CRUD, soft-delete to trash, pin.
- `PUT /api/notes/:id/tags` — replace tags.
- `GET/POST/PUT/DELETE /api/folders`.
- `GET/POST/PUT/DELETE /api/tags`.
- `GET/POST/DELETE /api/notes/:noteId/attachments`.
- `GET /api/health` — DB connectivity check.

## Frontend state
- Composables: `useNotes`, `useFolders`, `useTags`, `useTheme`.
- Services: `notesApi`, `foldersApi`, `tagsApi`, `attachmentsApi` built on a shared `createApiClient`.
- Views: `NotesView` (grid/list, search, filters, sort); components `NoteEditor`, `NoteCard`, `NotesToolbar`, `AppSidebar`.

## Design tokens
Defined in `frontend/src/style.css` via Tailwind 4 `@theme inline`: `--app-bg`, `--app-sidebar`, `--app-panel`, `--app-border`, `--app-ink`, `--app-muted`, `--app-accent`, `--app-success`, `--app-danger`. Dark mode by default with light toggle.

## Security / ops
- `.env` holds DB credentials (never committed).
- `node_modules`, `uploads`, `dist` are gitignored.
- File uploads validated by magic-byte signatures (not extension alone) and size-capped.
