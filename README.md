---

# NoteSpace – Full-Stack Note Management App

A full-stack note management application built with **Vue 3 + Vite**, **Node.js + Express.js**, and **PostgreSQL**, featuring a dark-first interface for creating, organizing, and managing notes.

The app provides an organized workspace with:

- Responsive dashboard with collapsible sidebar.
- Note management with create, edit, delete, and search functionality.
- Folder and custom tag organization.
- Pin, archive, trash, and restore functionality.
- Image and video attachments with file validation.
- Dark and light theme switching.
- REST API integration with a PostgreSQL database.

---

## Live URLs

- **Live App (Netlify):** [https://notespace1.netlify.app/](https://notespace1.netlify.app/)

- **Public Repository (GitHub):**  
  [https://github.com/Ikhmal0811/notespace](https://github.com/Ikhmal0811/notespace.git)

- **Design & architecture notes:** [`DESIGN.md`](DESIGN.md)

- **Database schema:** [`schema.sql`](schema.sql)

---

## Screenshots

| Dashboard | Note editor |
| --------- | ----------- |
| <img src="docs/screenshots/Dashboard.png" alt="NoteSpace dashboard" width="420" /> | <img src="docs/screenshots/note-editor.png" alt="Note editor" width="420" /> |

| Dark mode | Tags |
| --------- | ---- |
| <img src="docs/screenshots/Dark%20Mode.png" alt="NoteSpace dark mode" width="420" /> | <img src="docs/screenshots/tags.png" alt="Tags panel" width="420" /> |

| Mobile — dashboard | Mobile — note editor |
| ------------------ | -------------------- |
| <img src="docs/screenshots/mobile-display-1.png" alt="Mobile dashboard" width="240" /> | <img src="docs/screenshots/mobile-display-2.png" alt="Mobile note editor" width="240" /> |

---

## Tech Stack

**Frontend**

[![Vue 3](https://img.shields.io/badge/Vue_3-35495E?logo=vue.js&logoColor=4FC08D&style=for-the-badge)](#)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white&style=for-the-badge)](#)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS_4-0F172A?logo=tailwindcss&logoColor=38BDF8&style=for-the-badge)](#)
[![Lucide Vue](https://img.shields.io/badge/Lucide_Vue-F56565?logo=lucide&logoColor=white&style=for-the-badge)](#)

**Backend & Data**

[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=node.js&logoColor=white&style=for-the-badge)](#)
[![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white&style=for-the-badge)](#)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white&style=for-the-badge)](#)

**Tooling & Deployment**

[![Netlify](https://img.shields.io/badge/Netlify-00C7B7?logo=netlify&logoColor=white&style=for-the-badge)](#)
[![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white&style=for-the-badge)](#)

---

## Sections / Flows Implemented

1. **All Notes**
   - Default view showing every active note.
   - Search by title/content; filter by all / pinned / has media.
   - Sort by newest, oldest, alphabetical, or recently updated.

2. **Pinned Notes**
   - Shows only pinned active notes.
   - Pin/unpin directly from the note card menu.

3. **Recently Updated**
   - Active notes ordered by most recent update.

4. **Archive**
   - Archived notes are hidden from All Notes.
   - Restore a note back to active from the card menu.
   - Sidebar shows the archived count.

5. **Trash**
   - Soft-deleted notes, with `trashed_at` timestamp.
   - Restore to active or **Delete forever** (permanent purge, with confirmation).
   - Sidebar shows the trash count.

6. **Folders**
   - Create, rename, and delete folders.
   - Each folder shows its active note count.
   - Assign a note to a folder in the editor.

7. **Tags**
   - Create, rename, and delete tags with hex colors.
   - Each tag shows its note count.
   - Replace a note's tags from the editor.

8. **Attachments**
   - Upload images (JPG, PNG, GIF, WebP, AVIF) and videos, up to 10 MB.
   - Type validated by magic bytes, not just extension.
   - List and delete attachments; files served from `/uploads`.

9. **Theme**
   - Dark by default with a light-mode toggle, persisted in local state.

---

## Layout & Design Details

- The interface is a full-viewport shell: fixed responsive sidebar + scrollable content area.
- Design tokens are defined with Tailwind 4's `@theme inline` in `frontend/src/style.css`:
  - `--app-bg`, `--app-sidebar`, `--app-panel`, `--app-border`
  - `--app-ink`, `--app-muted`, `--app-accent`, `--app-success`, `--app-danger`
- Active sidebar sections are highlighted and expose `aria-current="page"`.
- Bigint IDs from PostgreSQL are handled as **strings** throughout the frontend.
- Empty states are section-aware (e.g., "No archived notes" vs "Trash is empty").

---

## Project Structure

```text
NoteSpace/
├─ frontend/                    # Vue 3 + Vite SPA
│  ├─ src/
│  │  ├─ assets/
│  │  ├─ components/
│  │  │  ├─ app/               # AppHeader, AppSidebar, FolderList, TagList
│  │  │  └─ notes/             # NoteCard, NoteEditor, NotesGrid, NotesToolbar
│  │  ├─ composables/          # useNotes, useFolders, useTags, useTheme
│  │  ├─ services/             # http, notesApi, foldersApi, tagsApi, attachmentsApi
│  │  ├─ views/                # NotesView
│  │  ├─ App.vue
│  │  ├─ main.js
│  │  └─ style.css
│  ├─ public/
│  ├─ index.html
│  ├─ package.json
│  └─ vite.config.js
├─ backend/                     # Express REST API
│  ├─ src/
│  │  ├─ config/               # pg Pool, uploads dir
│  │  ├─ controllers/          # notes, folders, tags, attachments
│  │  ├─ middleware/           # multer upload
│  │  ├─ routes/               # Express routers
│  │  ├─ utils/                # media validation
│  │  └─ app.js
│  ├─ uploads/                 # User files (gitignored)
│  └─ package.json
├─ netlify.toml                 # Netlify build & redirect config
├─ schema.sql
├─ DESIGN.md
└─ README.md
```

---

## Key Implementation Details

### Data model

PostgreSQL tables: `folders`, `tags`, `notes`, `note_tags`, `note_attachments`.

- `notes.status` is one of `active`, `archived`, or `trash`.
- `notes.folder_id` optionally references `folders(id)`.
- `note_tags` is the many-to-many join table.
- IDs are `bigint` identity columns; the API returns them as strings.
- Full schema: [`schema.sql`](schema.sql).

### REST API

Base path: `/api`.

| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| `GET` | `/api/health` | DB connectivity check |
| `GET` | `/api/notes?status=active\|archived\|trash` | List notes by status (default `active`) |
| `GET` | `/api/notes/counts` | Active / archived / trash counts |
| `GET` | `/api/notes/:id` | Get one note |
| `POST` | `/api/notes` | Create note |
| `PUT` | `/api/notes/:id` | Update note (including restore/archive) |
| `PUT` | `/api/notes/:id/tags` | Replace note tags |
| `DELETE` | `/api/notes/:id` | Move note to trash |
| `DELETE` | `/api/notes/:id/purge` | Permanently delete note |
| `GET/POST/PUT/DELETE` | `/api/folders` | Folder CRUD |
| `GET/POST/PUT/DELETE` | `/api/tags` | Tag CRUD |
| `GET/POST/DELETE` | `/api/notes/:noteId/attachments` | Attachment management |

### Shared frontend state

- `useNotes`, `useFolders`, `useTags`, and `useTheme` are singleton composables shared across components.
- `useNotes` owns the current status, note list, counts, and the `restore`/`purge` actions.
- `App.vue` owns the active `section` and derives the API `status` from it.

### API client

- All services are built on `createApiClient` in `frontend/src/services/http.js`.
- It honors `VITE_API_BASE_URL` for deployments where the API lives on a different origin; locally it falls back to Vite's `/api` proxy.

### File uploads

- Multer memory storage, then files are written to `backend/uploads/`.
- `utils/media.js` validates image/video magic bytes and enforces the 10 MB cap.

---

## Getting Started (Local Development)

1. **Clone the repository**

```bash
git clone https://github.com/Ikhmal0811/notespace.git
cd notespace
```

2. **Set up PostgreSQL**

```bash
psql -U postgres -c "CREATE DATABASE noteSpace;"
psql -U postgres -d noteSpace -f schema.sql
```

3. **Configure the backend**

Create `backend/.env` (gitignored — never commit it):

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=noteSpace
DB_USER=your_postgresql_username
DB_PASSWORD=your_postgresql_password
```

4. **Install dependencies and run the backend**

```bash
cd backend
npm install
npm run dev        # nodemon, http://localhost:5000
# or: npm start
```

5. **Install dependencies and run the frontend** (another terminal)

```bash
cd frontend
npm install
npm run dev        # Vite, http://localhost:5173
```

The dev server proxies `/api` and `/uploads` to `http://localhost:5000`.

6. **Verify health**

```bash
curl http://localhost:5000/api/health
# => {"status":"ok","database":"connected",...}
```

---

## Build & Deployment

### Build

```bash
cd frontend
npm run build
npm run preview   # optional: preview the production build locally
```

Output is written to `frontend/dist`.

### Deploy to Netlify

Deployment is configured by [`netlify.toml`](netlify.toml):

```toml
[build]
  base = "frontend"
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "22.12.0"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

- Connect the GitHub repository to Netlify.
- Keep **Base directory** empty in the UI so the root `netlify.toml` is used.
- Set the environment variable `VITE_API_BASE_URL` to your hosted backend URL.
- Redeploy with **Clear cache and deploy site** after changing env vars.

### Backend hosting

Netlify serves static files only. The Express API and PostgreSQL must be hosted separately (e.g., Render, Railway, or Fly.io) and the frontend pointed at it via `VITE_API_BASE_URL`.

---

## How to Review

1. Open the **Live App** link.
2. Verify navigation:
   - All Notes → Pinned → Recently Updated → Archive → Trash.
   - Active section is highlighted and counts are shown.
3. Create a note, then:
   - Pin it and confirm it appears under **Pinned Notes**.
   - Archive it, confirm it leaves All Notes and appears under **Archive**.
   - Restore it from Archive.
   - Move it to Trash, then restore and permanently delete it from Trash.
4. Create a folder and a tag, assign them to a note, and filter by each.
5. Attach an image, then delete the attachment.
6. Refresh the page and confirm all changes persist (data lives in PostgreSQL).

---

## Author

**Ikhmal** (GitHub: [Ikhmal0811](https://github.com/Ikhmal0811))

[![GitHub](https://img.shields.io/badge/GitHub-Ikhmal0811-black?logo=github)](https://github.com/Ikhmal0811)

---
