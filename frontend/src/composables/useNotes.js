import { ref } from 'vue'
import notesApi from '../services/notesApi.js'

const notes = ref([])
const loading = ref(false)
const error = ref('')
const editorOpen = ref(false)
const editingNote = ref(null)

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
      const data = await notesApi.list()
      const refreshed = data.map(normalize)
      notes.value = refreshed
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

  const runAction = async (action, { reload = true } = {}) => {
    error.value = ''
    try {
      const result = await action()
      if (reload) await load({ silent: true })
      return result
    } catch (err) {
      error.value = err.message
      throw err
    }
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
  const togglePin = (note) => runAction(() => notesApi.update(note.id, { is_pinned: !note.pinned }))

  return {
    notes,
    loading,
    error,
    editorOpen,
    editingNote,
    load,
    openEditor,
    closeEditor,
    save,
    trash,
    archive,
    togglePin,
  }
}
