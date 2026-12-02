<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  AlertCircle,
  Check,
  Folder as FolderIcon,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Pin,
  PinOff,
  Plus,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-vue-next'
import { useNotes } from '../../composables/useNotes.js'
import { useFolders } from '../../composables/useFolders.js'
import { useTags } from '../../composables/useTags.js'
import attachmentsApi from '../../services/attachmentsApi.js'

const { editorOpen, editingNote, closeEditor, save, trash, load: loadNotes } = useNotes()
const { folders, load: loadFolders } = useFolders()
const { tags, load: loadTags, create: createTag } = useTags()

onMounted(() => {
  loadFolders()
  loadTags()
})

const form = reactive({ title: '', content: '', is_pinned: false, folder_id: '', tag_ids: [] })
const newTagName = ref('')
const tagError = ref('')
const uploadError = ref('')
const uploading = ref(false)
const state = ref('idle')
const message = ref('')
const titleInput = ref(null)

const ACCEPTED_FILES =
  'image/jpeg,image/png,image/gif,image/webp,image/avif,video/mp4,video/webm,video/quicktime'

watch(
  () => [editorOpen.value, editingNote.value?.id],
  () => {
    form.title = editingNote.value?.title ?? ''
    form.content = editingNote.value?.content ?? ''
    form.is_pinned = editingNote.value?.is_pinned ?? false
    form.folder_id = editingNote.value?.folder_id ? String(editingNote.value.folder_id) : ''
    form.tag_ids = (editingNote.value?.tags ?? []).map((tag) => Number(tag.id))
    tagError.value = ''
    uploadError.value = ''
    state.value = 'idle'
    message.value = ''
    if (editorOpen.value) nextTick(() => titleInput.value?.focus())
  },
  { immediate: true }
)

const close = () => {
  if (state.value === 'saving') return
  closeEditor()
}

const onSubmit = async () => {
  if (!form.title.trim()) {
    state.value = 'error'
    message.value = 'A title is required before saving.'
    titleInput.value?.focus()
    return
  }

  state.value = 'saving'
  message.value = ''
  try {
    await save(
      {
        title: form.title.trim(),
        content: form.content,
        is_pinned: form.is_pinned,
        folder_id: form.folder_id ? Number(form.folder_id) : null,
      },
      form.tag_ids
    )
    await Promise.all([loadFolders({ silent: true }), loadTags({ silent: true })])
    state.value = 'saved'
    setTimeout(() => {
      if (state.value === 'saved') closeEditor()
    }, 450)
  } catch (err) {
    state.value = 'error'
    message.value = err.message
  }
}

const onTrash = async () => {
  if (!editingNote.value) return
  if (!window.confirm('Move this note to trash? You can restore it later.')) return
  try {
    await trash(editingNote.value.id)
    await Promise.all([loadFolders({ silent: true }), loadTags({ silent: true })])
    closeEditor()
  } catch (err) {
    state.value = 'error'
    message.value = err.message
  }
}

const toggleTag = (id) => {
  const tagId = Number(id)
  form.tag_ids = form.tag_ids.includes(tagId)
    ? form.tag_ids.filter((value) => value !== tagId)
    : [...form.tag_ids, tagId]
}

const addTag = async () => {
  const name = newTagName.value.trim()
  if (!name) return
  tagError.value = ''
  try {
    const existing = tags.value.find(
      (tag) => tag.name.toLowerCase() === name.toLowerCase()
    )
    const tag = existing ?? (await createTag(name))
    if (tag && !form.tag_ids.includes(Number(tag.id))) {
      form.tag_ids = [...form.tag_ids, Number(tag.id)]
    }
    newTagName.value = ''
  } catch (err) {
    tagError.value = err.message
  }
}

const formatSize = (bytes) => {
  const size = Number(bytes)
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`
}

const onUpload = async (event) => {
  const files = Array.from(event.target.files ?? [])
  event.target.value = ''
  if (!files.length || !editingNote.value || uploading.value) return

  uploading.value = true
  uploadError.value = ''
  try {
    for (const file of files) {
      try {
        await attachmentsApi.upload(editingNote.value.id, file)
      } catch (err) {
        uploadError.value = `${file.name}: ${err.message}`
        break
      }
    }
    await loadNotes({ silent: true })
  } finally {
    uploading.value = false
  }
}

const onDeleteAttachment = async (attachment) => {
  if (!editingNote.value) return
  uploadError.value = ''
  try {
    await attachmentsApi.remove(editingNote.value.id, attachment.id)
    await loadNotes({ silent: true })
  } catch (err) {
    uploadError.value = err.message
  }
}

const onKeydown = (event) => {
  if (event.key === 'Escape' && editorOpen.value) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div v-if="editorOpen" class="fixed inset-0 z-50 flex justify-end">
      <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="close" />

      <section
        class="relative flex h-full w-full flex-col border-line bg-panel shadow-2xl shadow-black/50 sm:max-w-xl sm:border-l"
        role="dialog"
        aria-modal="true"
        :aria-label="editingNote ? 'Edit note' : 'New note'"
      >
        <header class="flex items-center gap-2 border-b border-line px-4 py-3">
          <button
            type="button"
            class="rounded-lg p-1.5 text-muted transition hover:bg-panel-hover hover:text-ink"
            aria-label="Close editor"
            @click="close"
          >
            <X class="size-5" />
          </button>

          <p class="text-sm font-medium text-muted">
            {{ editingNote ? 'Edit note' : 'New note' }}
          </p>

          <div class="ml-auto flex items-center gap-3">
            <span
              v-if="state === 'saving'"
              class="inline-flex items-center gap-1.5 text-xs text-muted"
            >
              <Loader2 class="size-3.5 animate-spin" /> Saving…
            </span>
            <span
              v-else-if="state === 'saved'"
              class="inline-flex items-center gap-1.5 text-xs text-success"
            >
              <Check class="size-3.5" /> Saved
            </span>
            <span
              v-else-if="state === 'error'"
              class="inline-flex items-center gap-1.5 text-xs text-danger"
            >
              <AlertCircle class="size-3.5" /> Save failed
            </span>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="state === 'saving'"
              @click="onSubmit"
            >
              {{ state === 'saving' ? 'Saving…' : 'Save note' }}
            </button>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <p
            v-if="message"
            class="mb-3 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
            role="alert"
          >
            <AlertCircle class="mt-0.5 size-3.5 shrink-0" />
            {{ message }}
          </p>

          <label class="sr-only" for="note-title">Note title</label>
          <input
            id="note-title"
            ref="titleInput"
            v-model="form.title"
            type="text"
            placeholder="Untitled note"
            class="w-full border-0 bg-transparent p-0 text-xl font-semibold tracking-tight text-ink placeholder:text-muted/50 focus:outline-none"
            @keydown.enter.prevent="onSubmit"
          />

          <div class="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted">
            <span v-if="editingNote">Created {{ new Date(editingNote.created_at).toLocaleDateString() }}</span>
            <span v-else>Draft</span>
            <span class="size-1 rounded-full bg-line" aria-hidden="true" />
            <label class="inline-flex items-center gap-1.5">
              <FolderIcon class="size-3.5" aria-hidden="true" />
              <span class="sr-only">Folder</span>
              <select
                v-model="form.folder_id"
                class="max-w-[11rem] cursor-pointer rounded-md border border-transparent bg-transparent py-0.5 pr-1 text-[11px] text-muted transition hover:border-line focus:border-accent/60 focus:text-ink focus:outline-none"
              >
                <option value="">No folder</option>
                <option v-for="folder in folders" :key="folder.id" :value="String(folder.id)">
                  {{ folder.name }}
                </option>
              </select>
            </label>
          </div>

          <label class="sr-only" for="note-content">Note content</label>
          <textarea
            id="note-content"
            v-model="form.content"
            placeholder="Start writing…"
            class="mt-4 min-h-[38vh] w-full resize-none rounded-lg border border-line bg-app/40 p-3 text-sm leading-relaxed text-ink placeholder:text-muted/60 focus:border-accent/60 focus:outline-none"
          />

          <div class="mt-4">
            <p class="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <TagIcon class="size-3.5" aria-hidden="true" />
              Tags
            </p>

            <div class="flex flex-wrap items-center gap-1.5">
              <button
                v-for="tag in tags"
                :key="tag.id"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition"
                :class="
                  form.tag_ids.includes(Number(tag.id))
                    ? 'border-accent/50 bg-accent-soft text-accent'
                    : 'border-line bg-app/40 text-muted hover:border-accent/40 hover:text-ink'
                "
                :aria-pressed="form.tag_ids.includes(Number(tag.id))"
                @click="toggleTag(tag.id)"
              >
                <span
                  class="size-1.5 rounded-full"
                  :style="{ backgroundColor: tag.color }"
                  aria-hidden="true"
                />
                {{ tag.name }}
                <Check v-if="form.tag_ids.includes(Number(tag.id))" class="size-3" />
              </button>

              <label class="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-2 py-1 text-[11px] text-muted focus-within:border-accent/60">
                <Plus class="size-3" aria-hidden="true" />
                <span class="sr-only">Create a tag</span>
                <input
                  v-model="newTagName"
                  type="text"
                  placeholder="New tag"
                  maxlength="40"
                  class="w-16 bg-transparent text-[11px] text-ink placeholder:text-muted/70 focus:outline-none"
                  @keydown.enter.prevent="addTag"
                />
              </label>
            </div>

            <p v-if="tagError" class="mt-1.5 text-[11px] text-danger" role="alert">{{ tagError }}</p>
          </div>

          <div class="mt-5">
            <p class="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <Paperclip class="size-3.5" aria-hidden="true" />
              Attachments
            </p>

            <div
              v-if="editingNote?.attachments?.length"
              class="grid grid-cols-3 gap-2"
            >
              <div
                v-for="attachment in editingNote.attachments"
                :key="attachment.id"
                class="group relative aspect-video overflow-hidden rounded-lg border border-line bg-app/60"
              >
                <img
                  v-if="attachment.media_type === 'image'"
                  :src="attachment.url"
                  :alt="attachment.original_name"
                  class="size-full object-cover"
                />
                <video
                  v-else
                  :src="attachment.url"
                  controls
                  preload="metadata"
                  class="size-full object-cover"
                />

                <span
                  class="pointer-events-none absolute left-1.5 top-1.5 rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-medium text-white/90"
                >
                  {{ attachment.media_type === 'video' ? 'Video' : 'Photo' }}
                </span>
                <button
                  type="button"
                  class="absolute right-1.5 top-1.5 rounded-md bg-black/50 p-1 text-white/80 transition hover:bg-danger hover:text-white"
                  :aria-label="`Delete attachment ${attachment.original_name}`"
                  @click="onDeleteAttachment(attachment)"
                >
                  <Trash2 class="size-3" />
                </button>
                <span
                  class="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-3 text-[9px] text-white/85"
                  :title="attachment.original_name"
                >
                  {{ attachment.original_name }} · {{ formatSize(attachment.file_size) }}
                </span>
              </div>
            </div>

            <p
              v-else-if="!editingNote"
              class="rounded-lg border border-dashed border-line px-3 py-2 text-[11px] text-muted"
            >
              Save the note first, then reopen it to add photos or videos.
            </p>
            <p v-else class="text-[11px] text-muted/80">No attachments yet.</p>

            <label
              v-if="editingNote"
              class="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-muted transition hover:border-accent/40 hover:text-ink"
            >
              <input
                type="file"
                multiple
                :accept="ACCEPTED_FILES"
                class="sr-only"
                aria-label="Upload photos or videos"
                :disabled="uploading"
                @change="onUpload"
              />
              <Loader2 v-if="uploading" class="size-3.5 animate-spin" />
              <ImageIcon v-else class="size-3.5" />
              {{ uploading ? 'Uploading…' : 'Add photos or videos' }}
            </label>

            <p class="mt-1.5 text-[10px] text-muted/70">
              JPG, PNG, GIF, WebP, AVIF, MP4, MOV, WebM · images up to 10 MB, videos up to 100 MB
            </p>
            <p v-if="uploadError" class="mt-1.5 text-[11px] text-danger" role="alert">
              {{ uploadError }}
            </p>
          </div>
        </div>

        <footer class="flex items-center gap-2 border-t border-line px-4 py-3 sm:px-6">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium transition hover:border-accent/40 hover:text-ink"
            :class="form.is_pinned ? 'border-accent/40 bg-accent-soft text-accent' : 'text-muted'"
            :aria-pressed="form.is_pinned"
            @click="form.is_pinned = !form.is_pinned"
          >
            <PinOff v-if="form.is_pinned" class="size-3.5" />
            <Pin v-else class="size-3.5" />
            {{ form.is_pinned ? 'Pinned' : 'Pin note' }}
          </button>

          <button
            v-if="editingNote"
            type="button"
            class="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-danger/10 hover:text-danger"
            @click="onTrash"
          >
            <Trash2 class="size-3.5" />
            Move to trash
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
