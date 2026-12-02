import { ref, watch } from 'vue'
import notesApi from '../services/notesApi.js'

const notes = ref([])
const loading = ref(false)
const error = ref('')
const editorOpen = ref(false)
const editingNote = ref(null)
const status = ref('active')
const counts = ref({ active: 0, archived: 0, trash: 0, pinned: 0 })

const normalize = (note) => ({
  ...note,
  pinned: note.is_pinned,
  tags: note.tags ?? [],
  media: note.media ?? null,
  palette: note.palette ?? null,
  attachments: note.attachments ?? [],
  attachmentCount: note.attachments?.length ?? 0,
  excerpt: note.content ?? '',
  updatedAt: Date.parse(note.updated_at),
  createdAt: Date.parse(note.created_at),
})

export function useNotes() {
  const load = async ({ silent = false } = {}) => {
    if (!silent) loading.value = true
    error.value = ''
    try {
      const data = await notesApi.list(status.value)
      const refreshed = data.map(normalize)
      notes.value = refreshed
      if (status.value === 'active') {
        counts.value.pinned = refreshed.filter((note) => note.pinned).length
      }
      if (editorOpen.value && editingNote.value) {
        const current = refreshed.find(
          (note) => String(note.id) === String(editingNote.value.id)
        )
        if (current) editingNote.value = current
      }
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  const loadCounts = async () => {
    try {
      const [c, activeNotes] = await Promise.all([
        notesApi.counts(),
        notesApi.list('active'),
      ])

      counts.value.active = c.active ?? 0
      counts.value.archived = c.archived ?? 0
      counts.value.trash = c.trash ?? 0
      counts.value.pinned = activeNotes.filter(
        (note) => note.is_pinned
      ).length
    } catch {
      // counts are supplementary; UI falls back to header count
    }
  }

  const runAction = async (action, { reload = true } = {}) => {
    error.value = ''

    try {
      const result = await action()

      if (reload) {
        await Promise.all([
          load({ silent: true }),
          loadCounts(),
        ])
      }

      return result
    } catch (err) {
      error.value = err.message
      throw err
    }
  }

  const setStatus = (next) => {
    status.value = next
  }

  const openEditor = (note = null) => {
    editingNote.value = note
    editorOpen.value = true
  }

  const closeEditor = () => {
    editorOpen.value = false
    editingNote.value = null
  }

  const save = async (payload, tagIds = null) => {
    error.value = ''
    try {
      const note = editingNote.value
        ? await notesApi.update(editingNote.value.id, payload)
        : await notesApi.create(payload)
      if (tagIds) await notesApi.updateTags(note.id, tagIds)
      await load({ silent: true })
      return note
    } catch (err) {
      error.value = err.message
      throw err
    }
  }

  const trash = (id) => runAction(() => notesApi.trash(id))
  const archive = (id) => runAction(() => notesApi.update(id, { status: 'archived' }))
  const restore = (id) => runAction(() => notesApi.update(id, { status: 'active' }))
  const purge = (id) => runAction(() => notesApi.purge(id))
  const togglePin = (note) => runAction(() => notesApi.update(note.id, { is_pinned: !note.pinned }))

  return {
    notes,
    loading,
    error,
    editorOpen,
    editingNote,
    status,
    counts,
    setStatus,
    load,
    loadCounts,
    openEditor,
    closeEditor,
    save,
    trash,
    archive,
    restore,
    purge,
    togglePin,
  }
}
