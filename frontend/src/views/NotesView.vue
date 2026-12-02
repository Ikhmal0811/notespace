<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { AlertCircle } from 'lucide-vue-next'
import AppHeader from '../components/app/AppHeader.vue'
import NotesToolbar from '../components/notes/NotesToolbar.vue'
import NotesGrid from '../components/notes/NotesGrid.vue'
import { useNotes } from '../composables/useNotes.js'
import { useFolders } from '../composables/useFolders.js'
import { useTags } from '../composables/useTags.js'

const props = defineProps({
  status: { type: String, default: 'active' },
  section: { type: String, default: 'all' },
})

defineEmits(['open-sidebar'])

const {
  notes,
  loading,
  error,
  load,
  openEditor,
  trash,
  archive,
  togglePin,
  restore,
  purge,
  status,
  setStatus,
  loadCounts,
} = useNotes()
const { folders, activeFolderId, clearSelection, load: loadFolders } = useFolders()
const { tags, activeTagId, clearSelection: clearTagSelection, load: loadTags } = useTags()

const sectionTitle = computed(() => {
  if (props.section === 'archive') return 'Archived'
  if (props.section === 'trash') return 'Trash'
  if (props.section === 'pinned') return 'Pinned Notes'
  if (activeFolderId.value) {
    const folder = folders.value.find((f) => String(f.id) === activeFolderId.value)
    return folder ? folder.name : 'Folder'
  }
  if (activeTagId.value) {
    const tag = tags.value.find((t) => String(t.id) === activeTagId.value)
    return tag ? `#${tag.name}` : 'Tag'
  }
  return 'All Notes'
})

const sectionHelper = computed(() => {
  if (props.section === 'archive') return 'Notes you archived to keep them out of sight.'
  if (props.section === 'trash') return 'Notes moved to trash. Restore or permanently delete them.'
  if (activeFolderId.value) return `Notes filed under ${sectionTitle.value}.`
  if (activeTagId.value) return `Notes tagged with #${sectionTitle.value}.`
  return 'Everything you have written, in one calm place.'
})

const search = ref('')
const filter = ref('all')
const sort = ref('updated')
const view = ref('grid')

const activeFolder = computed(() =>
  folders.value.find((folder) => String(folder.id) === activeFolderId.value) ?? null
)

const activeTag = computed(
  () => tags.value.find((tag) => String(tag.id) === activeTagId.value) ?? null
)

const folderNotes = computed(() => {
  let list = notes.value
  if (activeFolderId.value) {
    list = list.filter((note) => String(note.folder_id) === activeFolderId.value)
  }
  if (activeTagId.value) {
    list = list.filter((note) =>
      note.tags.some((tag) => String(tag.id) === activeTagId.value)
    )
  }
  return list
})

const hasFilters = computed(
  () =>
    search.value.trim() !== '' ||
    filter.value !== 'all' ||
    Boolean(activeFolderId.value) ||
    Boolean(activeTagId.value)
)

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  let list = folderNotes.value

  if (query) {
    list = list.filter((note) =>
      `${note.title} ${note.content}`.toLowerCase().includes(query)
    )
  }
  if (props.section === 'pinned') {
  list = list.filter((note) => note.pinned)
  }

  if (filter.value === 'pinned') {
    list = list.filter((note) => note.pinned)
  }

  if (filter.value === 'media') {
    list = list.filter(
      (note) => Array.isArray(note.attachments) && note.attachments.length > 0
    )
  }

  const sorted = [...list]

  if (sort.value === 'newest') {
    sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  if (sort.value === 'oldest') {
    sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  }

  if (sort.value === 'alpha') {
    sorted.sort((a, b) => a.title.localeCompare(b.title))
  }

  if (sort.value === 'updated') {
    sorted.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  }

  return sorted
})

const showFilters = computed(() => props.section === 'all')

const safely = async (action) => {
  try {
    await action()
  } catch {
    // error surfaced by the composable
  }

  await Promise.all([
    loadFolders({ silent: true }),
    loadTags({ silent: true }),
  ])
}

const reset = () => {
  search.value = ''
  filter.value = 'all'
  clearSelection()
  clearTagSelection()
}

const onRestore = (id) => {
  safely(() => restore(id))
}

const onPurge = (id) => {
  if (!window.confirm('Permanently delete this note? This cannot be undone.')) return
  safely(() => purge(id))
}

onMounted(() => {
  setStatus(props.status)
  load()
  loadCounts()
})

watch(
  () => props.status,
  (next) => {
    setStatus(next)
    load()
  }
)

watch(() => props.section, () => {
  sort.value = 'updated'
  filter.value = 'all'
})

</script>

<template>
  <AppHeader
  v-model:search="search"
  :title="sectionTitle"
  :count="filtered.length"
  :helper="sectionHelper"
  @open-sidebar="$emit('open-sidebar')"
/>

  <NotesToolbar
  v-model:filter="filter"
  v-model:sort="sort"
  v-model:view="view"
  
  :folder-name="activeFolder?.name ?? ''"
  :tag-name="activeTag?.name ?? ''"
  @clear-folder="clearSelection"
  @clear-tag="clearTagSelection"
/>

  <main class="flex-1 px-4 pb-10 sm:px-6 lg:px-8">
    <div
      v-if="error"
      class="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
      role="alert"
    >
      <AlertCircle class="size-4 shrink-0" aria-hidden="true" />
      <span class="min-w-0 flex-1">{{ error }}</span>
      <button
        type="button"
        class="rounded-md border border-danger/40 px-2 py-1 font-medium transition hover:bg-danger/15"
        @click="load"
      >
        Retry
      </button>
    </div>

    <NotesGrid
      :notes="filtered"
      :view="view"
      :loading="loading"
      :has-filters="hasFilters"
      :section="section"
      @open="openEditor"
      @toggle-pin="(note) => safely(() => togglePin(note))"
      @archive="(id) => safely(() => archive(id))"
      @restore="(id) => onRestore(id)"
      @trash="(id) => safely(() => trash(id))"
      @purge="(id) => onPurge(id)"
      @reset="reset"
      @create="openEditor(null)"
    />
  </main>
</template>
