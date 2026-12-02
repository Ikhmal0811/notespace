<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { Check, Folder, FolderPlus, Pencil, Trash2, X } from 'lucide-vue-next'
import { useFolders } from '../../composables/useFolders.js'
import { useTags } from '../../composables/useTags.js'

const emit = defineEmits(['close'])

const { folders, error, activeFolderId, load, create, rename, remove, select, clearSelection } = useFolders()
const { clearSelection: clearTagSelection } = useTags()

const creating = ref(false)
const newName = ref('')
const editingId = ref(null)
const editName = ref('')
const busy = ref(false)
const createInput = ref(null)
let editEl = null
const setEditInput = (el) => {
  editEl = el
}

const startCreate = async () => {
  creating.value = true
  newName.value = ''
  await nextTick()
  createInput.value?.focus()
}

const cancelCreate = () => {
  creating.value = false
  newName.value = ''
}

const submitCreate = async () => {
  

  if (!newName.value.trim() || busy.value) return
  busy.value = true
  try {
    const folder = await create(newName.value.trim())
    cancelCreate()
    if (folder) {
      clearTagSelection()
      select(folder.id)
    }
  } catch {
    // error surfaced by the composable
  } finally {
    busy.value = false
  }
}

const startRename = async (folder) => {
  editingId.value = folder.id
  editName.value = folder.name
  await nextTick()
  editEl?.focus()
  editEl?.select()
}

const cancelRename = () => {
  editingId.value = null
  editName.value = ''
}

const submitRename = async (folder) => {
  const name = editName.value.trim()
  if (!name || name === folder.name) return cancelRename()
  busy.value = true
  try {
    await rename(folder.id, name)
    cancelRename()
  } catch {
    // error surfaced by the composable
  } finally {
    busy.value = false
  }
}

const confirmDelete = async (folder) => {
  if (!window.confirm(`Delete “${folder.name}”? Its notes will be moved out of the folder.`)) return
  try {
    await remove(folder.id)
    if (editingId.value === folder.id) cancelRename()
  } catch {
    // error surfaced by the composable
  }
}

const onSelect = (folder) => {
  clearTagSelection()
  select(folder.id)
  emit('close')
}

onMounted(() => load())
</script>

<template>
  <div>
    <div class="flex items-center px-2 pb-1.5">
      <p class="flex-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">
        Folders
      </p>
      <button
        type="button"
        class="rounded-md p-1 text-muted transition hover:bg-panel-hover hover:text-ink"
        aria-label="New folder"
        @click="startCreate"
      >
        <FolderPlus class="size-3.5" />
      </button>
    </div>

    <div v-if="creating" class="mb-1 flex items-center gap-1 px-1">
      <input
        ref="createInput"
        v-model="newName"
        type="text"
        placeholder="Folder name"
        maxlength="60"
        class="min-w-0 flex-1 rounded-md border border-accent/50 bg-app px-2 py-1 text-xs text-ink placeholder:text-muted/70 focus:outline-none"
        @keydown.enter.prevent="submitCreate"
        @keydown.esc="cancelCreate"
      />
      <button
        type="button"
        class="rounded-md p-1 text-success transition hover:bg-panel-hover disabled:opacity-50"
        aria-label="Create folder"
        :disabled="busy"
        @click="submitCreate"
      >
        <Check class="size-3.5" />
      </button>
      <button
        type="button"
        class="rounded-md p-1 text-muted transition hover:bg-panel-hover hover:text-ink"
        aria-label="Cancel new folder"
        @click="cancelCreate"
      >
        <X class="size-3.5" />
      </button>
    </div>

    <ul v-if="folders.length" class="space-y-0.5">
      <li v-for="folder in folders" :key="folder.id" class="group">
        <div
          v-if="editingId === folder.id"
          class="flex items-center gap-1 px-1 py-0.5"
        >
          <input
            :ref="setEditInput"
            v-model="editName"
            type="text"
            maxlength="60"
            class="min-w-0 flex-1 rounded-md border border-accent/50 bg-app px-2 py-1 text-xs text-ink focus:outline-none"
            @keydown.enter.prevent="submitRename(folder)"
            @keydown.esc="cancelRename"
          />
          <button
            type="button"
            class="rounded-md p-1 text-success transition hover:bg-panel-hover disabled:opacity-50"
            aria-label="Save folder name"
            :disabled="busy"
            @click="submitRename(folder)"
          >
            <Check class="size-3.5" />
          </button>
          <button
            type="button"
            class="rounded-md p-1 text-muted transition hover:bg-panel-hover hover:text-ink"
            aria-label="Cancel rename"
            @click="cancelRename"
          >
            <X class="size-3.5" />
          </button>
        </div>

        <div
          v-else
          class="flex items-center rounded-lg transition"
          :class="activeFolderId === folder.id ? 'bg-accent-soft' : 'hover:bg-panel-hover'"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition"
            :class="activeFolderId === folder.id ? 'text-ink' : 'text-muted hover:text-ink'"
            :aria-pressed="activeFolderId === folder.id"
            @click="onSelect(folder)"
          >
            <Folder
              class="size-4 shrink-0"
              :class="activeFolderId === folder.id ? 'text-accent' : ''"
              aria-hidden="true"
            />
            <span class="truncate text-left">{{ folder.name }}</span>
            <span class="ml-auto text-[11px] tabular-nums text-muted">{{ folder.note_count }}</span>
          </button>

          <div class="flex items-center pr-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              class="rounded-md p-1 text-muted transition hover:bg-app/60 hover:text-ink"
              :aria-label="`Rename ${folder.name}`"
              @click="startRename(folder)"
            >
              <Pencil class="size-3.5" />
            </button>
            <button
              type="button"
              class="rounded-md p-1 text-muted transition hover:bg-danger/10 hover:text-danger"
              :aria-label="`Delete ${folder.name}`"
              @click="confirmDelete(folder)"
            >
              <Trash2 class="size-3.5" />
            </button>
          </div>
        </div>
      </li>
    </ul>

    <p v-else class="px-2.5 py-1 text-xs text-muted/80">
      No folders yet.
    </p>

    <p v-if="error" class="px-2.5 pt-1 text-[11px] text-danger" role="alert">{{ error }}</p>
  </div>
</template>
